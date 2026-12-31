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

/** 搜索与快捷入口只展示可见页面，隐藏的上级目录不再向下展开。 */
export function visibleMenuPages(items: AppRouteRecord[]): AppRouteRecord[] {
  return items.flatMap((item) => {
    if (item.meta.isHide) return []
    if (item.children?.length) return visibleMenuPages(item.children)
    return item.path.trim() ? [item] : []
  })
}
