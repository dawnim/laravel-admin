/**
 * 导航跳转工具模块
 *
 * 提供统一的页面跳转和导航功能
 *
 * ## 主要功能
 *
 * - 外部链接打开（新窗口）
 * - 菜单项跳转处理（支持内部路由和外部链接）
 * - iframe 页面跳转支持
 * - 递归查找并跳转到第一个可见的子菜单
 * - 智能判断跳转目标类型（外部链接/内部路由）
 *
 * @module utils/navigation/jump
 * @author Art Design Pro Team
 */
import { AppRouteRecord } from '@/types/router'
import { router } from '@/router'
import { visibleMenuPages } from './route'

// 打开外部链接
export const openExternalLink = (link: string) => {
  window.open(link, '_blank', 'noopener,noreferrer')
}

// 双列布局点击目录时，沿用搜索和快捷入口的可见范围及子项的内嵌设置。
export function handleMenuJump(item: AppRouteRecord, jumpToFirst = false) {
  const target =
    jumpToFirst && item.children?.length ? (visibleMenuPages(item.children)[0] ?? item) : item
  const { link, isIframe } = target.meta
  if (link && !isIframe) return openExternalLink(link)
  return router.push(target.path)
}
