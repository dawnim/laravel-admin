type State = { text: string; cursor: number }

// 撤销历史只属于当前实例。连续输入合并为一步，工具栏操作和批量插图单独记录。
export function editorHistory(text: string) {
  let items: State[] = [{ text, cursor: 0 }],
    index = 0,
    typedAt = 0
  return {
    record(item: State, typing: boolean) {
      if (item.text === items[index].text) return
      items.length = index + 1
      const now = Date.now()
      if (typing && now - typedAt < 600) items[index] = item
      else {
        items.push(item)
        if (items.length > 80) items.shift()
        index = items.length - 1
      }
      typedAt = typing ? now : 0
    },
    step(direction: 1 | -1) {
      const item = items[index + direction]
      if (!item) return
      typedAt = 0
      index += direction
      return item
    },
    reset(text: string) {
      items = [{ text, cursor: 0 }]
      index = typedAt = 0
    }
  }
}

export function documentTools(
  input: HTMLTextAreaElement,
  preview: HTMLElement,
  toolbar: HTMLElement,
  signal: AbortSignal,
  change: () => void,
  en: boolean
) {
  const doc = input.ownerDocument
  const text = (zh: string, english: string) => (en ? english : zh)
  const history = editorHistory(input.value)
  const panel = doc.createElement('div')
  panel.className = 'editor-find'
  panel.hidden = true
  input.parentElement!.before(panel)
  const controls = doc.createElement('div')
  controls.className = 'editor-document-tools'
  toolbar.prepend(controls)
  const outline = doc.createElement('nav')
  outline.className = 'editor-outline'
  outline.hidden = true
  input.parentElement!.append(outline)
  function button(parent: HTMLElement, title: string, label: string, action: () => void) {
    const node = doc.createElement('button')
    node.type = 'button'
    node.title = title
    node.ariaLabel = title
    node.textContent = label
    node.onclick = action
    parent.append(node)
    return node
  }
  function field(placeholder: string) {
    const node = doc.createElement('input')
    node.type = 'text'
    node.placeholder = placeholder
    node.ariaLabel = placeholder
    panel.append(node)
    return node
  }
  const query = field(text('查找', 'Find'))
  const replacement = field(text('替换为', 'Replace with'))
  function toggleFind() {
    panel.hidden = !panel.hidden
    if (!panel.hidden) {
      query.value = input.value.slice(input.selectionStart, input.selectionEnd) || query.value
      query.select()
    } else input.focus()
  }
  function jump(pos: number, length = 0) {
    input.setSelectionRange(pos, pos + length)
    const line = input.value.slice(0, pos).split('\n').length - 1
    input.scrollTop = Math.max(0, line * lineHeight() - 30)
  }
  function find() {
    const phrase = query.value
    if (!phrase) return
    let pos = input.value.indexOf(phrase, input.selectionEnd)
    if (pos < 0) pos = input.value.indexOf(phrase)
    query.setCustomValidity(pos < 0 ? text('未找到', 'No matches') : '')
    if (pos < 0) {
      query.reportValidity()
      return
    }
    input.focus()
    jump(pos, phrase.length)
  }
  query.oninput = () => query.setCustomValidity('')
  query.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      find()
    }
  }
  panel.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      toggleFind()
    }
  }
  button(panel, text('查找下一个', 'Find next'), text('下一个', 'Next'), find)
  button(panel, text('全部替换', 'Replace all'), text('全部替换', 'Replace all'), () => {
    if (!query.value) return
    input.value = input.value.split(query.value).join(replacement.value)
    change()
  })
  button(panel, text('关闭', 'Close'), '×', toggleFind)
  function step(direction: 1 | -1) {
    const item = history.step(direction)
    if (!item) return
    input.value = item.text
    jump(item.cursor)
    input.focus()
    change()
  }
  function lineHeight() {
    return parseFloat(getComputedStyle(input).lineHeight)
  }
  function blocks() {
    return Array.from(preview.querySelectorAll<HTMLElement>('[data-md-line]'))
  }
  function active(line: number) {
    const entries = Array.from(outline.querySelectorAll<HTMLElement>('button'))
    const selected = entries.findLast((node) => Number(node.dataset.line) <= line)
    for (const entry of entries) entry.classList.toggle('active', entry === selected)
  }
  function headings() {
    if (outline.hidden) return
    outline.replaceChildren()
    let pos = 0,
      fenced = false
    for (const [index, line] of input.value.split('\n').entries()) {
      if (/^\s*(?:```|~~~)/.test(line)) fenced = !fenced
      const match = !fenced && /^(#{1,6})\s+(.+)$/.exec(line)
      if (match) {
        const offset = pos
        const node = button(outline, match[2], match[2], () => {
          jump(offset)
          const block = blocks().find((item) => Number(item.dataset.mdLine) === index)
          if (block) preview.scrollTop = block.offsetTop - preview.offsetTop
          active(index)
        })
        node.dataset.line = String(index)
        node.style.paddingLeft = match[1].length * 12 + 'px'
      }
      pos += line.length + 1
    }
    if (!outline.childElementCount) outline.textContent = text('暂无标题', 'No headings')
    active(Math.floor(input.scrollTop / lineHeight()))
  }
  button(controls, text('撤销', 'Undo'), '↶', () => step(-1))
  button(controls, text('重做', 'Redo'), '↷', () => step(1))
  button(controls, text('查找和替换', 'Find and replace'), text('查找', 'Find'), toggleFind)
  button(controls, text('标题目录', 'Contents'), text('目录', 'TOC'), () => {
    outline.hidden = !outline.hidden
    headings()
  })
  const sync = button(controls, text('同步滚动', 'Sync scrolling'), text('同步', 'Sync'), () =>
    sync.classList.toggle('active')
  )
  sync.classList.add('active')
  input.addEventListener(
    'keydown',
    (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.isComposing) return
      const key = event.key.toLowerCase()
      if (key === 'z') step(event.shiftKey ? 1 : -1)
      else if (key === 'y') step(1)
      else if (key === 'f') toggleFind()
      else return
      event.preventDefault()
    },
    { signal }
  )
  let scrolling: HTMLElement | undefined
  for (const source of [input, preview]) {
    source.addEventListener(
      'scroll',
      () => {
        if (scrolling === source) return
        const fromText = source === input
        const list = blocks()
        const top = (el: HTMLElement) => el.offsetTop - preview.offsetTop
        const line = fromText
          ? Math.floor(input.scrollTop / lineHeight())
          : Number(
              list.findLast((item) => top(item) <= preview.scrollTop + 12)?.dataset.mdLine || 0
            )
        if (!outline.hidden) active(line)
        if (input.hidden || preview.hidden || !sync.classList.contains('active')) return
        const target = fromText ? preview : input
        const block = list.findLast((item) => Number(item.dataset.mdLine) <= line)
        scrolling = target
        if (source.scrollTop + source.clientHeight >= source.scrollHeight - 1)
          target.scrollTop = target.scrollHeight
        else if (fromText) target.scrollTop = block ? top(block) : 0
        else target.scrollTop = line * lineHeight()
        requestAnimationFrame(() => {
          scrolling = undefined
        })
      },
      { signal }
    )
  }
  return {
    update(typing: boolean) {
      history.record({ text: input.value, cursor: input.selectionStart }, typing)
      headings()
    },
    reset: history.reset
  }
}

export function indentLine(text: string, cursor: number, outdent: boolean) {
  const start = cursor ? text.lastIndexOf('\n', cursor - 1) + 1 : 0
  const indentation = outdent ? (text.slice(start).match(/^(?: {1,2}|\t)/)?.[0].length ?? 0) : 0
  if (outdent && !indentation) return
  const spaces = outdent ? '' : '  '
  return {
    text: text.slice(0, start) + spaces + text.slice(start + indentation),
    cursor: Math.max(start, cursor + spaces.length - indentation)
  }
}

export function moveTableRow(text: string, cursor: number, delta: 1 | -1) {
  const lines = text.split('\n')
  const row = text.slice(0, cursor).split('\n').length - 1
  const table = (i: number) => /^\s*\|.*\|\s*$/.test(lines[i])
  if (!table(row) || !table(row + delta)) return
  let header = row
  while (table(header - 1)) header--
  // 始终保留表头和分隔线，避免移动正文时破坏表格。
  if (
    Math.min(row, row + delta) <= header + 1 ||
    !/^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/.test(lines[header + 1])
  )
    return
  const next = cursor + delta * (lines[row + delta].length + 1)
  ;[lines[row], lines[row + delta]] = [lines[row + delta], lines[row]]
  return { text: lines.join('\n'), cursor: next }
}
