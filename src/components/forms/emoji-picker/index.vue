<template>
  <button
    ref="trigger"
    type="button"
    class="emoji-trigger"
    :title="t('表情')"
    :aria-label="t('表情')"
    aria-expanded="false"
    @mousedown.prevent
    @click="picker?.toggle()"
  >
    <SvgIcon icon="ri:emotion-line" />
  </button>
</template>
<script setup lang="ts">
  import { createEmojiPicker } from '@/editor/emoji-picker'
  import { useUserStore } from '@/store/modules/user'
  import { $t as t } from '@/locales'
  import '@/editor/editor.css'

  const emit = defineEmits<{ select: [emoji: string] }>()
  const trigger = ref<HTMLButtonElement>()
  const user = useUserStore()
  let picker: ReturnType<typeof createEmojiPicker>
  onMounted(() => {
    picker = createEmojiPicker(
      trigger.value!,
      (emoji) => emit('select', emoji),
      () => user.language
    )
  })
  watch(
    () => user.language,
    () => picker.localize()
  )
  onBeforeUnmount(() => picker.destroy())
</script>
<style scoped>
  .emoji-trigger {
    display: inline-grid;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    place-items: center;
    padding: 0;
    color: var(--el-text-color-regular);
    font-size: 20px;
    cursor: pointer;
    border-radius: var(--el-border-radius-base);
  }
  .emoji-trigger:hover,
  .emoji-trigger.active {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }
</style>
