<template>
  <div class="flex flex-col gap-4 pb-4" :aria-busy="!snapshot && loading">
    <ElAlert
      v-if="stale"
      :title="snapshot ? t('更新失败，当前显示上次数据') : t('采集失败')"
      type="warning"
      :closable="false"
    />
    <ElAlert
      v-if="snapshot?.offline"
      :title="t('所选节点已离线，已切换到当前节点')"
      type="warning"
    />
    <ElCard shadow="never">
      <template #header>
        <div class="flex-cb flex-wrap gap-3">
          <div class="flex-c gap-3 min-w-0">
            <span class="text-lg font-medium shrink-0">{{ t('服务监控') }}</span>
            <ElSelect
              v-model="node"
              :aria-label="t('节点')"
              :disabled="!snapshot"
              class="min-w-0"
              style="width: 200px"
              @change="load"
            >
              <ElOption v-for="name in snapshot?.nodes" :key="name" :value="name" :label="name" />
            </ElSelect>
          </div>
          <div class="flex-c flex-wrap gap-3 text-sm text-g-600">
            <span>{{ t('最近更新') }} · {{ dateLabel(snapshot?.updated_at) }}</span>
            <ElSwitch v-model="auto" :active-text="t('自动刷新')" @change="auto && load()" />
            <IconButton icon="ri:refresh-line" :title="t('刷新')" @click="load" />
          </div>
        </div>
      </template>
      <ElSkeleton v-if="!snapshot && loading" animated>
        <template #template>
          <ElSkeletonItem class="max-w-140 my-1 mb-5" />
          <ElRow :gutter="16" class="gauge-grid">
            <ElCol v-for="i in 4" :key="i" :xs="24" :sm="12" :lg="6">
              <div class="art-card-sm server-gauge">
                <div class="gauge-description flex-1">
                  <ElSkeletonItem class="max-w-14" />
                  <ElSkeletonItem variant="text" />
                </div>
                <ElSkeletonItem variant="circle" class="!size-24 shrink-0" />
              </div>
            </ElCol>
          </ElRow>
        </template>
      </ElSkeleton>
      <div v-if="snapshot" class="host-summary mb-4">{{ hostSummary }}</div>
      <ElRow v-if="snapshot" :gutter="16" class="gauge-grid">
        <ElCol v-for="item in gauges" :key="item.title" :xs="24" :sm="12" :lg="6">
          <div class="art-card-sm server-gauge">
            <div class="gauge-description">
              <span>{{ item.title }}</span
              ><strong>{{ item.description }}</strong>
              <small :title="item.detail">{{ item.detail }}</small>
            </div>
            <ElProgress
              type="circle"
              :width="width < 1360 ? 92 : 110"
              :stroke-width="9"
              :percentage="Math.min(100, item.value ?? 0)"
              :color="progressColors"
            >
              <span class="gauge-percentage">{{
                item.value == null ? '—' : item.value.toFixed(0) + '%'
              }}</span>
            </ElProgress>
          </div>
        </ElCol>
      </ElRow>
    </ElCard>
    <ElCard v-if="snapshot || loading" shadow="never">
      <template #header
        ><span class="text-lg font-medium">{{ t('当前应用运行状态') }}</span></template
      >
      <ElSkeleton v-if="!snapshot" animated :rows="5" />
      <div v-else class="application-status">
        <ElDescriptions :column="width < 680 ? 1 : width < 1360 ? 2 : 3" border class="app-metrics">
          <ElDescriptionsItem v-for="item in application" :key="item.label" :label="item.label">{{
            item.value ?? '—'
          }}</ElDescriptionsItem>
        </ElDescriptions>
        <div class="app-memory">
          <div class="pb-3.5 text-base font-medium">{{ t('堆内存使用率') }}</div>
          <ElProgress
            type="dashboard"
            :percentage="
              snapshot.heap_sys ? Math.round((snapshot.heap / snapshot.heap_sys) * 100) : 0
            "
            :color="progressColors"
          />
          <div class="text-sm text-g-600"
            >{{ fileSize(snapshot.heap) }} / {{ fileSize(snapshot.heap_sys) }}</div
          >
        </div>
      </div>
    </ElCard>
    <template v-if="snapshot">
      <div class="grid gap-4 grid-cols-1 xl:grid-cols-2">
        <ElCard v-for="group in groups" :key="group.title" shadow="never">
          <template #header
            ><span class="text-lg font-medium">{{ group.title }}</span></template
          >
          <ElDescriptions :column="width < 680 ? 1 : 2" border class="app-metrics">
            <ElDescriptionsItem v-for="item in group.items" :key="item.label" :label="item.label">{{
              item.value
            }}</ElDescriptionsItem>
          </ElDescriptions>
        </ElCard>
      </div>
      <ElCard shadow="never">
        <template #header>
          <div class="flex-cb gap-3">
            <span class="text-lg font-medium">{{ t('实时节点') }}</span>
            <ElButton
              v-if="hasAuth('admin.queues.index')"
              link
              type="primary"
              @click="router.push('/monitor/queues')"
              >{{ t('队列监控') }}<SvgIcon icon="ri:arrow-right-s-line"
            /></ElButton>
          </div>
        </template>
        <DataTable
          :data="snapshot.gateways || []"
          :columns="columns"
          height="auto"
          :show-table-header="false"
          :empty-text="snapshot.redis === false ? t('采集失败') : t('暂无在线节点')"
        >
          <template #ready="{ row }"
            ><ElTag :type="row.ready ? 'success' : 'danger'">{{
              row.ready ? t('在线') : t('失联')
            }}</ElTag></template
          >
        </DataTable>
      </ElCard>
    </template>
  </div>
