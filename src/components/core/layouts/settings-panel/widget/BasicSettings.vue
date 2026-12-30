<template>
  <div>
    <SectionTitle :title="$t('基础配置')" class="mt-10" />
    <SettingItem
      v-for="config in basicSettingsConfig"
      :key="config.key"
      :config="config"
      :model-value="settingStore[config.key]"
      @change="settingStore.$patch({ [config.key]: $event })"
    />
  </div>
</template>

<script setup lang="ts">
  import SectionTitle from './SectionTitle.vue'
  import SettingItem from './SettingItem.vue'
  import { useSettingStore } from '@/store/modules/setting'
  import { useSettingsConfig } from '../composables/useSettingsConfig'

  const settingStore = useSettingStore()
  const { basicSettingsConfig } = useSettingsConfig()
</script>
