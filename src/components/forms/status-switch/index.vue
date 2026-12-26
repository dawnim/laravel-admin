<template>
  <ElSwitch
    v-if="!save || modelValue === 1 || modelValue === 2"
    :model-value="modelValue ?? 1"
    :active-value="1"
    :inactive-value="2"
    :active-text="t('正常')"
    :inactive-text="t('停用')"
    :aria-label="label || t('状态')"
    inline-prompt
    :loading="busy"
    :disabled="disabled"
    @change="change"
    @click.stop
  />
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  const props = defineProps<{
    modelValue?: number
    label?: string
    disabled?: boolean
    save?: (value: number) => Promise<unknown>
  }>()
  const emit = defineEmits<{ 'update:modelValue': [value: number] }>()
  const busy = ref(false)
  async function change(value: number | string | boolean) {
    if (!props.save) return emit('update:modelValue', Number(value))
    busy.value = true
    try {
      await props.save(Number(value))
      emit('update:modelValue', Number(value))
    } finally {
      busy.value = false
    }
  }
</script>
