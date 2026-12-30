<template>
  <ElConfigProvider size="default" :locale="language === 'en' ? en : zh" :z-index="3000">
    <RouterView v-if="$route.matched.length" />
    <ElResult v-else-if="failed" icon="error" :title="$t('加载失败')">
      <template #extra>
        <ElButton type="primary" @click="reload">{{ $t('重试') }}</ElButton>
      </template>
    </ElResult>
    <LayoutSkeleton v-else-if="user.token" />
  </ElConfigProvider>
</template>
<script setup lang="ts">
  import zh from 'element-plus/es/locale/lang/zh-cn'
  import en from 'element-plus/es/locale/lang/en'
  import { useUserStore } from '@/store/modules/user'
  import { initializeTheme } from '@/hooks/core/useTheme'
  import { toggleTransition } from '@/utils/ui/animation'
  import { options } from '@/config/options'
  import { connectRealtime } from '@/realtime'

  const failed = ref(false)
  const reload = () => window.location.reload()
  useRouter()
    .isReady()
    .catch(() => (failed.value = true))

  const user = useUserStore()
  const { language } = storeToRefs(user)
  onBeforeMount(() => {
    toggleTransition(true)
    initializeTheme()
  })
  onMounted(() => toggleTransition(false))
  watch(
    () => user.info.id,
    (id, _prev, onCleanup) => {
      if (id && options.reverb?.key) onCleanup(connectRealtime(options.reverb, id, user.token))
    },
    { immediate: true }
  )
</script>
