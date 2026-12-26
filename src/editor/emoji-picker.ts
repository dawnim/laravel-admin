import { EMOJI_GROUPS, EMOJI_NAMES } from './emoji-data'

const recentKey = 'admin.editor.recentEmojis'
const groups = [{ id: 'recent', icon: '🕘', label: '最近使用', emojis: [] }, ...EMOJI_GROUPS]
const english: Record<string, string> = {
  最近使用: 'Recently used',
  暂无最近使用的表情: 'No recent emoji yet',
  关闭表情面板: 'Close emoji picker',
  笑脸与人像: 'Smileys & People',
  动物与自然: 'Animals & Nature',
  食物与饮品: 'Food & Drink',
  活动: 'Activities',
  旅行与地点: 'Travel & Places',
  物品: 'Objects',
  符号: 'Symbols',
  旗帜: 'Flags'
}

export function recentEmojis(storage: Pick<Window, 'localStorage'>, selected?: string): string[] {
  let recent: string[] = []
  try {
    const list = JSON.parse(storage.localStorage.getItem(recentKey) || '[]')
    if (Array.isArray(list))
      recent = list.filter((item) => Object.hasOwn(EMOJI_NAMES, item)).slice(0, 32)
    if (selected) {
      recent = [selected, ...recent.filter((item) => item !== selected)].slice(0, 32)
      storage.localStorage.setItem(recentKey, JSON.stringify(recent))
    }
  } catch {
    // 隐私模式不影响插入表情。
  }
  return recent
}

