import type { Menu } from '@/api/auth'
import type { AppRouteRecord } from '@/types/router'

export function buildMenuRoutes(rows: Menu[], home: string, top = true): AppRouteRecord[] {
  return rows
    .filter((row) => row.type !== 'button')
    .map((row) => {
      const children = row.children?.length ? buildMenuRoutes(row.children, home, false) : undefined
      const embedded = row.type === 'link' && row.is_iframe
      return {
        name: row.key,
        path: embedded ? '/outside/' + row.key : row.path,
        component: row.path,
        meta: {
          title: row.title,
          icon: row.icon,
          isHide: row.is_hidden || children?.every((child) => child.meta.isHide),
          keepAlive: !children && row.is_keep_alive,
          fixedTab: row.path === home || row.is_fixed_tab,
          isFullPage: row.is_full_page,
          isIframe: embedded,
          isFirstLevel: top && !children,
          link: row.type === 'link' && /^https?:\/\//i.test(row.path) ? row.path : undefined
        },
        children
      }
    })
}

/** 目录跳转只选择可见子项，隐藏页仍可通过路由直接访问。 */
export const isNavigableMenuItem = (menuItem: AppRouteRecord): boolean => {
  return !!menuItem.path?.trim() && !menuItem.meta?.isHide
}

/** 搜索与快捷入口只展示可见页面，隐藏的上级目录不再向下展开。 */
export function visibleMenuPages(items: AppRouteRecord[]): AppRouteRecord[] {
  return items.flatMap((item) => {
    if (item.meta.isHide) return []
    if (item.children?.length) return visibleMenuPages(item.children)
    return item.path ? [item] : []
  })
}

/**
 * 标准化路径格式
 * @param path 路径
 * @returns 标准化后的路径
 */
const normalizePath = (path: string): string => {
  return path.startsWith('/') ? path : `/${path}`
}

/**
 * 递归获取菜单的第一个有效路径
 * @param menuList 菜单列表
 * @returns 第一个有效路径，如果没有找到则返回空字符串
 */
export const getFirstMenuPath = (menuList: AppRouteRecord[]): string => {
  if (!Array.isArray(menuList) || menuList.length === 0) {
    return ''
  }

  for (const menuItem of menuList) {
    if (!isNavigableMenuItem(menuItem)) {
      continue
    }

    // 如果有子菜单，优先查找子菜单
    if (menuItem.children?.length) {
      const childPath = getFirstMenuPath(menuItem.children)
      if (childPath) {
        return childPath
      }
    }

    // 返回当前菜单项的标准化路径
    return normalizePath(menuItem.path!)
  }

  return ''
}
