import { uploadFiles as transfer, type Attachment } from '../media/upload'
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
