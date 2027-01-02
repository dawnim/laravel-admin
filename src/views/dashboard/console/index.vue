<!-- 工作台页面 -->
<template>
  <div class="min-h-72" :aria-busy="loading">
    <template v-if="summary || loading">
      <CardList :summary="summary" />

      <RouterLink
        v-if="devices?.total && hasAuth('admin.devices.index')"
        class="block mb-5 max-sm:mb-4"
        to="/monitor/devices"
      >
        <DeviceMetrics :summary="devices" link />
      </RouterLink>
      <ElRow v-if="summary" :gutter="20">
        <ElCol :sm="24" :md="12" :lg="10">
          <ActiveUser :data="summary.yearly" :metric="metric" />
        </ElCol>
        <ElCol :sm="24" :md="12" :lg="14">
          <SalesOverview :data="summary.trend" v-model="metric" />
        </ElCol>
      </ElRow>
      <ElSkeleton v-else animated>
        <template #template>
          <ElRow :gutter="20">
            <ElCol v-for="span in [10, 14]" :key="span" :md="12" :lg="span">
              <div class="art-card h-105 p-5 mb-5 max-sm:mb-4 flex flex-col gap-8">
                <ElSkeletonItem variant="h3" class="!w-30" />
                <div class="flex items-end justify-around flex-1">
                  <ElSkeletonItem
                    v-for="(height, i) in [42, 68, 53, 80, 62, 75, 50, 72, 58, 85]"
                    :key="i"
                    class="!w-[5%]"
                    :style="{ height: height + '%' }"
                  />
                </div>
              </div>
            </ElCol>
          </ElRow>
        </template>
      </ElSkeleton>
      <AboutProject />
      <RecentLogins :rows="summary?.recent" />
    </template>
    <ElEmpty v-else :description="t('加载失败')">
      <ElButton type="primary" @click="load">{{ t('重试') }}</ElButton>
    </ElEmpty>
  </div>
</template>

<script setup lang="ts">
  import DeviceMetrics from '@/views/monitor/devices/Metrics.vue'
  import type { Summary as DeviceSummary } from '@/views/monitor/devices/types'
  import { useAuth } from '@/hooks/core/useAuth'
  import { request } from '@/utils/http'
  import CardList from './modules/card-list.vue'
  import ActiveUser from './modules/active-user.vue'
  import SalesOverview from './modules/sales-overview.vue'
  import AboutProject from './modules/about-project.vue'
  import RecentLogins from './modules/recent-logins.vue'
  import { useCommon } from '@/hooks/core/useCommon'
  import { dashboard, type Summary, type Metric } from '@/api/dashboard'
  import { $t as t } from '@/locales'

  defineOptions({ name: 'Console' })
  const { scrollToTop } = useCommon()
  scrollToTop()

  const { hasAuth } = useAuth()
  const devices = shallowRef<DeviceSummary>()
  const metric = ref<Metric>('logins')
  const summary = shallowRef<Summary>()
  const loading = ref(true)
  async function load() {
    loading.value = true
    try {
      summary.value = await dashboard()
      if (hasAuth('admin.devices.index')) {
        devices.value = await request<DeviceSummary>('/devices/overview', {
          params: { summary: 1 }
        })
      }
    } finally {
      loading.value = false
    }
  }
  onMounted(load)
  onActivated(() => {
    if (!loading.value) return load()
  })
</script>
