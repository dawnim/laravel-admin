<template>
  <div class="art-full-height queue-view">
    <ElCard shadow="never" :body-style="{ padding: '16px' }" :aria-busy="initial">
      <div class="flex-cb flex-wrap gap-2">
        <div class="flex-c gap-3">
          <b>{{ t('队列监控') }}</b>
          <ElTag v-if="stale" type="warning">{{ t('采集失败') }}</ElTag>
          <ElTag v-else-if="summary" :type="summary.metrics_enabled ? 'success' : 'info'">
            {{ summary.metrics_enabled ? t('采集中') : t('未采集') }}
          </ElTag>
        </div>
        <div class="flex-c gap-3 flex-wrap">
          <ElButton link type="primary" @click="showScaling = true"
            ><SvgIcon icon="ri:history-line" />{{ t('伸缩记录') }}</ElButton
          >
          <span class="text-g-600 text-sm"
            >{{ t('最近更新') }} · {{ dateLabel(summary?.updated_at) }}</span
          >
        </div>
      </div>
      <div
        v-if="section === 'queues' && (summary || initial)"
        class="grid gap-3 grid-cols-1 lg:grid-cols-3 mt-4"
      >
        <button
          v-for="item in groups"
          :key="item.name"
          type="button"
          class="group-card"
          :class="{ selected: group === item.name }"
          :disabled="!item.count"
          :aria-pressed="group === item.name"
          @click="group = group === item.name ? '' : item.name"
        >
          <span class="flex-cb gap-2 min-h-5">
            <span class="flex-c gap-2"
              ><SvgIcon :icon="item.icon" class="text-lg text-primary" /><strong>{{
                item.label
              }}</strong></span
            >
            <ElSkeleton v-if="initial" animated class="max-w-18">
              <template #template><ElSkeletonItem /></template>
            </ElSkeleton>
            <ElTag
              v-else-if="item.count"
              size="small"
              :type="item.online === item.count ? 'success' : 'warning'"
              >{{ item.online }} / {{ item.count }} {{ t('在线') }}</ElTag
            >
          </span>
          <small class="flex-1 mt-2 text-g-600">{{ item.description }}</small>
          <ElSkeleton v-if="initial" animated class="mt-2 max-w-50">
            <template #template><ElSkeletonItem /></template>
          </ElSkeleton>
          <span v-else-if="!item.count" class="flex-c gap-1 text-g-500 text-sm mt-2">
            <SvgIcon icon="ri:information-line" />{{ item.empty }}
          </span>
          <span v-else class="flex-c gap-3 flex-wrap text-sm mt-2">
            <span
              >{{ t('进程') }} <b>{{ item.workers }}</b></span
            >
            <span
              >{{ t('并发上限') }} <b>{{ item.capacity }}</b></span
            >
            <span
              >{{ t('等待') }} <b>{{ item.pending }}</b></span
            >
          </span>
        </button>
      </div>
      <div class="grid gap-3 grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 mt-4">
        <div v-for="item in totals" :key="item.name" class="rounded-lg p-3 bg-g-100 dark:bg-g-200">
          <div class="text-g-600 text-xs">{{ item.name }}</div>
          <ElSkeleton v-if="initial" animated class="flex-c h-8 mt-1 max-w-14">
            <template #template><ElSkeletonItem variant="h1" /></template>
          </ElSkeleton>
          <div
            v-else
            class="font-semibold tabular-nums mt-1"
            :class="[
              typeof item.value === 'number' ? 'text-2xl' : 'text-base text-g-500',
              item.color
            ]"
            >{{ item.value }}</div
          >
        </div>
      </div>
    </ElCard>
    <ElCard class="art-table-card" shadow="never">
      <TableHeader
        :loading="loading || initial"
        @refresh="refresh"
        layout="refresh,size,fullscreen,settings"
      >
        <template #left>
          <div v-if="narrow" class="flex-c gap-2">
            <ElSelect v-model="section" class="!w-40" :aria-label="t('监控视图')" @change="change">
              <ElOption v-for="item in tabs" :key="item.id" :label="item.label" :value="item.id" />
            </ElSelect>
            <IconButton
              icon="ri:refresh-line"
              :title="t('刷新')"
              class="sm:!hidden shrink-0"
              @click="refresh"
            />
          </div>
          <ElRadioGroup v-else v-model="section" @change="change">
            <ElRadioButton v-for="item in tabs" :value="item.id" :key="item.id">{{
              item.label
            }}</ElRadioButton>
          </ElRadioGroup>
        </template>
      </TableHeader>
      <div v-if="section !== 'batches'" class="queue-filters">
        <template v-if="section === 'queues'">
          <ElSelect
            v-model="queueState"
            :aria-label="t('状态')"
            :placeholder="t('全部状态')"
            clearable
          >
            <ElOption v-for="(label, name) in states" :key="name" :value="name" :label="label" />
          </ElSelect>
          <ElTag v-if="group" closable @close="group = ''">{{ groupLabel(group) }}</ElTag>
          <span class="text-g-600 text-xs"
            >{{ t('并行与广播共享进程上限') }} · {{ summary?.max_processes ?? '—' }}</span
          >
        </template>
        <template v-else>
          <ElSelect
            v-model="queueNames[section]"
            clearable
            filterable
            allow-create
            default-first-option
            :placeholder="t('全部队列')"
            :aria-label="t('队列')"
            @change="filter"
          >
            <ElOption v-for="name in choices" :key="name" :label="name" :value="name" />
          </ElSelect>
          <ElSelect
            v-if="section === 'failures'"
            v-model="failureMinutes"
            :aria-label="t('统计窗口')"
            @change="filter"
          >
            <ElOption :value="0" :label="t('全部时间')" />
            <ElOption
              v-for="item in windows"
              :key="item.value"
              :value="item.value"
              :label="item.label"
            />
          </ElSelect>
          <template v-if="section === 'metrics'">
            <ElSelect v-model="minutes" :aria-label="t('统计窗口')" @change="filter">
              <ElOption
                v-for="item in windows"
                :key="item.value"
                :value="item.value"
                :label="item.label"
              />
            </ElSelect>
            <ElInput
              v-model.trim="job"
              clearable
              :placeholder="t('完整任务名')"
              @clear="filter"
              @keyup.enter="filter"
            >
              <template #append
                ><ElButton :title="t('查询')" @click="filter"
                  ><SvgIcon icon="ri:search-line" /></ElButton
              ></template>
            </ElInput>
          </template>
          <ElTag v-if="section === 'slow-jobs'" type="info">{{
            t('耗时 ≥ 3 秒，保留最近 200 条')
          }}</ElTag>
        </template>
      </div>
      <div class="queue-table">
        <DataTable
          :key="section"
          :show-table-header="false"
          :loading="loading || (section === 'queues' && initial)"
          :data="rows"
          :columns="columns"
          :pagination="pagination"
          :empty-text="emptyText"
          @pagination:size-change="resize"
          @pagination:current-change="load"
        >
          <template #group="{ row }">
            <ElTag
              :type="
                row.group === 'serial'
                  ? 'warning'
                  : row.group === 'broadcast'
                    ? 'success'
                    : 'primary'
              "
              >{{ groupLabel(row.group) }}</ElTag
            >
          </template>
          <template #trend="{ row }">
            <div v-if="summary?.metrics_enabled" class="trend" :title="row.trend.join(' / ')">
              <i
                v-for="(n, i) in row.trend"
                :key="i"
                :style="{
                  height: Math.max(2, (n * 26) / Math.max(1, ...row.trend)) + 'px',
                  opacity: n ? 1 : 0.2
                }"
              />
            </div>
            <span v-else>—</span>
          </template>
          <template #action="{ row }">
            <div class="flex-c gap-2">
              <ElPopconfirm
                v-if="row.retryable && hasAuth('admin.queues.retry')"
                :title="t('确认将该任务重新加入原队列？')"
                :disabled="busy === row.job_id"
                @confirm="act(row, 'retry')"
              >
                <template #reference>
                  <div class="inline-flex">
                    <ActionButton
                      type="primary"
                      icon="ri:restart-line"
                      :tool-tip="t('重试')"
                      :disabled="busy === row.job_id"
                    />
                  </div>
                </template>
              </ElPopconfirm>
              <ElTooltip v-else-if="!row.retryable" :content="t('请在原业务页面重新发起任务')">
                <span class="text-xs text-g-500 truncate">{{ t('业务任务') }}</span>
              </ElTooltip>
              <ElPopconfirm
                v-if="hasAuth('admin.queues.destroy')"
                :title="t('确认删除这条失败记录？')"
                :disabled="busy === row.job_id"
                confirm-button-type="danger"
                @confirm="act(row, 'destroy')"
              >
                <template #reference>
                  <div class="inline-flex">
                    <ActionButton type="error" :disabled="busy === row.job_id" />
                  </div>
                </template>
              </ElPopconfirm>
            </div>
          </template>
          <template #name="{ row }">
            <ElTooltip :content="row.name" placement="top">
              <ElButton link type="primary" class="queue-link" @click="inspect(row, 'workers')">{{
                row.name
              }}</ElButton>
            </ElTooltip>
          </template>
          <template #succeeded="{ row }">
            <ElButton
              v-if="summary?.metrics_enabled"
              link
              type="primary"
              @click="inspect(row, 'metrics')"
              >{{ row.succeeded }}</ElButton
            >
            <span v-else class="text-g-500">{{ t('未采集') }}</span>
          </template>
          <template #failed="{ row }">
            <ElButton
              v-if="summary?.metrics_enabled"
              link
              :type="row.failed ? 'danger' : 'primary'"
              @click="inspect(row, 'failures')"
              >{{ row.failed }}</ElButton
            >
            <span v-else class="text-g-500">{{ t('未采集') }}</span>
          </template>
          <template #taskName="{ row }">
            <ElTooltip :content="row.name || row.job" placement="top">
              <ElButton link type="primary" class="queue-link" @click="showJob(row)">
                {{ (row.name || row.job)?.split('/').pop() || '—' }}
              </ElButton>
            </ElTooltip>
          </template>
          <template #state="{ row }"
            ><ElTag v-if="row.name" :type="stateColor[state(row)]">{{
              states[state(row)]
            }}</ElTag></template
          >
          <template #online="{ row }"
            ><ElTag :type="row.online ? 'success' : 'danger'">{{
              row.online ? t('在线') : t('失联')
            }}</ElTag></template
          >
        </DataTable>
      </div>
    </ElCard>
    <ElDrawer v-model="showScaling" :title="t('伸缩记录')" size="min(620px,100%)">
      <p class="text-sm text-g-600 mb-4">{{
        t('每 5 秒采样，连续积压 2 次扩容，空闲 60 秒后缩容')
      }}</p>
      <ElTable :data="summary?.scaling || []" height="calc(100% - 56px)">
        <ElTableColumn :label="t('时间')" width="165"
          ><template #default="{ row }">{{ dateLabel(row.created_at) }}</template></ElTableColumn
        >
        <ElTableColumn prop="node" :label="t('节点')" width="128" show-overflow-tooltip />
        <ElTableColumn prop="message" :label="t('伸缩原因')" min-width="185" />
      </ElTable>
    </ElDrawer>
    <ElDialog
      :model-value="!!detail"
      :title="t('任务详情')"
      width="min(600px,94vw)"
      class="edit-dialog"
      align-center
      @close="detail = undefined"
    >
      <ElDescriptions v-if="detail" :column="1" border label-width="116px" class="break-all">
        <ElDescriptionsItem :label="t('任务名')">{{ detail.name }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('任务 ID')">{{ detail.job_id }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('队列')"
          >{{ detail.connection }} · {{ detail.queue }}</ElDescriptionsItem
        >
        <template v-if="detail.failed_at">
          <ElDescriptionsItem :label="t('失败时间')">{{
            dateLabel(detail.failed_at)
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('错误信息')">{{
            detail.reason ? t(detail.reason) : t('请根据任务 ID 查询服务日志')
          }}</ElDescriptionsItem>
        </template>
        <template v-else>
          <ElDescriptionsItem :label="t('完成时间')">{{
            dateLabel(detail.finished_at)
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('尝试次数')">{{ detail.attempt }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('用时')">{{ detail.duration_ms }} ms</ElDescriptionsItem>
        </template>
      </ElDescriptions>
    </ElDialog>
  </div>
</template>
<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import { useAuth } from '@/hooks/core/useAuth'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { fileSize } from '@/api/attachments'
  import { useIntervalFn, useWindowSize } from '@vueuse/core'
  import type { ColumnOption } from '@/types'
  import { $t as t } from '@/locales'

  interface Queue {
    name: string
    group: 'serial' | 'parallel' | 'broadcast'
    capacity: number
    attempts: number
    total_ms: number
    trend: number[]
    available: boolean
    paused: boolean
    workers: number
    worker_ids: string[]
    pending: number
    delayed: number
    reserved: number
    oldest_at?: number
    succeeded: number
    failed: number
  }
  interface Overview {
    items: Queue[]
    updated_at: number
    metrics_enabled: boolean
    online_workers: number
    max_processes: number
    scaling: { node: string; message: string; created_at: number }[]
  }
  interface Job {
    name: string
    job: string
    job_id: string
    queue: string
    connection: string
    failed_at?: number
    reason?: string
    finished_at?: number
    attempt?: number
    duration_ms?: number
  }
  interface Metric {
    succeeded: number
    failed: number
    retrying: number
    released: number
    skipped: number
    total_ms: number
  }
  interface Result {
    items: Record<string, unknown>[]
    total: number
    last_scales?: Record<string, string>
  }
  const tabs = computed(() => [
    { id: 'queues', label: t('队列') },
    { id: 'workers', label: t('工作进程') },
    { id: 'metrics', label: t('统计') },
    { id: 'failures', label: t('失败记录') },
    { id: 'slow-jobs', label: t('慢任务') },
    { id: 'batches', label: t('批次') }
  ])
  const windows = computed(() => [
    { value: 5, label: t('近 5 分钟') },
    { value: 60, label: t('近 1 小时') },
    { value: 360, label: t('近 6 小时') },
    { value: 1440, label: t('近 24 小时') }
  ])
  const states = computed(() => ({
    paused: t('已暂停'),
    unavailable: t('不可用'),
    running: t('运行中'),
    idle: t('空闲'),
    offline: t('无消费者'),
    conflict: t('串行冲突')
  }))
  const stateColor = {
    paused: 'warning',
    unavailable: 'danger',
    running: 'success',
    idle: 'info',
    offline: 'danger',
    conflict: 'danger'
  } as const
  function state(row: Queue) {
    if (!row.available) return 'unavailable'
    if (row.paused) return 'paused'
    if (!row.workers) return 'offline'
    if (row.group === 'serial' && row.capacity > 1) return 'conflict'
    return row.reserved || row.pending ? 'running' : 'idle'
  }

  const { width } = useWindowSize()
  const narrow = computed(() => width.value < 1160)
  const failureMinutes = ref(0),
    stale = ref(false),
    scales = shallowRef<Record<string, string>>({})
  const summary = shallowRef<Overview>()
  const initial = computed(() => !summary.value && !stale.value)
  const queues = computed(() => summary.value?.items || [])
  const choices = computed(() => [...new Set(queues.value.map((row) => row.name))])
  const { hasAuth } = useAuth()
  const showScaling = ref(false),
    busy = ref('')
  async function act(row: Job, action: 'retry' | 'destroy') {
    busy.value = row.job_id
    try {
      const retry = action === 'retry'
      await request(
        '/queues/failures/' + encodeURIComponent(row.job_id) + (retry ? '/retry' : ''),
        { method: retry ? 'POST' : 'DELETE' }
      )
      ElMessage.success(retry ? t('已重新入队') : t('删除成功'))
      if (section.value !== 'failures') return
      await load(
        items.value.length === 1
          ? Math.max(1, pagination.value.current - 1)
          : pagination.value.current
      )
    } finally {
      busy.value = ''
    }
  }
  const groups = computed(() =>
    [
      {
        name: 'serial',
        label: t('串行'),
        empty: t('未配置串行队列'),
        icon: 'ri:list-ordered-2',
        description: t('每条队列独占一个进程，队列之间并行')
      },
      {
        name: 'parallel',
        label: t('并行'),
        empty: t('未配置并行队列'),
        icon: 'ri:node-tree',
        description: t('按积压自动调整工作进程')
      },
      {
        name: 'broadcast',
        label: t('广播'),
        empty: t('未配置独立广播队列'),
        icon: 'ri:broadcast-line',
        description: t('独立消费实时消息，与并行队列共享伸缩额度')
      }
    ].map((item) => {
      const rows = queues.value.filter((row) => row.group === item.name)
      const sum = (key: 'workers' | 'capacity' | 'pending') =>
        rows.reduce((n, row) => n + row[key], 0)
      return {
        ...item,
        count: rows.length,
        online: rows.filter((row) => row.workers > 0).length,
        workers: sum('workers'),
        capacity: sum('capacity'),
        pending: rows.some((row) => !row.available) ? '—' : sum('pending')
      }
    })
  )
  function groupLabel(name: string) {
    return groups.value.find((item) => item.name === name)?.label || name
  }
  const scoped = computed(() =>
    queues.value.filter((row) => {
      if (section.value === 'queues')
        return (
          (!group.value || row.group === group.value) &&
          (!queueState.value || state(row) === queueState.value)
        )
      return !queueNames[section.value] || row.name === queueNames[section.value]
    })
  )
  const totals = computed(() => {
    const online =
      scoped.value.length === queues.value.length
        ? summary.value?.online_workers
        : new Set(scoped.value.flatMap((row) => row.worker_ids || [])).size
    function sum(key: 'pending' | 'delayed' | 'reserved' | 'succeeded' | 'failed') {
      if (!summary.value) return '—'
      if (key === 'succeeded' || key === 'failed') {
        if (!summary.value.metrics_enabled) return t('未采集')
      } else if (scoped.value.some((row) => !row.available)) return t('不可用')
      return scoped.value.reduce((n, row) => n + row[key], 0)
    }
    const failed = sum('failed')
    return [
      { name: t('等待任务'), value: sum('pending') },
      { name: t('延迟任务'), value: sum('delayed') },
      { name: t('已领取'), value: sum('reserved') },
      { name: t('近 5 分钟成功'), value: sum('succeeded') },
      {
        name: t('近 5 分钟永久失败'),
        value: failed,
        color: typeof failed === 'number' && failed > 0 ? 'text-danger' : ''
      },
      { name: t('在线进程'), value: online ?? '—' }
    ]
  })
  const section = ref('queues'),
    loading = ref(false),
    items = shallowRef<Result['items']>([])
  const group = ref(''),
    queueState = ref(''),
    queueNames = reactive<Record<string, string>>({})
  const minutes = ref(5),
    job = ref('')
  const rows = computed(() => (section.value === 'queues' ? scoped.value : items.value))
  const emptyText = computed(() =>
    ['metrics', 'slow-jobs'].includes(section.value) && summary.value?.metrics_enabled === false
      ? t('未开启队列指标采集')
      : t('暂无数据')
  )
  const page = () => ({ current: 1, size: 10, total: 0 })
  const pages = reactive<Record<string, ReturnType<typeof page>>>({
    failures: page(),
    'slow-jobs': page(),
    batches: page()
  })
  const pagination = computed(() => pages[section.value])
  let currentRequest = 0
  async function load(number = pagination.value?.current || 1, silent = false) {
    const tab = section.value
    const id = ++currentRequest
    if (tab === 'queues') return
    const params = {
      queue: queueNames[tab] || undefined,
      ...(tab === 'failures' && failureMinutes.value ? { minutes: failureMinutes.value } : {}),
      ...(tab === 'metrics' ? { minutes: minutes.value, job: job.value || undefined } : {}),
      ...(pagination.value ? { page: number, per_page: pagination.value.size } : {})
    }
    loading.value = !silent
    try {
      const result = await request<Result>('/queues/' + tab, { params })
      if (currentRequest !== id) return
      items.value = result.items || []
      scales.value = result.last_scales || {}
      if (pagination.value)
        Object.assign(pagination.value, { current: number, total: result.total })
    } finally {
      if (id === currentRequest) loading.value = false
    }
  }
  const refreshing = ref(false)
  async function overview() {
    if (refreshing.value) return
    refreshing.value = true
    try {
      summary.value = await request<Overview>('/queues')
      if (group.value && !queues.value.some((row) => row.group === group.value)) group.value = ''
      stale.value = false
    } catch (error) {
      stale.value = true
      throw error
    } finally {
      refreshing.value = false
    }
  }
  function change() {
    loading.value = false
    items.value = []
    return load()
  }
  function filter() {
    return load(1)
  }
  function resize(size: number) {
    pagination.value.size = size
    return filter()
  }
  const detail = shallowRef<Job>()
  function showJob(row: Job) {
    if (section.value !== 'metrics') {
      detail.value = row
      return
    }
    job.value = row.job
    return filter()
  }
  function inspect(row: Queue, view: 'workers' | 'metrics' | 'failures') {
    queueNames[view] = row.name
    if (view === 'failures') failureMinutes.value = 5
    if (view === 'metrics') {
      minutes.value = 5
      job.value = ''
    }
    if (pages[view]) pages[view].current = 1
    section.value = view
    return change()
  }
  async function refresh() {
    await Promise.all([overview(), load()])
  }
  const { pause, resume } = useIntervalFn(() => {
    if (document.hidden || loading.value || refreshing.value) return
    return section.value === 'workers' ? Promise.all([overview(), load(1, true)]) : overview()
  }, 5000)
  onMounted(overview)
  onActivated(() => {
    resume()
    if (summary.value) refresh()
  })
  onDeactivated(pause)

  function average(row: Metric) {
    const count = row.succeeded + row.failed + row.retrying + row.released + row.skipped
    return count ? Number((row.total_ms / count).toFixed(2)) : '—'
  }
  function age(row: Queue) {
    if (!row.available) return t('不可用')
    if (!row.oldest_at) return row.pending ? t('不可用') : '—'
    return Math.max(0, summary.value!.updated_at - row.oldest_at)
  }
  const columns = computed<ColumnOption[]>(() => {
    function col(prop: string, label: string, minWidth = 108) {
      return { prop, label: t(label), minWidth, showOverflowTooltip: true }
    }
    function date(prop: string, label: string) {
      return {
        ...col(prop, label, 180),
        formatter: (row: Record<string, number>) => dateLabel(row[prop])
      }
    }
    function depth(prop: 'pending' | 'delayed' | 'reserved', label: string) {
      return {
        ...col(prop, label, 86),
        formatter: (row: Queue) => (row.available ? row[prop] : t('不可用'))
      }
    }
    switch (section.value) {
      case 'workers':
        return [
          col('node', '节点', 160),
          col('pid', 'PID', 88),
          col('connection', '连接'),
          { ...col('queues', '队列', 154), formatter: (row) => row.queues.join(', ') },
          col('concurrency', '并发上限'),
          col('goroutines', '协程'),
          { ...col('heap_bytes', '堆内存'), formatter: (row) => fileSize(row.heap_bytes) },
          date('started_at', '启动时间'),
          date('updated_at', '最近心跳'),
          { ...col('online', '状态'), useSlot: true },
          col('version', '应用版本', 110),
          {
            ...col('last_scale', '节点最近伸缩', 210),
            formatter: (r) => scales.value[r.node] || '—'
          }
        ]
      case 'metrics':
        return [
          date('minute', '时间'),
          col('queue', '队列'),
          {
            ...col('job', '任务名', 192),
            useSlot: true,
            slotName: 'taskName',
            showOverflowTooltip: false
          },
          col('connection', '连接'),
          col('succeeded', '成功', 98),
          col('failed', '永久失败', 104),
          col('retrying', '重试', 84),
          col('released', '释放', 84),
          col('skipped', '已跳过', 84),
          { ...col('average_ms', '平均耗时 (ms)', 138), formatter: average },
          col('max_ms', '最大耗时 (ms)', 138)
        ]
      case 'failures':
        return [
          col('job_id', '任务 ID', 190),
          {
            ...col('name', '任务名', 205),
            useSlot: true,
            slotName: 'taskName',
            showOverflowTooltip: false
          },
          col('connection', '连接'),
          col('queue', '队列'),
          { ...col('reason', '错误信息', 165), formatter: (r) => (r.reason ? t(r.reason) : '—') },
          date('failed_at', '失败时间'),
          {
            prop: 'action',
            label: t('操作'),
            width: 140,
            useSlot: true,
            fixed: 'right',
            visible: hasAuth('admin.queues.retry') || hasAuth('admin.queues.destroy')
          }
        ]
      case 'slow-jobs':
        return [
          col('job_id', '任务 ID', 190),
          {
            ...col('name', '任务名', 205),
            useSlot: true,
            slotName: 'taskName',
            showOverflowTooltip: false
          },
          col('connection', '连接'),
          col('queue', '队列'),
          col('attempt', '尝试次数'),
          col('duration_ms', '耗时 (ms)', 124),
          date('finished_at', '完成时间')
        ]
      case 'batches':
        return [
          col('id', '批次 ID', 165),
          col('name', '名称', 160),
          col('total_jobs', '任务总数'),
          col('pending_jobs', '等待任务'),
          col('failed_jobs', '失败任务'),
          date('created_at', '创建时间'),
          date('finished_at', '完成时间'),
          date('cancelled_at', '取消时间')
        ]
      default:
        return [
          { ...col('group', '分组', 108), useSlot: true },
          { ...col('name', '队列', 176), useSlot: true, showOverflowTooltip: false },
          { ...col('state', '状态', 108), useSlot: true },
          col('workers', '进程数', 80),
          col('capacity', '并发上限'),
          depth('pending', '等待'),
          depth('delayed', '延迟'),
          depth('reserved', '已领取'),
          { ...col('oldest_at', '队首年龄 (秒)', 122), formatter: age },
          { ...col('succeeded', '近 5 分钟成功', 128), useSlot: true },
          { ...col('failed', '近 5 分钟永久失败', 150), useSlot: true },
          { ...col('trend', '近 5 分钟趋势', 126), useSlot: true },
          {
            ...col('average_ms', '平均耗时 (ms)', 130),
            formatter: (r: Queue) => (r.attempts ? (r.total_ms / r.attempts).toFixed(1) : '—')
          }
        ]
    }
  })
</script>
<style scoped>
  .group-card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 12px 16px;
    text-align: left;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-light);
    border-radius: 10px;
    cursor: pointer;
    color: var(--el-text-color-primary);
    transition:
      border-color 0.2s,
      background 0.2s;
  }
  .group-card:disabled {
    cursor: default;
  }
  .group-card:enabled:hover,
  .group-card.selected {
    border-color: var(--el-color-primary);
  }
  .group-card.selected {
    background: var(--el-color-primary-light-9);
  }
  .trend {
    display: flex;
    align-items: flex-end;
    height: 28px;
    gap: 4px;
  }
  .trend i {
    width: 10px;
    background: var(--el-color-primary);
    border-radius: 2px;
  }
  .queue-filters {
    display: flex;
    align-items: center;
    overflow-x: auto;
    scrollbar-width: thin;
    white-space: nowrap;
    gap: 10px;
    margin-top: 12px;
  }
  .queue-filters .el-select {
    width: 176px;
    min-width: 126px;
  }
  .queue-filters .el-input {
    width: 230px;
    min-width: 170px;
  }
  .queue-view :deep(.art-table-card .el-card__body) {
    display: flex;
    flex-direction: column;
  }
  .queue-table {
    flex: 1;
    min-height: 0;
  }
  .queue-link {
    max-width: 100%;
  }
  .queue-link :deep(> span) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @media (max-width: 1159px), (max-height: 880px) {
    .queue-view {
      height: auto;
    }
    .queue-view :deep(.art-table-card .el-card__body) {
      height: auto;
    }
    .queue-table {
      flex: none;
      height: min(65vh, 600px);
      min-height: 350px;
    }
  }
</style>
