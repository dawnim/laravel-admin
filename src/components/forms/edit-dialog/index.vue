<template>
  <ElDialog
    v-model="visible"
    class="edit-dialog"
    :title="title"
    :width="width"
    align-center
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    destroy-on-close
  >
    <div
      v-loading="!!reading"
      @submit.capture.prevent="(pending || reading || saving) && $event.stopPropagation()"
    >
      <slot />
    </div>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">{{ t('取消') }}</ElButton>
      <ElButton
        type="primary"
        :loading="saving"
        :disabled="reading || pending"
        @click="$emit('submit')"
        >{{ submitLabel || t('提交') }}</ElButton
      >
    </template>
  </ElDialog>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  import { providePendingAttachments } from '@/composables/useAttachmentInput'
  const pending = providePendingAttachments()
  withDefaults(
    defineProps<{
      title: string
      reading?: boolean
      saving: boolean
      width?: string
      submitLabel?: string
    }>(),
    { width: 'min(600px,94vw)' }
  )
  defineEmits<{ submit: [] }>()
  const visible = defineModel<boolean>({ required: true })
</script>
