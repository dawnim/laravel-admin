<template>
  <div class="art-card h-105 p-5 mb-5 max-sm:mb-4">
    <div class="art-card-header items-center gap-2 !pr-0">
      <div class="title">
        <h4>{{ t(metric === 'logins' ? '近期登录统计' : '近期操作统计') }}</h4>
      </div>
      <ElRadioGroup v-model="metric" size="small">
        <ElRadioButton value="logins" :label="t('登录')" />
        <ElRadioButton value="operations" :label="t('操作')" />
      </ElRadioGroup>
    </div>
    <LineChart
      height="calc(100% - 40px)"
      :data="data.map((point) => point[metric])"
      :x-axis-data="data.map((point) => point.date)"
      :showAreaColor="true"
      :showAxisLine="false"
    />
  </div>
</template>

<script setup lang="ts">
  import type { DataPoint, Metric } from '@/api/dashboard'
  import { $t as t } from '@/locales'
  defineProps<{ data: DataPoint[] }>()
  const metric = defineModel<Metric>({ required: true })
</script>
