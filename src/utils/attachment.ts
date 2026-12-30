export const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']
export const imageAccept = imageTypes.join(',')
export const isImage = (mime: string) => imageTypes.includes(mime.toLowerCase())

export function sharedAttachmentPath(url: string, origin = window.location.origin) {
  const text = url.trim()
  const path = text.startsWith(origin) ? text.slice(origin.length) : text
  if (/^\/media\/[A-Z2-7]{26}\.[a-z0-9]{1,16}$/.test(path)) return path
}

// 普通聊天链接仍是文本。无后缀图片可在图片地址栏中导入。
export function imageAddress(value: string, origin = window.location.origin) {
  const url = value.trim()
  if (!/^https:\/\//i.test(url) && !sharedAttachmentPath(url, origin)) return false
  return /^[^?#\s]+\.(?:png|jpe?g|gif|webp|avif)(?:[?#]\S*)?$/i.test(url)
}

// 只识别本后台复制出的附件路径，外站同形地址仍是外链。
export function attachmentIdFromUrl(url: string) {
  const match = /^\/admin\/attachments\/([1-9]\d*)\/download$/.exec(url)
  if (!match) return
  const id = Number(match[1])
  return Number.isSafeInteger(id) ? id : undefined
}
