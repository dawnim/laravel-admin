<template>
  <div class="art-full-height">
    <SearchBar v-model="filters" single-row @search="filter" @reset="reset">
      <ElFormItem :label="t('文件名')" prop="keyword">
        <ElInput
          v-model.trim="filters.keyword"
          clearable
          :placeholder="t('请输入关键词')"
          @clear="filter"
        />
      </ElFormItem>
      <ElFormItem :label="t('状态')" prop="status">
        <ElSelect v-model="filters.status" :placeholder="t('请选择')" clearable @change="filter">
          <ElOption
            v-for="(label, value) in states"
            :key="value"
            :value="value"
            :label="t(label)"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem class="range-filter">
        <DateRangePicker v-model="filters.range" @change="filter" />
      </ElFormItem>
    </SearchBar>
    <ElCard class="art-table-card" shadow="never">
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
        <template v-if="!resource" #left>
          <span class="text-lg font-medium">{{ t('导出数据') }}</span>
        </template>
      </TableHeader>
      <DataTable
        row-key="id"
        :loading="loading"
        :data="rows"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="resize"
        @pagination:current-change="load"
      >
        <template #progress="{ row }"
          ><ElProgress
            :percentage="row.progress || 0"
            :status="
              row.status === 'failed'
                ? 'exception'
                : row.status === 'success'
                  ? 'success'
                  : undefined
            "
        /></template>
        <template #status="{ row }"><JobState :status="row.status" :error="row.error" /></template>
        <template #operation="{ row }">
          <ActionButton
            v-if="!resource && row.status === 'success'"
            type="primary"
            icon="ri:download-line"
            :tool-tip="t('下载')"
            @click="requestFile('/exports/' + row.id + '/download', row.name)"
          />
          <ActionButton
            v-else-if="row.status === 'failed'"
            type="primary"
            icon="ri:restart-line"
            :tool-tip="t('重试')"
            @click="update(row, 'retry')"
          />
          <ActionButton
            v-else-if="row.status === 'waiting'"
            type="error"
            icon="ri:close-line"
            :tool-tip="t('取消')"
            @click="update(row, 'cancel')"
          />
          <span v-else>—</span>
        </template>
      </DataTable>
    </ElCard>
  </div>
</template>
<script setup lang="ts">
  import { request, requestFile } from '@/utils/http'
  import { useIntervalFn, useDebounceFn } from '@vueuse/core'
  import type { PageData } from '@/types/common/response'
  import { useList } from '@/composables/useList'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { dayRange } from '@/utils/dateRange'
  import { dateLabel } from '@/utils/format'
  import { realtime } from '@/realtime'
  import { $t as t } from '@/locales'
  interface Transfer {
    id: number
    name: string
    status: string
    progress: number
    count: number
    error: string
    created_at: number
    expires_at: number
  }
  const props = defineProps<{ resource?: string }>()
  const emit = defineEmits<{ changed: [] }>()
  const path = props.resource ? '/' + props.resource + '/imports' : '/exports'
  const states = {
    waiting: '等待中',
    running: '执行中',
    success: '成功',
    failed: '失败',
    cancelled: '已取消',
    expired: '已过期'
  }
  const filters = ref<{ keyword?: string; status?: string; range?: [Date, Date] | null }>({})
  const { rows, pagination, loading, load, search, resize } = useList((params, signal) =>
    request<PageData<Transfer>>(path, { params, signal })
  )
  function filter() {
    const { keyword, status, range } = filters.value
    const { from, until } = dayRange(range)
    const params: Record<string, unknown> = {
      keyword,
      status,
      from,
      to: until ? until - 1 : undefined
    }
    return search(params)
  }
  function reset() {
    filters.value = {}
    return filter()
  }
  async function update(row: Transfer, action: 'cancel' | 'retry') {
    await request('/transfers/' + row.id + '/' + action, { method: 'POST' })
    await load()
  }
  const refresh = useDebounceFn(() => load(), 250)
  const { pause, resume, isActive } = useIntervalFn(() => {
    if (
      !document.hidden &&
      !loading.value &&
      rows.value.some((item) => ['waiting', 'running'].includes(item.status))
    )
      refresh()
  }, 5000)
  function listen() {
    realtime.on('export.updated', refresh)
    realtime.on('realtime.resync', refresh)
    resume()
  }
  function stop() {
    realtime.off('export.updated', refresh)
    realtime.off('realtime.resync', refresh)
    pause()
  }
  onMounted(listen)
  onBeforeUnmount(stop)
  onDeactivated(stop)
  onActivated(() => {
    if (isActive.value) return
    listen()
  })
  watch(rows, (current, previous) => {
    if (
      props.resource &&
      current.some(
        (row) =>
          row.status === 'success' &&
          previous.some((item) => item.id === row.id && item.status !== 'success')
      )
    )
      emit('changed')
  })
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'name', label: t('文件名'), minWidth: 180, showOverflowTooltip: true },
    { prop: 'status', label: t('状态'), width: 106, useSlot: true },
    { prop: 'progress', label: t('进度'), minWidth: 148, useSlot: true },
    { prop: 'count', label: t('记录数'), width: 86 },
    {
      prop: 'created_at',
      label: t('申请时间'),
      width: 184,
      formatter: (row) => dateLabel(row.created_at)
    },
    {
      prop: 'expires_at',
      label: t('过期时间'),
      width: 184,
      formatter: (row) => dateLabel(row.expires_at)
    },
    { prop: 'operation', label: t('操作'), width: 72, fixed: 'right', useSlot: true }
  ])
</script>
