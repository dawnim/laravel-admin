<template>
  <ElImage
    v-if="url"
    :src="url"
    :alt="file.mime"
    class="rounded-md"
    :fit="large ? 'contain' : 'cover'"
    :preview-src-list="large ? [url] : []"
    preview-teleported
  />
  <SvgIcon v-else icon="ri:file-line" class="rounded-md bg-g-100 text-g-600 p-2" />
</template>
<script setup lang="ts">
  import { useObjectUrl } from '@vueuse/core'
  import { requestBlob } from '@/utils/http'
  import type { OriginalFile } from '@/api/attachments'

  const props = defineProps<{ file: Pick<OriginalFile, 'mime' | 'url'>; large?: boolean }>()
  const blob = shallowRef<Blob>()
  const url = useObjectUrl(blob)
  watch(
    () => props.file.url,
    async (path, _, onCleanup) => {
      blob.value = undefined
      if (!path) return
      let active = true
      onCleanup(() => {
        active = false
      })
      const image = await requestBlob(
        path.replace(/^\/admin\//, '/') + (props.large ? '' : '?thumb=1')
      )
      if (active) blob.value = image
    },
    { immediate: true }
  )
</script>
