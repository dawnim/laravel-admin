<!-- 顶部栏 -->
<template>
  <div
    class="w-full bg-[var(--default-bg-color)]"
    :class="[
      tabStyle === 'tab-card' || tabStyle === 'tab-google' ? 'mb-5 max-sm:mb-3 !bg-box' : ''
    ]"
  >
    <div
      class="relative box-border flex-b h-15 leading-15 select-none"
      :class="[
        tabStyle === 'tab-card' || tabStyle === 'tab-google'
          ? 'border-b border-[var(--art-card-border)]'
          : ''
      ]"
    >
      <div class="flex-c flex-1 min-w-0 leading-15" style="display: flex">
        <!-- 系统信息  -->
        <div class="flex-c c-p" @click="toHome" v-if="isTopMenu">
          <Logo class="pl-4.5" />
          <p v-if="width >= 1400" class="my-0 mx-2 ml-2 text-lg">{{ AppConfig.systemInfo.name }}</p>
        </div>

        <Logo class="!hidden pl-3.5 overflow-hidden align-[-0.15em] fill-current" @click="toHome" />

        <!-- 菜单按钮 -->
        <IconButton
          v-if="isLeftMenu && shouldShowMenuButton"
          icon="ri:menu-2-fill"
          :title="$t('展开或收起菜单')"
          class="ml-3 max-sm:ml-[7px]"
          @click="visibleMenu"
        />

        <!-- 刷新按钮 -->
        <IconButton
          v-if="shouldShowRefreshButton"
          icon="ri:refresh-line"
          :title="$t('刷新')"
          class="!ml-3 refresh-btn max-sm:!hidden"
          :style="{ marginLeft: !isLeftMenu ? '10px' : '0' }"
          @click="refresh"
        />

        <ElDropdown
          v-if="shouldShowFastEnter && width >= fastEnterMinWidth && shortcuts.length"
          trigger="click"
        >
          <IconButton icon="ri:function-line" class="ml-3" :title="$t('快速入口')" />
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem
                v-for="item in shortcuts"
                :key="item.path"
                @click="handleMenuJump(item, true)"
              >
                <SvgIcon :icon="item.meta.icon" class="mr-2" />
                {{ $t(item.meta.title) }}
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <!-- 面包屑 -->
        <Breadcrumb
          v-if="(shouldShowBreadcrumb && isLeftMenu) || (shouldShowBreadcrumb && isDualMenu)"
        />

        <!-- 顶部菜单 -->
        <HorizontalMenu v-if="isTopMenu" :list="menuList" />

        <!-- 混合菜单-顶部 -->
        <MixedMenu v-if="isTopLeftMenu" :list="menuList" />
      </div>

      <div class="flex-c gap-2.5 shrink-0 min-w-0" :class="{ 'max-2xl:gap-1': isTopLeftMenu }">
        <component v-if="options.header.right" :is="options.header.right" :user="userStore.info" />
        <template v-else>
          <component
            v-if="options.header.before"
            :is="options.header.before"
            :user="userStore.info"
          />
          <!-- 搜索 -->
          <IconButton
            v-if="shouldShowGlobalSearch && isTopLeftMenu && width < 1400"
            icon="ri:search-line"
            :title="$t('搜索')"
            class="max-md:!hidden"
            @click="openSearchDialog"
          />
          <button
            v-else-if="shouldShowGlobalSearch"
            type="button"
            class="flex-cb w-40 h-9 px-2.5 c-p border border-g-400 rounded-custom-sm max-md:!hidden"
            @click="openSearchDialog"
          >
            <span class="flex-c">
              <SvgIcon icon="ri:search-line" class="text-sm text-g-500" />
              <span class="ml-1 text-xs font-normal text-g-500">{{ $t('搜索') }}</span>
            </span>
            <span class="flex-c h-5 px-1.5 text-g-500/80 border border-g-400 rounded">
              <SvgIcon v-if="isMac" icon="ri:command-fill" class="text-xs" />
              <span v-else class="text-xs">Ctrl</span>
              <span class="ml-0.5 text-xs">K</span>
            </span>
          </button>

          <!-- 全屏按钮 -->
          <IconButton
            v-if="shouldShowFullscreen"
            :title="isFullscreen ? $t('退出全屏') : $t('全屏')"
            :icon="isFullscreen ? 'ri:fullscreen-exit-line' : 'ri:fullscreen-fill'"
            :class="[!isFullscreen ? 'full-screen-btn' : 'exit-full-screen-btn', 'ml-3']"
            class="max-md:!hidden"
            @click="toggleFullScreen"
          />

          <IconButton
            v-if="router.hasRoute('admin.exports')"
            icon="ri:download-line"
            class="max-md:!hidden"
            :title="$t('导出数据')"
            @click="router.push('/exports')"
          />
          <Inbox
            v-if="shouldShowNotification || shouldShowChat"
            :notifications="shouldShowNotification"
            :messages="shouldShowChat"
          />
          <!-- 国际化按钮 -->
          <ElDropdown
            @command="changeLanguage"
            popper-class="langDropDownStyle"
            v-if="shouldShowLanguage"
          >
            <IconButton
              icon="ri:translate-2"
              :title="$t('切换语言')"
              class="language-btn text-[19px]"
            />
            <template #dropdown>
              <ElDropdownMenu>
                <div v-for="item in languageOptions" :key="item.value" class="lang-btn-item">
                  <ElDropdownItem
                    :command="item.value"
                    :class="{ 'is-selected': locale === item.value }"
                  >
                    <span class="menu-txt">{{ item.label }}</span>
                    <SvgIcon icon="ri:check-fill" v-if="locale === item.value" />
                  </ElDropdownItem>
                </div>
              </ElDropdownMenu>
            </template>
          </ElDropdown>

          <!-- 设置按钮 -->
          <div v-if="shouldShowSettings">
            <ElPopover placement="bottom-start" :width="190" :offset="0">
              <template #reference>
                <div class="flex-cc">
                  <IconButton
                    icon="ri:settings-line"
                    :title="$t('设置')"
                    class="setting-btn"
                    @click="openSetting"
                  />
                </div>
              </template>
              <template #default>
                <p
                  >{{ $t('点击这里查看')
                  }}<span :style="{ color: systemThemeColor }"> {{ $t('主题风格') }} </span>、
                  <span :style="{ color: systemThemeColor }"> {{ $t('开启顶栏菜单') }} </span
                  >{{ $t('等更多配置') }}
                </p>
              </template>
            </ElPopover>
          </div>

          <!-- 主题切换按钮 -->
          <ThemeButton v-if="shouldShowThemeToggle" />

          <!-- 用户头像、菜单 -->

          <UserMenu />
          <component
            v-if="options.header.after"
            :is="options.header.after"
            :user="userStore.info"
          />
        </template>
      </div>
    </div>

    <!-- 标签页 -->
    <WorkTab />
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { options } from '@/config/options'
  import { useRouter } from 'vue-router'
  import { useFullscreen, useWindowSize } from '@vueuse/core'
  import { LanguageEnum, MenuTypeEnum } from '@/enums/appEnum'
  import { useSettingStore } from '@/store/modules/setting'
  import { useUserStore } from '@/store/modules/user'
  import { useMenuStore } from '@/store/modules/menu'
  import AppConfig from '@/config'
  import { languageOptions } from '@/locales'
  import { mittBus } from '@/utils/sys'
  import { handleMenuJump } from '@/utils/navigation'
  import ThemeButton from '@/components/core/widget/theme-button/index.vue'
  import { useCommon } from '@/hooks/core/useCommon'
  import { useHeaderBar } from '@/hooks/core/useHeaderBar'
  import Inbox from './widget/Inbox.vue'
  import UserMenu from './widget/UserMenu.vue'

  defineOptions({ name: 'HeaderBar' })

  // 检测操作系统类型
  const isMac = navigator.platform.startsWith('Mac')

  const router = useRouter()
  const { locale } = useI18n()
  const { width } = useWindowSize()

  const settingStore = useSettingStore()
  const userStore = useUserStore()
  const menuStore = useMenuStore()

  // 顶部栏功能配置
  const {
    shouldShowMenuButton,
    shouldShowRefreshButton,
    shouldShowFastEnter,
    fastEnterMinWidth,
    shouldShowBreadcrumb,
    shouldShowGlobalSearch,
    shouldShowFullscreen,
    shouldShowNotification,
    shouldShowChat,
    shouldShowLanguage,
    shouldShowSettings,
    shouldShowThemeToggle
  } = useHeaderBar()

  const { menuOpen, systemThemeColor, showSettingGuide, menuType, tabStyle } =
    storeToRefs(settingStore)

  const { language } = storeToRefs(userStore)
  const { menuList } = storeToRefs(menuStore)

  const shortcuts = computed(() => menuStore.shortcuts.slice(0, 8))
  // 菜单类型判断
  const isLeftMenu = computed(() => menuType.value === MenuTypeEnum.LEFT)
  const isDualMenu = computed(() => menuType.value === MenuTypeEnum.DUAL_MENU)
  const isTopMenu = computed(() => menuType.value === MenuTypeEnum.TOP)
  const isTopLeftMenu = computed(() => menuType.value === MenuTypeEnum.TOP_LEFT)

  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()

  onMounted(() => {
    initLanguage()
  })

  /**
   * 切换全屏状态
   */
  const toggleFullScreen = (): void => {
    toggleFullscreen()
  }

  /**
   * 切换菜单显示/隐藏状态
   */
  const visibleMenu = (): void => {
    settingStore.setMenuOpen(!menuOpen.value)
  }

  const { homePath, refresh } = useCommon()

  /**
   * 跳转到首页
   */
  const toHome = (): void => {
    router.push(homePath.value)
  }

  /**
   * 初始化语言设置
   */
  const initLanguage = (): void => {
    locale.value = language.value
  }

  /**
   * 切换系统语言
   * @param {LanguageEnum} lang - 目标语言类型
   */
  const changeLanguage = async (lang: LanguageEnum): Promise<void> => {
    if (locale.value === lang) return
    locale.value = lang
    await userStore.setLanguage(lang)
  }

  /**
   * 打开设置面板
   */
  const openSetting = (): void => {
    mittBus.emit('openSetting')

    // 隐藏设置引导提示
    if (showSettingGuide.value) {
      settingStore.hideSettingGuide()
    }
  }

  /**
   * 打开全局搜索对话框
   */
  const openSearchDialog = (): void => {
    mittBus.emit('openSearchDialog')
  }
