import { request, requestBlob } from '@/utils/http'
import { uploadFiles, type Attachment } from '@/api/attachments'
import { isImage } from '@/utils/attachment'

// 只在当前组件内使用临时地址。写入正文时恢复长期可用的附件路径。
export function useImageLibrary() {
  const urls = new Map<number, Promise<string>>()
  const originals = new Map<string, string>()
  function imageURL(id: number, canDownload = true) {
    if (!urls.has(id)) {
      if (!canDownload) return Promise.resolve('')
      const path = '/attachments/' + id + '/download'
      urls.set(
        id,
        requestBlob(path).then((blob) => {
          if (!isImage(blob.type)) throw new Error('仅支持常规图片')
          const url = URL.createObjectURL(blob)
          if (urls.has(id)) originals.set(url, '/admin' + path)
          return url
        })
      )
    }
    return urls.get(id)!
  }
  function clear() {
    for (const url of urls.values()) url.then(URL.revokeObjectURL, () => {})
    urls.clear()
    originals.clear()
  }
  onBeforeUnmount(clear)
  async function hydrate(content: string) {
    const matches = Array.from(content.matchAll(/\/admin\/attachments\/(\d+)\/download/g))
    // 附件被删除后仍保留原链接，避免单张失效图片阻断整篇正文编辑。
    const resolved = await Promise.all(
      matches.map((match) => imageURL(Number(match[1])).catch(() => match[0]))
    )
    return content.replace(/\/admin\/attachments\/(\d+)\/download/g, () => resolved.shift()!)
  }
  function serialize(content: string) {
    for (const [temp, path] of originals) content = content.replaceAll(temp, path)
    return content
  }
  async function image(item: Attachment) {
    return { id: item.id, url: await imageURL(item.id), name: item.name, size: item.size }
  }
  async function list(
    keyword = '',
    page = 1,
    category_id?: number,
    per_page = 20,
    current_ref?: number
  ) {
    const { items, total, selected_id } = await request<{
      items: Attachment[]
      total: number
      selected_id?: number
    }>('/attachments', {
      params: { keyword, page, per_page, images: true, category_id, current_ref }
    })
    return { items: await Promise.all(items.map(image)), total, selected_id }
  }
  function remember(item: Attachment, file: File) {
    if (urls.has(item.id)) return
    const url = URL.createObjectURL(file)
    originals.set(url, item.url)
    urls.set(item.id, Promise.resolve(url))
  }
  async function send(files: File[]) {
    const items = await uploadFiles(files, undefined, undefined, {
      onFile(item, file) {
        if (!isImage(item.mime)) throw new Error('仅支持常规图片')
        remember(item, file)
      }
    })
    return Promise.all(items.map(image))
  }
  return { list, send, serialize, hydrate, imageURL, image, remember, clear }
}
