import type { MenuThemeType } from '@/types/store'
import { defineStore } from 'pinia'
import AppConfig from '@/config'
import { SETTING_DEFAULT_CONFIG } from '@/config/setting'
import { ContainerWidthEnum, MenuThemeEnum, MenuTypeEnum, SystemThemeEnum } from '@/enums/appEnum'

export const useSettingStore = defineStore('settingStore', {
  state: () => ({ ...SETTING_DEFAULT_CONFIG }),
  getters: {
    isDark: (state) => state.systemThemeType === SystemThemeEnum.DARK,
    getMenuOpenWidth: (state) => state.menuOpenWidth + 'px',
    getMenuTheme(): MenuThemeType {
      return this.isDark
        ? AppConfig.darkMenuStyles[0]
        : AppConfig.themeList.find((item) => item.theme === this.menuThemeType)!
    }
  },
  actions: {
    switchMenuLayouts(type: MenuTypeEnum) {
      this.menuType = type
      if (type !== MenuTypeEnum.TOP) this.menuOpen = true
      if (type === MenuTypeEnum.DUAL_MENU) this.menuThemeType = MenuThemeEnum.DESIGN
    },
    setContainerWidth(width: ContainerWidthEnum) {
      if (this.containerWidth === width) return
      this.containerWidth = width
      this.reload()
    },
    reload() {
      this.refresh = !this.refresh
    }
  },
  persist: { key: 'setting' }
})
