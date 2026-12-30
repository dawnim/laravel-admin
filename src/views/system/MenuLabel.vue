<template>
  <span class="flex-c">
    {{ label }}
    <ElTooltip :content="tooltip" placement="top">
      <ElIcon class="ml-0.5"><QuestionFilled /></ElIcon>
    </ElTooltip>
  </span>
</template>
<script setup lang="ts">
  import { QuestionFilled } from '@element-plus/icons-vue'
  defineProps<{ label: string; tooltip: string }>()
</script>
