<template>
  <ElTag class="color-tag" :style="{ color }" disable-transitions>
    <slot />
  </ElTag>
</template>
<script setup lang="ts">
  defineProps<{ color: string }>()
</script>
<style scoped>
  .color-tag {
    --el-tag-bg-color: color-mix(in srgb, currentColor 10%, transparent);
    --el-tag-border-color: color-mix(in srgb, currentColor 30%, transparent);
  }
</style>
