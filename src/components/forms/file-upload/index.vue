<template>
  <input ref="input" type="file" :accept="accept" :multiple="multiple" hidden @change="send" />
  <ElButton :loading="busy" @click="input?.click()" :type="type" :aria-label="title">
    <template #icon
      ><SvgIcon :icon="accept === imageAccept ? 'ri:image-add-line' : 'ri:upload-cloud-line'"
    /></template>
    {{ busy ? t('上传中') + ' ' + progress + '%' : title || t('上传文件') }}
  </ElButton>
</template>
<script setup lang="ts">
  import { useAttachmentTask } from '@/composables/useAttachmentInput'
  import { ElMessage } from 'element-plus'
  import { uploadFiles, type Attachment } from '@/api/attachments'
  import { imageAccept, isImage } from '@/utils/attachment'
  import { $t as t } from '@/locales'
  const props = withDefaults(
    defineProps<{
      categoryId?: number
      accept?: string
      multiple?: boolean
      title?: string
      type?: 'default' | 'primary'
    }>(),
    { type: 'primary' }
  )
  const track = useAttachmentTask()
  const emit = defineEmits<{ success: [items: Attachment[]] }>()
  const input = ref<HTMLInputElement>(),
    busy = ref(false),
    progress = ref(0)
  async function send() {
    const files = Array.from(input.value?.files || [])
    if (!files.length) return
    input.value!.value = ''
    if (props.accept === imageAccept && files.some((file) => !isImage(file.type))) {
      ElMessage.warning(t('仅支持 PNG、JPEG、GIF、WebP 和 AVIF 图片'))
      return
    }
    busy.value = true
    progress.value = 0
    try {
      const uploaded = await track(
        uploadFiles(files, (value) => (progress.value = value), props.categoryId)
      )
      const reused = uploaded.filter((item) => item.reused).length
      if (files.length > 1) {
        ElMessage.success(
          t('新增 {created}，秒传 {reused}，跳过重复 {skipped}', {
            created: uploaded.length - reused,
            reused,
            skipped: files.length - uploaded.length
          })
        )
      } else {
        ElMessage.success(reused ? t('文件已存在，已复用原附件') : t('上传成功'))
      }
      emit('success', uploaded)
    } finally {
      busy.value = false
    }
  }
</script>
