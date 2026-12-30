import { uploadFiles as transfer, type Attachment } from '../media/upload'
import { $t as t } from '@/locales'
import { apiOrigin } from '@/config/options'
import { sharedAttachmentPath } from '@/utils/attachment'
import { request, requestFile } from '@/utils/http'
export interface AttachmentCategory {
  id: number
  parent_id: number
  name: string
  count: number
  sort: number
}
export { fileSize, type Attachment } from '../media/upload'
export const uploadFiles = transfer.bind(null, request)
type Progress = (percent: number) => void

export async function upload(file: File, onProgress?: Progress, categoryId?: number) {
  const [item] = await uploadFiles([file], onProgress, categoryId)
  return item
}

export async function uploadPersonal(file: File) {
  const [item] = await uploadFiles([file], undefined, undefined, { scope: 'personal' })
  return item
}

export async function download(file: Pick<Attachment, 'id' | 'name'>) {
  await requestFile('/attachments/' + file.id + '/download', file.name)
}

export const diskLabel = (name: string) =>
  (
    ({
      local: t('本地存储'),
      oss: 'OSS',
      cos: 'COS',
      s3: 'S3',
      qiniu: t('七牛云'),
      upyun: t('又拍云')
    }) as Record<string, string>
  )[name.replace(/^admin-/, '')] ?? name

export function importAttachment(
  address: string,
  scope: 'personal' | 'library',
  category_id?: number
) {
  const url = address.trim()
  const path = sharedAttachmentPath(url, apiOrigin())
  return request<Attachment>(path ? '/attachments/resolve' : '/attachments/remote', {
    method: 'POST',
    data: path ? { path, scope, category_id } : { url, scope, category_id }
  })
}

export interface OriginalFile {
  id: number
  url: string
  sha256: string
  disk: string
  mime: string
  size: number
  width: number
  height: number
  created_at: number
  retained_at: number
  unreferenced_at: number
  library_count: number
  reference_count: number
  personal_count: number
  share_count: number
  status: 'personal' | 'used' | 'library' | 'pending' | 'unlinked' | 'unknown'
  can_delete: boolean
}
