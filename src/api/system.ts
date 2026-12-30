import { createResourceApi } from './resource'
import { buildTree } from '@/utils/tree'
import type { UserInfo } from './auth'

export type Entity = {
  id: number
  name: string
  code: string
  status: number
  sort: number
  remark: string
  created_at: number
}
export type Department = Entity & { parent_id: number; leader: string; children?: Department[] }
export type Role = Entity & {
  level: number
  scope: string
  permissions: string[]
  department_ids: number[]
}
export type AdminUser = UserInfo & {
  status: number
  role_ids: number[]
  position_ids: number[]
  created_at: number
  last_login_at: number
}

export const departments = createResourceApi<Department>('/departments')
export const roles = createResourceApi<Role>('/roles')
export const positions = createResourceApi<Entity>('/positions')
export const users = createResourceApi<AdminUser>('/users')

export const entityForm = () => ({ name: '', code: '', remark: '', sort: 100, status: 1 })

export function departmentTree(rows: Department[], exclude?: number): Department[] {
  return buildTree(rows, exclude)
}
