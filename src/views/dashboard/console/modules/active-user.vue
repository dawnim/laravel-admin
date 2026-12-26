<template>
  <div class="art-card h-105 p-4 box-border mb-5 max-sm:mb-4">
    <div class="art-card-header">
      <div class="title">
        <h4>{{ t(metric === 'logins' ? '月度登录汇总' : '月度操作汇总') }}</h4>
      </div>
    </div>
    <BarChart
      class="box-border p-2"
      barWidth="50%"
      height="calc(100% - 40px)"
      :showAxisLine="false"
      :data="data.map((point) => point[metric])"
      :x-axis-data="data.map((point) => point.date)"
    />
  </div>
</template>

<script setup lang="ts">
  import type { DataPoint, Metric } from '@/api/dashboard'
  import { $t as t } from '@/locales'
  defineProps<{ data: DataPoint[]; metric: Metric }>()
</script>
