<template>
  <ElDatePicker
    v-model="range"
    :type="datetime ? 'datetimerange' : 'daterange'"
    class="!w-full !min-w-0"
    :single-panel="compact"
    :start-placeholder="t(datetime ? '开始时间' : '开始日期')"
    :end-placeholder="t(datetime ? '结束时间' : '结束日期')"
    :range-separator="t('至')"
    :shortcuts="compact || datetime ? [] : shortcuts"
    @change="emit('change')"
  />
</template>
<script setup lang="ts">
  import { useMediaQuery } from '@vueuse/core'
  import { $t as t } from '@/locales'
  defineProps<{ datetime?: boolean }>()
  const compact = useMediaQuery('(max-width: 820px)')
  const range = defineModel<[Date, Date] | null>()
  const emit = defineEmits<{ change: [] }>()
  function day(offset: number) {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
  }
  const shortcuts = computed(() => [
    { text: t('今天'), value: () => [day(0), day(0)] },
    { text: t('昨天'), value: () => [day(-1), day(-1)] },
    { text: t('最近 7 天'), value: () => [day(-6), day(0)] },
    { text: t('最近 30 天'), value: () => [day(-29), day(0)] }
  ])
</script>
