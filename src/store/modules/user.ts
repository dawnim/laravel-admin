import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { LanguageEnum } from '@/enums/appEnum'
import { router } from '@/router'
import { setPageTitle } from '@/utils/router'
import { useWorktabStore } from './worktab'
import { useMenuStore } from './menu'
import type { AppRouteRecord } from '@/types/router'
import { logout, type UserInfo } from '@/api/auth'
import { storageKey } from '@/utils/storage'

const tokenKey = storageKey('token')

export const useUserStore = defineStore(
  'userStore',
  () => {
    const token = ref(sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey) || '')
    const info = ref<Partial<UserInfo>>({})
    const language = ref(LanguageEnum.ZH)
    const searchHistory = ref<AppRouteRecord[]>([])
    const lockPassword = ref('')
    const isLock = computed(() => !!lockPassword.value)
    const getUserInfo = computed(() => info.value)

    function setToken(value: string, remember: boolean) {
      sessionStorage.removeItem(tokenKey)
      if (value || localStorage.getItem(tokenKey) === token.value) localStorage.removeItem(tokenKey)
      token.value = value
      if (value) (remember ? localStorage : sessionStorage).setItem(tokenKey, value)
    }

    function setLanguage(lang: LanguageEnum) {
      language.value = lang
      setPageTitle(router.currentRoute.value)
    }

    function clear() {
      setToken('', false)
      info.value = {}
      searchHistory.value = []
      lockPassword.value = ''
      useWorktabStore().opened = []
      if (router.hasRoute('Layout')) router.removeRoute('Layout')
      useMenuStore().setMenuList([])
      router.replace({ name: 'Login' })
    }

    async function logOut() {
      const current = token.value
      try {
        await logout()
      } finally {
        if (token.value === current) clear()
      }
    }

    return {
      token,
      info,
      getUserInfo,
      language,
      searchHistory,
      lockPassword,
      isLock,
      setSearchHistory: (list: AppRouteRecord[]) => {
        searchHistory.value = list
      },
      setToken,
      setLanguage,
      clear,
      logOut
    }
  },
  {
    persist: [
      { key: 'user', pick: ['language'] },
      { key: 'screen', storage: sessionStorage, pick: ['lockPassword'] }
    ]
  }
)
