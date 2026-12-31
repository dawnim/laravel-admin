/** 工作标签页，沿用 Art Design Pro 的固定和批量关闭规则。 */
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Router } from 'vue-router'
import type { WorkTab } from '@/types'

export type TabCloseType = 'current' | 'left' | 'right' | 'other' | 'all'

export const useWorktabStore = defineStore(
  'worktabStore',
  () => {
    const owner = ref<number>()
    const opened = ref<WorkTab[]>([])

    function openTab(tab: WorkTab) {
      const tabs = opened.value
      const existing = tabs.find((item) => item.name === tab.name || item.path === tab.path)
      if (existing) {
        Object.assign(existing, tab, { fixedTab: existing.fixedTab })
        return
      }
      const index = tab.fixedTab ? tabs.findLastIndex((item) => item.fixedTab) + 1 : tabs.length
      tabs.splice(index, 0, { ...tab, menuFixed: !!tab.fixedTab })
    }

    function toggleFixedTab(path: string) {
      const tabs = opened.value
      const index = tabs.findIndex((tab) => tab.path === path)
      if (index < 0) return
      const [tab] = tabs.splice(index, 1)
      tab.fixedTab = !tab.fixedTab
      tabs.splice(tabs.findLastIndex((item) => item.fixedTab) + 1, 0, tab)
    }

    // 仅在需要切换页面时返回目标。当前页以路由为准，不在本地重复持久化。
    function closeTabs(type: TabCloseType, path: string, active: string, home: string) {
      const tabs = opened.value
      const index = tabs.findIndex((tab) => tab.path === path)
      if (index < 0) return
      const fixed = tabs.some((tab) => tab.fixedTab)
      opened.value = tabs.filter((tab, i) => {
        if (tab.fixedTab) return true
        switch (type) {
          case 'current':
            return i !== index
          case 'left':
            return i >= index
          case 'right':
            return i <= index
          case 'other':
            return i === index
          case 'all':
            return !fixed && tab.path === home
        }
      })
      const remaining = opened.value
      if (type === 'all') return remaining.find((tab) => tab.path === home) ?? remaining[0]
      if (type !== 'other' && remaining.some((tab) => tab.path === active)) return
      return type === 'current' ? (remaining[index] ?? remaining.at(-1)) : tabs[index]
    }

    function validateWorktabs(router: Router, userId: number) {
      // localStorage 在浏览器标签页间共享，其他账号的查询条件不能跟着恢复。
      if (owner.value !== userId) {
        owner.value = userId
        opened.value = []
        return
      }
      opened.value = opened.value
        .flatMap((tab) => {
          if (!router.hasRoute(tab.name)) return []
          const { path, meta, matched } = router.resolve({
            name: tab.name,
            params: { ...tab.params }
          })
          if (meta.isHideTab || matched.at(-1)?.redirect) return []
          const menuFixed = !!meta.fixedTab
          return [
            {
              ...tab,
              path,
              title: meta.title as string,
              icon: meta.icon as string,
              keepAlive: !!meta.keepAlive,
              menuFixed,
              fixedTab: tab.menuFixed === menuFixed ? tab.fixedTab : menuFixed
            }
          ]
        })
        .sort((a, b) => Number(!!b.fixedTab) - Number(!!a.fixedTab))
    }

    return { owner, opened, openTab, closeTabs, toggleFixedTab, validateWorktabs }
  },
  { persist: { key: 'worktab', pick: ['owner', 'opened'] } }
)
