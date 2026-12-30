import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ContainerWidthEnum } from '@/enums/appEnum'
import AppConfig from '@/config'
import { headerBarConfig } from '@/config/modules/headerBar'

/**
 * 设置项配置选项管理
 */
export function useSettingsConfig() {
  const { t } = useI18n()

  // 标签页风格选项
  const tabStyleOptions = computed(() => [
    {
      value: 'tab-default',
      label: t('默认')
    },
    {
      value: 'tab-card',
      label: t('卡片')
    },
    {
      value: 'tab-google',
      label: t('谷歌')
    }
  ])

  // 页面切换动画选项
  const pageTransitionOptions = computed(() => [
    {
      value: '',
      label: t('无动画')
    },
    {
      value: 'fade',
      label: t('淡入淡出')
    },
    {
      value: 'slide-left',
      label: t('左侧滑入')
    },
    {
      value: 'slide-bottom',
      label: t('下方滑入')
    },
    {
      value: 'slide-top',
      label: t('上方滑入')
    }
  ])

  // 圆角大小选项
  const customRadiusOptions = [
    { value: '0', label: '0' },
    { value: '0.25', label: '0.25' },
    { value: '0.5', label: '0.5' },
    { value: '0.75', label: '0.75' },
    { value: '1', label: '1' }
  ]

  // 容器宽度选项
  const containerWidthOptions = computed(() => [
    {
      value: ContainerWidthEnum.FULL,
      label: t('铺满'),
      icon: 'ri:expand-width-line'
    },
    {
      value: ContainerWidthEnum.BOXED,
      label: t('定宽'),
      icon: 'ri:contract-left-right-line'
    }
  ])

  // 盒子样式选项
  const boxStyleOptions = computed(() => [
    {
      value: 'border-mode',
      label: t('边框'),
      type: 'border-mode' as const
    },
    {
      value: 'shadow-mode',
      label: t('阴影'),
      type: 'shadow-mode' as const
    }
  ])

  // 从配置文件获取的选项
  const configOptions = {
    // 主题色彩选项
    mainColors: AppConfig.systemMainColor,

    // 主题风格选项
    themeList: AppConfig.settingThemeList,

    // 菜单布局选项
    menuLayoutList: AppConfig.menuLayoutList
  }

  // 基础设置项配置
  const basicSettingsConfig = computed(() => {
    // 定义所有基础设置项
    const allSettings = [
      {
        key: 'showWorkTab' as const,
        label: t('开启多标签栏'),
        type: 'switch' as const
      },
      {
        key: 'uniqueOpened' as const,
        label: t('侧边栏开启手风琴模式'),
        type: 'switch' as const
      },
      {
        key: 'showMenuButton' as const,
        label: t('显示折叠侧边栏按钮'),
        type: 'switch' as const,
        headerBarKey: 'menuButton' as const
      },
      {
        key: 'showFastEnter' as const,
        label: t('显示快速入口'),
        type: 'switch' as const,
        headerBarKey: 'fastEnter' as const
      },
      {
        key: 'showRefreshButton' as const,
        label: t('显示重载页面按钮'),
        type: 'switch' as const,
        headerBarKey: 'refreshButton' as const
      },
      {
        key: 'showCrumbs' as const,
        label: t('显示全局面包屑导航'),
        type: 'switch' as const,
        mobileHide: true,
        headerBarKey: 'breadcrumb' as const
      },
      {
        key: 'showLanguage' as const,
        label: t('显示多语言选择'),
        type: 'switch' as const,
        headerBarKey: 'language' as const
      },
      {
        key: 'showNprogress' as const,
        label: t('显示顶部进度条'),
        type: 'switch' as const
      },
      {
        key: 'colorWeak' as const,
        label: t('色弱模式'),
        type: 'switch' as const
      },
      {
        key: 'watermarkVisible' as const,
        label: t('全局水印'),
        type: 'switch' as const
      },
      {
        key: 'menuOpenWidth' as const,
        label: t('菜单宽度'),
        type: 'input-number' as const,
        min: 180,
        max: 320,
        step: 10,
        style: { width: '120px' },
        controlsPosition: 'right' as const
      },
      {
        key: 'tabStyle' as const,
        label: t('标签页风格'),
        type: 'select' as const,
        options: tabStyleOptions.value,
        style: { width: '120px' }
      },
      {
        key: 'pageTransition' as const,
        label: t('页面切换动画'),
        type: 'select' as const,
        options: pageTransitionOptions.value,
        style: { width: '120px' }
      },
      {
        key: 'customRadius' as const,
        label: t('自定义圆角'),
        type: 'select' as const,
        options: customRadiusOptions,
        style: { width: '120px' }
      }
    ]

    return allSettings.filter(
      ({ headerBarKey }) => !headerBarKey || headerBarConfig[headerBarKey].enabled
    )
  })

  return {
    // 选项配置
    tabStyleOptions,
    pageTransitionOptions,
    customRadiusOptions,
    containerWidthOptions,
    boxStyleOptions,
    configOptions,

    // 设置项配置
    basicSettingsConfig
  }
}
