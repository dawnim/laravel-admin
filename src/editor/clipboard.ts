// 聊天软件有时把图片位置放在纯文本里，有时只在 HTML 中保留。
export function clipboardParts(data: Pick<DataTransfer, 'getData'>, count: number) {
  const text = data.getData('text/plain').replace(/\r\n?/g, '\n')
  const parts = text.split(/\[图片\]|\uFFFC/g)
  if (parts.length === count + 1) return parts

  const html = data.getData('text/html')
  if (html) {
    // 只读取惰性片段里的文字和图片位置，不加载剪贴板中的外链。
    const template = document.createElement('template')
    template.innerHTML = html
    const fragment = template.content
    fragment.querySelectorAll('style,script,noscript').forEach((el) => el.remove())
    fragment.querySelectorAll('br').forEach((el) => el.replaceWith('\n'))
    fragment.querySelectorAll('p,div,li').forEach((el) => el.append('\n'))
    fragment.querySelectorAll('img').forEach((el) => el.replaceWith('\uFFFC'))
    const rich = (fragment.textContent || '').trim().split('\uFFFC')
    if (!text.trim()) return rich
    // 只用 HTML 定位图片，正文保留原始缩进和换行。
    if (rich.length === count + 1 && rich.join('').replace(/\s/g, '') === text.replace(/\s/g, '')) {
      let offset = 0
      return rich.map((part, index) => {
        const start = offset
        if (index === count) return text.slice(start)
        for (const char of part.replace(/\s/g, ''))
          offset = text.indexOf(char, offset) + char.length
        if (text[offset] === '\n') offset++
        return text.slice(start, offset)
      })
    }
  }
  return [text]
}

export function interleaveImages(parts: string[], images: string[]) {
  if (parts.length !== images.length + 1)
    return [parts.join(''), ...images].filter(Boolean).join('\n')
  return parts.map((part, i) => part + (images[i] || '')).join('')
}
