<script setup lang="ts">
  import { ref } from 'vue'
  import { useElementSize } from '@vueuse/core'

  const props = defineProps<{
    images: string[]
    mode?: 'auto' | 'compact' | 'square'
    locale?: 'zh' | 'en'
  }>()
  const grid = ref<HTMLElement>()
  const { width } = useElementSize(() =>
    !props.mode || props.mode === 'auto' ? grid.value?.parentElement : undefined
  )
  defineEmits<{ select: [index: number] }>()
</script>

<template>
  <div
    v-if="images.length"
    ref="grid"
    class="image-gallery"
    :class="[
      mode && mode !== 'auto' ? mode : width > 0 && width <= 520 ? 'square' : 'compact',
      'tiles-' + Math.min(images.length, 9)
    ]"
  >
    <button
      v-for="(image, index) in images.slice(0, 9)"
      :key="index"
      type="button"
      :aria-label="locale === 'en' ? `View photo ${index + 1}` : `查看第 ${index + 1} 张图片`"
      @click.stop="$emit('select', index)"
    >
      <img :src="image" alt="" loading="lazy" />
      <span v-if="index === 8 && images.length > 9">+{{ images.length - 9 }}</span>
    </button>
  </div>
</template>
