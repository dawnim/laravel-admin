<template>
  <div :class="records ? 'art-full-height' : 'space-y-3'">
    <div
      class="art-card-sm grid grid-cols-2 gap-2 p-4 shrink-0 md:flex md:items-center md:justify-between md:flex-wrap"
      :class="{ 'mb-3': records }"
    >
      <ElSelect
        v-if="compact"
        v-model="section"
        :class="{ 'col-span-2': records }"
        :aria-label="t('设备管理')"
      >
        <ElOption v-for="item in tabs" :key="item.id" :value="item.id" :label="t(item.title)" />
      </ElSelect>
      <ElRadioGroup v-else v-model="section">
        <ElRadioButton v-for="item in tabs" :key="item.id" :value="item.id">{{
          t(item.title)
        }}</ElRadioButton>
      </ElRadioGroup>
      <div class="contents gap-2 md:flex md:items-center md:flex-wrap">
        <ElSelect
          v-model="platform"
          clearable
          class="md:!w-32"
          :aria-label="t('平台')"
          :placeholder="t('全部平台')"
        >
          <ElOption v-for="(name, key) in platforms" :key="key" :value="key" :label="t(name)" />
        </ElSelect>
        <ElSelect
          v-model="channel"
          filterable
          allow-create
          default-first-option
          clearable
          class="md:!w-34"
          :aria-label="t('分发渠道')"
          :placeholder="t('全部渠道')"
        >
          <ElOption v-for="name in channels" :key="name" :value="name" />
        </ElSelect>
        <div v-if="!records" class="flex-c gap-1 min-w-0">
          <ElSelect v-model="days" class="min-w-0 md:!w-32" :aria-label="t('统计周期')">
            <ElOption
              v-for="n in [7, 14, 30, 90]"
              :key="n"
              :value="n"
              :label="t('近 {days} 天', { days: n })"
            />
          </ElSelect>
          <IconButton icon="ri:refresh-line" :title="t('刷新')" @click="refresh++" />
        </div>
      </div>
    </div>

    <Records
      v-if="records && summary"
      :key="section"
      :access="summary.access"
      :platform="platform"
      :channel="channel"
      :errors="section === 'errors'"
      :user="section === 'list' ? user : ''"
    />
    <ElEmpty v-else-if="failed" :description="t('加载失败')">
      <ElButton type="primary" @click="refresh++">{{ t('重试') }}</ElButton>
    </ElEmpty>
    <ElCard v-else-if="section === 'retention'" shadow="never">
      <h4 class="font-medium">{{ t('留存分析') }}</h4>
      <p class="text-sm text-g-600 mt-1 mb-4">{{
        t('按首次激活日分组，展示第 N 天再次活跃的设备占比。未到观察日显示横线。')
      }}</p>
      <ElTable v-loading="loading" :data="retention" max-height="65vh" row-key="date">
        <ElTableColumn prop="date" :label="t('激活日期')" min-width="120" />
        <ElTableColumn prop="total" :label="t('新增设备')" min-width="100" align="right" />
        <ElTableColumn
          v-for="(label, key) in periods"
          :key="key"
          :label="t(label)"
          min-width="115"
          align="center"
        >
          <template #default="{ row }">
            <span v-if="!row.total || row[key] === null" class="text-g-500">—</span>
            <span
              v-else
              class="rate"
              :title="row[key] + ' / ' + row.total"
              :style="{
                backgroundColor:
                  'color-mix(in srgb, var(--el-color-primary) ' +
                  (row[key] / row.total) * 24 +
                  '%, transparent)'
              }"
            >
              {{ percent.format(row[key] / row.total) }}
            </span>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>
    <template v-else-if="summary">
      <Metrics :summary="summary" />
      <div class="grid gap-3 xl:grid-cols-3" :aria-busy="loading">
        <ElCard shadow="never" class="min-w-0 xl:col-span-2">
          <h4 class="font-medium">{{ t('激活与活跃趋势') }}</h4>
          <p class="text-xs text-g-500 mt-1 mb-3">{{
            t('按客户端标识去重，首次成功上报计为激活，清除数据后可能重新计数。')
          }}</p>
          <LineChart
            v-if="summary.trend.length"
            height="275px"
            :data="trend"
            :x-axis-data="summary.trend.map((row) => row.date.slice(5))"
            :smooth="false"
            :show-legend="true"
            :show-area-color="true"
            :show-axis-line="false"
          />
          <ElEmpty v-else :image-size="100" />
        </ElCard>
        <ElCard shadow="never" class="min-w-0">
          <div class="flex-cb gap-2 flex-wrap">
            <h4 class="font-medium">{{ t('活跃设备分布') }}</h4>
            <ElSelect v-model="group" class="!w-32" size="small" :aria-label="t('分布维度')">
              <ElOption
                v-for="(label, key) in breakdowns"
                :key="key"
                :label="t(label)"
                :value="key"
              />
            </ElSelect>
          </div>
          <ElScrollbar v-if="summary[group].length" max-height="283px" class="mt-4">
            <div v-for="row in summary[group]" :key="row.name" class="mb-4 mr-2">
              <div class="flex-cb text-sm gap-2 mb-1">
                <span class="truncate" :title="row.name">{{
                  group === 'platforms' && platforms[row.name]
                    ? t(platforms[row.name])
                    : row.name || t('未知')
                }}</span>
                <b class="tabular-nums">{{ row.total.toLocaleString() }}</b>
              </div>
              <ElProgress
                :percentage="(row.total / summary[group][0].total) * 100"
                :show-text="false"
              />
            </div>
          </ElScrollbar>
          <ElEmpty v-else :image-size="100" />
        </ElCard>
      </div>
      <ElCard v-if="summary.coverage.length" shadow="never">
        <h4 class="font-medium">{{ t('版本覆盖率') }}</h4>
        <p class="text-xs text-g-500 mt-1 mb-4">{{
          t('统计近 30 天活跃设备，资源更新仅统计兼容的应用版本。')
        }}</p>
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div v-for="row in summary.coverage" :key="row.platform + row.resource">
            <div class="flex-cb gap-1 mb-2 text-sm">
              <span
                >{{ platforms[row.platform] }} · {{ t(row.resource ? '资源版本' : '应用版本') }} v{{
                  row.version
                }}</span
              >
              <span class="text-g-600">{{ row.updated }} / {{ row.total }}</span>
            </div>
            <ElProgress
              :percentage="row.total ? (row.updated / row.total) * 100 : 0"
              :format="() => (row.total ? percent.format(row.updated / row.total) : '—')"
            />
          </div>
        </div>
      </ElCard>
    </template>
    <ElSkeleton v-else animated :rows="8" class="art-card p-5" />
  </div>
