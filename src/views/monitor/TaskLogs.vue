<template>
  <div class="task-logs art-full-height">
    <ListFilter
      v-slot="{ search: apply }"
      :placeholder="t('任务名称')"
      hide-status
      @search="query"
      @reset="filters = {}"
    >
      <ElFormItem :label="t('状态')">
        <ElSelect v-model="filters.status" :placeholder="t('全部状态')" clearable @change="apply">
          <ElOption
            v-for="(state, key) in states"
            :key="key"
            :value="key"
            :label="t(state.label)"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem class="range-filter">
        <DateRangePicker v-model="filters.range" @change="apply" />
      </ElFormItem>
    </ListFilter>
    <ElCard class="art-table-card" shadow="never">
      <TableHeader layout="refresh,size,settings" :loading="loading" @refresh="load()">
        <template #left>
          <ElButton v-if="can('destroy')" v-ripple :disabled="!selected.length" @click="remove()">
            <template #icon><SvgIcon icon="ri:delete-bin-5-line" /></template>{{ t('删除') }}
          </ElButton>
        </template>
      </TableHeader>
      <DataTable
        row-key="id"
        :data="rows"
        :columns="columns"
        :loading="loading"
        :pagination="pagination"
        @selection-change="select"
        @pagination:current-change="load"
        @pagination:size-change="resize"
        @sort-change="sort"
      >
        <template #status="{ row }">
          <ElTag :type="states[row.status].type">{{ t(states[row.status].label) }}</ElTag>
        </template>
      </DataTable>
    </ElCard>
  </div>
</template>
<script setup lang="ts">
  import { useIntervalFn } from '@vueuse/core'
  import type { TagProps } from 'element-plus'
  import { useList } from '@/composables/useList'
  import { useResource } from '@/composables/useResource'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { dayRange } from '@/utils/dateRange'
  import { $t as t } from '@/locales'
  import type { Query } from '@/api/resource'
  import type { PageData } from '@/types/common/response'

  const props = defineProps<{ taskId?: number }>()
  const states: Record<string, { label: string; type: TagProps['type'] }> = {
    waiting: { label: '等待中', type: 'warning' },
    running: { label: '执行中', type: 'primary' },
    success: { label: '成功', type: 'success' },
    failed: { label: '失败', type: 'danger' },
    skipped: { label: '已跳过', type: 'info' }
  }
  type TaskLog = { status: string }
  const active = (row: TaskLog) => row.status === 'waiting' || row.status === 'running'
  const filters = ref<{ status?: string; range?: [Date, Date] | null }>({})
  const { rows, loading, pagination, load, resize, sort, search } = useList((params, signal) =>
    request<PageData<TaskLog>>('/tasks/logs', {
      params: { ...params, task_id: props.taskId, status: filters.value.status },
      signal
    })
  )
  const { select, selected, remove, can } = useResource(
    'tasks/logs',
    () => ({}),
    load,
    'admin.tasks'
  )
  function query(params: Query) {
    return search({ ...params, ...dayRange(filters.value.range) })
  }
  const { pause, resume } = useIntervalFn(() => {
    if (!document.hidden && !loading.value && !selected.value.length && rows.value.some(active))
      return load()
  }, 3000)
  onDeactivated(pause)
  onActivated(resume)
  const { columns } = useTableColumns(() => [
    ...(can('destroy')
      ? [{ type: 'selection' as const, width: 48, selectable: (row: TaskLog) => !active(row) }]
      : []),
    { prop: 'name', label: t('任务名称'), minWidth: 126, showOverflowTooltip: true },
    {
      prop: 'created_at',
      sortable: 'custom',
      label: t('触发时间'),
      width: 174,
      formatter: (row) => dateLabel(row.created_at)
    },
    { prop: 'status', label: t('状态'), width: 108, useSlot: true },
    { prop: 'code', label: t('响应码'), width: 90, formatter: (row) => row.code || '—' },
    {
      prop: 'duration_ms',
      label: t('用时') + ' (ms)',
      width: 114,
      formatter: (row) => (row.code || row.duration_ms ? row.duration_ms : '—')
    },
    {
      prop: 'error',
      label: t('说明'),
      minWidth: 156,
      showOverflowTooltip: true,
      formatter: (row) => (row.error ? t(row.error) : '—')
    }
  ])
</script>

<style scoped>
  .task-logs :deep(.art-search-bar),
  .task-logs :deep(.art-table-card) {
    border: 0;
  }
  .task-logs :deep(.art-search-bar),
  .task-logs :deep(.el-card__body) {
    padding-inline: 0;
  }
</style>
