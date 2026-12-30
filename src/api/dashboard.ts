import { request } from '@/utils/http'

export type Metric = 'logins' | 'operations'

export interface DataPoint {
  date: string
  logins: number
  operations: number
}
export interface Summary {
  users: number
  attachments: number
  logins: number
  operations: number
  trend: DataPoint[]
  yearly: DataPoint[]
  recent: {
    id: number
    username: string
    ip: string
    ip_location?: string
    status: number
    created_at: number
  }[]
}

export function dashboard() {
  return request<Summary>('/dashboard', {
    params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
  })
}
