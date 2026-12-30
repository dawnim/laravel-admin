import type { DefineComponent } from 'vue'
import type { AxiosRequestConfig } from 'axios'
import type { Attachment } from './index'
export { SvgIcon } from './index'
export type { Attachment }
export const ImageGallery: DefineComponent<{
  images: string[]
  mode?: 'auto' | 'compact' | 'square'
  locale?: 'zh' | 'en'
  onSelect?: (index: number) => void
}>
export function uploadFiles(
  request: <T>(url: string, config: AxiosRequestConfig) => Promise<T>,
  files: File[],
  onProgress?: (percent: number) => void,
  category_id?: number,
  options?: { scope?: 'personal'; onFile?: (item: Attachment, file: File) => void }
): Promise<Attachment[]>
export function fileSize(bytes: number): string
export const imageAccept: string
export function isImage(mime: string): boolean
export function imageAddress(value: string, origin?: string): boolean
export function sharedAttachmentPath(url: string, origin?: string): string | undefined
export function avatarInitial(name: string): string
export function avatarStyle(userId: number): { backgroundColor: string; color: string }
