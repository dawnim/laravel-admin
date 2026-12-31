<!-- 标签页 -->
<template>
  <div
    v-if="showWorkTab"
    class="box-border flex-b w-full px-5 mb-3 select-none max-sm:px-[15px]"
    :class="[
      tabStyle === 'tab-card' ? 'py-1 border-b border-[var(--art-card-border)]' : '',
      tabStyle === 'tab-google' ? 'pt-1 pb-0 border-b border-[var(--art-card-border)]' : ''
    ]"
  >
    <div class="tab-scroll w-full overflow-x-auto" ref="scrollRef" @wheel="scrollTabs">
      <ul class="relative flex w-max whitespace-nowrap">
        <li
          class="art-card-xs inline-flex flex-cc h-8 mr-1.5 text-xs c-p hover:text-theme group"
          :class="[
            item.path === activeTab ? 'activ-tab !text-theme' : 'text-g-600 dark:text-g-800',
            tabStyle === 'tab-google' ? 'google-tab relative !h-8 !leading-8 !border-none' : ''
          ]"
          :style="{
            padding: item.fixedTab ? '0 10px' : '0 8px 0 12px',
            borderRadius:
              tabStyle === 'tab-google'
                ? 'calc(var(--custom-radius) / 2.5 + 4px) !important'
                : 'calc(var(--custom-radius) / 2.5 + 2px) !important'
          }"
          v-for="item in list"
          :key="item.path"
          @click="clickTab(item)"
          @contextmenu.prevent.stop="showMenu($event, item.path)"
        >
          <SvgIcon
            v-show="item.icon"
            :icon="item.icon"
            class="text-base mr-1 group-hover:text-theme"
            :class="item.path === activeTab ? 'text-theme' : 'text-g-600'"
          />
          {{ item.customTitle || formatMenuTitle(item.title) }}
          <span
            v-if="list.length > 1 && !item.fixedTab"
            class="inline-flex flex-cc relative ml-0.5 p-1 rounded-full tad-200 hover:bg-g-200"
            @click.stop="closeWorktab('current', item.path)"
          >
            <SvgIcon icon="ri:close-large-fill" class="text-[10px] text-g-600" />
          </span>
          <div
            v-if="tabStyle === 'tab-google'"
            class="line absolute top-0 bottom-0 left-0 w-px h-4 my-auto bg-g-400 transition-opacity duration-150"
          />
        </li>
      </ul>
    </div>

    <div class="flex">
      <div
        class="flex-cc art-card-xs relative top-0 size-8 leading-8 text-center c-p tad-200 hover:!bg-hover-color"
        :style="{
          borderRadius: 'calc(var(--custom-radius) / 2.5 + 0px)',
          marginTop: tabStyle === 'tab-google' ? '-2px' : ''
        }"
        @click.stop="showMenu($event, activeTab)"
      >
        <SvgIcon icon="ri:arrow-down-s-line" class="text-2xl text-g-700" />
      </div>
    </div>

    <MenuRight
      ref="menuRef"
      :menu-items="menuItems"
      :menu-width="140"
      :border-radius="10"
      @select="handleSelect"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import { useI18n } from 'vue-i18n'
  import { storeToRefs } from 'pinia'

  import { useWorktabStore, type TabCloseType } from '@/store/modules/worktab'
  import { useUserStore } from '@/store/modules/user'
  import { formatMenuTitle } from '@/utils/router'
  import { useSettingStore } from '@/store/modules/setting'
  import { MenuItemType } from '../../others/menu-right/index.vue'
  import { useCommon } from '@/hooks/core/useCommon'
  import { WorkTab } from '@/types'

  defineOptions({ name: 'WorkTab' })

  // 基础设置
  const { t } = useI18n()
  const store = useWorktabStore()
  const userStore = useUserStore()
  const { homePath, refresh } = useCommon()
  const router = useRouter()
  const { currentRoute } = router
  const settingStore = useSettingStore()
  const { tabStyle, showWorkTab } = storeToRefs(settingStore)

  // DOM 引用
  const scrollRef = ref<HTMLElement | null>(null)
  const menuRef = ref()
  const clickedPath = ref('')

  // 计算属性
  const list = computed(() => store.opened)
  const activeTab = computed(() => currentRoute.value.path)
  const activeTabIndex = computed(() => list.value.findIndex((tab) => tab.path === activeTab.value))

  const menuItems = computed(() => {
    const clickedIndex = list.value.findIndex((tab) => tab.path === clickedPath.value)
    const currentTab = list.value[clickedIndex]
    return [
      {
        key: 'refresh',
        label: t('刷新'),
        icon: 'ri:refresh-line',
        disabled: clickedPath.value !== activeTab.value
      },
      {
        key: 'fixed',
        label: currentTab?.fixedTab ? t('取消固定') : t('固定'),
        icon: 'ri:pushpin-2-line',
        disabled: false,
        showLine: true
      },
      {
        key: 'left',
        label: t('关闭左侧'),
        icon: 'ri:arrow-left-s-line',
        disabled: !list.value.some((tab, i) => i < clickedIndex && !tab.fixedTab)
      },
      {
        key: 'right',
        label: t('关闭右侧'),
        icon: 'ri:arrow-right-s-line',
        disabled: !list.value.some((tab, i) => i > clickedIndex && !tab.fixedTab)
      },
      {
        key: 'other',
        label: t('关闭其他'),
        icon: 'ri:close-fill',
        disabled: !list.value.some((tab, i) => i !== clickedIndex && !tab.fixedTab)
      },
      {
        key: 'all',
        label: t('关闭全部'),
        icon: 'ri:close-circle-line',
        disabled: list.value.length < 2 || list.value.every((tab) => tab.fixedTab)
      }
    ]
  })

  // 触摸和横向滚轮沿用原生滚动，只将竖向滚轮转为横向位移。
  function scrollTabs(event: WheelEvent) {
    const box = event.currentTarget as HTMLElement
    if (box.scrollWidth <= box.clientWidth || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
      return
    event.preventDefault()
    box.scrollLeft += event.deltaY
  }

  function revealActiveTab() {
    const box = scrollRef.value
    const tab = box?.querySelector<HTMLElement>('.activ-tab')
    if (!box || !tab) return
    const left = tab.offsetLeft
    const right = left + tab.offsetWidth - box.clientWidth
    if (left < box.scrollLeft || right > box.scrollLeft)
      box.scrollTo({ left: left < box.scrollLeft ? left : right, behavior: 'smooth' })
  }

  function clickTab({ path, query }: WorkTab) {
    return router.push({ path, query })
  }

  async function closeWorktab(type: TabCloseType, path: string) {
    const next = store.closeTabs(type, path, activeTab.value, homePath.value)
    if (next) await clickTab(next)
    else if (!list.value.length) await router.push(homePath.value)
  }

  function showMenu(event: MouseEvent, path: string) {
    clickedPath.value = path
    menuRef.value?.show(event)
  }

  function handleSelect({ key }: MenuItemType) {
    if (key === 'refresh') return refresh()
    if (key === 'fixed') return store.toggleFixedTab(clickedPath.value)
    return closeWorktab(key as TabCloseType, clickedPath.value)
  }

  onMounted(revealActiveTab)
  watch([activeTab, activeTabIndex, showWorkTab, () => userStore.language], revealActiveTab, {
    flush: 'post'
  })
</script>

<style scoped>
  .tab-scroll {
    scrollbar-width: none;
  }
  .tab-scroll::-webkit-scrollbar {
    display: none;
  }

  .google-tab.activ-tab {
    color: var(--theme-color) !important;
    background-color: var(--el-color-primary-light-9) !important;
    border-bottom: 0 !important;
    border-bottom-right-radius: 0 !important;
    border-bottom-left-radius: 0 !important;
  }

  .google-tab.activ-tab::before,
  .google-tab.activ-tab::after {
    position: absolute;
    bottom: 0;
    width: 20px;
    height: 20px;
    content: '';
    border-radius: 50%;
    box-shadow: 0 0 0 30px var(--el-color-primary-light-9);
  }

  .google-tab.activ-tab::before {
    left: -20px;
    clip-path: inset(50% -10px 0 50%);
  }

  .google-tab.activ-tab::after {
    right: -20px;
    clip-path: inset(50% 50% 0 -10px);
  }

  .dark .google-tab.activ-tab {
    color: var(--art-gray-800) !important;
    background-color: var(--art-hover-color) !important;
  }

  .dark .google-tab.activ-tab::before,
  .dark .google-tab.activ-tab::after {
    box-shadow: 0 0 0 30px var(--art-hover-color);
  }

  .google-tab:not(.activ-tab):hover {
    box-sizing: border-box;
    color: var(--art-gray-600) !important;
    background-color: var(--art-gray-200) !important;
    border-bottom: 1px solid var(--default-box-color) !important;
    border-radius: calc(var(--custom-radius) / 2.5 + 4px) !important;
  }

  .dark .google-tab:not(.activ-tab):hover {
    background-color: var(--art-hover-color) !important;
  }

  .google-tab:hover .line,
  .google-tab.activ-tab .line,
  .google-tab:first-child .line {
    opacity: 0;
  }

  .google-tab:hover + .google-tab .line,
  .google-tab.activ-tab + .google-tab .line {
    opacity: 0;
  }

  .google-tab::before,
  .google-tab::after {
    position: absolute;
    bottom: 0;
    width: 20px;
    height: 20px;
    content: '';
    border-radius: 50%;
    box-shadow: 0 0 0 30px transparent;
  }

  .google-tab::before {
    left: -20px;
    clip-path: inset(50% -10px 0 50%);
  }

  .google-tab::after {
    right: -20px;
    clip-path: inset(50% 50% 0 -10px);
  }

  .google-tab i:hover {
    color: var(--art-gray-700);
    background: var(--art-gray-300);
  }

  @media only screen and (width <= 768px) {
    .box-border.flex.justify-between {
      padding-right: 0.625rem;
      padding-left: 0.625rem;
    }
  }

  @media only screen and (width <= 640px) {
    .box-border.flex.justify-between {
      padding-right: 0.9375rem;
      padding-left: 0.9375rem;
    }
  }
</style>
