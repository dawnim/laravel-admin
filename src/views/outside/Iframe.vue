<template>
  <div class="contents">
    <Teleport defer to="#app-pages">
      <div v-show="active" v-bind="$attrs" class="box-border w-full h-full" v-loading="isLoading">
        <iframe
          :title="title"
          referrerpolicy="no-referrer"
          :sandbox="sandbox"
          :src="iframeUrl"
          frameborder="0"
          class="w-full h-full min-h-[calc(100vh-120px)] border-none"
          @load="handleIframeLoad"
        ></iframe>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
  defineOptions({ name: 'IframeView', inheritAttrs: false })

  const { url: iframeUrl, title } = defineProps<{ url: string; title: string }>()
  // 外部站点可使用自身存储，同源页面保持沙箱隔离。
  const sandbox = computed(() =>
    new URL(iframeUrl).origin === location.origin
      ? 'allow-scripts allow-forms'
      : 'allow-scripts allow-forms allow-same-origin allow-popups'
  )
  const isLoading = ref(true)
  watch(
    () => iframeUrl,
    () => (isLoading.value = true)
  )

  // 不移动 iframe 本身，避免切换缓存标签时浏览器重新加载内嵌站点。
  const active = ref(true)
  onActivated(() => (active.value = true))
  onDeactivated(() => (active.value = false))

  /**
   * 处理 iframe 加载完成事件
   * 隐藏加载状态
   */
  const handleIframeLoad = (): void => {
    isLoading.value = false
  }
</script>
