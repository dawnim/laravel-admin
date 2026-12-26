<!-- 图标组件 -->
<template>
  <Icon v-if="icon" :icon="icon" v-bind="bindAttrs" class="art-svg-icon inline" />
</template>

<script lang="ts">
  import { setCustomIconsLoader } from '@iconify/vue'

  // 菜单选中的其他 Remix 图标随扩展按需加载，无需访问 Iconify 公共接口。
  setCustomIconsLoader(async () => (await import('@iconify-json/ri/icons.json')).default, 'ri')
</script>

<script setup lang="ts">
  import { Icon } from '@iconify/vue'

  defineOptions({ name: 'SvgIcon', inheritAttrs: false })

  interface Props {
    /** Iconify icon name */
    icon?: string
  }

  defineProps<Props>()

  const attrs = useAttrs()

  const bindAttrs = computed<{ class: string; style: string }>(() => ({
    class: (attrs.class as string) || '',
    style: (attrs.style as string) || ''
  }))
</script>
