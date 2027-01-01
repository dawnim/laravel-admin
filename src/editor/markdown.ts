import MarkdownIt, { type RendererRule } from 'markdown-it'
import abbr from 'markdown-it-abbr'
import container from 'markdown-it-container'
import { full as emoji } from 'markdown-it-emoji'
import footnote from 'markdown-it-footnote'
import ins from 'markdown-it-ins'
import { renderDiagram } from './diagram'
import { alignment, parseMarker } from './syntax'
import mark from 'markdown-it-mark'
import sub from 'markdown-it-sub'
import sup from 'markdown-it-sup'
import taskLists from 'markdown-it-task-lists'
import katex from '@traptitech/markdown-it-katex'

const CDN = 'https://cdn.jsdelivr.net/npm'

/** 框架提供的通用渲染后处理：复制、锚点、遮罩、坏图、公式与图表。 */
export function enhanceMarkdown(root: HTMLElement, locale: 'zh' | 'en' = 'zh'): void {
  const en = locale === 'en'
  const copyLabel = en ? 'Copy' : '复制'
  const expandLabel = en ? 'Show more' : '展开全文'
  const blocks = root.querySelectorAll<HTMLElement>('pre.md-code-block code[class^="language-"]')
  if (blocks.length)
    import('highlight.js/lib/common').then(({ default: hljs }) => {
      blocks.forEach((block) => {
        const lang = block.className.slice(9)
        if (hljs.getLanguage(lang)) hljs.highlightElement(block)
      })
    })
  root.querySelectorAll('pre.md-code-block').forEach((pre) => {
    const copy = document.createElement('button')
    copy.type = 'button'
    copy.className = 'md-copy'
    copy.textContent = copyLabel
    copy.onclick = async () => {
      await navigator.clipboard?.writeText(pre.querySelector('code')?.textContent || '')
      copy.textContent = en ? 'Copied' : '已复制'
      setTimeout(() => (copy.textContent = copyLabel), 1200)
    }
    pre.append(copy)
    if ((pre.querySelector('code')?.textContent || '').split('\n').length > 40) {
      pre.classList.add('md-code-long')
      const toggle = document.createElement('button')
      toggle.type = 'button'
      toggle.className = 'md-code-toggle'
      toggle.textContent = expandLabel
      toggle.onclick = () => {
        const open = pre.classList.toggle('md-code-expanded')
        toggle.textContent = open ? (en ? 'Show less' : '收起') : expandLabel
      }
      pre.append(toggle)
    }
  })
  root.querySelectorAll('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]').forEach((heading) => {
    const anchor = document.createElement('a')
    anchor.className = 'md-heading-anchor'
    anchor.href = `#${heading.id}`
    anchor.textContent = '#'
    heading.append(anchor)
  })
  root
    .querySelectorAll<HTMLAnchorElement>('.footnote-ref a, .footnote-backref, .md-heading-anchor')
    .forEach((link) => {
      link.onclick = (event) => {
        const target = root.querySelector('#' + CSS.escape(link.hash.slice(1)))
        if (!target) return
        event.preventDefault()
        target.scrollIntoView({ block: 'nearest' })
      }
    })
  root.querySelectorAll('.md-mask').forEach((mask) => {
    ;(mask as HTMLElement).onclick = () => mask.classList.toggle('revealed')
  })
  root.querySelectorAll('img.md-image').forEach((img) => {
    img.addEventListener('error', () => img.classList.add('md-image-broken'), { once: true })
  })
  const charts = root.querySelectorAll<HTMLElement>('.md-mermaid')
  if (charts.length) {
    const src = document.querySelector<HTMLMetaElement>('meta[name="md-mermaid"]')?.content
    import(/* @vite-ignore */ src || `${CDN}/mermaid@11/dist/mermaid.esm.min.mjs`)
      .then(async ({ default: mermaid }) => {
        for (const node of charts) {
          await renderDiagram(node, node.textContent || '', mermaid, locale)
        }
      })
      .catch(() => {
        for (const node of charts) node.textContent = en ? 'Could not load diagram' : '图表加载失败'
      })
  }
  if (root.querySelector('.katex') && !document.getElementById('md-katex-css')) {
    const link = document.createElement('link')
    link.id = 'md-katex-css'
    link.rel = 'stylesheet'
    link.href = `${CDN}/katex@0.16.40/dist/katex.min.css`
    document.head.append(link)
  }
}

