<template>
  <span v-if="!value">—</span>
  <span v-else-if="['本机', '内网', '保留地址'].includes(value)">{{ t(value) }}</span>
  <ElTooltip v-else :content="value" placement="top">
    <span class="inline-block max-w-full truncate align-middle">{{
      value.split(' · ', 1)[0]
    }}</span>
  </ElTooltip>
</template>

<script setup lang="ts">
  import { $t as t } from '@/locales'

  defineProps<{ value?: string }>()
</script>
