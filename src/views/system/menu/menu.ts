import type { Menu } from '@/api/auth'
import { request } from '@/utils/http'

export function menuFields(row: Menu) {
  return {
    key: row.key,
    path: row.path,
    type: row.type,
    title: row.title,
    icon: row.icon,
    status: row.status,
    parent_key: row.parent_key || '',
    sort: row.sort,
    is_iframe: row.is_iframe,
    is_hidden: row.is_hidden,
    is_keep_alive: row.is_keep_alive,
    is_fixed_tab: row.is_fixed_tab,
    is_full_page: row.is_full_page
  }
}

export function saveMenu(data: ReturnType<typeof menuFields>, id?: number) {
  return request(id ? '/menus/' + id : '/menus', { method: id ? 'PUT' : 'POST', data })
}