// 聊天只解析 Markdown，HTML 保持文本，链接沿用解析器的安全协议校验。
const chat = new MarkdownIt({ html: false, breaks: true, linkify: true })
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const pictographic = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u
chat.disable('image')
chat.renderer.rules.text = (tokens, index) =>
  Array.from(segmenter.segment(tokens[index].content), ({ segment }) => {
    const text = chat.utils.escapeHtml(segment)
    return pictographic.test(segment) ? `<span class="inline-emoji">${text}</span>` : text
  }).join('')
chat.renderer.rules.link_open = (tokens, index, options, _env, renderer) => {
  tokens[index].attrSet('target', '_blank')
  tokens[index].attrSet('rel', 'noopener noreferrer')
  return renderer.renderToken(tokens, index, options)
}

export function renderChatMarkdown(text: string): string {
  return chat.render(text)
}

// 编辑器预览用的通用渲染：保留图片、表格与代码块，HTML 仍按文本处理。
const escape = MarkdownIt().utils.escapeHtml
const preview = new MarkdownIt({
  html: false,
  breaks: true,
  linkify: true,
  highlight(code, lang) {
    if (lang === 'mermaid') return '<pre class="md-mermaid">' + escape(code) + '</pre>'
    const label = escape(lang || 'text')
    return (
      '<pre class="md-code-block"><div class="md-code-header">' +
      label +
      '</div><code class="language-' +
      label +
      '">' +
      escape(code) +
      '</code></pre>'
    )
  }
})
preview.use(mark).use(sub).use(sup).use(taskLists).use(katex, { trust: false, throwOnError: false })
preview.use(abbr).use(footnote).use(ins).use(emoji, { shortcuts: {} })

for (const type of ['info', 'tip', 'warning', 'danger', 'success', 'spoiler']) {
  const render: RendererRule = (tokens, index, _options, _env, renderer) => {
    const token = tokens[index]
    const spoiler = type === 'spoiler'
    if (token.nesting === -1) return spoiler ? '</div></details>\n' : '</div></div>\n'
    const attrs = renderer.renderAttrs(token)
    const title = escape(token.info.trim().slice(type.length).trim() || type)
    return spoiler
      ? `<details class="md-spoiler"${attrs}><summary>${title}</summary><div class="md-spoiler-body">`
      : `<div class="md-callout md-callout-${type}"${attrs}><div class="md-callout-title">${title}</div><div class="md-callout-body">`
  }
  preview.use(container, type, { render })
}

// 在段落分行时识别独立媒体与对齐行。代码块和行内代码不会经过替换。
preview.block.ruler.before(
  'paragraph',
  'editor-block',
  (state, start, _end, silent) => {
    if (state.sCount[start] - state.blkIndent >= 4) return false
    const source = state.src
      .slice(state.bMarks[start] + state.tShift[start], state.eMarks[start])
      .trim()
    const align = alignment(source)
    const media = parseMarker(source)
    if (!align && !media) return false
    if (silent) return true
    state.line = start + 1
    if (align) {
      const open = state.push('paragraph_open', 'p', 1)
      open.attrSet('align', align.side)
      open.map = [start, state.line]
      const inline = state.push('inline', '', 0)
      inline.content = align.text
      inline.children = []
      state.push('paragraph_close', 'p', -1)
    } else if (media) {
      const token = state.push('media', media.type, 0)
      token.map = [start, state.line]
      token.content = media.url
    }
    return true
  },
  { alt: ['paragraph'] }
)

preview.renderer.rules.media = (tokens, index, _options, env, renderer) => {
  const token = tokens[index]
  const tag = token.tag
  const src = mediaSource(token.content, env?.privateAttachments === true)
  token.attrSet(src.name, src.value)
  const attrs = renderer.renderAttrs(token)
  return tag === 'iframe'
    ? `<iframe loading="lazy" title="media" sandbox="allow-scripts allow-same-origin allow-presentation" allowfullscreen${attrs}></iframe>\n`
    : `<${tag} controls preload="metadata"${attrs}></${tag}>\n`
}

preview.core.ruler.after('block', 'source-lines', (state) => {
  for (const token of state.tokens) {
    if (!token.map || token.level !== 0 || (token.nesting !== 1 && token.type !== 'media')) continue
    token.attrSet('data-md-line', String(token.map[0]))
    if (token.type === 'heading_open') token.attrSet('id', 'md-heading-' + token.map[0])
  }
})

interface RenderOptions {
  attachmentURL?: (id: number) => string

