<template>
  <div class="image-input" :class="{ 'is-avatar': avatar, 'no-url': !showUrl }">
    <input ref="fileInput" type="file" hidden :accept="imageAccept" @change="send" />
    <ElInput
      v-if="showUrl"
      :model-value="address"
      :placeholder="t('图片地址')"
      :disabled="isDisabled || busy"
      clearable
      @update:model-value="draft = $event"
      @paste="paste"
      @change="change($event)"
      @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
    >
      <template #prefix><SvgIcon icon="ri:link" /></template>
      <template v-if="canPick" #suffix>
        <button
          type="button"
          class="picker"
          :title="t('图片库')"
          :aria-label="t('图片库')"
          :disabled="isDisabled || busy"
          @click="gallery = true"
        >
          <SvgIcon icon="ri:folder-image-line" />
        </button>
      </template>
      <template v-if="canUpload" #append>
        <ElButton :disabled="isDisabled" :loading="busy" @click="openFile">
          <template #icon><SvgIcon icon="ri:upload-2-line" /></template>
          {{ t('上传图片') }}
        </ElButton>
      </template>
    </ElInput>
    <slot v-if="$slots.trigger" name="trigger" :upload="openFile" :preview="preview" :busy="busy" />
    <button
      v-else
      type="button"
      class="thumbnail"
      :class="{ empty: !preview }"
      :disabled="!preview && (isDisabled || busy || !(canPick || canUpload))"
      :aria-label="preview ? t('预览') : t('点击选择')"
      @click="choose"
    >
      <img
        v-if="preview"
        :src="preview"
        referrerpolicy="no-referrer"
        alt=""
        @error="preview = ''"
      />
      <template v-else>
        <SvgIcon icon="ri:image-line" />
        <span v-if="avatar && (canPick || canUpload)">{{ t('点击选择') }}</span>
      </template>
    </button>
    <ElSpace v-if="!showUrl && !$slots.trigger" wrap>
      <ElButton
        v-if="canUpload"
        :disabled="isDisabled"
        :loading="busy"
        type="primary"
        plain
        @click="openFile"
      >
        <template #icon><SvgIcon icon="ri:upload-2-line" /></template>{{ t('上传图片') }}
      </ElButton>
      <ElButton v-if="canPick" :disabled="isDisabled || busy" @click="gallery = true">{{
        t('图片库')
      }}</ElButton>
      <ElButton
        v-if="value"
        :disabled="isDisabled || busy"
        type="danger"
        link
        @click="change('')"
        >{{ t('移除') }}</ElButton
      >
    </ElSpace>
    <ImagePicker
      v-if="canPick"
      v-model="gallery"
      :limit="1"
      :initial-urls="attachmentId ? `/admin/attachments/${attachmentId}/download` : value"
      @confirm="pick"
    />
    <ElImageViewer
      v-if="viewer && preview"
      :url-list="[preview]"
      teleported
      hide-on-click-modal
      @close="viewer = false"
    />
  </div>
</template>

