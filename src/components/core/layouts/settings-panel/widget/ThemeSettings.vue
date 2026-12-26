<template>
  <SectionTitle :title="$t('主题风格')" />
  <div class="setting-box-wrap">
    <button
      type="button"
      :aria-pressed="item.theme === systemThemeMode"
      class="setting-item"
      v-for="item in configOptions.themeList"
      :key="item.theme"
      @click="switchThemeStyles(item.theme)"
    >
      <div class="box" :class="{ 'is-active': item.theme === systemThemeMode }">
        <img :src="item.img" alt="" />
      </div>
      <p class="name">{{ $t(themeModes[item.theme].label) }}</p>
    </button>
  </div>
</template>

<script setup lang="ts">
  import { themeModes } from '@/config/modules/theme'
  import SectionTitle from './SectionTitle.vue'
  import { useSettingStore } from '@/store/modules/setting'
  import { useSettingsConfig } from '../composables/useSettingsConfig'
  import { useTheme } from '@/hooks/core/useTheme'

  const settingStore = useSettingStore()
  const { systemThemeMode } = storeToRefs(settingStore)
  const { configOptions } = useSettingsConfig()
  const { switchThemeStyles } = useTheme()
</script>
