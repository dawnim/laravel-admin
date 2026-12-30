<template>
  <ElTooltip v-if="status" :content="error" :disabled="!error" placement="top">
    <ElTag
      :type="
        status === 'failed'
          ? 'danger'
          : status === 'success'
            ? 'success'
            : status === 'running'
              ? 'primary'
              : 'info'
      "
    >
      {{ t(states[status] || status) }} <SvgIcon v-if="error" icon="ri:information-line" />
    </ElTag>
  </ElTooltip>
  <span v-else>—</span>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  defineProps<{ status?: string; error?: string }>()
  const states: Record<string, string> = {
    queued: '等待中',
    waiting: '等待中',
    running: '执行中',
    success: '成功',
    failed: '失败',
    cancelled: '已取消',
    expired: '已过期'
  }
</script>