<script setup lang="ts">
  import {
    isImage,
    imageAccept,
    attachmentIdFromUrl,
    sharedAttachmentPath
  } from '@/utils/attachment'
  import { apiOrigin } from '@/config/options'
  import { ElMessage, useFormDisabled } from 'element-plus'
  import { upload, uploadPersonal } from '@/api/attachments'
  import { useAttachmentInput, useAttachmentTask } from '@/composables/useAttachmentInput'
  import { useImageLibrary } from '@/composables/useImageLibrary'
  import type { EditorImage } from '@/editor/editor'
  import { useAuth } from '@/hooks/core/useAuth'
  import { $t as t } from '@/locales'

  const props = withDefaults(
    defineProps<{
      showUrl?: boolean
      avatar?: boolean
      personal?: boolean
      disabled?: boolean
    }>(),
    { showUrl: true, disabled: undefined }
  )
  const isDisabled = useFormDisabled()
  const value = defineModel<string>({ default: '' })
  const attachmentId = defineModel<number | null>('attachmentId')
  const track = useAttachmentTask()
  const { hasAuth } = useAuth()
  const canPick = computed(
    () => hasAuth('admin.attachments.index') && hasAuth('admin.attachments.download')
  )
  const canUpload = computed(() => props.personal || hasAuth('admin.attachments.store'))
  const gallery = ref(false)
  const viewer = ref(false)
  const preview = ref('')
  const { address, draft, resolving, change, paste } = useAttachmentInput(
    value,
    attachmentId,
    props
  )
  const uploading = ref(false)
  const busy = computed(() => uploading.value || resolving.value)
  const fileInput = ref<HTMLInputElement>()
  const library = useImageLibrary()
  function openFile() {
    fileInput.value?.click()
  }
  function choose() {
    if (preview.value) viewer.value = true
    else if (canPick.value) gallery.value = true
    else if (canUpload.value) openFile()
  }
  function pick([image]: (EditorImage & { size?: number })[]) {
    if (image.size && image.size > 2 * 1024 ** 2)
      return ElMessage.warning(t('请选择 2 MiB 以内的常规图片'))
    change(image.url, Number(image.id))
  }
  async function send() {
    const file = fileInput.value?.files?.[0]
    if (!file) return
    fileInput.value!.value = ''
    if (file.size > 2 * 1024 ** 2) return ElMessage.warning(t('请选择 2 MiB 以内的常规图片'))
    if (!isImage(file.type)) return ElMessage.warning(t('仅支持 PNG、JPEG、GIF、WebP 和 AVIF 图片'))
    uploading.value = true
    try {
      const item = await track(props.personal ? uploadPersonal(file) : upload(file))
      if (!fileInput.value) return
      if (!isImage(item.mime))
        return ElMessage.warning(t('仅支持 PNG、JPEG、GIF、WebP 和 AVIF 图片'))
      library.remember(item, file)
      change(item.url, item.id)
    } finally {
      uploading.value = false
    }
  }

  watch(
    value,
    async (url, _, onCleanup) => {
      viewer.value = false
      preview.value = ''
      if (!url || url.includes('\\')) return
      const id = attachmentIdFromUrl(url)
      if (id) {
        let active = true
        onCleanup(() => {
          active = false
        })
        const canDownload = props.avatar || props.personal || hasAuth('admin.attachments.download')
        const src = await library.imageURL(id, canDownload).catch(() => '')
        if (active) preview.value = src
      } else {
        const origin = apiOrigin()
        const path = sharedAttachmentPath(url, origin)
        if (path) preview.value = origin + path
        else if (/^(?:https:\/\/|\/(?!\/))/i.test(url)) preview.value = url
      }
    },
    { immediate: true }
  )
</script>

<style scoped>
  .image-input {
    display: flex;
    width: 100%;
    min-width: 0;
    gap: 10px;
    align-items: center;
  }
  .image-input :deep(.el-input) {
    min-width: 0;
    flex: 1;
  }
  .image-input :deep(.el-input-group__append) {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    box-shadow: 0 0 0 1px var(--el-color-primary-light-7) inset;
  }
  .picker,
  .thumbnail {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  .picker {
    color: var(--el-color-primary);
    font-size: 17px;
    pointer-events: auto;
  }
  .thumbnail {
    width: 44px;
    height: 44px;
    flex-shrink: 0;
    flex-direction: column;
    gap: 8px;
    overflow: hidden;
    background-color: var(--el-bg-color);
    border: 1px solid var(--el-border-color);
    border-radius: var(--el-border-radius-base);
    color: var(--el-text-color-secondary);
    font-size: 21px;
  }
  .thumbnail img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .thumbnail span {
    font-size: 12px;
    line-height: 1.4;
  }
  .thumbnail.empty {
    border-style: dashed;
  }
  .thumbnail:hover:enabled {
    border-color: var(--el-color-primary);
    color: var(--el-color-primary);
  }
  .thumbnail:disabled,
  .picker:disabled {
    cursor: default;
  }
  .is-avatar .thumbnail {
    width: 112px;
    height: 112px;
    order: -1;
    border-radius: 50%;
    font-size: 28px;
  }
  .is-avatar .thumbnail img {
    object-fit: cover;
  }
  .no-url {
    flex-wrap: wrap;
  }
  @media (max-width: 600px) {
    .is-avatar {
      flex-wrap: wrap;
    }
    .is-avatar :deep(.el-input) {
      flex-basis: 100%;
    }
    .is-avatar .thumbnail {
      width: 84px;
      height: 84px;
    }
  }
</style>
