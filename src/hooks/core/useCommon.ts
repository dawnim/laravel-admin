/** 首页路径、页面刷新与回到顶部 */
import { storeToRefs } from 'pinia'
import { useMenuStore } from '@/store/modules/menu'
import { useSettingStore } from '@/store/modules/setting'

export function useCommon() {
  const { homePath } = storeToRefs(useMenuStore())
  return {
    homePath,
    refresh: useSettingStore().reload,
    scrollToTop: () => document.getElementById('app-main')?.scrollTo(0, 0)
  }
}
