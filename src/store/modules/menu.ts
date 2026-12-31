/** 菜单状态管理 · Art Design Pro */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AppRouteRecord } from '@/types/router'
import { visibleMenuPages } from '@/utils/navigation/route'
import { HOME_PAGE_PATH } from '@/router'

export const useMenuStore = defineStore('menuStore', () => {
  const homePath = ref(HOME_PAGE_PATH)
  const menuList = ref<AppRouteRecord[]>([])
  const visibleMenus = computed(() => visibleMenuPages(menuList.value))
  const shortcuts = computed(() =>
    visibleMenus.value.filter((item) => !item.meta.link || item.meta.isIframe)
  )

  function setMenuList(list: AppRouteRecord[], home = HOME_PAGE_PATH) {
    menuList.value = list
    homePath.value = home
  }

  return { homePath, menuList, visibleMenus, shortcuts, setMenuList }
})
