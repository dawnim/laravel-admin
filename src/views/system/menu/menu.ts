import type { Menu } from '@/api/auth'
import type { Query } from '@/api/resource'
import { $t as t } from '@/locales'
import { request } from '@/utils/http'

export function menuView() {
  return {
    open: new Set<string>(),
    fields: new Set<string>(),
    active: {} as Record<string, string>
  }
}

export function menuTree(rows: Menu[], query: Query) {
  const [title, path] = [query.title, query.path].map((value) =>
    String(value || '')
      .trim()
      .toLowerCase()
  )
  const branches: string[] = []
  const pages = new Map<string, Menu>()
  const matches = menuView()
  const eligible = (row: Menu) =>
    (!query.status || row.status === query.status) && (!query.type || row.type === query.type)
  const match = (row: Menu, parent = '') =>
    eligible(row) &&
    (parent + t(row.title)).toLowerCase().includes(title) &&
    [row.path, row.key].some((value) => value.toLowerCase().includes(path))

  function visit(items: Menu[], include = false): Menu[] {
    return items.flatMap((row) => {
      const hit = include || match(row)
      if (row.type === 'directory') {
        const children = visit(row.children || [], hit && !query.type && !query.status)
        if (!children.length && !hit) return []
        if (children.length) {
          branches.push(row.key)
          matches.open.add(row.key)
        }
        return [{ ...row, children }]
      }
      if (row.type !== 'page') return hit ? [row] : []
      if (!hit) {
        const button = row.children?.find((item) => match(item, t(row.title)))
        let field: string | undefined
        if (eligible(row)) {
          for (const f of row.field_permissions || []) {
            field = Object.values(f.actions).find((key) => {
              const label = [t('字段权限'), t(f.title), f.name, key].join(' ').toLowerCase()
              return (
                (label.includes(title) || t(row.title).toLowerCase().includes(title)) &&
                label.includes(path)
              )
            })
            if (field) break
          }
        }
        if (!button && !field) return []
        if (button) matches.open.add(row.key)
        if (field) matches.fields.add(row.key)
        matches.active[row.key] = field || button!.key
      }
      if (row.children?.length) {
        pages.set(row.key, row)
        branches.push(row.key)
      }
      return [row]
    })
  }
  return { items: visit(rows), pages, branches, matches }
}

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