</template>

<script setup lang="ts">
  import { $t as t } from '@/locales'
  import { request } from '@/utils/http'
  import { platforms, breakdowns, type Overview, type Retention } from './types'
  import Metrics from './Metrics.vue'
  import Records from './Records.vue'

  const route = useRoute()
  const router = useRouter()
  const section = ref('overview')
  const records = computed(() => section.value === 'list' || section.value === 'errors')
  const compact = useMediaQuery('(width < 48rem)')
  const user = ref('')
  const summary = shallowRef<Overview>()
  const retention = shallowRef<Retention[]>([])
  const tabs = computed(() => [
    { id: 'overview', title: '设备概览' },
    ...(summary.value?.access.detail ? [{ id: 'list', title: '设备列表' }] : []),
    { id: 'retention', title: '留存分析' },
    ...(summary.value?.access.errors ? [{ id: 'errors', title: '客户端异常' }] : [])
  ])
  const trend = computed(() => [
    { name: t('新增设备'), data: summary.value!.trend.map((row) => row.activated) },
    { name: t('活跃设备'), data: summary.value!.trend.map((row) => row.active) }
  ])
  const periods = { day1: '次日留存', day3: '3 日留存', day7: '7 日留存', day30: '30 日留存' }
  const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
  const group = ref<keyof typeof breakdowns>('platforms')
  const days = ref(30),
    platform = ref(''),
    channel = ref('')
  const channels = ref<string[]>([])
  const loading = ref(false),
    failed = ref(false),
    refresh = ref(0)

  watch(
    [section, platform, channel, days, refresh],
    async (_, __, cleanup) => {
      if (records.value) return
      const controller = new AbortController()
      cleanup(() => controller.abort())
      const options = {
        params: { platform: platform.value, channel: channel.value, days: days.value },
        signal: controller.signal
      }
      loading.value = true
      failed.value = false
      try {
        if (section.value === 'retention') {
          retention.value = (
            await request<{ items: Retention[] }>('/devices/retention', options)
          ).items
        } else {
          summary.value = await request<Overview>('/devices/overview', options)
          if (!channel.value && !platform.value)
            channels.value = summary.value.channels.map((row) => row.name).filter(Boolean)
        }
      } catch {
        if (!controller.signal.aborted) failed.value = true
      } finally {
        if (!controller.signal.aborted) loading.value = false
      }
    },
    { immediate: true }
  )

  watch(section, (value) => {
    if (value !== 'list' && route.query.unique_id)
      router.replace({ query: { ...route.query, unique_id: undefined } })
  })
  watch(
    [() => route.path, () => route.query.unique_id, () => summary.value?.access.detail],
    ([path, id, detail], [from]) => {
      if (path !== '/monitor/devices' || !detail) return
      user.value = String(id || '')
      if (!id) return
      if (path !== from) platform.value = channel.value = ''
      section.value = 'list'
    }
  )
</script>

<style scoped>
  .rate {
    display: block;
    border-radius: 6px;
    padding: 5px;
    font-variant-numeric: tabular-nums;
  }
</style>
