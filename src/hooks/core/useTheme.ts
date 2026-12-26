import { watch, watchEffect } from 'vue'
import { usePreferredDark } from '@vueuse/core'
import { isDarkTheme } from '@/config/modules/theme'
import { SystemThemeEnum } from '@/enums/appEnum'
import { useSettingStore } from '@/store/modules/setting'
import { getLightColor, setElementThemeColor } from '@/utils/ui'
import logo from '@/assets/images/common/logo.svg?raw'

export function useTheme() {
  const settings = useSettingStore()
  return {
    switchThemeStyles(mode: SystemThemeEnum) {
      settings.systemThemeMode = mode
    }
  }
}

export function initializeTheme() {
  const settings = useSettingStore()
  const prefersDark = usePreferredDark()
  const icon =
    document.querySelector<HTMLLinkElement>('link[rel="icon"]') ||
    document.head.appendChild(document.createElement('link'))
  icon.rel = 'icon'
  icon.type = 'image/svg+xml'

  watchEffect(
    () => {
      const dark = isDarkTheme(settings.systemThemeMode, prefersDark.value)
      settings.systemThemeType = dark ? SystemThemeEnum.DARK : SystemThemeEnum.LIGHT
      document.documentElement.classList.toggle('dark', dark)
      const primary = settings.systemThemeColor
      setElementThemeColor(primary)
      // 浏览器标签页的独立 SVG 无法继承页面上的 currentColor。
      const color = dark ? getLightColor(primary, 0.22) : primary
      document.documentElement.style.setProperty('--admin-logo-color', color)
      icon.href = 'data:image/svg+xml,' + encodeURIComponent(logo.replace('currentColor', color))
    },
    { flush: 'sync' }
  )

  watch(
    () => settings.customRadius,
    (value) => {
      document.documentElement.style.setProperty('--custom-radius', value + 'rem')
    },
    { immediate: true }
  )
}
