<template>
  <div class="art-full-height">
    <!-- 搜索面板 -->
    <TableSearch :sources="sources" @search="handleSearch" />

    <ElCard class="art-table-card" shadow="never">
      <!-- 表格头部 -->
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load">
        <template #left>
          <ElSpace wrap>
            <ElButton v-if="can('store')" v-ripple @click="edit()"
              ><template #icon><SvgIcon icon="ri:add-fill" /></template>{{ t('新增') }}</ElButton
            >
            <ElButton v-ripple @click="logs()">
              <template #icon><SvgIcon icon="ri:history-line" /></template>
              {{ t('执行记录') }}
            </ElButton>
          </ElSpace>
        </template>
      </TableHeader>
      <DataTable
        @sort-change="sort"
        :columns="columns"
        :data="pageRows"
        :loading="loading"
        :pagination="{ current: currentPage, size: currentPageSize, total: filtered.length }"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="currentPageSize = $event"
      >
        <template #source="{ row }"
          ><ElTag :type="row.source === 'online' ? 'primary' : 'info'">{{
            sources[row.source]
          }}</ElTag></template
        >
        <template #enabled="{ row }">
          <StatusSwitch
            v-if="row.source === 'online' && can('update')"
            :model-value="row.enabled ? 1 : 2"
            :save="(status: number) => setEnabled(row.id, status)"
          />
          <StatusTag v-else :status="row.enabled ? 1 : 2" />
        </template>
        <template #operation="{ row }">
          <div v-if="row.source === 'online'" class="flex gap-2">
            <ActionButton
              v-if="can('run')"
              type="primary"
              icon="ri:play-fill"
              :tool-tip="t('立即执行')"
              :disabled="running.has(row.id)"
              @click="run(row)"
            />
            <ActionButton
              type="primary"
              icon="ri:history-line"
              :tool-tip="t('执行记录')"
              @click="logs(row)"
            />
            <ActionButton v-if="can('update')" type="secondary" @click="edit(row.id)" />
            <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" />
          </div>
          <ElTag v-else type="info">{{ t('只读') }}</ElTag>
        </template>
      </DataTable>
    </ElCard>
    <EditDialog
      v-model="visible"
      :title="id ? t('编辑任务') : t('新增任务')"
      width="min(760px,94vw)"
      :reading="reading"
      :saving="saving"
      @submit="submit()"
    >
      <ElForm ref="formRef" :model="form" label-width="120px">
        <ElFormItem
          :label="t('任务名称')"
          prop="name"
          :rules="{ required: true, message: t('请输入名称') }"
          ><ElInput v-model.trim="form.name" :placeholder="t('请输入任务名称')" maxlength="100"
        /></ElFormItem>
        <ElFormItem :label="t('请求方式')">
          <ElRadioGroup v-model="form.method">
            <ElRadioButton value="MONITOR">{{ t('可用性监控') }}</ElRadioButton>
            <ElRadioButton value="GET">GET</ElRadioButton>
            <ElRadioButton value="POST">POST</ElRadioButton>
          </ElRadioGroup>
          <div class="w-full text-xs text-g-500 mt-1" v-if="form.method === 'MONITOR'">{{
            t('仅 HTTP 5xx 或网络、证书错误等无响应情况判定为失败')
          }}</div>
        </ElFormItem>
        <ElFormItem
          :label="t('请求地址')"
          prop="url"
          :rules="{ type: 'url', required: true, message: t('请输入有效网址') }"
          ><ElInput v-model.trim="form.url" placeholder="https://"
        /></ElFormItem>
        <ElFormItem :label="t(form.method === 'POST' ? '请求体' : '查询参数')"
          ><ElInput v-model="form.params" type="textarea" :rows="3" placeholder="JSON"
        /></ElFormItem>
        <ElFormItem :label="t('执行周期')" prop="cron" required>
          <TaskRule v-if="!reading" v-model="form.cron" />
        </ElFormItem>
        <ElFormItem :label="t('重叠处理')" prop="overlap">
          <ElRadioGroup v-model="form.overlap">
            <ElRadioButton v-for="(mode, key) in modes" :key="key" :value="key">
              {{ t(mode.label) }}
            </ElRadioButton>
          </ElRadioGroup>
          <div class="w-full text-xs text-g-500 mt-1">{{ t(modes[form.overlap].hint) }}</div>
        </ElFormItem>
        <ElFormItem :label="t('时区')" prop="timezone" required
          ><TimezoneSelect v-model="form.timezone"
        /></ElFormItem>
        <ElFormItem :label="t('超时秒数')"
          ><ElInputNumber
            controls-position="right"
            v-model="form.timeout"
            :min="1"
            :max="30"
            :precision="0"
        /></ElFormItem>
        <ElFormItem :label="t('重试次数')"
          ><ElInputNumber
            controls-position="right"
            v-model="form.retries"
            :min="0"
            :max="2"
            :precision="0"
        /></ElFormItem>
        <ElFormItem :label="t('状态')"
          ><StatusSwitch
            :model-value="form.enabled ? 1 : 2"
            @update:model-value="form.enabled = $event === 1"
        /></ElFormItem>
      </ElForm>
    </EditDialog>
    <ElDrawer
      v-model="showLogs"
      size="max(70%, min(860px,100%))"
      :close-on-click-modal="false"
      :title="logTitle"
      header-class="!mb-0"
      destroy-on-close
    >
      <TaskLogs :task-id="taskID" />
    </ElDrawer>
  </div>
