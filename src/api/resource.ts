import { request } from '@/utils/http'
import type { PageData } from '@/types/common/response'

export interface Query {
  page?: number
  per_page?: number
  keyword?: string
  status?: number
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  [key: string]: unknown
}

export function createResourceApi<T extends { id: number }, Input = Partial<T>>(base: string) {
  return {
    list: (params: Query = {}, signal?: AbortSignal) =>
      request<PageData<T>>(base, { params, signal }),
    get: (id: number) => request<T>(base + '/' + id),
    create: (data: Input) => request<T>(base, { method: 'POST', data }),
    update: (id: number, data: Partial<Input>) =>
      request<T>(base + '/' + id, { method: 'PATCH', data }),
    replace: (id: number, data: Input) => request<T>(base + '/' + id, { method: 'PUT', data }),
    remove: (id: number) => request<void>(base + '/' + id, { method: 'DELETE' }),
    removeMany: (ids: number[]) =>
      request<void>(base, { method: 'DELETE', params: { ids: ids.join(',') } })
  }
}
