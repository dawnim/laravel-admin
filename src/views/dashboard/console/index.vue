<!-- 工作台页面 -->
<template>
  <div v-loading="!summary" class="min-h-72">
    <template v-if="summary">
      <CardList :summary="summary" />

      <ElRow :gutter="20">
        <ElCol :sm="24" :md="12" :lg="10">
          <ActiveUser :data="summary.yearly" :metric="metric" />
        </ElCol>
        <ElCol :sm="24" :md="12" :lg="14">
          <SalesOverview :data="summary.trend" v-model="metric" />
        </ElCol>
      </ElRow>
      <AboutProject />
      <RecentLogins :rows="summary.recent" />
    </template>
  </div>
</template>

<script setup lang="ts">
  import CardList from './modules/card-list.vue'
  import ActiveUser from './modules/active-user.vue'
  import SalesOverview from './modules/sales-overview.vue'
  import AboutProject from './modules/about-project.vue'
  import RecentLogins from './modules/recent-logins.vue'
  import { useCommon } from '@/hooks/core/useCommon'
  import { dashboard, type Summary, type Metric } from '@/api/dashboard'

  defineOptions({ name: 'Console' })
  const { scrollToTop } = useCommon()
  scrollToTop()

  const metric = ref<Metric>('logins')
  const summary = shallowRef<Summary>()
  async function load() {
    summary.value = await dashboard()
  }
  onMounted(load)
  onActivated(() => {
    if (summary.value) return load()
  })
</script>