// 编辑器和聊天共用面板，选区与插入方式由各自的输入框决定。
export function createEmojiPicker(
  trigger: HTMLElement,
  select: (emoji: string) => void,
  locale: () => 'zh' | 'en' | undefined
) {
  const doc = trigger.ownerDocument
  const win = doc.defaultView!
  const t = (key: string) => (locale() === 'en' ? english[key] : key)
  const panel = doc.createElement('div')
  panel.className = 'editor-emoji-popover'
  panel.dataset.emojiPanel = ''
  panel.hidden = true
  panel.innerHTML = `<div class="editor-emoji-head">
    <button type="button" class="editor-emoji-close" data-emoji-close>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="m6 6 12 12M6 18 18 6"/></svg>
    </button></div>
    <div class="editor-emoji-scroll" data-emoji-scroll></div>
    <div class="editor-emoji-tabs" data-emoji-tabs></div>`
  const scroll = panel.querySelector<HTMLElement>('[data-emoji-scroll]')!
  const tabs = panel.querySelector<HTMLElement>('[data-emoji-tabs]')!
  const dismiss = panel.querySelector<HTMLElement>('[data-emoji-close]')!
  let active = -1
  let listeners: AbortController | undefined

  function grid(items: string[]) {
    const list = doc.createElement('div')
    list.className = 'editor-emoji-grid'
    if (!items.length) {
      const empty = doc.createElement('p')
      empty.className = 'editor-emoji-empty'
      empty.textContent = t('暂无最近使用的表情')
      list.append(empty)
    }
    for (const emoji of items) {
      const button = doc.createElement('button')
      button.type = 'button'
      button.className = 'editor-emoji-item'
      button.textContent = emoji
      button.ariaLabel = button.title = EMOJI_NAMES[emoji] || emoji
      list.append(button)
    }
    return list
  }

  function render(recent: string[]) {
    for (const [index, group] of groups.entries()) {
      const tab = doc.createElement('button')
      tab.type = 'button'
      tab.className = 'editor-emoji-tab'
      tab.dataset.emojiGroup = group.id
      tab.textContent = group.icon
      tab.onclick = () => scrollToGroup(index)
      tabs.append(tab)
      const section = doc.createElement('section')
      section.className = 'editor-emoji-section'
      section.dataset.emojiSection = group.id
      const anchor = doc.createElement('h3')
      anchor.className = 'editor-emoji-anchor'
      anchor.dataset.emojiAnchor = group.id
      section.append(anchor, grid(index ? group.emojis : recent))
      scroll.append(section)
    }
    localize()
  }

  function localize() {
    dismiss.ariaLabel = dismiss.title = t('关闭表情面板')
    for (const [index, tab] of Array.from(tabs.children).entries()) {
      const name = t(groups[index].label)
      tab.ariaLabel = name
      tab.setAttribute('title', name)
      scroll.children[index].firstElementChild!.textContent = name
    }
    const empty = scroll.querySelector('.editor-emoji-empty')
    if (empty) empty.textContent = t('暂无最近使用的表情')
  }

  function highlight(index: number) {
    active = index
    for (const [i, tab] of Array.from(tabs.children).entries()) {
      tab.classList.toggle('active', i === index)
      tab.ariaPressed = String(i === index)
    }
  }
  const top = (index: number) => (scroll.children[index] as HTMLElement).offsetTop

  function scrollToGroup(index: number) {
    highlight(index)
    scroll.scrollTop = top(index)
  }
  scroll.onscroll = () => {
    const index = groups.findLastIndex((_, i) => top(i) <= scroll.scrollTop + 6)
    if (index !== active) highlight(index)
  }
  panel.onmousedown = (event) => event.preventDefault()
  panel.onclick = (event) => {
    event.stopPropagation()
    const emoji = (event.target as HTMLElement).closest('.editor-emoji-item')?.textContent
    if (!emoji) return
    select(emoji)
    scroll.querySelector('.editor-emoji-grid')!.replaceWith(grid(recentEmojis(win, emoji)))
  }
  dismiss.onclick = close

  // 锚定按钮并限制在可视区域内，移动端软键盘弹起后重新计算位置。
  function position() {
    const rect = trigger.getBoundingClientRect()
    const viewport = win.visualViewport
    const left = (viewport?.offsetLeft || 0) + 8
    const top = (viewport?.offsetTop || 0) + 8
    const width = (viewport?.width ?? win.innerWidth) - 16
    const height = (viewport?.height ?? win.innerHeight) - 16
    panel.style.maxWidth = `${width}px`
    panel.style.maxHeight = `${height}px`
    const bottom = top + height - panel.offsetHeight
    const y = rect.bottom + 8 <= bottom ? rect.bottom + 8 : rect.top - panel.offsetHeight - 8
    panel.style.left = `${Math.max(left, Math.min(rect.left, left + width - panel.offsetWidth))}px`
    panel.style.top = `${Math.max(top, Math.min(y, bottom))}px`
  }

  function close() {
    if (panel.hidden) return
    listeners?.abort()
    panel.hidden = true
    trigger.classList.remove('active')
    trigger.ariaExpanded = 'false'
  }
  function toggle() {
    if (!panel.hidden) return close()
    const dialog = trigger.closest('dialog')
    const recent = recentEmojis(win)
    if (!tabs.childElementCount) render(recent)
    else scroll.querySelector('.editor-emoji-grid')!.replaceWith(grid(recent))
    ;(dialog || doc.body).append(panel)
    panel.hidden = false
    trigger.classList.add('active')
    trigger.ariaExpanded = 'true'
    position()
    scrollToGroup(active < 0 ? (recent.length ? 0 : 1) : active)

    listeners = new win.AbortController()
    const { signal } = listeners
    win.addEventListener('resize', position, { signal })
    win.addEventListener(
      'scroll',
      (event) => {
        if (event.target !== scroll) position()
      },
      { capture: true, signal }
    )
    win.visualViewport?.addEventListener('resize', position, { signal })
    win.visualViewport?.addEventListener('scroll', position, { signal })
    dialog?.addEventListener('close', close, { signal })
    doc.addEventListener(
      'click',
      (event) => {
        const path = event.composedPath()
        if (!path.includes(panel) && !path.includes(trigger)) close()
      },
      { capture: true, signal }
    )
    win.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        close()
      },
      { capture: true, signal }
    )
  }
  return {
    toggle,
    close,
    localize,
    destroy() {
      close()
      panel.remove()
    }
  }
}