</template>
<script setup lang="ts">
  import { useAuth } from '@/hooks/core/useAuth'
  import { useIntervalFn, useWindowSize } from '@vueuse/core'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { fileSize } from '@/api/attachments'
  import type { ColumnOption } from '@/types'
  import { $t as t } from '@/locales'
  const { hasAuth } = useAuth()
  const router = useRouter()
  interface Snapshot {
    nodes: string[]
    offline?: boolean
    hostname?: string
    platform?: string
    name: string
    environment: string
    release: string
    uptime?: number
    processes?: number
    started_at?: number
    process_cpu?: number
    rss?: number
    threads?: number
    cpu_model?: string
    disk_type?: string
    heap_sys: number
    runtime_bytes: number
    gc_pause_ms: number
    wait_ms: number
    max_open: number
    max_idle_closed: number
    max_lifetime_closed: number
    load?: number[]
    node: string
    os: string
    arch: string
    pid: number
    version: string
    framework: string
    cpu?: number
    cores: number
    memory?: number
    memory_used: number
    memory_total: number
    disk?: number
    disk_used: number
    disk_total: number
    heap: number
    goroutines: number
    gc: number
    redis: boolean
    dialect: string
    open: number
    in_use: number
    idle: number
    wait: number
    updated_at: number
    gateways: Record<string, unknown>[]
  }

  const { width } = useWindowSize()
  const snapshot = shallowRef<Snapshot>(),
    loading = ref(false),
    stale = ref(false)
  const node = ref(''),
    auto = ref(true)
  const duration = (seconds?: number) =>
    seconds == null ? '—' : (seconds / 3600).toFixed(2) + ' h'
  const hostSummary = computed(() => {
    const v = snapshot.value
    if (!v) return ''
    return [
      t('主机名') + ' ' + (v.hostname || v.node),
      t('系统平台') + ' ' + (v.platform || v.os),
      t('运行时长') + ' ' + duration(v.uptime),
      t('进程数') + ' ' + (v.processes ?? '—')
    ].join('　·　')
  })
  const progressColors = [
    { color: 'var(--el-color-success)', percentage: 70 },
    { color: 'var(--el-color-warning)', percentage: 90 },
    { color: 'var(--el-color-danger)', percentage: 100 }
  ]
  const gauges = computed(() => {
    const v = snapshot.value
    if (!v) return []
    const load = v.load ? (v.load[0] / v.cores) * 100 : undefined
    const capacity = (used: number, total: number) =>
      total ? fileSize(used) + ' / ' + fileSize(total) : '—'
    return [
      {
        title: t('负载'),
        value: load,
        description:
          load == null ? '—' : t(load < 70 ? '运行流畅' : load < 100 ? '较忙' : '负载较高'),
        detail: v.load?.map((n) => n.toFixed(1)).join(' / ') || '—'
      },
      {
        title: 'CPU',
        value: v.cpu,
        description: v.cores + ' ' + t('核心'),
        detail: v.cpu_model || v.arch
      },
      {
        title: t('内存'),
        value: v.memory,
        description: capacity(v.memory_used, v.memory_total),
        detail: v.memory_total ? t('可用') + ' ' + fileSize(v.memory_total - v.memory_used) : '—'
      },
      {
        title: t('磁盘'),
        value: v.disk,
        description: capacity(v.disk_used, v.disk_total),
        detail: v.disk_type || '—'
      }
    ]
  })
  const application = computed(() => {
    const v = snapshot.value
    if (!v) return []
    return [
      { label: t('进程') + ' PID', value: v.pid },
      {
        label: t('进程') + ' CPU',
        value: v.process_cpu == null ? '—' : v.process_cpu.toFixed(2) + '%'
      },
      { label: t('线程数'), value: v.threads },
      { label: t('常驻内存'), value: v.rss == null ? '—' : fileSize(v.rss) },
      { label: t('运行时长'), value: v.started_at ? duration(v.updated_at - v.started_at) : '—' },
      { label: t('协程数'), value: v.goroutines },
      { label: t('运行时内存'), value: fileSize(v.runtime_bytes) },
      { label: t('GC 次数'), value: v.gc },
      { label: t('累计 GC 停顿'), value: v.gc_pause_ms + ' ms' }
    ]
  })
  const groups = computed(() => {
    const v = snapshot.value
    if (!v) return []
    return [
      {
        title: t('Go 及运行环境'),
        items: [
          { label: t('应用名称'), value: v.name },
          { label: t('应用版本'), value: v.release },
          { label: t('运行环境'), value: v.environment },
          { label: t('架构'), value: v.os + ' / ' + v.arch },
          { label: 'Go', value: v.version },
          { label: 'Laravel Go', value: v.framework },
          { label: t('数据库驱动'), value: v.dialect },
          {
            label: 'Redis',
            value: v.redis == null ? t('未启用') : v.redis ? t('在线') : t('未连接')
          }
        ]
      },
      {
        title: t('数据库连接'),
        items: [
          { label: t('打开连接'), value: v.open },
          { label: t('最大连接'), value: v.max_open || t('不限') },
          { label: t('使用中'), value: v.in_use },
          { label: t('空闲'), value: v.idle },
          { label: t('累计等待次数'), value: v.wait },
          { label: t('累计等待时间'), value: v.wait_ms + ' ms' },
          { label: t('空闲关闭'), value: v.max_idle_closed },
          { label: t('到期关闭'), value: v.max_lifetime_closed }
        ]
      }
    ]
  })
  const columns = computed<ColumnOption[]>(() => [
    { prop: 'node', label: t('节点'), minWidth: 175, showOverflowTooltip: true },
    { prop: 'pid', label: 'PID', minWidth: 90 },
    { prop: 'ready', label: t('状态'), useSlot: true, minWidth: 90 },
    { prop: 'scaling', label: t('模式'), formatter: (r) => (r.scaling ? t('集群') : t('单机')) },
    { prop: 'handshakes', label: t('累计握手'), minWidth: 105 },
    { prop: 'connections', label: t('连接数'), minWidth: 90 },
    { prop: 'subscriptions', label: t('订阅数'), minWidth: 90 },
    { prop: 'messages_sent', label: t('已发送'), minWidth: 90 },
    {
      prop: 'bytes_sent',
      label: t('流量'),
      formatter: (r) => fileSize(r.bytes_sent),
      minWidth: 105
    },
    { prop: 'slow_connections', label: t('慢连接'), minWidth: 90 },
    { prop: 'publish_failures', label: t('发布失败'), minWidth: 100 },
    {
      prop: 'updated_at',
      label: t('最近心跳'),
      formatter: (r) => dateLabel(r.updated_at),
      minWidth: 185
    }
  ])

  let pending: AbortController | undefined
  async function load() {
    pending?.abort()
    pending = new AbortController()
    const { signal } = pending
    loading.value = true
    try {
      const data = await request<Snapshot>('/service', {
        params: { node: node.value || undefined },
        signal
      })
      if (signal.aborted) return
      snapshot.value = data
      node.value = data.node
      stale.value = false
    } catch {
      if (signal.aborted) return
      stale.value = true
      node.value = snapshot.value?.node || ''
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }
  const { pause, resume } = useIntervalFn(() => {
    if (auto.value && !loading.value && !document.hidden) load()
  }, 3000)
  onMounted(load)
  onActivated(() => {
    resume()
    if (auto.value && !loading.value) load()
  })
  onDeactivated(pause)
</script>
<style scoped>
  .host-summary {
    font-size: 14px;
    line-height: 1.8;
    overflow-wrap: anywhere;
  }
  .application-status {
    display: flex;
    align-items: center;
    gap: 24px;
  }
  .app-metrics {
    flex: 1;
    min-width: 0;
  }
  .app-metrics :deep(.el-descriptions__cell) {
    padding: 12px 14px;
    overflow-wrap: anywhere;
  }
  .app-memory {
    width: 190px;
    flex-shrink: 0;
    padding: 16px;
    text-align: center;
  }
  .gauge-grid {
    row-gap: 16px;
  }
  @media (max-width: 980px) {
    .application-status {
      flex-direction: column;
    }
    .app-metrics {
      width: 100%;
    }
  }

  .server-gauge {
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;
    background: var(--el-fill-color-blank);
    position: relative;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    min-height: 178px;
    padding: 16px 16px 48px;
  }
  .gauge-description {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    padding-top: 12px;
  }
  .gauge-description > span {
    color: var(--el-text-color-secondary);
  }
  .gauge-description strong {
    position: absolute;
    right: 16px;
    bottom: 16px;
    left: 16px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: clamp(13px, 1.1vw, 16px);
  }
  .gauge-description small {
    color: var(--el-text-color-secondary);
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  .gauge-percentage {
    font-size: clamp(18px, 1.6vw, 24px);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .server-gauge :deep(.el-progress) {
    flex-shrink: 0;
  }
</style>