</template>
<script setup lang="ts">
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useResource } from '@/composables/useResource'
  import { request } from '@/utils/http'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import TaskLogs from '../monitor/TaskLogs.vue'
  import TaskRule from './crontab/modules/task-rule.vue'
  import TableSearch, { type TaskFilters } from './crontab/modules/table-search.vue'
  import { dateLabel } from '@/utils/format'
  import { $t as t } from '@/locales'

  import { useLocalTable } from '@/views/monitor/useLocalTable'
  const modes: Record<string, { label: string; hint: string }> = {
    skip: { label: '跳过', hint: '上次执行尚未结束时，跳过本次并记录。' },
    queue: { label: '排队', hint: '同一任务按触发顺序执行，其他任务不受影响。' },
    parallel: { label: '并行', hint: '同一任务可同时运行多次。' }
  }
  const defaults = () => ({
    name: '',
    cron: '*/5 * * * *',
    overlap: 'skip',
    timezone: 'Asia/Shanghai',
    enabled: true,
    method: 'MONITOR',
    url: '',
    params: '',
    timeout: 10,
    retries: 0
  })
  type Task = ReturnType<typeof defaults> & { id: number; source: string; next_at: number }
  const rows = shallowRef<Task[]>([])
  const loading = ref(false)
  const running = reactive(new Set<number>())
  const { can, formRef, form, visible, id, edit, remove, saving, reading, submit } = useResource(
    'tasks',
    defaults,
    load,
    'admin.tasks',
    'PUT'
  )
  async function load() {
    loading.value = true
    try {
      rows.value = (await request<{ items: Task[] }>('/tasks')).items
    } finally {
      loading.value = false
    }
  }
  onMounted(load)
  onActivated(() => {
    if (!loading.value) load()
  })
  async function setEnabled(id: number, status: number) {
    await request(`/tasks/${id}`, { method: 'PATCH', data: { enabled: status === 1 } })
    ElMessage.success(t('保存成功'))
    await load()
  }
  async function run({ id, name }: Task) {
    const confirmed = await ElMessageBox.confirm(
      t('确认立即执行「{name}」吗？', { name }),
      t('立即执行'),
      { type: 'warning' }
    ).catch(() => false)
    if (!confirmed) return
    running.add(id)
    try {
      const { status } = await request<{ status: string }>(`/tasks/${id}/run`, { method: 'POST' })
      if (status === 'skipped') ElMessage.info(t('上次执行尚未结束，本次已跳过'))
      else ElMessage.success(t('已提交执行'))
    } finally {
      running.delete(id)
    }
  }
  const filters = shallowRef<TaskFilters>({})
  function handleSearch(params: TaskFilters) {
    filters.value = params
    currentPage.value = 1
  }
  const filtered = computed(() => {
    const { name, source, status, method } = filters.value
    return rows.value.filter(
      (row) =>
        (!name || row.name.toLowerCase().includes(name.toLowerCase())) &&
        (!method || method === row.method) &&
        (!source || source === row.source) &&
        (!status || row.enabled === (status === 1))
    )
  })
  const { currentPage, currentPageSize, pageRows, sort } = useLocalTable(filtered)
  const sources = computed<Record<string, string>>(() => ({
    system: t('系统代码'),
    business: t('业务代码'),
    online: t('在线创建')
  }))
  const showLogs = ref(false),
    logTitle = ref(''),
    taskID = ref<number>()
  function logs(row?: Task) {
    logTitle.value = [row?.name, t('执行记录')].filter(Boolean).join(' · ')
    taskID.value = row?.id
    showLogs.value = true
  }
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'id', label: t('编号'), width: 100, align: 'center', formatter: (r) => r.id || '—' },
    { prop: 'name', label: t('任务名称'), minWidth: 150, showOverflowTooltip: true },
    { prop: 'source', label: t('来源'), width: 118, useSlot: true },
    {
      prop: 'method',
      label: t('请求方式'),
      width: 118,
      formatter: (r) => (r.method === 'MONITOR' ? t('可用性监控') : r.method || '—')
    },
    {
      prop: 'cron',
      label: t('执行周期'),
      minWidth: 150,
      formatter: (row) => (row.repeat ? t('每 {n} 秒', { n: row.repeat }) : row.cron)
    },
    {
      prop: 'overlap',
      label: t('重叠处理'),
      width: 96,
      formatter: (row) => (row.source === 'online' ? t(modes[row.overlap].label) : '—')
    },
    { prop: 'timezone', label: t('时区'), minWidth: 147 },
    {
      prop: 'next_at',
      label: t('下次执行'),
      sortable: 'custom',
      minWidth: 176,
      formatter: (row) => dateLabel(row.next_at, row.timezone)
    },
    { prop: 'enabled', label: t('状态'), width: 92, useSlot: true },
    {
      prop: 'url',
      label: t('请求地址'),
      minWidth: 195,
      showOverflowTooltip: true,
      formatter: (row) => row.url || '—'
    },
    {
      prop: 'updated_at',
      label: t('更新时间'),
      width: 176,
      sortable: 'custom',
      formatter: (row) => dateLabel(row.updated_at)
    },
    { prop: 'operation', label: t('操作'), fixed: 'right', width: 174, useSlot: true }
  ])
</script>
