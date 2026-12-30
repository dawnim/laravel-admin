// 编辑器插入与正文解析共用同一套语法，正文只能使用明确允许的标记。
export function alignment(line: string) {
  const match = /^<p align="(left|center|right)">(.*)<\/p>$/.exec(line)
  if (match) return { side: match[1], text: match[2] }
  if (line.startsWith('<center>') && line.endsWith('</center>'))
    return { side: 'center', text: line.slice(8, -9) }
}

export function alignText(text: string, side: string) {
  return text
    .split('\n')
    .map((line) => {
      if (!line) return ''
      const value = alignment(line)?.text ?? line
      return side === 'center' ? `<center>${value}</center>` : `<p align="${side}">${value}</p>`
    })
    .join('\n')
}

const players = new Set([
  'player.bilibili.com',
  'music.163.com',
  'www.youtube.com',
  'v.qq.com',
  'player.youku.com'
])

function embedURL(url: URL) {
  if (url.protocol !== 'https:' || url.port) return
  const { hostname, pathname, searchParams } = url
  if (hostname === 'youtu.be' || hostname === 'www.youtube.com') {
    const id =
      hostname === 'youtu.be'
        ? pathname.slice(1)
        : searchParams.get('v') || pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1]
    if (id && /^[\w-]+$/.test(id)) return 'https://www.youtube.com/embed/' + id
  }
  if (hostname === 'www.bilibili.com') {
    const id = pathname.match(/^\/video\/(BV\w+)/)?.[1]
    if (id) return 'https://player.bilibili.com/player.html?bvid=' + id + '&autoplay=0'
  }
  if (players.has(hostname)) return url.href
}

type MediaType = 'video' | 'audio' | 'iframe'

export function parseMedia(raw: string, kind?: MediaType, custom = false) {
  const value = raw.trim()
  const local = /^\/(?!\/)/.test(value)
  let url: URL
  try {
    url = new URL(
      value.startsWith('//') ? 'https:' + value : value,
      local ? 'https://localhost' : undefined
    )
  } catch {
    return
  }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || value.includes('\\'))
    return
  const type =
    kind ||
    (/\.(mp4|webm|ogv|mov|m3u8)$/i.test(url.pathname)
      ? 'video'
      : /\.(mp3|wav|m4a|aac|flac|ogg|oga|opus)$/i.test(url.pathname)
        ? 'audio'
        : 'iframe')
  const src = local ? url.pathname + url.search + url.hash : url.href
  if (type !== 'iframe' || custom) return { type, url: src }
  const embed = embedURL(url)
  if (embed) return { type, url: embed }
}

export function parseMarker(line: string) {
  const match = /^MEDIA::(audio|video|iframe)::([^\s<>]+)$/.exec(line)
  if (match) return parseMedia(match[2], match[1] as MediaType)
}
