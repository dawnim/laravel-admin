import axios, { type AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { options } from '@/config/options'
import { useUserStore } from '@/store/modules/user'
import { $t } from '@/locales'
import type { BaseResponse } from '@/types/common/response'

export class RequestError extends Error {
  readonly name = 'RequestError'
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message)
  }
}

async function transport<T>(url: string, config: AxiosRequestConfig) {
  const user = useUserStore()
  const token = user.token
  try {
    const response = await axios.request<T>({
      timeout: 15000,
      ...config,
      baseURL: options.baseURL,
      url,
      allowAbsoluteUrls: false,
      headers: {
        'Accept-Language': user.language,
        ...config.headers,
        ...(token ? { Authorization: 'Bearer ' + token } : {})
      }
    })
    if (token !== user.token) throw new axios.CanceledError()
    return response
  } catch (error) {
    if (!axios.isAxiosError(error) || axios.isCancel(error)) throw error
    const { status, data } = error.response || {}
    if (token !== user.token) throw new axios.CanceledError()
    if (status === 401 && token) user.clear()
    const body =
      data instanceof Blob && data.type.includes('json') ? JSON.parse(await data.text()) : data
    const message = body?.message || $t('请求失败，请稍后重试')
    ElMessage.error(message)
    throw new RequestError(message, status)
  }
}

export async function request<T>(url: string, config: AxiosRequestConfig = {}): Promise<T> {
  const { data, status } = await transport<BaseResponse<T>>(url, config)
  return status === 204 ? (undefined as T) : data.data
}

// 同一请求可能立即得到文件，也可能由服务端转为后台任务。
export async function requestFile(url: string, name: string, config: AxiosRequestConfig = {}) {
  const { data, status, headers } = await transport<Blob>(url, {
    timeout: 120000,
    ...config,
    responseType: 'blob'
  })
  if (status === 202) return JSON.parse(await data.text()).data as { id: number; url: string }
  const utf8 = headers['content-disposition']?.match(/filename\*=UTF-8''([^;]+)/i)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = utf8 ? decodeURIComponent(utf8[1]) : name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export async function requestBlob(url: string, signal?: AbortSignal) {
  return (await transport<Blob>(url, { responseType: 'blob', timeout: 120000, signal })).data
}
