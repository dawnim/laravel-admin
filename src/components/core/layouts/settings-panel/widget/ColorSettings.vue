<template>
  <div>
    <SectionTitle :title="$t('系统主题色')" class="mt-10" />
    <div class="flex justify-between mb-2.5">
      <button
        type="button"
        :aria-label="color"
        :aria-pressed="color === systemThemeColor"
        v-for="color in configOptions.mainColors"
        :key="color"
        class="flex items-center justify-center size-[23px] cursor-pointer rounded-full transition-all duration-200 hover:opacity-85"
        :style="{ background: `${color} !important` }"
        @click="systemThemeColor = color"
      >
        <SvgIcon
          icon="ri:check-fill"
          class="text-base !text-white"
          v-show="color === systemThemeColor"
        />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  import SectionTitle from './SectionTitle.vue'
  import { useSettingStore } from '@/store/modules/setting'
  import { useSettingsConfig } from '../composables/useSettingsConfig'
  import { storeToRefs } from 'pinia'

  const settingStore = useSettingStore()
  const { systemThemeColor } = storeToRefs(settingStore)
  const { configOptions } = useSettingsConfig()
</script>
