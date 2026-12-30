<template>
  <ElRow :gutter="20" class="flex">
    <ElCol v-for="card in cards" :key="card.key" :sm="12" :md="6" :lg="6">
      <div class="art-card relative flex flex-col justify-center h-35 px-5 mb-5 max-sm:mb-4">
        <span class="text-g-700 text-sm">{{ t(card.label) }}</span>
        <CountTo
          v-if="summary"
          class="text-[26px] font-medium mt-2"
          :target="summary[card.key]"
          :duration="1300"
        />
        <ElSkeleton v-else animated class="flex-c h-10 mt-2">
          <template #template><ElSkeletonItem variant="h1" class="!w-16" /></template>
        </ElSkeleton>
        <div class="flex-c mt-1">
          <span class="text-xs text-g-600">{{ t(card.hint) }}</span>
        </div>
        <div
          class="absolute top-0 bottom-0 right-5 m-auto size-12.5 rounded-xl flex-cc bg-theme/10"
        >
          <SvgIcon :icon="card.icon" class="text-xl text-theme" />
        </div>
      </div>
    </ElCol>
  </ElRow>
</template>
<script setup lang="ts">
  import type { Summary } from '@/api/dashboard'
  import { $t as t } from '@/locales'

  defineProps<{ summary?: Summary }>()
  const cards = [
    { key: 'users', label: '管理员统计', icon: 'ri:group-line', hint: '当前可见' },
    { key: 'attachments', label: '附件统计', icon: 'ri:attachment-line', hint: '文件总数' },
    { key: 'logins', label: '登录统计', icon: 'ri:fire-line', hint: '近 10 天' },
    { key: 'operations', label: '操作统计', icon: 'ri:pie-chart-line', hint: '近 10 天' }
  ] as const
</script>
