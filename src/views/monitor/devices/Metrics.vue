<template>
  <div
    class="art-card grid grid-cols-2 items-center gap-4 p-4 tabular-nums sm:flex sm:flex-wrap sm:p-5"
  >
    <div class="flex-c gap-3">
      <span class="flex-cc size-10 rounded-xl bg-theme/10 text-theme text-xl max-sm:hidden"
        ><SvgIcon icon="ri:device-line"
      /></span>
      <div>
        <h4 class="font-medium">{{ t('设备概览') }}</h4>
        <small class="text-g-500">{{ summary.today }}</small>
      </div>
    </div>
    <div class="contents gap-3 flex-auto sm:grid sm:grid-cols-5">
      <div v-for="(label, key) in labels" :key="key" class="sm:text-center">
        <span class="text-sm text-g-600">{{ t(label) }}</span>
        <div class="font-semibold text-xl mt-0.5" :class="{ 'text-theme': key === 'active' }">{{
          summary[key].toLocaleString()
        }}</div>
      </div>
    </div>
    <SvgIcon v-if="link" class="text-xl text-g-500 max-sm:hidden" icon="ri:arrow-right-s-line" />
  </div>
</template>

<script setup lang="ts">
  import { $t as t } from '@/locales'
  import type { Summary } from './types'

  defineProps<{ summary: Summary; link?: boolean }>()
  const labels = {
    total: '累计激活',
    activated: '今日激活',
    active: '今日活跃',
    weekly: '近 7 天活跃',
    monthly: '近 30 天活跃'
  }
</script>
