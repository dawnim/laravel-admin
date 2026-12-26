export interface BaseResponse<T = unknown> {
  code: number
  message: string
  data: T
}

export interface PageData<T> {
  items: T[]
  page: number
  per_page: number
  total: number
}
