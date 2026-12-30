<!-- 设置操作按钮 -->
<template>
  <div
    class="mt-10 flex gap-8 border-t border-[var(--default-border)] bg-[var(--art-bg-color)] pt-5"
  >
    <ElButton type="primary" class="flex-1 !h-8" @click="handleCopyConfig">
      {{ $t('复制配置') }}
    </ElButton>
    <ElButton type="danger" plain class="flex-1 !h-8" @click="handleResetConfig">
      {{ $t('重置配置') }}
    </ElButton>
  </div>
  <div class="mt-3 text-center">
    <ElButton link @click="reset">{{ t('清理个人偏好') }}</ElButton>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { storageKey } from '@/utils/storage'

  import { useSettingStore } from '@/store/modules/setting'
  import { SETTING_DEFAULT_CONFIG } from '@/config/setting'
  import { useClipboard } from '@vueuse/core'
  import { useI18n } from 'vue-i18n'

  defineOptions({ name: 'SettingActions' })

  const { t } = useI18n()
  const settingStore = useSettingStore()
  const { copy, copied } = useClipboard()

  /** 枚举映射表 */
  const ENUM_MAPS = {
    menuType: {
      left: 'MenuTypeEnum.LEFT',
      top: 'MenuTypeEnum.TOP',
      'top-left': 'MenuTypeEnum.TOP_LEFT',
      'dual-menu': 'MenuTypeEnum.DUAL_MENU'
    },
    systemTheme: {
      auto: 'SystemThemeEnum.AUTO',
      light: 'SystemThemeEnum.LIGHT',
      dark: 'SystemThemeEnum.DARK'
    },
    menuTheme: {
      design: 'MenuThemeEnum.DESIGN',
      light: 'MenuThemeEnum.LIGHT',
      dark: 'MenuThemeEnum.DARK'
    },
    containerWidth: {
      '100%': 'ContainerWidthEnum.FULL',
      '1200px': 'ContainerWidthEnum.BOXED'
    }
  } as const

  /** 配置项定义 */
  interface ConfigItem {
    comment: string
    key: keyof typeof SETTING_DEFAULT_CONFIG
    enumMap?: Record<string, string>
  }

  const CONFIG_ITEMS: ConfigItem[] = [
    { comment: '菜单类型', key: 'menuType', enumMap: ENUM_MAPS.menuType },
    { comment: '菜单展开宽度', key: 'menuOpenWidth' },
    { comment: '菜单是否展开', key: 'menuOpen' },
    { comment: '双菜单是否显示文本', key: 'dualMenuShowText' },
    { comment: '系统主题类型', key: 'systemThemeType', enumMap: ENUM_MAPS.systemTheme },
    { comment: '系统主题模式', key: 'systemThemeMode', enumMap: ENUM_MAPS.systemTheme },
    { comment: '菜单风格', key: 'menuThemeType', enumMap: ENUM_MAPS.menuTheme },
    { comment: '系统主题颜色', key: 'systemThemeColor' },
    { comment: '是否显示菜单按钮', key: 'showMenuButton' },
    { comment: '是否显示快速入口', key: 'showFastEnter' },
    { comment: '是否显示刷新按钮', key: 'showRefreshButton' },
    { comment: '是否显示面包屑', key: 'showCrumbs' },
    { comment: '是否显示工作台标签', key: 'showWorkTab' },
    { comment: '是否显示语言切换', key: 'showLanguage' },
    { comment: '是否显示进度条', key: 'showNprogress' },
    { comment: '是否显示设置引导', key: 'showSettingGuide' },
    { comment: '是否显示水印', key: 'watermarkVisible' },
    { comment: '是否自动关闭', key: 'autoClose' },
    { comment: '是否唯一展开', key: 'uniqueOpened' },
    { comment: '是否色弱模式', key: 'colorWeak' },
    { comment: '是否刷新', key: 'refresh' },
    { comment: '边框模式', key: 'boxBorderMode' },
    { comment: '页面过渡效果', key: 'pageTransition' },
    { comment: '标签页样式', key: 'tabStyle' },
    { comment: '自定义圆角', key: 'customRadius' },
    { comment: '容器宽度', key: 'containerWidth', enumMap: ENUM_MAPS.containerWidth }
  ]

  const generateConfigCode = () => {
    const lines = ['export const SETTING_DEFAULT_CONFIG = {']
    for (const { comment, key, enumMap } of CONFIG_ITEMS) {
      const value = settingStore[key]
      const code = enumMap?.[String(value)] ?? JSON.stringify(value)
      lines.push(`  /** ${comment} */`, `  ${key}: ${code},`)
    }
    return [...lines, '}'].join('\n')
  }

  /**
   * 复制配置到剪贴板
   */
  const handleCopyConfig = async () => {
    try {
      const configText = generateConfigCode()
      await copy(configText)

      if (copied.value) {
        ElMessage.success({
          message: t('配置已复制到剪贴板，可粘贴到src/config/setting.ts文件中'),
          duration: 3000
        })
      }
    } catch (error) {
      console.error('复制配置失败:', error)
      ElMessage.error(t('复制失败，请重试'))
    }
  }

  function handleResetConfig() {
    settingStore.$reset()
    location.reload()
  }

  async function reset() {
    const ok = await ElMessageBox.confirm(
      t('将重置当前浏览器的主题、布局、语言和已打开标签，保留登录状态。'),
      t('清理个人偏好'),
      { type: 'warning' }
    ).catch(() => false)
    if (!ok) return
    for (const key of ['setting', 'theme', 'worktab', 'user'])
      localStorage.removeItem(storageKey(key))
    location.reload()
  }
</script>
