<template>
  <div class="icon-grid">
    <button
      v-for="name in icons"
      :key="name"
      type="button"
      :aria-label="name"
      :title="name"
      :aria-pressed="name === selected"
      class="flex-cc rounded cursor-pointer text-2xl"
      @click="emit('pick', name)"
    >
      <SvgIcon :icon="name" />
    </button>
  </div>
</template>
<script setup lang="ts">
  defineProps<{ icons: string[]; selected?: string }>()
  const emit = defineEmits<{ pick: [icon: string] }>()
</script>
<style scoped>
  .icon-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
    padding: 2px;
  }
  button {
    height: 44px;
  }
  button:hover,
  button[aria-pressed='true'] {
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
  }
</style>
