import type { Mermaid } from '../../types/diagram'

let diagramId = 0
const theme = {
  startOnLoad: false,
  suppressErrorRendering: true,
  theme: 'base',
  securityLevel: 'strict',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
  fontSize: 13,
  flowchart: { useMaxWidth: false },
  sequence: { useMaxWidth: false },
  themeVariables: {
    fontSize: '13px',
    primaryColor: '#f3f4f6',
    lineColor: '#7f848e',
    actorLineColor: '#7f848e',
    signalColor: '#7f848e',
    nodeTextColor: 'var(--diagram-text)',
    nodeBorder: 'var(--diagram-accent)',
    actorBorder: 'var(--diagram-accent)',
    actorBkg: 'var(--diagram-node)',
    actorTextColor: 'var(--diagram-text)',
    signalTextColor: 'var(--diagram-text)'
  },
  themeCSS: `
  .node rect, .node circle, .node ellipse, .node polygon, .node path {
    fill: var(--diagram-node);
  }
  .edgeLabel, .edgeLabel p, .labelBkg { background-color: var(--diagram-label); }
  .actor-line, .messageLine0, .messageLine1, .loopLine { stroke-width: 1px; }
  .loopLine { stroke: var(--diagram-accent); }
  .messageText { paint-order: stroke; stroke: var(--diagram-bg); stroke-width: 4px; }
  .labelBox, .note { fill: var(--diagram-node); stroke: var(--diagram-accent); }
  .labelText, .loopText, .noteText, .labelText tspan, .loopText tspan, .noteText tspan {
    fill: var(--diagram-text);
  }
`
}

type SavePicker = (options: {
  suggestedName: string
  startIn: string
  types: { accept: Record<string, string[]> }[]
}) => Promise<FileSystemFileHandle>

async function downloadPNG(svg: SVGSVGElement, en: boolean) {
  const name =
    (svg.getAttribute('aria-roledescription') || 'mermaid').replace(/-v\d+$/, '') + '.png'
  // 选择保存位置需要在点击时触发，不能等图表转成 PNG 后再请求。
  const picker = (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker
  const file = await picker?.call(window, {
    suggestedName: name,
    startIn: 'downloads',
    types: [{ accept: { 'image/png': ['.png'] } }]
  })

  const { width, height } = svg.viewBox.baseVal
  const colors = getComputedStyle(svg)
  const image = new Image()
  const copy = svg.cloneNode(true) as SVGSVGElement
  // SVG 脱离页面后需要自带配色和原始尺寸，避免把用户当前的缩放也导出。
  for (const key of ['text', 'accent', 'node', 'label', 'bg']) {
    const name = '--diagram-' + key
    copy.style.setProperty(name, colors.getPropertyValue(name))
  }
  const scale = Math.min(2, 8192 / Math.max(width, height), Math.sqrt(16e6 / (width * height)))
  const w = Math.ceil(width * scale)
  const h = Math.ceil(height * scale)
  copy.style.maxWidth = 'none'
  copy.setAttribute('width', String(w))
  copy.setAttribute('height', String(h))
  image.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(new XMLSerializer().serializeToString(copy))
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = w + 48
  canvas.height = h + 48
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = colors.getPropertyValue('--diagram-bg')
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 24, 24)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('PNG')
  if (file) {
    const stream = await file.createWritable()
    await stream.write(blob)
    await stream.close()
    return en ? 'PNG saved' : 'PNG 已保存'
  }

  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  return en ? 'Download requested' : '已请求下载'
}

export async function renderDiagram(
  root: HTMLElement,
  source: string,
  mermaid: Mermaid,
  locale: 'zh' | 'en' = 'zh'
) {
  const en = locale === 'en'
  const panel = document.createElement('div')
  panel.className = 'md-diagram-panel'
  const viewport = document.createElement('div')
  viewport.className = 'md-diagram-view'
  try {
    mermaid.initialize(theme)
    const { svg } = await mermaid.render(`md-mermaid-${++diagramId}`, source)
    viewport.innerHTML = svg
  } catch {
    root.textContent = en ? 'Could not render diagram' : '图表渲染失败'
    return
  }

  const svg = viewport.querySelector('svg')!
  const dialog = document.createElement('dialog')
  dialog.ariaLabel = en ? 'Fullscreen diagram' : '图表全屏预览'
  const status = document.createElement('div')
  status.className = 'md-diagram-head'
  status.setAttribute('role', 'status')
  status.textContent = 'mermaid'
  const tools = document.createElement('div')
  tools.className = 'md-diagram-tools'

  function button(title: string, path: string, action: () => void) {
    const item = document.createElement('button')
    item.type = 'button'
    item.title = item.ariaLabel = title
    item.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
    item.onclick = action
    tools.append(item)
    return item
  }

  async function run(action: () => Promise<string>) {
    try {
      status.textContent = await action()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      status.textContent = en ? 'Action failed' : '操作失败'
    }
    setTimeout(() => (status.textContent = 'mermaid'), 1800)
  }

  let zoom = 100
  const minus = button(
    en ? 'Zoom out' : '缩小',
    'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6M6 10h8',
    () => scale(zoom - 25)
  )
  const percent = document.createElement('span')
  percent.textContent = '100%'
  tools.append(percent)
  const plus = button(
    en ? 'Zoom in' : '放大',
    'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6M6 10h8M10 6v8',
    () => scale(zoom + 25)
  )
  button(
    en ? 'Reset zoom' : '重置缩放',
    'M3 12a9 9 0 0 1 15-6l3 3m0-6v6h-6M21 12a9 9 0 0 1-15 6l-3-3m0 6v-6h6',
    () => scale(100)
  )

  function scale(value: number) {
    const width = (svg.getBoundingClientRect().width * value) / zoom
    viewport.style.height = value === 100 ? '' : viewport.clientHeight + 'px'
    viewport.style.setProperty('--diagram-width', value === 100 ? '' : width + 'px')
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2
    viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2
    zoom = value
    percent.textContent = value + '%'
    minus.disabled = value === 25
    plus.disabled = value === 300
  }

  tools.append(document.createElement('i'))
  button(en ? 'Copy Mermaid source' : '复制 Mermaid 源码', 'M8 8h12v13H8z M15 5V3H3v13h2', () =>
    run(async () => {
      await navigator.clipboard.writeText(source)
      return en ? 'Copied' : '已复制'
    })
  )
  button(en ? 'Download PNG' : '下载 PNG', 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', () =>
    run(() => downloadPNG(svg, en))
  )
  const restore = button(
    en ? 'Exit fullscreen' : '退出全屏',
    'M10.5 9.5h3q1 0 1 1v3q0 1-1 1h-3q-1 0-1-1v-3q0-1 1-1ZM4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3',
    () => dialog.close()
  )
  restore.hidden = true
  const enter = en ? 'View diagram fullscreen' : '全屏查看图表'
  const expand = button(enter, 'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6', () => {
    scale(100)
    expand.hidden = true
    restore.hidden = false
    const box = svg.viewBox.baseVal
    dialog.style.setProperty('--diagram-ratio', String(box.width / box.height))
    dialog.append(panel)
    dialog.showModal()
    restore.focus({ preventScroll: true })
  })
  dialog.onclose = () => {
    root.prepend(panel)
    scale(100)
    restore.hidden = true
    expand.hidden = false
    expand.focus({ preventScroll: true })
  }
  panel.append(status, viewport, tools)
  root.classList.add('md-diagram')
  root.replaceChildren(panel, dialog)
}
