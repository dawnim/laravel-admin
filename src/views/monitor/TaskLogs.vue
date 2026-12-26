<template>
  <div class="task-logs art-full-height">
    <ListFilter
      v-slot="{ search: applyRange }"
      :placeholder="t('任务名称')"
      log
      @search="query"
      @reset="range = undefined"
    >
      <ElFormItem class="range-filter">
        <DateRangePicker v-model="range" @change="applyRange" />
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
        <template #status="{ row }"
          ><StatusTag :status="row.status === 'success' ? 1 : 2" log
        /></template>
      </DataTable>
    </ElCard>
  </div>
</template>
<script setup lang="ts">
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
  const { rows, loading, pagination, load, resize, sort, search } = useList((params, signal) =>
    request<PageData<Record<string, unknown>>>('/tasks/logs', {
      params: {
        ...params,
        task_id: props.taskId,
        status: params.status ? (params.status === 1 ? 'success' : 'failed') : undefined
      },
      signal
    })
  )
  const { select, selected, remove, can } = useResource(
    'tasks/logs',
    () => ({}),
    load,
    'admin.tasks'
  )
  const range = ref<[Date, Date] | null>()
  function query(params: Query) {
    return search({ ...params, ...dayRange(range.value) })
  }
  const { columns } = useTableColumns(() => [
    ...(can('destroy') ? [{ type: 'selection' as const, width: 48 }] : []),
    { prop: 'name', label: t('任务名称'), minWidth: 152, showOverflowTooltip: true },
    {
      prop: 'created_at',
      sortable: 'custom',
      label: t('执行时间'),
      width: 174,
      formatter: (row) => dateLabel(row.created_at)
    },
    { prop: 'status', label: t('状态'), width: 87, useSlot: true },
    { prop: 'code', label: t('响应码'), width: 90 },
    { prop: 'duration_ms', label: t('用时') + ' (ms)', width: 105 },
    { prop: 'error', label: t('错误信息'), minWidth: 170, showOverflowTooltip: true }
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
