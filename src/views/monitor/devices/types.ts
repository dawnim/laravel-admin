export const platforms: Record<string, string> = {
  android: 'Android',
  ios: 'iOS',
  pwa: 'PWA',
  web: '网页',
  weapp: '微信小程序'
}

export interface Summary {
  today: string
  total: number
  activated: number
  active: number
  weekly: number
  monthly: number
  access: { detail: boolean; identifier: boolean; errors: boolean }
}

export const breakdowns = {
  platforms: '平台',
  versions: '应用版本',
  resources: '资源版本',
  models: '设备型号',
  regions: '地区',
  channels: '分发渠道',
  systems: '系统版本'
}

export interface Overview
  extends Summary, Record<keyof typeof breakdowns, { name: string; total: number }[]> {
  trend: { date: string; activated: number; active: number }[]
  coverage: {
    platform: string
    version: string
    resource: boolean
    total: number
    updated: number
  }[]
}

export interface Retention {
  date: string
  total: number
  day1: number | null
  day3: number | null
  day7: number | null
  day30: number | null
}

export interface Device {
  id: number
  identifier: string
  platform: string
  manufacturer: string
  model: string
  os_version: string
  app_version: string
  resource_version: string
  first_version: string
  channel: string
  language: string
  timezone: string
  first_region: string
  last_region: string
  activated_at: number
  last_active_at: number
  user_count: number
}

export interface DeviceDetail {
  device: Device
  users: {
    unique_id: string
    name: string
    active: boolean
    first_login_at: number
    last_login_at: number
    login_count: number
  }[]
  today: string
  days: string[]
}
