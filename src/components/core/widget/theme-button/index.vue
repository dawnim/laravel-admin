<template>
  <IconButton
    class="theme-btn"
    :icon="current.icon"
    :data-theme-mode="settings.systemThemeMode"
    :title="label"
    :aria-label="label"
    @click="themeAnimation"
  />
</template>

<script setup lang="ts">
  import { themeModes } from '@/config/modules/theme'
  import { $t as t } from '@/locales'
  import { useSettingStore } from '@/store/modules/setting'
  import { themeAnimation } from '@/utils/ui/animation'

  const settings = useSettingStore()
  const current = computed(() => themeModes[settings.systemThemeMode])
  const label = computed(() =>
    t('当前为{current}，点击切换到{next}', {
      current: t(current.value.label),
      next: t(themeModes[current.value.next].label)
    })
  )
</script>
