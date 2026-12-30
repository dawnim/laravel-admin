<template>
  <div class="flex-cb mb-4 last:mb-2" :class="{ 'mobile-hide': config.mobileHide }">
    <span class="text-sm">{{ config.label }}</span>

    <!-- 开关类型 -->
    <ElSwitch
      v-if="config.type === 'switch'"
      :model-value="modelValue"
      @change="emit('change', $event)"
    />

    <!-- 数字输入类型 -->
    <ElInputNumber
      v-else-if="config.type === 'input-number'"
      :model-value="modelValue"
      :min="config.min"
      :max="config.max"
      :step="config.step"
      :style="config.style"
      :controls-position="config.controlsPosition"
      @change="$event != null && emit('change', $event)"
    />

    <!-- 选择器类型 -->
    <ElSelect
      v-else-if="config.type === 'select'"
      :model-value="modelValue"
      :style="config.style"
      @change="emit('change', $event)"
    >
      <ElOption
        v-for="option in config.options"
        :key="option.value"
        :label="option.label"
        :value="option.value"
      />
    </ElSelect>
  </div>
</template>

<script setup lang="ts">
  interface SettingItemConfig {
    key: string
    label: string
    type: 'switch' | 'input-number' | 'select'
    mobileHide?: boolean
    min?: number
    max?: number
    step?: number
    style?: Record<string, string>
    controlsPosition?: '' | 'right'
    options?: { value: string; label: string }[]
  }
  defineProps<{ config: SettingItemConfig; modelValue: any }>()
  const emit = defineEmits<{ change: [value: string | number | boolean] }>()
</script>

<style lang="scss" scoped>
  @media screen and (width <= 768px) {
    .mobile-hide {
      display: none !important;
    }
  }
</style>
