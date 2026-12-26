<template>
  <div class="flex-c gap-2 w-full min-w-0">
    <ElInput
      :model-value="value"
      :disabled="isDisabled"
      :placeholder="t('文件地址')"
      class="min-w-0"
      @update:model-value="change"
    >
      <template #prefix><SvgIcon icon="ri:link" /></template>
      <template v-if="!isDisabled && hasAuth('admin.attachments.store')" #append>
        <FileUpload :accept="accept" type="default" @success="uploaded" />
      </template>
    </ElInput>
    <ElButton v-if="value && !isDisabled" type="danger" link @click="change('')">{{
      t('移除')
    }}</ElButton>
  </div>
</template>
<script setup lang="ts">
  import { useFormDisabled } from 'element-plus'
  import { useAuth } from '@/hooks/core/useAuth'
  import { attachmentIdFromUrl } from '@/utils/attachment'
  import type { Attachment } from '@/api/attachments'
  import { $t as t } from '@/locales'
  withDefaults(defineProps<{ accept?: string; disabled?: boolean }>(), { disabled: undefined })
  const isDisabled = useFormDisabled()
  const value = defineModel<string>({ default: '' })
  const attachmentId = defineModel<number | null>('attachmentId')
  const { hasAuth } = useAuth()
  function change(url: string, id = attachmentIdFromUrl(url)) {
    attachmentId.value = id
    value.value = url
  }
  function uploaded([file]: Attachment[]) {
    change(file.url, file.id)
  }
</script>
