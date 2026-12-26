<template>
  <ColorTag v-if="status !== undefined" :color="status === 1 ? '#13deb9' : '#ff4d4f'">
    {{ status === 1 ? (log ? t('成功') : t('正常')) : log ? t('失败') : t('停用') }}
  </ColorTag>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  import ColorTag from '../color-tag/index.vue'

  defineProps<{ status?: number; log?: boolean }>()
</script>
