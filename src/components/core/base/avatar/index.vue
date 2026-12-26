<template>
  <img
    v-if="image"
    v-bind="$attrs"
    :src="image"
    :style="style"
    class="rounded-full object-cover shrink-0"
    :alt="alt"
    :class="{ 'cursor-zoom-in': preview }"
    :role="preview ? 'button' : undefined"
    :tabindex="preview ? 0 : undefined"
    @click="viewer = preview"
    @keydown.enter="viewer = preview"
    @keydown.space="viewer = preview"
    @error="image = ''"
  />
  <span
    v-else
    v-bind="$attrs"
    class="inline-grid place-items-center rounded-full shrink-0 font-semibold leading-none select-none"
    :style="[style, avatarStyle(userId), { fontSize: `calc(${style.width} * 0.43)` }]"
    role="img"
    :aria-label="alt"
    >{{ avatarInitial(alt) }}</span
  >
  <ElImageViewer
    v-if="viewer && image"
    :url-list="[image]"
    teleported
    hide-on-click-modal
    @close="viewer = false"
  />
</template>
<script setup lang="ts">
  import { avatarInitial, avatarStyle } from '@/media/avatar'
  import { attachmentIdFromUrl } from '@/utils/attachment'
  import { useImageLibrary } from '@/composables/useImageLibrary'
  defineOptions({ inheritAttrs: false })
  const viewer = ref(false)
  const props = withDefaults(
    defineProps<{
      userId?: number
      src?: string
      size?: number
      alt?: string
      preview?: boolean
      imageLoader?: (id: number) => Promise<string>
    }>(),
    {
      userId: 0,
      src: '',
      size: 36,
      preview: false,
      alt: 'U'
    }
  )
  const style = computed(() => ({
    width: `var(--art-table-control-size, ${props.size}px)`,
    height: `var(--art-table-control-size, ${props.size}px)`
  }))
  const library = useImageLibrary()
  const image = ref('')
  watch(
    () => props.src,
    async (src, _, onCleanup) => {
      viewer.value = false
      const id = attachmentIdFromUrl(src)
      image.value = id ? '' : src
      if (!id) return
      let active = true
      onCleanup(() => {
        active = false
        library.clear()
      })
      const url = await (props.imageLoader || library.imageURL)(id).catch(() => '')
      if (active) image.value = url
    },
    { immediate: true }
  )
</script>
