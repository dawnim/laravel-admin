import type { AxiosRequestConfig } from 'axios'

type Request = <T>(url: string, config: AxiosRequestConfig) => Promise<T>

export interface Attachment {
  id: number
  file_id?: number
  reference_count?: number
  sha256?: string
  owner_type?: 'admin' | 'user'
  scope?: string
  shared?: boolean
  user_id?: number
  uploader_name?: string
  name: string
  mime: string
  disk: string
  size: number
  created_at: number
  url: string
  category_id: number
  reused?: boolean
}
export function fileSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KiB'
  if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(1) + ' MiB'
  if (bytes < 1024 ** 4) return (bytes / 1024 ** 3).toFixed(1) + ' GiB'
  return (bytes / 1024 ** 4).toFixed(1) + ' TiB'
}

async function fingerprint(file: File) {
  if (file.size <= 8 * 1024 * 1024 && crypto.subtle) {
    const result = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    return new Uint8Array(result).reduce(
      (text, value) => text + value.toString(16).padStart(2, '0'),
      ''
    )
  }
  // 大文件分段计算，上传前无需一次读完整个文件。
  const [{ sha256 }, { bytesToHex }] = await Promise.all([
    import('@noble/hashes/sha2.js'),
    import('@noble/hashes/utils.js')
  ])
  const hash = sha256.create()
  const reader = file.stream().getReader()
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) break
    hash.update(chunk.value)
  }
  return bytesToHex(hash.digest())
}
type Progress = (percent: number) => void
type FileInfo = Pick<Attachment, 'name' | 'size'> & {
  sha256: string
  category_id?: number
  scope?: 'personal'
}

export async function uploadFiles(
  request: Request,
  files: File[],
  onProgress?: Progress,
  category_id?: number,
  options: { scope?: 'personal'; onFile?: (item: Attachment, file: File) => void } = {}
) {
  const result: Attachment[] = []
  const seen = new Set<string>()
  let processed = 0
  const progress = (percent: number) =>
    onProgress?.(Math.floor((processed * 100 + percent) / files.length))
  // 逐个计算摘要，跨预检批次去重，避免重复读取和传输相同内容。
  for (let start = 0; start < files.length; start += 50) {
    const batch: File[] = []
    const info: FileInfo[] = []
    for (const file of files.slice(start, start + 50)) {
      const sha256 = await fingerprint(file)
      if (seen.has(sha256)) {
        processed++
        progress(0)
        continue
      }
      seen.add(sha256)
      batch.push(file)
      info.push({ name: file.name, size: file.size, sha256, category_id, scope: options.scope })
    }
    if (!info.length) continue
    const { items } = await request<{ items: (Attachment | null)[] }>('/attachments/preflight', {
      method: 'POST',
      data: { files: info },
      timeout: 120000
    })
    for (const [index, file] of batch.entries()) {
      const item = items[index] ?? (await transfer(request, file, info[index], progress))
      options.onFile?.(item, file)
      result.push(item)
      processed++
      progress(0)
    }
  }
  return result
}

async function transfer(request: Request, file: File, info: FileInfo, onProgress: Progress) {
  const { sha256, category_id } = info
  if (file.size <= 8 * 1024 * 1024) {
    const data = new FormData()
    data.append('file', file)
    data.append('sha256', sha256)
    if (category_id != null) data.append('category_id', String(category_id))
    if (info.scope) data.append('scope', info.scope)
    return request<Attachment>('/attachments', {
      method: 'POST',
      data,
      timeout: 120000,
      onUploadProgress: ({ progress }) => onProgress(Math.floor((progress ?? 0) * 100))
    })
  }
  const base = '/attachments/uploads'
  const state = await request<{ part_size: number; parts: number; uploaded: number[] }>(base, {
    method: 'POST',
    data: info
  })
  const done = new Set(state.uploaded)
  for (let i = 0; i < state.parts; i++) {
    if (!done.has(i)) {
      const data = new FormData()
      data.append('size', String(file.size))
      data.append('file', file.slice(i * state.part_size, (i + 1) * state.part_size), file.name)
      await request(base + '/' + sha256 + '/' + i, { method: 'POST', data, timeout: 120000 })
    }
    onProgress(Math.floor(((i + 1) / state.parts) * 100))
  }
  return request<Attachment>(base + '/complete', { method: 'POST', data: info, timeout: 120000 })
}
