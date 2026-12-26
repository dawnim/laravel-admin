<!-- 全局搜索组件 -->
<template>
  <div class="layout-search">
    <ElDialog
      v-model="showSearchDialog"
      width="600"
      :show-close="false"
      :lock-scroll="false"
      modal-class="search-modal"
      @closed="searchVal = ''"
      @open-auto-focus="searchInput?.focus()"
    >
      <ElInput
        v-model.trim="searchVal"
        :placeholder="$t('搜索页面')"
        @keydown="navigate"
        ref="searchInput"
        :prefix-icon="Search"
        class="h-12"
      >
        <template #suffix>
          <div
            class="h-4.5 flex-cc rounded border border-g-300 dark:!bg-g-200/50 !bg-box px-1.5 text-g-500"
          >
            <SvgIcon icon="ri:corner-down-left-line" />
          </div>
        </template>
      </ElInput>
      <ElScrollbar class="mt-5" max-height="370px" ref="searchResultScrollbar" always>
        <p v-if="!searchVal && results.length" class="mb-1.5 text-xs text-g-500">
          {{ $t('搜索历史') }}
        </p>
        <div
          v-for="(item, index) in results"
          :key="item.path"
          class="mt-2 h-12 c-p flex-cb rounded-custom-sm bg-g-200/80 px-4 text-sm"
          :class="[
            searchVal ? 'text-g-700' : 'text-g-800',
            { 'highlighted !bg-theme/70 !text-white': index === highlightedIndex }
          ]"
          @click="select(item)"
          @mousemove="highlightedIndex = index"
        >
          <span class="truncate">{{ formatMenuTitle(item.meta.title) }}</span>
          <button
            v-if="!searchVal"
            type="button"
            class="size-5 shrink-0 rounded-full flex-cc c-p"
            :class="{ 'text-g-500': index !== highlightedIndex }"
            :aria-label="$t('移除')"
            @mousedown.prevent
            @click.stop="userStore.searchHistory.splice(index, 1)"
          >
            <SvgIcon icon="ri:close-large-fill" class="text-xs" />
          </button>
          <SvgIcon v-else-if="index === highlightedIndex" icon="ri:corner-down-left-line" />
        </div>
      </ElScrollbar>

      <template #footer>
        <div class="dialog-footer box-border flex-c border-t-d pt-4.5 pb-1">
          <div class="flex-cc">
            <SvgIcon icon="ri:corner-down-left-line" class="keyboard" />
            <span class="mr-3.5 text-xs text-g-700">{{ $t('选择') }}</span>
          </div>
          <div class="flex-c">
            <SvgIcon icon="ri:arrow-up-wide-fill" class="keyboard" />
            <SvgIcon icon="ri:arrow-down-wide-fill" class="keyboard" />
            <span class="mr-3.5 text-xs text-g-700">{{ $t('切换') }}</span>
          </div>
          <div class="flex-c">
            <i class="keyboard !w-8 flex-cc"><p class="text-[10px] font-medium">ESC</p></i>
            <span class="mr-3.5 text-xs text-g-700">{{ $t('关闭') }}</span>
          </div>
        </div>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { Search } from '@element-plus/icons-vue'
  import { useEventListener } from '@vueuse/core'
  import type { InputInstance, ScrollbarInstance } from 'element-plus'
  import { useHeaderBar } from '@/hooks/core/useHeaderBar'
  import { useMenuStore } from '@/store/modules/menu'
  import { useUserStore } from '@/store/modules/user'
  import type { AppRouteRecord } from '@/types/router'
  import { handleMenuJump } from '@/utils/navigation'
  import { formatMenuTitle } from '@/utils/router'
  import { mittBus } from '@/utils/sys'

  defineOptions({ name: 'GlobalSearch' })

  const userStore = useUserStore()
  const menuStore = useMenuStore()
  const { shouldShowGlobalSearch } = useHeaderBar()
  const showSearchDialog = ref(false)
  const searchVal = ref('')
  const searchInput = ref<InputInstance>()
  const searchResultScrollbar = ref<ScrollbarInstance>()
  const highlightedIndex = ref(0)

  const { visibleMenus } = storeToRefs(menuStore)

  watch(
    visibleMenus,
    (items) => {
      const visible = new Map(items.map((item) => [item.name, item]))
      userStore.setSearchHistory(
        userStore.searchHistory.flatMap((item) => visible.get(item.name) ?? [])
      )
    },
    { immediate: true }
  )

  const results = computed(() => {
    const query = searchVal.value.toLowerCase()
    if (!query) return userStore.searchHistory
    return visibleMenus.value.filter((item) =>
      formatMenuTitle(item.meta.title).toLowerCase().includes(query)
    )
  })

  watch([showSearchDialog, searchVal, () => results.value.length], () => {
    highlightedIndex.value = 0
    searchResultScrollbar.value?.setScrollTop(0)
  })

  function openSearchDialog() {
    if (!shouldShowGlobalSearch.value || userStore.isLock) return false
    showSearchDialog.value = true
    searchInput.value?.focus()
    return true
  }

  function select(item: AppRouteRecord) {
    showSearchDialog.value = false
    const history = userStore.searchHistory.filter((entry) => entry.path !== item.path)
    userStore.setSearchHistory([item, ...history].slice(0, 10))
    handleMenuJump(item)
  }

  async function navigate(event: Event) {
    if (!(event instanceof KeyboardEvent) || event.isComposing || !results.value.length) return
    if (event.key === 'Enter') {
      event.preventDefault()
      select(results.value[highlightedIndex.value])
      return
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    const step = event.key === 'ArrowUp' ? -1 : 1
    const count = results.value.length
    highlightedIndex.value = (highlightedIndex.value + step + count) % count
    await nextTick()
    searchResultScrollbar.value?.wrapRef
      ?.querySelector('.highlighted')
      ?.scrollIntoView({ block: 'nearest' })
  }

  const isMac = navigator.platform.startsWith('Mac')
  useEventListener(document, 'keydown', (event) => {
    if (!(isMac ? event.metaKey : event.ctrlKey) || event.key.toLowerCase() !== 'k') return
    if (openSearchDialog()) event.preventDefault()
  })
  onMounted(() => mittBus.on('openSearchDialog', openSearchDialog))
  onUnmounted(() => mittBus.off('openSearchDialog', openSearchDialog))
</script>
<style lang="scss" scoped>
  .layout-search {
    :deep(.search-modal) {
      background-color: rgb(0 0 0 / 20%);
    }

    :deep(.el-dialog__body) {
      padding: 5px 0 0 !important;
    }

    :deep(.el-dialog__header) {
      padding: 0;
    }

    .el-input {
      :deep(.el-input__wrapper) {
        background-color: var(--art-gray-200);
        border: 1px solid var(--default-border-dashed);
        border-radius: calc(var(--custom-radius) / 2 + 2px) !important;
        box-shadow: none;
      }

      :deep(.el-input__inner) {
        color: var(--art-gray-800) !important;
      }
    }
  }

  .dark .layout-search {
    .el-input {
      :deep(.el-input__wrapper) {
        background-color: #333;
        border: 1px solid #4c4d50;
      }
    }

    :deep(.search-modal) {
      background-color: rgb(23 23 26 / 60%);
      backdrop-filter: none;
    }

    :deep(.el-dialog) {
      background-color: #252526;
    }
  }
</style>

<style scoped>
  @reference '@styles/core/tailwind.css';

  .keyboard {
    @apply mr-2
    box-border
    h-5
    w-5.5
    rounded
    border
    border-g-400
    px-1
    text-g-500
    shadow-[0_2px_0_var(--default-border-dashed)]
    last-of-type:mr-1.5;
  }
</style>