</script>

<style lang="scss" scoped>
  /* Custom animations */
  @keyframes rotate180 {
    0% {
      transform: rotate(0);
    }

    100% {
      transform: rotate(180deg);
    }
  }

  @keyframes expand {
    0% {
      transform: scale(1);
    }

    50% {
      transform: scale(1.1);
    }

    100% {
      transform: scale(1);
    }
  }

  @keyframes shrink {
    0% {
      transform: scale(1);
    }

    50% {
      transform: scale(0.9);
    }

    100% {
      transform: scale(1);
    }
  }

  @keyframes moveUp {
    0% {
      transform: translateY(0);
    }

    50% {
      transform: translateY(-3px);
    }

    100% {
      transform: translateY(0);
    }
  }

  /* Hover animation classes */
  .refresh-btn:hover :deep(.art-svg-icon) {
    animation: rotate180 0.5s;
  }

  .language-btn:hover :deep(.art-svg-icon) {
    animation: moveUp 0.4s;
  }

  .setting-btn:hover :deep(.art-svg-icon) {
    animation: rotate180 0.5s;
  }

  .full-screen-btn:hover :deep(.art-svg-icon) {
    animation: expand 0.6s forwards;
  }

  .exit-full-screen-btn:hover :deep(.art-svg-icon) {
    animation: shrink 0.6s forwards;
  }
</style>
