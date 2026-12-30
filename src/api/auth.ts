import { request } from '@/utils/http'

export interface UserInfo {
  id: number
  username: string
  name: string
  avatar: string
  phone: string
  email: string
  roles: string[]
  permissions: string[]
  field_access?: Record<string, string[]>
  department_id: number
  department: string
  super_admin: boolean
  level: number
  home_path: string
  gender: number
  bio: string
  remark: string
}

export type FieldAction = 'read' | 'write' | 'filter' | 'sort' | 'export'

export interface FieldPermission {
  name: string
  title: string
  actions: Partial<Record<FieldAction, string>>
}

export interface Menu {
  id?: number
  type: 'directory' | 'page' | 'button' | 'link'
  key: string
  parent_key: string
  title: string
  path: string
  icon: string
  source: 'system' | 'app' | 'custom'
  sort: number
  status: number
  is_iframe: boolean
  is_hidden: boolean
  is_fixed_tab: boolean
  is_keep_alive: boolean
  is_full_page: boolean
  field_permissions?: FieldPermission[]
  children?: Menu[]
}

export interface Login {
  username: string
  password: string
  remember: boolean
  captcha?: string
  captcha_id?: string
}

export const captcha = () => request<{ enabled: boolean; id?: string; image?: string }>('/captcha')
export const login = (data: Login) => request<{ token: string }>('/login', { method: 'POST', data })
export const logout = () => request<void>('/logout', { method: 'POST' })
export const profile = () => request<UserInfo>('/me')
export const menus = () => request<Menu[]>('/menus')
