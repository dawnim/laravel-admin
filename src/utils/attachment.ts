export const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']
export const imageAccept = imageTypes.join(',')
export const isImage = (mime: string) => imageTypes.includes(mime.toLowerCase())

// 只识别本后台复制出的附件路径，外站同形地址仍是外链。
export function attachmentIdFromUrl(url: string) {
  const match = /^\/admin\/attachments\/([1-9]\d*)\/download$/.exec(url)
  if (!match) return
  const id = Number(match[1])
  return Number.isSafeInteger(id) ? id : undefined
}