  mentionURL?: (name: string) => string
  /** 后台私有附件由宿主鉴权加载，避免浏览器先发起匿名下载。 */
  privateAttachments?: boolean
}

function mediaSource(src: string, privateAttachments: boolean) {
  const ref = privateAttachments && /^attachment:(\d+)$/.exec(src)
  if (ref) return { name: 'data-ref', value: ref[1] }
  const match = privateAttachments && /^\/admin\/attachments\/(\d+)\/download$/.exec(src)
  return match ? { name: 'data-attachment', value: match[1] } : { name: 'src', value: src }
}

preview.inline.ruler.before('escape', 'literal-at', (state, silent) => {
  if (!state.src.startsWith('\\@', state.pos)) return false
  if (!silent) state.push('literal_at', '', 0)
  state.pos += 2
  return true
})
preview.renderer.rules.literal_at = () => '@'
for (const name of ['blockquote_open', 'blockquote_close']) {
  preview.renderer.rules[name] = (tokens, index, options, env, renderer) => {
    env!.quoteDepth = Number(env!.quoteDepth || 0) + tokens[index].nesting
    return renderer.renderToken(tokens, index, options)
  }
}
const textRule = preview.renderer.rules.text!
preview.renderer.rules.text = (tokens, index, options, env, renderer) => {
  const text = textRule(tokens, index, options, env, renderer)
    .replace(/&lt;(\/?u)&gt;/g, '<$1>')
    .replace(/!!([^!\n]+)!!/g, '<span class="md-mask" data-md-mask>$1</span>')
  if (env?.inLink || env?.quoteDepth) return text
  return text.replace(/(^|[^\w@])@([\w\u4e00-\u9fa5-]{1,30})/g, (_match, lead, name) => {
    const url = (env as RenderOptions).mentionURL?.(name)
    if (env?.mentionURL && !url) return _match
    return url && preview.validateLink(url)
      ? `${lead}<a class="md-mention" href="${escape(url)}">@${name}</a>`
      : `${lead}<span class="md-mention">@${name}</span>`
  })
}
preview.renderer.rules.link_open = (...args) => {
  args[3]!.inLink = true
  return chat.renderer.rules.link_open!(...args)
}
preview.renderer.rules.link_close = (tokens, index, options, env, renderer) => {
  env!.inLink = false
  return renderer.renderToken(tokens, index, options)
}
const renderImage = preview.renderer.rules.image!
preview.renderer.rules.image = (tokens, index, options, env, renderer) => {
  const token = tokens[index]
  token.attrSet('loading', 'lazy')
  token.attrJoin('class', 'md-image')
  const url = String(token.attrGet('src'))
  const attachment = /^attachment:(\d+)$/.exec(url)
  const src =
    attachment && typeof env?.attachmentURL === 'function'
      ? { name: 'src', value: env.attachmentURL(Number(attachment[1])) }
      : mediaSource(url, env?.privateAttachments === true)
  token.attrs![token.attrIndex('src')] = [src.name, src.value]
  return renderImage(tokens, index, options, env, renderer)
}

export function renderMarkdown(text: string, options: RenderOptions = {}): string {
  return preview.render(text, { ...options })
}

// 只导入 Markdown 解析成图片的地址，保留普通链接和代码示例。
export function importMarkdownImages(text: string, upload: (url: string) => Promise<string>) {
  const urls = new Map<string, Promise<string>>()
  for (const block of preview.parse(text, {})) {
    for (const token of block.children ?? []) {
      if (token.type !== 'image') continue
      const url = String(token.attrGet('src'))
      if (/^(https?:\/\/|\/media\/)/i.test(url) && !urls.has(url)) urls.set(url, upload(url))
    }
  }
  if (!urls.size) return
  return Promise.all(Array.from(urls, async ([url, result]) => [url, await result] as const)).then(
    (pairs) => {
      const local = new Map(pairs)
      const links = /(`+)[\s\S]*?\1|!\[(?:\\.|[^\]\\\n])*\]\(\s*|^ {0,3}\[[^\]\n]+\]:\s*/gm
      let result = '',
        last = 0
      for (const match of text.matchAll(links)) {
        if (match[1]) continue
        const start = match.index + match[0].length
        const dest = preview.helpers.parseLinkDestination(text, start, text.length)
        const path = local.get(preview.normalizeLink(dest.str))
        if (!path) continue
        const bracket = text[start] === '<' ? 1 : 0
        result += text.slice(last, start + bracket) + path
        last = dest.pos - bracket
      }
      return result + text.slice(last)
    }
  )
}
