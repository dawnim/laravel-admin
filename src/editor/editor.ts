import { avatarInitial, avatarStyle } from '../media/avatar'
import { imageAccept, isImage } from '../utils/attachment'
import { documentTools, moveTableRow, indentLine } from './tools'
import { parseMedia, alignText } from './syntax'
import { createEmojiPicker } from './emoji-picker'
import { clipboardParts, interleaveImages } from './clipboard'

export type EditorView = 'write' | 'live' | 'preview'

export interface MentionItem {
  id?: number
  avatar?: string
  label: string
  value: string
}

export interface EditorConfig {
  hidden?: string[]
}

/** Image with a URL suitable for the default Markdown insertion. */
export interface EditorImage {
  id: string | number
  url: string
  name?: string
}
export interface EditorImageLibrary {
  open?: (trigger: HTMLElement) => void
  list: (
    keyword?: string,
    page?: number
  ) => Promise<EditorImage[] | { items: EditorImage[]; total: number }>
  remove?: (image: EditorImage) => Promise<void>
  refresh?: () => void
  toMarkdown?: (image: EditorImage, name: string) => string
}
export interface EditorImageUploader {
  /** The provider chooses the fingerprint used for upload deduplication. */
  fingerprint?: (file: File) => Promise<{ md5?: string; sha256?: string }>
  /** 秒传检查，与 files 一一对应；不提供则全部走 upload。 */
  check?: (
    files: File[],
    prints: { md5?: string; sha256?: string }[]
  ) => Promise<(EditorImage | null)[]>
  remote?: (url: string) => Promise<EditorImage>
  upload: (files: File[], prints: { md5?: string; sha256?: string }[]) => Promise<EditorImage[]>
  toMarkdown?: (image: EditorImage, name: string) => string
}
/** Toolbar extension supplied by the application. */
export interface EditorTool {
  key: string
  title: string | [string, string]
  icon?: string
  onClick: (ctx: { editor: MarkdownEditor; anchor: HTMLElement }) => void
}

export interface EditorOptions {
  emojiPlacement?: 'top' | 'keyboard'
  /** Render Markdown or application syntax as trusted, sanitized HTML. */
  render: (text: string) => string
  /** 预览渲染后的 DOM 增强。 */
  enhance?: (root: HTMLElement, locale: 'zh' | 'en') => void
  /** @ 候选查询。 */
  mentions?: (query: string) => Promise<MentionItem[]>
  /** 后台配置：需要隐藏的工具栏项。 */
  config?: () => EditorConfig
  /** 预览里点击图片。 */
  previewImage?: (src: string) => void
  /** 正文变化。 */
  onChange?: (text: string) => void
  /** Cmd/Ctrl+S save callback. */
  onSaveDraft?: () => void
  onSend?: () => void
  locale?: 'zh' | 'en'
  placeholder?: string
  value?: string
  compact?: boolean
  maxLength?: number
  countCodePoints?: boolean
  imageLibrary?: EditorImageLibrary
  imageUploader?: EditorImageUploader
  /** Opt in to uploading pasted images and inserting them in the document. */
  pasteImages?: boolean
  /** 附件模式下，正文留在编辑器，文件交给宿主。 */
  onPasteFiles?: (files: File[]) => void
  mediaUploader?: (file: File) => Promise<string>
  mentionURL?: (name: string) => string
  mediaMarkup?: (url: string, type: 'audio' | 'video' | 'iframe') => string
  customTools?: EditorTool[]
}

export interface MarkdownEditor {
  getValue(): string
  setValue(text: string): void
  insertText(text: string | ((selected: string) => string), focus?: boolean): void
  setOptions(options: Partial<Omit<EditorOptions, 'value'>>): void
  focus(): void
  destroy(): void
}

const ICONS: Record<string, string> = {
  underline: '<path d="M6 5v5a6 6 0 0 0 12 0V5M5 20h14"/>',
  strike: '<path d="M6 6c1-2 4-2 6-1 2 1 5 0 6-1M4 12h16M7 18c2 2 5 2 7 1 2-1 3-1 4-1"/>',
  highlight: '<path d="m7 14 6-6 4 4-6 6H7v-4ZM5 20h14"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  quote: '<path d="M7 17H4v-4a4 4 0 0 1 4-4v3H7v5Zm10 0h-3v-4a4 4 0 0 1 4-4v3h-1v5Z"/>',
  spoiler:
    '<path d="M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="2"/><path d="m4 4 16 16"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  link: '<path d="m10 13 4-4m-7 6-1 1a4 4 0 0 0 6 6l4-4a4 4 0 0 0 0-6m1-3 1-1a4 4 0 0 0-6-6L8 6a4 4 0 0 0 0 6"/>',
  table: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 10h16M10 5v14"/>',
  divider: '<path d="M4 12h16"/><path d="M8 8h8M8 16h8"/>',
  align: '<path d="M5 6h14M5 10h10M5 14h14M5 18h10"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  image:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 3h.01"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
}

/** 全屏 / 退出全屏：四角展开与收起，替换原来的 ↗ 文本箭头。 */
// 进入/退出必须是两套一眼能分辨的图形：进入是四角向外扩张，退出是
// 「四角向内收 + 中间一个小窗口框」。之前两个 path 只是同一四角 L 形的反向
// 绘制，肉眼看几乎一样，用户分不清当前状态。
const FULLSCREEN_ICONS = {
  enter:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3H5a2 2 0 0 0-2 2v4M15 3h4a2 2 0 0 1 2 2v4M9 21H5a2 2 0 0 1-2-2v-4M15 21h4a2 2 0 0 0 2-2v-4"/></svg>',
  exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3"/></svg>'
}

const TEXT: Record<string, [string, string]> = {
  正文: ['正文', 'Write'],
  撤销: ['撤销', 'Undo'],
  重做: ['重做', 'Redo'],
  查找和替换: ['查找和替换', 'Find and replace'],
  查找: ['查找', 'Find'],
  替换为: ['替换为', 'Replace with'],
  查找下一个: ['查找下一个', 'Find next'],
  下一个: ['下一个', 'Next'],
  全部替换: ['全部替换', 'Replace all'],
  未找到: ['未找到', 'No matches'],
  标题目录: ['标题目录', 'Contents'],
  目录: ['目录', 'TOC'],
  暂无标题: ['暂无标题', 'No headings'],
  同步滚动: ['同步滚动', 'Sync scrolling'],
  同步: ['同步', 'Sync'],
  斜体: ['斜体', 'Italic'],
  实时预览: ['实时预览', 'Live preview'],
  预览: ['预览', 'Preview'],
  一级标题: ['一级标题', 'Heading 1'],
  二级标题: ['二级标题', 'Heading 2'],
  三级标题: ['三级标题', 'Heading 3'],
  行内代码: ['行内代码', 'Inline code'],
  代码块: ['代码块', 'Code block'],
  无序列表: ['无序列表', 'Bullet list'],
  星号列表: ['星号列表', 'Star list'],
  有序列表: ['有序列表', 'Numbered list'],
  待办列表: ['待办列表', 'Task list'],
  左对齐: ['左对齐', 'Align left'],
  居中: ['居中', 'Align center'],
  右对齐: ['右对齐', 'Align right'],
  可折叠剧透: ['可折叠剧透', 'Collapsible spoiler'],
  点击遮罩: ['点击遮罩', 'Click to reveal'],
  插入链接: ['插入链接', 'Insert link'],
  链接文字: ['链接文字', 'Link text'],
  链接地址: ['链接地址', 'Link URL'],
  链接说明: ['填写链接文本和链接地址。', 'Fill in the link text and URL.'],
  链接建议: [
    '建议输入完整链接，例如 https://example.com',
    'Prefer a full URL, e.g. https://example.com'
  ],
  插入表格: ['插入表格', 'Insert table'],
  表格尺寸提示: [
    '选择表格尺寸，点击即可插入对应行列的表格。',
    'Choose a size, then click to insert a table.'
  ],
  直接点击目标尺寸: ['直接点击目标尺寸即可插入表格。', 'Click a cell to insert the table.'],
  插入媒体: ['插入媒体', 'Insert media'],
  填写音频或视频地址: ['填写音频或视频地址', 'Enter an audio or video URL'],
  媒体地址: ['媒体地址', 'Media URL'],
  上传媒体: ['上传音视频', 'Upload media'],
  媒体说明: ['支持音视频直链和指定平台的播放器', 'Audio, video or a supported player URL'],
  媒体提示空: [
    '支持哔哩哔哩、YouTube、腾讯视频、优酷和网易云音乐',
    'Bilibili, YouTube, Tencent Video, Youku and NetEase Music'
  ],
  媒体提示视频: ['视频', 'Video'],
  媒体提示音频: ['音频', 'Audio'],
  媒体提示网页: ['嵌入播放器', 'Embedded player'],
  媒体提示无效: [
    '不支持该地址，请检查文件格式或播放器域名',
    'Unsupported file format or player URL'
  ],
  插入剧透: ['插入剧透', 'Insert spoiler'],
  选择剧透样式: ['选择剧透样式', 'Choose a spoiler style'],
  剧透说明: [
    '选择折叠剧透块，或原位点击显示的遮罩内容。',
    'Choose a collapsible spoiler block or an inline click-to-reveal mask.'
  ],
  可折叠剧透说明: ['插入 :::spoiler 标题 ... ::: 结构。', 'Inserts :::spoiler Title ... :::'],
  点击遮罩说明: [
    '插入 !!内容!!，默认遮住文字，点击后原位显示。',
    'Inserts !!text!!, hidden until clicked.'
  ],
  Markdown帮助: ['Markdown 帮助', 'Markdown help'],
  取消: ['取消', 'Cancel'],
  插入: ['插入', 'Insert'],
  我的图片: ['我的图片', 'My images'],
  上传: ['上传', 'Upload'],
  搜索图片: ['搜索图片', 'Search images'],
  搜索或粘贴图片地址: ['搜索或粘贴图片地址', 'Search or paste image URL'],
  导入: ['导入', 'Import'],
  删除图片: ['删除图片', 'Delete image'],
  确认删除图片: ['删除这张图片？', 'Delete this image?'],
  删除失败: ['删除失败', 'Delete failed'],
  图片: ['图片', 'Image'],
  图片说明: ['可按顺序选择 10 张图片', 'Select up to 10 images in order'],
  加载更多: ['加载更多', 'Load more'],
  暂无图片: ['还没有上传过图片', 'No uploaded images yet'],
  图片加载失败: ['图片加载失败', 'Could not load images'],
  正在上传: ['上传中…', 'Uploading…'],
  上传失败: ['上传失败', 'Upload failed'],
  关闭: ['关闭', 'Close'],
  复制: ['复制', 'Copy'],
  已复制: ['已复制', 'Copied'],
  文本: ['文本', 'text'],
  代码: ['代码', 'code'],
  高亮内容: ['高亮内容', 'highlighted text'],
  链接文字占位: ['链接文字', 'Link'],
  剧透提示: ['剧透提示', 'Spoiler'],
  这里填写需要折叠显示的内容: ['这里填写需要折叠显示的内容', 'Hidden content'],
  这里填写需要点击显示的内容: ['这里填写需要点击显示的内容', 'Click to reveal'],
  列: ['列 ', 'Col '],
  内容: ['内容 ', 'Item '],
  退出全屏: ['退出全屏', 'Exit fullscreen'],
  进入全屏: ['进入全屏', 'Fullscreen'],
  标题层级: ['标题层级', 'Heading'],
  加粗: ['加粗', 'Bold'],
  下划线: ['下划线', 'Underline'],
  删除线: ['删除线', 'Strike'],
  高亮: ['高亮', 'Highlight'],
  代码格式: ['代码格式', 'Code'],
  引用: ['引用', 'Quote'],
  剧透: ['剧透', 'Spoiler'],
  列表格式: ['列表格式', 'List'],
  分割线: ['分割线', 'Divider'],
  内容对齐: ['内容对齐', 'Alignment'],
  表情: ['表情', 'Emoji'],
  添加图片: ['添加图片', 'Add image']
}

const TOOL_KEYS = [
  'heading',
  'bold',
  'underline',
  'strike',
  'highlight',
  'code',
  'quote',
  'spoiler',
  'list',
  'link',
  'table',
  'divider',
  'alignment',
  'media',
  'emoji',
  'image',
  'help'
]

/** 原版 Rhex 里这四项是锚定工具栏按钮的浮层（不是模态弹窗），help 才是模态。 */
const PANEL_NAMES = ['link', 'table', 'media', 'spoiler', 'image'] as const
type PanelName = (typeof PANEL_NAMES)[number]
const PANEL_WIDTH: Record<PanelName, number> = {
  link: 320,
  table: 292,
  media: 360,
  spoiler: 300,
  image: 360
}
const PANEL_TOOL_KEYS = [...PANEL_NAMES, 'emoji'] as string[]

const TIPS: Record<string, [string, string, string]> = {
  标题层级: [
    '⌘/Ctrl+1-6',
    '快速切换标题等级或恢复正文',
    'Switch heading level or restore body text'
  ],
  加粗: ['⌘/Ctrl+B', '将选中文本加粗', 'Bold the selected text'],
  下划线: ['⌘/Ctrl+U', '插入下划线格式', 'Insert underline formatting'],
  删除线: ['⌘/Ctrl+Shift+5', '插入删除线格式', 'Insert strike formatting'],
  高亮: ['⌘/Ctrl+Shift+H', '插入高亮格式', 'Insert highlight formatting'],
  代码格式: ['⌘/Ctrl+Shift+`', '选择行内代码或代码块', 'Choose inline code or a code block'],
  引用: ['⌘/Ctrl+Shift+Q', '将当前段落变为引用', 'Turn the current paragraph into a quote'],
  剧透: ['', '选择可折叠剧透或点击遮罩', 'Choose a collapsible spoiler or click mask'],
  列表格式: [
    '⌘/Ctrl+Shift+L/O',
    '选择无序、有序或待办列表',
    'Choose bullet, numbered or task lists'
  ],
  插入链接: ['⌘/Ctrl+K', '填写链接文字和地址', 'Fill in link text and URL'],
  插入表格: ['⌘/Ctrl+Alt+T', '选择表格行列后插入', 'Choose table size and insert it'],
  分割线: ['', '插入 Markdown 分割线', 'Insert a Markdown divider'],
  内容对齐: ['⌘/Ctrl+Alt+L', '选择左对齐、居中或右对齐', 'Choose left, center or right alignment'],
  插入媒体: ['', '插入音频或视频地址', 'Insert an audio or video URL'],
  表情: ['', '打开内置表情面板，按分组插入表情', 'Open the built-in emoji picker'],
  添加图片: ['⌘/Ctrl+Shift+I', '上传图片并插入正文', 'Upload and insert an image'],
  Markdown帮助: ['', '查看语法、快捷键和扩展说明', 'View syntax, shortcuts and extensions']
}

export function helpSections(en: boolean, opts: Partial<EditorOptions> = {}): [string, string][] {
  const label = (zh: string, english: string) => (en ? english : zh)
  const image =
    (opts.imageLibrary || opts.imageUploader) && !opts.config?.().hidden?.includes('image')
  const shortcuts = [
    [label('功能', 'Action'), label('快捷键', 'Shortcut')],
    ['---', '---'],
    [label('加粗 / 斜体 / 下划线', 'Bold / italic / underline'), 'Cmd/Ctrl+B / I / U'],
    [label('删除线 / 高亮', 'Strike / highlight'), 'Cmd/Ctrl+Shift+5 / H'],
    [label('链接 / 代码块', 'Link / code block'), 'Cmd/Ctrl+K / Shift+K'],
    [label('标题 / 正文', 'Heading / body'), 'Cmd/Ctrl+1–6 / 0'],
    [
      label('引用 / 无序列表 / 有序列表', 'Quote / bullets / numbered list'),
      'Cmd/Ctrl+Shift+Q / L / O'
    ],
    [label('行内代码', 'Inline code'), 'Cmd/Ctrl+Shift+`'],
    [label('插入表格', 'Insert table'), 'Cmd/Ctrl+Alt+T'],
    [
      label('行内公式 / 块公式 / 居中', 'Inline math / block math / center'),
      'Cmd/Ctrl+Alt+M / Shift+M / Alt+L'
    ],
    image && [label('插入图片', 'Insert image'), 'Cmd/Ctrl+Shift+I'],
    opts.onSaveDraft && [label('保存草稿', 'Save draft'), 'Cmd/Ctrl+S'],
    [label('撤销 / 重做 / 查找', 'Undo / redo / find'), 'Cmd/Ctrl+Z / Shift+Z / F'],
    [
      label('续写列表 / 缩进 / 取消缩进', 'Continue list / indent / outdent'),
      'Enter / Tab / Shift+Tab'
    ],
    [label('上下移动表格数据行', 'Move table body row'), 'Alt+↑ / ↓']
  ]
    .filter(Boolean)
    .map((row) => row && '| ' + row.join(' | ') + ' |')
    .join('\n')
  const media = [
    label(
      '- 点击笑脸可连续插入表情，亦可直接输入短码，如 `:smile:` :smile:',
      '- Pick multiple emoji or type a shortcode like `:smile:` :smile:'
    ),
    label(
      '- 在媒体面板粘贴音视频直链或受支持的平台链接，预览后点击插入。',
      '- Paste a direct audio, video or supported player URL in Media, preview it and click Insert.'
    ),
    opts.mediaUploader &&
      label('- 也可在面板中上传本地音视频。', '- You can also upload a local audio or video file.'),
    label('- 输入 `@用户名` 可突出显示提及。', '- Type `@username` to highlight a mention.'),
    opts.mentions && label('- 输入 `@` 可查询并选择用户。', '- Type `@` to search for users.'),
    opts.mentionURL && label('- 点击提及可前往对应链接。', '- Click a mention to follow its link.'),
    !opts.mediaMarkup &&
      '\n```md\nMEDIA::audio::https://example.com/audio.mp3\nMEDIA::video::https://example.com/video.mp4\nMEDIA::iframe::https://www.youtube.com/embed/VIDEO_ID\n```'
  ]
    .filter(Boolean)
    .join('\n')

  return en
    ? [
        ['Shortcuts', shortcuts],
        [
          'Basic formatting',
          '- **Bold** `**text**`, *italic* `*text*`, ~~strike~~ `~~text~~`\n- ==highlight== `==text==`, ++inserted++ `++text++`\n- <u>underline</u> `<u>text</u>`, superscript x^2^ `x^2^`, subscript H~2~O `H~2~O`\n- Inline code `` `const value = 1` ``'
        ],
        [
          'Headings, lists and alignment',
          '```md\n# Heading 1\n## Heading 2\n\n- Bullet list\n1. Numbered list\n- [ ] Task\n- [x] Done\n\n<p align="left">Left aligned</p>\n<center>Centered</center>\n<p align="right">Right aligned</p>\n```\n\n`Enter` continues a list; `Tab` / `Shift+Tab` changes its level.'
        ],
        [
          'Code, math and diagrams',
          '````md\n```ts\nexport const sum = (a: number, b: number) => a + b\n```\n\nInline math $E = mc^2$ and block math:\n\n$$\n\\int_0^1 x^2 \\, dx\n$$\n\n```mermaid\ngraph TD\n  A[Start] --> B{Decision}\n```\n````'
        ],
        [
          'Callouts and spoilers',
          '```md\n:::info Reading tip\nSome context.\n:::\n\n:::warning Careful\nA risk note.\n:::\n\n:::tip Tip\nA suggestion.\n:::\n\n:::danger Danger\nA critical note.\n:::\n\n:::success Success\nDone.\n:::\n\n:::spoiler Spoiler\nCollapsed content.\n:::\n\n!!Click to reveal!!\n```'
        ],
        [
          'Links, images, tables and quotes',
          '```md\n> A quote\n\n[Link](https://example.com)\n![Image](https://example.com/photo.jpg)\n\n| Col 1 | Col 2 |\n| --- | --- |\n| A | B |\n| C | D |\n\nHTML[^1]\n\n[^1]: Footnote\n*[HTML]: HyperText Markup Language\n```\n\n`Alt+Up/Down` moves a data row. The header stays in place.'
        ],
        ['Emoji, media and mentions', media]
      ]
    : [
        ['快捷键总览', shortcuts],
        [
          '基础文本格式',
          '- **加粗** `**文本**`、*斜体* `*文本*`、~~删除线~~ `~~文本~~`\n- ==高亮== `==文本==`、++插入++ `++文本++`\n- <u>下划线</u> `<u>文本</u>`、上标 x^2^ `x^2^`、下标 H~2~O `H~2~O`\n- 行内代码 `` `const value = 1` ``'
        ],
        [
          '标题、列表与对齐',
          '```md\n# 一级标题\n## 二级标题\n\n- 无序列表\n1. 有序列表\n- [ ] 待办任务\n- [x] 已完成\n\n<p align="left">左对齐</p>\n<center>居中内容</center>\n<p align="right">右对齐</p>\n```\n\n`Enter` 续写列表，`Tab` / `Shift+Tab` 调整层级。'
        ],
        [
          '代码、公式与图表',
          '````md\n```ts\nexport const sum = (a: number, b: number) => a + b\n```\n\n行内公式 $E = mc^2$，块级公式：\n\n$$\n\\int_0^1 x^2 \\, dx\n$$\n\n```mermaid\ngraph TD\n  A[开始] --> B{判断}\n```\n````'
        ],
        [
          '提示块与剧透',
          '```md\n:::info 阅读提示\n这里是说明内容。\n:::\n\n:::warning 注意\n风险提示。\n:::\n\n:::tip 提示\n操作建议。\n:::\n\n:::danger 危险\n重要提醒。\n:::\n\n:::success 成功\n操作完成。\n:::\n\n:::spoiler 剧透提示\n默认折叠的内容。\n:::\n\n!!点击后显示!!\n```'
        ],
        [
          '链接、图片、表格与引用',
          '```md\n> 这里是一段引用\n\n[链接](https://example.com)\n![图片](https://example.com/photo.jpg)\n\n| 列 1 | 列 2 |\n| --- | --- |\n| 内容 A | 内容 B |\n| 内容 C | 内容 D |\n\nHTML[^1]\n\n[^1]: 脚注内容\n*[HTML]: HyperText Markup Language\n```\n\n`Alt+↑/↓` 可移动数据行，表头保持固定。'
        ],
        ['表情、媒体与提及', media]
      ]
}

/** 编辑器自带皮肤：适用于普通 DOM 宿主。 */
export function editorTemplate(locale: 'zh' | 'en' = 'zh'): string {
  const L = (key: string) => TEXT[key]?.[locale === 'en' ? 1 : 0] ?? key
  const ic = (name: string) => `<span data-icon="${name}"></span>`
  const label = (key: string) => `<span data-label="${key}">${L(key)}</span>`
  return `
<div class="compose-editor-shell" data-editor-shell>
  <div class="editor-head" data-editor-tabs><div class="editor-tabs"><button type="button" class="active" data-editor-view="write">${label('正文')}</button><button type="button" data-editor-view="live">${label('实时预览')}</button><button type="button" data-editor-view="preview">${label('预览')}</button></div><span class="editor-length" data-editor-length>0 / 300</span><button class="editor-icon" type="button" data-editor-fullscreen data-title="进入全屏">${FULLSCREEN_ICONS.enter}</button></div>
  <div class="compose-editor" data-editor-body><div class="editor-lines" data-editor-lines aria-hidden="true"></div><textarea data-editor-input maxlength="300" required rows="6" spellcheck="false"></textarea><div class="markdown-body markdown-preview" data-editor-preview hidden></div><div class="editor-selection-bar" data-editor-selection hidden><button type="button" data-editor-command="bold" data-title="加粗"><b>B</b></button><button type="button" data-editor-command="italic" data-title="斜体"><i>I</i></button><button type="button" data-editor-command="underline" data-title="下划线"><u>U</u></button><button type="button" data-editor-command="highlight" data-title="高亮">H</button><button type="button" data-editor-command="code" data-value="inline" data-title="行内代码">&lt;/&gt;</button></div><div class="editor-mention-panel" data-editor-mentions hidden></div></div>
  <div class="editor-toolbar" data-editor-toolbar>
    <div class="editor-tool-dropdown"><button type="button" class="editor-tool" data-editor-menu="heading" data-title="标题层级"><span class="editor-heading-label">H1</span><i>⌄</i></button><div class="editor-menu" data-editor-menu-panel="heading"><button type="button" data-editor-command="heading" data-value="1">H1 ${label('一级标题')}</button><button type="button" data-editor-command="heading" data-value="2">H2 ${label('二级标题')}</button><button type="button" data-editor-command="heading" data-value="3">H3 ${label('三级标题')}</button></div></div>
    <button type="button" class="editor-tool" data-editor-command="bold" data-title="加粗"><b>B</b></button>
    <button type="button" class="editor-tool" data-editor-command="underline" data-title="下划线">${ic('underline')}</button>
    <button type="button" class="editor-tool" data-editor-command="strike" data-title="删除线">${ic('strike')}</button>
    <button type="button" class="editor-tool" data-editor-command="highlight" data-title="高亮">${ic('highlight')}</button>
    <div class="editor-tool-dropdown"><button type="button" class="editor-tool" data-editor-menu="code" data-title="代码格式">${ic('code')}<i>⌄</i></button><div class="editor-menu" data-editor-menu-panel="code"><button type="button" data-editor-command="code" data-value="inline" data-label="行内代码">${L('行内代码')}</button><button type="button" data-editor-command="code" data-value="block" data-label="代码块">${L('代码块')}</button></div></div>
    <button type="button" class="editor-tool" data-editor-command="quote" data-title="引用">${ic('quote')}</button>
    <button type="button" class="editor-tool" data-editor-command="spoiler" data-title="剧透">${ic('spoiler')}</button>
    <div class="editor-tool-dropdown"><button type="button" class="editor-tool" data-editor-menu="list" data-title="列表格式">${ic('list')}<i>⌄</i></button><div class="editor-menu" data-editor-menu-panel="list"><button type="button" data-editor-command="list" data-value="unordered" data-label="无序列表">${L('无序列表')}</button><button type="button" data-editor-command="list" data-value="star" data-label="星号列表">${L('星号列表')}</button><button type="button" data-editor-command="list" data-value="ordered" data-label="有序列表">${L('有序列表')}</button><button type="button" data-editor-command="list" data-value="task" data-label="待办列表">${L('待办列表')}</button></div></div>
    <button type="button" class="editor-tool" data-editor-command="link" data-title="插入链接">${ic('link')}</button>
    <button type="button" class="editor-tool" data-editor-command="table" data-title="插入表格">${ic('table')}</button>
    <button type="button" class="editor-tool" data-editor-command="divider" data-title="分割线">${ic('divider')}</button>
    <div class="editor-tool-dropdown"><button type="button" class="editor-tool" data-editor-menu="align" data-title="内容对齐">${ic('align')}<i>⌄</i></button><div class="editor-menu" data-editor-menu-panel="align"><button type="button" data-editor-command="align" data-value="left" data-label="左对齐">${L('左对齐')}</button><button type="button" data-editor-command="align" data-value="center" data-label="居中">${L('居中')}</button><button type="button" data-editor-command="align" data-value="right" data-label="右对齐">${L('右对齐')}</button></div></div>
    <button type="button" class="editor-tool" data-editor-command="media" data-title="插入媒体">${ic('video')}</button>
    <button type="button" class="editor-tool" data-editor-command="emoji" data-title="表情">${ic('smile')}</button>
    <button type="button" class="editor-tool" data-editor-command="image" data-editor-image data-title="添加图片">${ic('image')}</button>
    <button type="button" class="editor-tool" data-editor-command="help" data-title="Markdown帮助">${ic('help')}</button>
  </div>
  <span class="editor-upload-status" data-editor-upload-status role="status"></span>
  <input class="editor-files" data-editor-files type="file" accept="${imageAccept}" multiple hidden>
</div>
<dialog class="editor-help-dialog" data-editor-help><div class="dialog-head"><h2 data-label="Markdown帮助">${L('Markdown帮助')}</h2><button type="button" data-help-close data-title="关闭">${ic('close')}</button></div><div class="editor-help-content markdown-body" data-help-content></div></dialog>`
}

/**
 * 原版 Rhex 的 link/table/media/spoiler 是锚定按钮的浮层（FloatingEditorPanel），
 * 不是居中 modal：无遮罩、无右上角 ×，点按钮切换、点外部/ESC 关闭、同时只开一个。
 * 官网发帖框是原生 <dialog>，浮层必须挂进同一个 dialog 才不会被 top layer 压住；
 * 后台挂在 body 上，避免被 ElDialog 的 overflow 裁剪。DOM 由内核统一生成，
 * 官网与后台共用一份，静态 HTML 里不再放这四块。
 */
function panelMarkup(name: PanelName, locale: 'zh' | 'en'): string {
  const L = (key: string) => TEXT[key]?.[locale === 'en' ? 1 : 0] ?? key
  const head = (title: string, desc: string) =>
    `<div class="editor-popover-head"><strong data-label="${title}">${L(title)}</strong><small data-label="${desc}">${L(desc)}</small></div>`
  const actions = (extra = '') =>
    `<div class="editor-panel-actions">${extra}<button type="button" data-panel-action="cancel" class="editor-popover-cancel" data-label="取消">${L('取消')}</button><button type="button" data-panel-action="default" class="primary" data-label="插入" disabled>${L('插入')}</button></div>`
  switch (name) {
    case 'link':
      return `${head('插入链接', '链接说明')}<div class="editor-popover-fields"><input data-link-text type="text" data-placeholder="链接文字" autocomplete="off"><input data-link-url type="url" placeholder="https://example.com" autocomplete="off"></div><p class="editor-popover-hint" data-link-hint></p>${actions()}`
    case 'table':
      return `<div class="editor-popover-head"><strong data-label="插入表格">${L('插入表格')}</strong><small data-table-hint data-label="表格尺寸提示">${L('表格尺寸提示')}</small></div><div class="editor-table-grid" data-table-grid></div><div class="editor-panel-actions"><span class="editor-table-size"><span data-icon="table"></span><span data-table-size data-label="直接点击目标尺寸">${L('直接点击目标尺寸')}</span></span><button type="button" data-panel-action="cancel" class="editor-popover-cancel" data-label="取消">${L('取消')}</button></div>`
    case 'media':
      return `${head('插入媒体', '媒体说明')}<div class="editor-popover-fields">
        <input data-media-url type="url" placeholder="https://example.com/video.mp4" autocomplete="off">
        <input data-media-file type="file" accept="audio/*,video/*" hidden>
      </div><p class="editor-popover-hint" data-media-hint></p>
      <div class="editor-media-preview markdown-body" data-media-preview></div>
      ${actions(`<button type="button" data-media-upload data-label="上传媒体">${L('上传媒体')}</button>`)}`
    case 'spoiler':
      return `${head('插入剧透', '剧透说明')}<div class="editor-choice-list"><button type="button" data-editor-command="spoiler-block"><strong data-label="可折叠剧透">${L('可折叠剧透')}</strong><small data-label="可折叠剧透说明">${L('可折叠剧透说明')}</small></button><button type="button" data-editor-command="spoiler-mask"><strong data-label="点击遮罩">${L('点击遮罩')}</strong><small data-label="点击遮罩说明">${L('点击遮罩说明')}</small></button></div>`
    case 'image':
      return `${head('我的图片', '图片说明')}<div class="editor-image-toolbar"><input type="search" data-library-search data-placeholder="搜索图片" autocomplete="off"><button type="button" class="editor-image-upload" data-library-upload data-label="上传">${L('上传')}</button></div><div class="editor-image-grid" data-library-grid></div><p class="editor-popover-hint" data-library-hint></p>`
    default:
      return ''
  }
}

/** 把 [data-icon] 占位渲染成内置 SVG。 */
export function renderEditorIcons(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-icon]').forEach((node) => {
    if (node.querySelector('svg')) return
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    for (const [key, value] of Object.entries({
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.65',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    }))
      svg.setAttribute(key, value)
    svg.innerHTML = ICONS[node.dataset.icon!] || ''
    node.replaceChildren(svg)
  })
}

export function createMarkdownEditor(root: HTMLElement, options: EditorOptions): MarkdownEditor {
  let opts: EditorOptions = { locale: 'zh', maxLength: 300, ...options }
  const document = root.ownerDocument
  const window = document.defaultView!
  const events = new window.AbortController()
  const on = (target: EventTarget | null, type: string, fn: (event: any) => void) =>
    target?.addEventListener(type, fn, { signal: events.signal })

  root.innerHTML = editorTemplate(opts.locale)
  root.classList.add('editor')
  renderEditorIcons(root)
  const el = <T extends HTMLElement = HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-editor-${name}]`)!
  const shell = el('shell')
  const body = el('body')
  const input = el<HTMLTextAreaElement>('input')
  const lines = el('lines')
  const preview = el('preview')
  const toolbar = el('toolbar')
  if (opts.emojiPlacement === 'keyboard')
    on(toolbar, 'mousedown', (event) => event.preventDefault())
  const tabs = el('tabs')
  const length = el('length')
  const selectionBar = el('selection')
  const mentionPanel = el('mentions')
  const files = el<HTMLInputElement>('files')
  const fullscreen = el('fullscreen')
  // Keep overlays in the host dialog's top layer, outside the scrolling toolbar.
  const layer = root.closest('dialog') || document.body
  const menus = Array.from(toolbar.querySelectorAll<HTMLElement>('[data-editor-menu-panel]'))
  const menuTriggers = new Map(
    menus.map((menu) => [
      menu,
      toolbar.querySelector<HTMLButtonElement>(
        `[data-editor-menu="${menu.dataset.editorMenuPanel}"]`
      )!
    ])
  )
  for (const [menu, trigger] of menuTriggers) {
    trigger.ariaExpanded = 'false'
    layer.append(menu)
  }
  const panelNodes = {} as Record<PanelName, HTMLElement>
  for (const name of PANEL_NAMES) {
    const node = document.createElement('div')
    node.className = 'editor-panel editor-popover'
    node.dataset.editorPanel = name
    node.hidden = true
    node.innerHTML = panelMarkup(name, opts.locale || 'zh')
    layer.append(node)
    renderEditorIcons(node)
    panelNodes[name] = node
  }
  const panels = PANEL_NAMES.map((name) => panelNodes[name])
  layer.append(selectionBar, mentionPanel)
  const helpDialog = el<HTMLDialogElement>('help')
  const grid = panelNodes.table.querySelector<HTMLElement>('[data-table-grid]')!
  const inPanel = (name: PanelName, selector: string) =>
    panelNodes[name].querySelector<HTMLElement>(selector)

  const t = (key: string) => TEXT[key]?.[opts.locale === 'en' ? 1 : 0] ?? key
  const config = () => opts.config?.() || {}
  const fullEditor = () => !opts.compact
  let view: EditorView = 'write'
  let selection = { start: 0, end: 0 }
  let mentionTimer: ReturnType<typeof setTimeout> | undefined
  let destroyed = false

  const imagePanel = () => panelNodes.image
  const libraryHint = imagePanel().querySelector<HTMLElement>('[data-library-hint]')!
  let documentVersion = 0
  const uploadStatus = root.querySelector<HTMLElement>('[data-editor-upload-status]')!

  const imageMarkdown = (image: EditorImage, name: string) =>
    opts.imageUploader?.toMarkdown?.(image, name) ??
    opts.imageLibrary?.toMarkdown?.(image, name) ??
    `![${(name || image.name || t('图片')).replace(/[\\[\]]/g, '\\$&')}](<${image.url.replace(/[<>\s]/g, encodeURIComponent)}>)`

  function renderCustomTools() {
    toolbar.querySelectorAll('[data-editor-tool]').forEach((node) => node.remove())
    const hidden = config().hidden || []
    for (const tool of opts.customTools || []) {
      if (hidden.includes(tool.key)) continue
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'editor-tool editor-custom-tool'
      button.dataset.editorTool = tool.key
      button.title = Array.isArray(tool.title)
        ? tool.title[opts.locale === 'en' ? 1 : 0]
        : tool.title
      button.ariaLabel = button.title
      button.innerHTML = tool.icon?.startsWith('<')
        ? tool.icon
        : `<span data-icon="${tool.icon || 'plus'}"></span>`
      renderEditorIcons(button)
      button.onclick = () => {
        saveSelection()
        tool.onClick({ editor: api, anchor: button })
      }
      toolbar.append(button)
    }
  }

  async function addFiles(files: File[], parts: string[] = [], start = input.selectionStart) {
    const uploader = opts.imageUploader
    const picked = files.filter((file) => isImage(file.type)).slice(0, 10)
    if (!uploader || !picked.length) return
    const version = documentVersion
    const end = input.selectionEnd
    const value = input.value
    uploadStatus.textContent = t('正在上传')
    try {
      const prints = await Promise.all(picked.map((file) => uploader.fingerprint?.(file) || {}))
      const hits = (await uploader.check?.(picked, prints)) || picked.map(() => null)
      const missing = picked.filter((_, index) => !hits[index])
      const uploaded = missing.length
        ? await uploader.upload(
            missing,
            prints.filter((_, index) => !hits[index])
          )
        : []
      if (destroyed || version !== documentVersion) return
      const images = hits.map((hit, i) => imageMarkdown(hit || uploaded.shift()!, picked[i].name))
      // 上传期间用户可能继续输入，只替换仍未改动的粘贴区间。
      if (
        input.value === value ||
        (parts.length && input.value.slice(start, end) === value.slice(start, end))
      ) {
        input.setRangeText(
          interleaveImages(parts, images),
          start,
          end,
          input.value === value ? 'end' : 'preserve'
        )
      } else {
        input.setRangeText(images.join('\n'), input.selectionStart, input.selectionStart, 'end')
      }
      changed()
      input.focus()
      uploadStatus.textContent = ''
      opts.imageLibrary?.refresh?.()
      closeFloatingPanels()
    } catch {
      if (!destroyed && version === documentVersion) {
        uploadStatus.textContent = t('上传失败')
      }
    }
  }

  const pickedImages = new Map<EditorImage['id'], EditorImage>()
  const insertImages = document.createElement('button')
  insertImages.type = 'button'
  insertImages.className = 'editor-image-upload'
  libraryHint.after(insertImages)
  function updatePicked() {
    insertImages.hidden = !pickedImages.size
    insertImages.textContent =
      (opts.locale === 'en' ? 'Insert' : '插入') + ' (' + pickedImages.size + '/10)'
    imagePanel()
      .querySelectorAll<HTMLElement>('[data-image-index]')
      .forEach((button) => {
        const index = Array.from(pickedImages.keys(), String).indexOf(button.dataset.imageIndex!)
        button.classList.toggle('picked', index >= 0)
        button.setAttribute('aria-pressed', String(index >= 0))
        button.toggleAttribute('disabled', index < 0 && pickedImages.size >= 10)
        button.dataset.order = String(index + 1)
      })
  }
  insertImages.onclick = () => {
    insert(
      Array.from(pickedImages.values(), (img) => imageMarkdown(img, img.name || '')).join('\n')
    )
    pickedImages.clear()
    updatePicked()
    closeFloatingPanels()
  }
  updatePicked()
  let libraryVersion = 0
  async function loadLibrary(keyword = '', page = 1) {
    const version = ++libraryVersion
    const grid = imagePanel().querySelector<HTMLElement>('[data-library-grid]')!
    const hint = libraryHint
    if (page === 1) grid.replaceChildren()
    hint.textContent = ''
    if (!opts.imageLibrary) {
      hint.textContent = ''
      return
    }
    try {
      const result = await opts.imageLibrary.list(keyword, page)
      if (destroyed || version !== libraryVersion) return
      const rows = Array.isArray(result) ? result : result.items
      if (!rows.length) {
        hint.textContent = t('暂无图片')
        return
      }
      for (const row of rows) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'editor-library-item'
        const image = document.createElement('img')
        image.src = row.url
        image.alt = row.name || ''
        button.title = row.name || ''
        button.append(image)
        button.dataset.imageIndex = String(row.id)
        button.onclick = () => {
          if (!pickedImages.delete(row.id) && pickedImages.size < 10) pickedImages.set(row.id, row)
          updatePicked()
        }
        const tile = document.createElement('div')
        tile.className = 'editor-library-tile'
        tile.append(button)
        if (opts.imageLibrary.remove) {
          const remove = document.createElement('button')
          remove.type = 'button'
          remove.className = 'editor-library-delete'
          remove.title = remove.ariaLabel = t('删除图片')
          remove.innerHTML = '<span data-icon="trash"></span>'
          renderEditorIcons(remove)
          remove.onclick = async (event) => {
            event.stopPropagation()
            if (!window.confirm(t('确认删除图片'))) return
            remove.disabled = true
            try {
              await opts.imageLibrary!.remove!(row)
              pickedImages.delete(row.id)
              updatePicked()
              await loadLibrary(librarySearch.value.trim())
            } catch {
              hint.textContent = t('删除失败')
              remove.disabled = false
            }
          }
          tile.append(remove)
        }
        grid.append(tile)
      }
      if (!Array.isArray(result) && grid.childElementCount < result.total) {
        const more = document.createElement('button')
        more.type = 'button'
        more.className = 'editor-library-more'
        more.dataset.label = '加载更多'
        more.textContent = t('加载更多')
        more.onclick = (event) => {
          event.stopPropagation()
          more.remove()
          void loadLibrary(keyword, page + 1)
        }
        grid.append(more)
      }
      updatePicked()
    } catch {
      hint.textContent = t('图片加载失败')
    }
    // 网格是异步填充的，面板高度会变；不重新定位会盖住触发它的按钮。
    if (!imagePanel().hidden) positionPanel('image')
  }
  const api: MarkdownEditor = {
    getValue: () => input.value,
    setValue(text) {
      documentVersion++
      uploadStatus.textContent = ''
      closePanels()
      input.value = text
      tools.reset(text)
      changed()
    },
    insertText: insert,
    setOptions(next) {
      if (next.pasteImages === false && opts.pasteImages) {
        documentVersion++
        uploadStatus.textContent = ''
      }
      opts = { ...opts, ...next }
      applyOptions()
    },
    focus() {
      input.focus()
      input.setSelectionRange(selection.start, selection.end)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      clearTimeout(mentionTimer)
      closePanels()
      hideTip()
      events.abort()
      panels.forEach((node) => node.remove())
      emojiPicker.destroy()
      selectionBar?.remove()
      mentionPanel.remove()
      menus.forEach((menu) => menu.remove())
      root.replaceChildren()
      root.classList.remove('editor')
    }
  }

  input.value = opts.value || ''
  const tools = documentTools(input, preview, toolbar, events.signal, () => changed(), t)

  function saveSelection() {
    selection = { start: input.selectionStart, end: input.selectionEnd }
  }
  function state() {
    return { value: input.value, start: selection.start, end: selection.end }
  }
  function replace(
    transform: (selected: string, state: { value: string; start: number; end: number }) => string,
    focus = true
  ) {
    const s = state()
    const next = transform(s.value.slice(s.start, s.end), s)
    input.setRangeText(next, s.start, s.end, 'end')
    changed()
    if (focus) input.focus()
    else if (input.selectionEnd === input.value.length) input.scrollTop = input.scrollHeight
  }
  function insert(template: string | ((selected: string) => string), focus?: boolean) {
    replace(typeof template === 'function' ? template : () => template, focus)
  }
  function selectLine(whole = false) {
    const s = state()
    if (!whole && s.start !== s.end) return
    const start = s.start ? s.value.lastIndexOf('\n', s.start - 1) + 1 : 0
    const end = s.value.indexOf('\n', s.end)
    selection = { start, end: end < 0 ? s.value.length : end }
  }
  function linePrefix(prefix: string) {
    selectLine()
    replace((selected) =>
      (selected || '')
        .split('\n')
        .map((line) => `${prefix}${line}`)
        .join('\n')
    )
  }
  function heading(level: number) {
    selectLine()
    replace((selected, s) => {
      const end = s.value.indexOf('\n', s.start)
      const current =
        selected ||
        s.value.slice(
          s.value.lastIndexOf('\n', Math.max(0, s.start - 1)) + 1,
          end < 0 ? s.value.length : end
        )
      return current
        .split('\n')
        .map(
          (line) => `${level ? `${'#'.repeat(level)} ` : ''}${line.replace(/^\s*#{1,6}\s*/, '')}`
        )
        .join('\n')
    })
    syncHeadingMenu()
  }
  function list(type: string) {
    if (type === 'ordered') {
      selectLine()
      replace((selected) =>
        (selected || '')
          .split('\n')
          .map((line, index) => `${index + 1}. ${line}`)
          .join('\n')
      )
      return
    }
    linePrefix(type === 'task' ? '- [ ] ' : type === 'star' ? '* ' : '- ')
  }
  function align(type: string) {
    selectLine(true)
    replace((selected) => alignText(selected || t('文本'), type))
  }
  function insertBlock(content: (selected: string) => string) {
    replace((selected, { value, start, end }) => {
      const before = start && value[start - 1] !== '\n' ? '\n\n' : ''
      const after = end < value.length && value[end] !== '\n' ? '\n\n' : ''
      return before + content(selected) + after
    })
  }
  function buildTable(rows: number, columns: number) {
    const row = (prefix: string) =>
      `| ${Array.from({ length: columns }, (_, i) => `${prefix}${i + 1}`).join(' | ')} |`
    return `\n\n${[row(t('列')), `| ${Array(columns).fill('---').join(' | ')} |`, ...Array.from({ length: rows }, (_, i) => row(`${t('内容')}${i + 1}-`))].join('\n')}\n\n`
  }
  function syncLines() {
    lines.textContent = Array.from(
      { length: input.value.split('\n').length },
      (_, i) => i + 1
    ).join('\n')
    lines.scrollTop = input.scrollTop
  }
  function syncLength() {
    length.textContent = `${Array.from(input.value).length} / ${opts.maxLength || 0}`
  }
  /** 用隐藏镜像量出选区在视口里的位置，原版的选区浮动条是跟随文本而不是钉在左上角。 */
  function selectionRect() {
    const start = input.selectionStart
    const end = input.selectionEnd
    const cs = getComputedStyle(input)
    const mirror = document.createElement('div')
    const keys = [
      'fontFamily',
      'fontSize',
      'fontWeight',
      'fontStyle',
      'lineHeight',
      'letterSpacing',
      'paddingTop',
      'paddingRight',
      'paddingBottom',
      'paddingLeft',
      'borderTopWidth',
      'borderLeftWidth',
      'boxSizing',
      'tabSize'
    ]
    keys.forEach((key) => ((mirror.style as any)[key] = (cs as any)[key] || ''))
    mirror.style.position = 'fixed'
    mirror.style.top = '0'
    mirror.style.left = '-99999px'
    mirror.style.visibility = 'hidden'
    mirror.style.whiteSpace = 'pre-wrap'
    mirror.style.overflowWrap = 'break-word'
    mirror.style.width = `${input.clientWidth || 320}px`
    mirror.textContent = input.value.slice(0, start)
    const marker = document.createElement('span')
    marker.textContent = input.value.slice(start, end) || '\u200b'
    mirror.append(marker)
    layer.append(mirror)
    const base = mirror.getBoundingClientRect()
    const rect = marker.getBoundingClientRect()
    const box = input.getBoundingClientRect()
    const result = {
      top: box.top + (rect.top - base.top) - input.scrollTop,
      bottom: box.top + (rect.bottom - base.top) - input.scrollTop,
      left: box.left + (rect.left - base.left) - input.scrollLeft,
      right: box.left + (rect.right - base.left) - input.scrollLeft
    }
    mirror.remove()
    return result
  }
  function syncSelectionBar() {
    if (!selectionBar) return
    const show = fullEditor() && input.selectionStart !== input.selectionEnd
    const rect = show ? selectionRect() : null
    selectionBar.hidden = !rect
    if (!rect) return
    const width = selectionBar.offsetWidth || 210
    const height = selectionBar.offsetHeight || 34
    const padding = 8
    const gap = 10
    const center = (rect.left + rect.right) / 2
    const maxLeft = Math.max(padding + width / 2, window.innerWidth - padding - width / 2)
    const left = Math.min(Math.max(center, padding + width / 2), maxLeft)
    const above = rect.top - height - gap > padding
    selectionBar.style.left = `${left}px`
    selectionBar.style.top = `${above ? rect.top - gap : rect.bottom + gap}px`
    selectionBar.style.transform = above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)'
  }
  function syncHeadingMenu() {
    const s = state()
    const start = s.value.lastIndexOf('\n', Math.max(0, s.start - 1)) + 1
    const end = s.value.indexOf('\n', s.start)
    const line = s.value.slice(start, end < 0 ? s.value.length : end)
    const level = line.match(/^\s*(#{1,6})\s/)?.[1].length || 1
    const label = root.querySelector<HTMLElement>('.editor-heading-label')
    if (label) label.textContent = `H${Math.min(3, level)}`
    menus
      .find((menu) => menu.dataset.editorMenuPanel === 'heading')!
      .querySelectorAll<HTMLElement>('[data-value]')
      .forEach((b) => b.classList.toggle('active', Number(b.dataset.value) === Math.min(3, level)))
  }
  function renderPreview() {
    preview.innerHTML = opts.render(input.value)
    preview
      .querySelectorAll<HTMLElement>('[data-md-mask]')
      .forEach((mask) => (mask.onclick = () => mask.classList.toggle('revealed')))
    preview
      .querySelectorAll<HTMLImageElement>('img')
      .forEach((image) => (image.onclick = () => opts.previewImage?.(image.src)))
    opts.enhance?.(preview, opts.locale || 'zh')
  }
  function changed(typing = false) {
    saveSelection()
    tools.update(typing)
    syncLines()
    syncLength()
    syncSelectionBar()
    if (fullEditor() && view !== 'write') renderPreview()
    opts.onChange?.(input.value)
    updateMentions()
  }
  function setView(next: EditorView) {
    view = next
    shell.classList.remove('view-write', 'view-live', 'view-preview')
    shell.classList.add(`view-${next}`)
    root
      .querySelectorAll<HTMLElement>('[data-editor-view]')
      .forEach((b) => b.classList.toggle('active', b.dataset.editorView === next))
    input.hidden = next === 'preview'
    preview.hidden = next === 'write' || !fullEditor()
    if (next !== 'write' && fullEditor()) renderPreview()
  }
  /** 统一处理全屏状态：类名、提示文案与图标一起切换，避免 ESC 退出后图标不还原。 */
  function setFullscreen(full: boolean) {
    shell.classList.toggle('fullscreen', full)
    if (!fullscreen) return
    const key = full ? '退出全屏' : '进入全屏'
    fullscreen.dataset.title = key
    fullscreen.title = t(key)
    fullscreen.ariaLabel = t(key)
    fullscreen.innerHTML = full ? FULLSCREEN_ICONS.exit : FULLSCREEN_ICONS.enter
  }
  function applyOptions() {
    shell.classList.toggle('post', fullEditor())
    body.classList.toggle('post', fullEditor())
    const hasImages = Boolean(opts.imageUploader || opts.imageLibrary)
    librarySearch.dataset.placeholder = opts.imageUploader?.remote
      ? '搜索或粘贴图片地址'
      : '搜索图片'
    librarySearch.hidden = !opts.imageLibrary && !opts.imageUploader?.remote
    libraryUpload.hidden = !opts.imageUploader
    tabs.hidden = !fullEditor()
    toolbar.hidden = !fullEditor()
    // 切回「动态」精简模式时工具栏会消失，浮层失去锚点会被重定位到视口左上角；
    // 这里主动收起，避免留下一个脱离工具栏的悬空面板。
    if (!fullEditor()) {
      closeFloatingPanels()
      emojiPicker.close()
      closeMenus()
    }
    input.placeholder = opts.placeholder || ''
    if (opts.onSend) input.enterKeyHint = 'send'
    else input.removeAttribute('enterkeyhint')
    input.ariaLabel = input.placeholder || t('正文')
    linkUrl.ariaLabel = t('链接地址')
    mediaInput.ariaLabel = t('媒体地址')
    if (opts.maxLength && !opts.countCodePoints) input.maxLength = opts.maxLength
    else input.removeAttribute('maxlength')
    const hidden = config().hidden || []
    if (PANEL_NAMES.some((name) => hidden.includes(name) && !panelNodes[name].hidden))
      closeFloatingPanels()
    toolbar.querySelectorAll<HTMLElement>('.editor-tool').forEach((button, index) => {
      const key = TOOL_KEYS[index]
      button.hidden =
        hidden.includes(button.dataset.editorTool || key) || (key === 'image' && !hasImages)
      if (button.parentElement?.classList.contains('editor-tool-dropdown'))
        button.parentElement.hidden = button.hidden
    })
    // 浮层挂在 root 外（官网在原生 dialog 内、后台在 body），语言包要一起覆盖。
    for (const scope of [root, ...panels, ...menus]) {
      scope.querySelectorAll<HTMLInputElement>('[data-placeholder]').forEach((field) => {
        field.placeholder = field.ariaLabel = t(field.dataset.placeholder!)
      })
      scope
        .querySelectorAll<HTMLElement>('[data-label]')
        .forEach((node) => (node.textContent = t(node.dataset.label!)))
    }
    for (const scope of [root, selectionBar]) {
      scope.querySelectorAll<HTMLElement>('[data-title]').forEach((node) => {
        const label = t(node.dataset.title!)
        node.ariaLabel = label
        if (!node.classList.contains('editor-tool')) node.title = label
      })
    }
    if (helpDialog.open) renderHelp()
    emojiPicker.localize()
    tools.headings()
    updatePicked()
    resetTable()
    syncLinkHint()
    mediaUpload.hidden = !opts.mediaUploader
    syncMediaHint()
    syncLength()
    syncLines()
    renderCustomTools()
    setView(fullEditor() ? view : 'write')
  }
  function syncToolActive() {
    PANEL_NAMES.forEach((key) => {
      const open = !panelNodes[key].hidden
      toolbar
        ?.querySelector<HTMLElement>(`[data-editor-command="${key}"]`)
        ?.classList.toggle('active', open)
    })
  }
  function closeFloatingPanels(except?: PanelName) {
    PANEL_NAMES.forEach((name) => {
      if (name === except) return
      const node = panelNodes[name]
      if (node.hidden) return
      node.hidden = true
      // 原版关闭浮层会清掉草稿，下次打开不残留上一次的输入。
      if (name === 'link' || name === 'media')
        node.querySelectorAll<HTMLInputElement>('input').forEach((field) => (field.value = ''))
      if (name === 'media') {
        mediaPreview.replaceChildren()
        uploadedType = undefined
        mediaInput.disabled = mediaUpload.disabled = false
        mediaVersion++
      }
      if (name === 'table') resetTable()
    })
    syncToolActive()
  }
  /** 与原版 updateFloatingPanelPosition 一致：锚定按钮，上方空间更宽裕时往上弹。 */
  function positionPanel(name: PanelName) {
    const node = panelNodes[name]
    const button = toolbar.querySelector<HTMLElement>(`[data-editor-command="${name}"]`)!
    if (!node.hidden) positionAt(node, button, PANEL_WIDTH[name])
  }
  function positionAt(
    node: HTMLElement,
    anchor: HTMLElement | { top: number; bottom: number; left: number },
    preferredWidth: number
  ) {
    const buttonRect = 'getBoundingClientRect' in anchor ? anchor.getBoundingClientRect() : anchor
    // 按钮被隐藏时（例如格式切换的瞬间）退回到编辑器主体，避免浮层跳到视口左上角。
    const rect =
      'width' in buttonRect && !buttonRect.width ? shell.getBoundingClientRect() : buttonRect
    const padding = 12
    const gap = 12
    const width = Math.min(preferredWidth, window.innerWidth - padding * 2)
    node.style.width = `${width}px`
    node.style.maxHeight = ''
    const height = node.offsetHeight || 240
    const above = Math.max(120, rect.top - padding - gap)
    const below = Math.max(120, window.innerHeight - rect.bottom - padding - gap)
    const placeAbove = (above > below && height <= above) || (above > below && below < 180)
    const maxHeight = Math.max(
      120,
      Math.min(placeAbove ? above : below, window.innerHeight - padding * 2)
    )
    const panelHeight = Math.min(height, maxHeight)
    node.style.maxHeight = `${maxHeight}px`
    const rawTop = placeAbove ? rect.top - gap - panelHeight : rect.bottom + gap
    node.style.top = `${Math.min(Math.max(rawTop, padding), Math.max(padding, window.innerHeight - panelHeight - padding))}px`
    node.style.left = `${Math.min(Math.max(rect.left, padding), Math.max(padding, window.innerWidth - width - padding))}px`
  }
  function positionFloatingPanels() {
    if (!mentionPanel.hidden) positionAt(mentionPanel, selectionRect(), 240)
    PANEL_NAMES.forEach((name) => positionPanel(name))
    for (const [menu, trigger] of menuTriggers) {
      if (menu.classList.contains('open')) positionAt(menu, trigger, 156)
    }
    syncSelectionBar()
  }
  function openPanel(name: PanelName | 'help') {
    if (name === 'help') {
      closeFloatingPanels()
      emojiPicker.close()
      renderHelp()
      helpDialog?.showModal()
      return
    }
    const node = panelNodes[name]
    const wasOpen = !node.hidden
    emojiPicker.close()
    closeFloatingPanels()
    closeMenus()
    if (wasOpen) return // 再点一次同一个按钮收起
    saveSelection()
    if (name === 'link') prefillLink()
    if (name === 'media') syncMediaHint()
    node.hidden = false
    if (name === 'image') {
      pickedImages.clear()
      updatePicked()
      librarySearch.value = ''
      libraryUpload.textContent = t('上传')
      void loadLibrary()
    }
    syncToolActive()
    positionPanel(name)
  }
  function closePanels() {
    closeFloatingPanels()
    emojiPicker.close()
    closeMenus()
    if (helpDialog.open) helpDialog.close()
  }
  function renderHelp() {
    const en = opts.locale === 'en'
    const title = en ? 'Markdown editor help' : 'Markdown 编辑帮助'
    const intro = en
      ? 'The editor supports CommonMark, code highlighting, task lists, spoilers, emoji and media markers. Toolbar, shortcuts and preview use the same rules.'
      : '编辑器支持 CommonMark、代码高亮、任务列表、剧透、表情和媒体标记。工具栏、快捷键和预览使用同一套规则。'
    const content = helpDialog?.querySelector<HTMLElement>('[data-help-content]')
    if (!content) return
    content.innerHTML = `<h1>${title}</h1><blockquote>${intro}</blockquote>${helpSections(en, opts)
      .map(
        ([name, body]) =>
          `<h2>${name}</h2><div class="editor-help-markdown">${opts.render(body)}</div>`
      )
      .join('')}`
    content.querySelectorAll('pre').forEach((pre) => {
      const code = pre.querySelector('code')?.textContent || ''
      const button = document.createElement('button')
      button.className = 'editor-copy'
      button.type = 'button'
      button.textContent = t('复制')
      button.onclick = async () => {
        await navigator.clipboard?.writeText(code)
        button.textContent = t('已复制')
        setTimeout(() => (button.textContent = t('复制')), 1200)
      }
      pre.append(button)
    })
  }

  const emojiPicker = createEmojiPicker(
    toolbar.querySelector<HTMLElement>('[data-editor-command="emoji"]')!,
    (emoji) => {
      if (view === 'preview') setView('write')
      insert(emoji, opts.emojiPlacement !== 'keyboard')
    },
    () => opts.locale,
    opts.emojiPlacement === 'keyboard' ? { keyboard: api.focus } : opts.emojiPlacement
  )

  on(window, 'resize', positionFloatingPanels)
  window.addEventListener('scroll', positionFloatingPanels, {
    capture: true,
    signal: events.signal
  })
  // 原版浮层统一按 ESC 收起；capture + stopPropagation 避免连带关掉宿主发帖框 / ElDialog。
  document.addEventListener(
    'keydown',
    (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (PANEL_NAMES.every((name) => panelNodes[name].hidden)) return
      emojiPicker.close()
      closeFloatingPanels()
      event.preventDefault()
      event.stopPropagation()
    },
    { capture: true, signal: events.signal }
  )
  // 宿主弹窗关闭时把浮层一起收起，避免再次打开发帖框看到上次残留的面板。
  const hostDialog = root.closest('dialog')
  if (hostDialog)
    on(hostDialog, 'close', () => {
      closeFloatingPanels()
      emojiPicker.close()
    })

  // 表格网格：原版默认无选中，hover/focus 才预览，移出网格恢复提示，点格子直接插入。
  for (let row = 1; row <= 6; row++)
    for (let column = 1; column <= 8; column++) {
      const cell = document.createElement('button')
      cell.type = 'button'
      cell.className = 'editor-table-cell'
      cell.dataset.row = String(row)
      cell.dataset.column = String(column)
      cell.title = `${row} × ${column}`
      grid.append(cell)
    }
  const tableHint = inPanel('table', '[data-table-hint]')!
  const tableSize = inPanel('table', '[data-table-size]')!
  function resetTable() {
    grid
      .querySelectorAll<HTMLElement>('.editor-table-cell')
      .forEach((cell) => cell.classList.remove('selected'))
    tableHint.textContent = t('表格尺寸提示')
    tableSize.textContent = t('直接点击目标尺寸')
  }
  function paintTable(rows: number, columns: number) {
    const size = `${rows} × ${columns}`
    grid
      .querySelectorAll<HTMLElement>('.editor-table-cell')
      .forEach((cell) =>
        cell.classList.toggle(
          'selected',
          Number(cell.dataset.row) <= rows && Number(cell.dataset.column) <= columns
        )
      )
    tableHint.textContent =
      opts.locale === 'en'
        ? `Insert a ${rows} × ${columns} table.`
        : `将插入 ${rows} 行 ${columns} 列表格。`
    tableSize.textContent = size
  }
  on(grid, 'mouseover', (event: MouseEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('.editor-table-cell')
    if (cell) paintTable(Number(cell.dataset.row), Number(cell.dataset.column))
  })
  on(grid, 'focusin', (event: FocusEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('.editor-table-cell')
    if (cell) paintTable(Number(cell.dataset.row), Number(cell.dataset.column))
  })
  on(grid, 'mouseleave', resetTable)
  on(grid, 'click', (event: MouseEvent) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('.editor-table-cell')
    if (!cell) return
    insert(buildTable(Number(cell.dataset.row), Number(cell.dataset.column)))
    closeFloatingPanels()
  })

  // 链接 / 媒体浮层：原版按选区预填、实时提示，空地址时禁用「插入」。
  const linkText = inPanel('link', '[data-link-text]') as HTMLInputElement
  const linkUrl = inPanel('link', '[data-link-url]') as HTMLInputElement
  const linkHint = inPanel('link', '[data-link-hint]')!
  const linkInsert = inPanel('link', '[data-panel-action="default"]') as HTMLButtonElement
  function syncLinkHint() {
    const url = linkUrl.value.trim()
    linkHint.textContent = url && !/^https?:\/\//i.test(url) ? t('链接建议') : ''
    linkInsert.disabled = !url
  }
  function prefillLink() {
    const s = state()
    const selected = s.value.slice(s.start, s.end).trim()
    const isUrl = /^https?:\/\//i.test(selected)
    linkText.value = selected && !isUrl ? selected : ''
    linkUrl.value = isUrl ? selected : ''
    syncLinkHint()
  }
  const mediaInput = inPanel('media', '[data-media-url]') as HTMLInputElement
  const mediaHint = inPanel('media', '[data-media-hint]')!
  const mediaPreview = inPanel('media', '[data-media-preview]')!
  const mediaFile = inPanel('media', '[data-media-file]') as HTMLInputElement
  const mediaUpload = inPanel('media', '[data-media-upload]') as HTMLButtonElement
  const mediaInsert = inPanel('media', '[data-panel-action="default"]') as HTMLButtonElement
  let mediaVersion = 0
  let uploadedType: 'audio' | 'video' | undefined
  let markup = ''
  function syncMediaHint() {
    const marker = parseMedia(mediaInput.value, uploadedType, Boolean(opts.mediaMarkup))
    mediaInsert.disabled = !marker
    mediaPreview.replaceChildren()
    markup = ''
    if (!marker) {
      mediaHint.textContent = t(mediaInput.value.trim() ? '媒体提示无效' : '媒体提示空')
    } else {
      const { type, url } = marker
      mediaHint.textContent = t(
        { audio: '媒体提示音频', video: '媒体提示视频', iframe: '媒体提示网页' }[type]
      )
      markup = opts.mediaMarkup?.(url, type) ?? `MEDIA::${type}::${url}`
      mediaPreview.innerHTML = opts.render(markup)
      opts.enhance?.(mediaPreview, opts.locale || 'zh')
    }
    positionPanel('media')
  }
  on(linkUrl, 'input', syncLinkHint)
  on(mediaInput, 'input', () => {
    uploadedType = undefined
    syncMediaHint()
  })
  on(mediaUpload, 'click', () => mediaFile.click())
  on(mediaFile, 'change', async () => {
    const file = mediaFile.files?.[0]
    mediaFile.value = ''
    if (!file || !opts.mediaUploader) return
    if (!/^(audio|video)\//.test(file.type)) {
      mediaHint.textContent = t('媒体提示无效')
      return
    }
    const version = ++mediaVersion
    mediaInput.disabled = mediaUpload.disabled = mediaInsert.disabled = true
    mediaHint.textContent = t('正在上传')
    try {
      const url = await opts.mediaUploader(file)
      if (destroyed || version !== mediaVersion) return
      uploadedType = file.type.startsWith('audio/') ? 'audio' : 'video'
      mediaInput.value = url
      syncMediaHint()
    } catch {
      if (version !== mediaVersion) return
      mediaHint.textContent = t('上传失败')
      mediaInsert.disabled = !markup
    } finally {
      if (version === mediaVersion) mediaInput.disabled = mediaUpload.disabled = false
    }
  })

  // 工具栏、选区条、弹层里的命令
  function runCommand(command: string, value?: string) {
    const text = t('文本')
    const code = t('代码')
    const highlight = t('高亮内容')
    switch (command) {
      case 'heading':
        heading(Number(value))
        break
      case 'bold':
        insert((s) => `**${s || text}**`)
        break
      case 'italic':
        insert((s) => `*${s || text}*`)
        break
      case 'underline':
        insert((s) => `<u>${s || text}</u>`)
        break
      case 'strike':
        insert((s) => `~~${s || text}~~`)
        break
      case 'highlight':
        insert((s) => `==${s || highlight}==`)
        break
      case 'code':
        insert((s) =>
          value === 'block'
            ? `\`\`\`ts\n${s || (opts.locale === 'en' ? '// code here' : '// 在这里输入代码')}\n\`\`\``
            : `\`${s || code}\``
        )
        break
      case 'quote':
        linePrefix('> ')
        break
      case 'spoiler':
        openPanel('spoiler')
        break
      case 'spoiler-block':
        insertBlock(
          (s) => `:::spoiler ${t('剧透提示')}\n${s || t('这里填写需要折叠显示的内容')}\n:::`
        )
        closeFloatingPanels()
        break
      case 'spoiler-mask':
        insert((s) => `!!${s || t('这里填写需要点击显示的内容')}!!`)
        closeFloatingPanels()
        break
      case 'list':
        list(value || 'unordered')
        break
      case 'link':
        openPanel('link')
        break
      case 'table':
        openPanel('table')
        break
      case 'divider':
        insert('\n\n---\n\n')
        break
      case 'align':
        align(value || 'left')
        break
      case 'media':
        openPanel('media')
        break
      case 'emoji':
        closeFloatingPanels()
        closeMenus()
        emojiPicker.toggle()
        break
      case 'help':
        openPanel('help')
        break
      case 'image':
        if (opts.imageLibrary?.open) {
          closeFloatingPanels()
          if (view === 'preview') setView('write')
          opts.imageLibrary.open(
            toolbar.querySelector<HTMLElement>('[data-editor-command="image"]')!
          )
        } else if (opts.imageLibrary || opts.imageUploader?.remote) openPanel('image')
        else if (opts.imageUploader) files.click()
        break
    }
  }
  function closeMenus() {
    for (const [menu, trigger] of menuTriggers) {
      menu.classList.remove('open')
      trigger.ariaExpanded = 'false'
    }
  }
  const bindCommands = (node: EventTarget | null) =>
    on(node, 'click', (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('[data-editor-command]')
      if (!button) return
      if (document.activeElement === input) saveSelection()
      closeMenus()
      runCommand(button.dataset.editorCommand!, button.dataset.value)
    })
  on(toolbar, 'click', (event: MouseEvent) => {
    const target = event.target as HTMLElement
    const menuButton = target.closest<HTMLElement>('[data-editor-menu]')
    if (!menuButton) return
    event.stopPropagation()
    saveSelection()
    closeFloatingPanels()
    emojiPicker.close()
    if (menuButton.dataset.editorMenu === 'heading') syncHeadingMenu()
    const current = menus.find(
      (menu) => menu.dataset.editorMenuPanel === menuButton.dataset.editorMenu
    )!
    const wasOpen = current.classList.contains('open')
    closeMenus()
    if (wasOpen) return
    current.classList.add('open')
    menuButton.ariaExpanded = 'true'
    positionAt(current, menuButton, 156)
    current.querySelector('button')?.focus()
  })
  for (const [menu, trigger] of menuTriggers) {
    bindCommands(menu)
    on(menu, 'keydown', (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenus()
        trigger.focus()
        event.preventDefault()
        event.stopPropagation()
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const buttons = Array.from(menu.querySelectorAll('button'))
        const active = buttons.indexOf(document.activeElement as HTMLButtonElement)
        event.preventDefault()
        buttons[
          (active + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
        ].focus()
      }
    })
    on(menu, 'focusout', (event: FocusEvent) => {
      if (
        menu.classList.contains('open') &&
        event.relatedTarget !== trigger &&
        !menu.contains(event.relatedTarget as Node)
      )
        closeMenus()
    })
  }
  bindCommands(toolbar)
  bindCommands(selectionBar)
  bindCommands(panelNodes.spoiler)
  on(document, 'click', (event: MouseEvent) => {
    const target = event.target as HTMLElement
    if (!target.closest('.editor-tool-dropdown, .editor-menu')) closeMenus()
    // 原版：点浮层外面收起；点浮层内、或点打开它的工具栏按钮都不收起。
    const opener = target.closest<HTMLElement>('[data-editor-command]')
    const isPanelTool = !!opener && PANEL_TOOL_KEYS.includes(opener.dataset.editorCommand || '')
    // `+` 与自定义工具按钮都是浮层 opener，点击冒泡到 document 时不能被当成「点外部」立刻收起。
    const isLibraryOpener = !!target.closest('[data-editor-tool]')
    const insideFloating = !!target.closest('.editor-popover, [data-emoji-panel]')
    if (!insideFloating && !isPanelTool && !isLibraryOpener) {
      closeFloatingPanels()
      emojiPicker.close()
    }
  })

  // 选区浮动条、视图、全屏、图片入口
  on(selectionBar, 'mousedown', (event: MouseEvent) => event.preventDefault())
  root
    .querySelectorAll<HTMLElement>('[data-editor-view]')
    .forEach((button) =>
      on(button, 'click', () => setView(button.dataset.editorView as EditorView))
    )
  on(fullscreen, 'click', () => setFullscreen(!shell.classList.contains('fullscreen')))
  on(files, 'change', () => {
    if (files.files?.length) addFiles(Array.from(files.files))
    files.value = ''
  })
  const librarySearch = imagePanel().querySelector<HTMLInputElement>('[data-library-search]')!
  const libraryUpload = imagePanel().querySelector<HTMLButtonElement>('[data-library-upload]')!
  const remoteImage = () =>
    opts.imageUploader?.remote && /^(https?:\/\/|\/media\/)/i.test(librarySearch.value.trim())
  on(librarySearch, 'input', () => {
    libraryUpload.textContent = t(remoteImage() ? '导入' : '上传')
  })
  on(librarySearch, 'search', () => {
    if (!librarySearch.value) void loadLibrary()
  })
  on(librarySearch, 'keydown', (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.isComposing) return
    event.preventDefault()
    if (remoteImage()) libraryUpload.click()
    else void loadLibrary(librarySearch.value.trim())
  })
  on(libraryUpload, 'click', async () => {
    if (!remoteImage()) return files.click()
    const version = documentVersion
    libraryUpload.disabled = true
    libraryHint.textContent = t('正在上传')
    try {
      const image = await opts.imageUploader!.remote!(librarySearch.value.trim())
      if (destroyed || version !== documentVersion || imagePanel().hidden) return
      insert(imageMarkdown(image, image.name || ''))
      opts.imageLibrary?.refresh?.()
      closeFloatingPanels()
    } catch {
      libraryHint.textContent = t('上传失败')
    } finally {
      libraryUpload.disabled = false
    }
  })

  // 面板按钮一律 type=button：编辑器常嵌在宿主 <form> 内（后台 ElForm、
  // 官网发帖表单），内层 form 会被解析器丢弃，type=submit 会直接提交宿主
  // 表单，导致点「取消」也保存记录 / 发布帖子。这里只按 data-panel-action 处理。
  panels.forEach((node) => {
    on(node, 'click', (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('[data-panel-action]')
      if (!button) return
      if (button.dataset.panelAction === 'default') {
        if (node === panelNodes.link) {
          const url = linkUrl.value.trim()
          if (url) insert((s) => `[${linkText.value.trim() || s || t('链接文字占位')}](${url})`)
        } else if (node === panelNodes.media) {
          if (markup) insertBlock(() => markup)
        }
      }
      closeFloatingPanels()
    })
    // 浮层输入框不属于宿主表单：Enter 只执行插入，绝不提交发帖 / 编辑表单。
    on(node, 'keydown', (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || (event.target as HTMLElement).tagName !== 'INPUT') return
      event.preventDefault()
      const button = node.querySelector<HTMLButtonElement>('[data-panel-action="default"]')
      if (button && !button.disabled) button.click()
    })
  })
  on(helpDialog?.querySelector('[data-help-close]') || null, 'click', () => helpDialog?.close())

  // 弹出面板时收起提示，避免遮挡面板内的操作。
  let activeTip: HTMLElement | undefined
  function hideTip() {
    activeTip?.remove()
    activeTip = undefined
  }
  root.querySelectorAll<HTMLElement>('.editor-tool[data-title]').forEach((button) => {
    const key = button.dataset.title!
    button.setAttribute('aria-label', t(key))
    on(button, 'mouseenter', () => {
      const data = TIPS[key]
      if (!data || activeTip) return
      const tip = document.createElement('div')
      tip.className = 'editor-tooltip'
      tip.innerHTML = `<strong>${t(key)}</strong>${data[0] ? `<kbd>${data[0]}</kbd>` : ''}<small>${opts.locale === 'en' ? data[2] : data[1]}</small>`
      ;(button.closest('dialog') || document.body).append(tip)
      const rect = button.getBoundingClientRect()
      tip.style.left = `${Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, rect.left + rect.width / 2 - tip.offsetWidth / 2))}px`
      tip.style.top = `${Math.max(8, rect.top - tip.offsetHeight - 8)}px`
      activeTip = tip
    })
    on(button, 'mouseleave', hideTip)
    on(button, 'click', hideTip)
  })

  // 输入、滚动、选区、@ 候选、快捷键、粘贴与拖放
  let mentionIndex = 0
  function closeMentions() {
    clearTimeout(mentionTimer)
    mentionTimer = undefined
    mentionPanel.hidden = true
  }
  function updateMentions() {
    closeMentions()
    if (!opts.mentions || composing) return
    const pos = input.selectionStart
    const query = input.value.slice(0, pos).match(/(?:^|[^\w@\\])@([\w\u4e00-\u9fa5-]{0,30})$/)
    if (!query) return
    const timer = setTimeout(async () => {
      const rows = await opts.mentions!(query[1]).catch(() => [])
      if (destroyed || timer !== mentionTimer || pos !== input.selectionStart || !rows.length)
        return
      mentionPanel.replaceChildren()
      mentionIndex = 0
      for (const row of rows) {
        const item = document.createElement('button')
        item.type = 'button'
        item.className = 'editor-mention'
        item.textContent = row.label
        if (row.avatar !== undefined) {
          const initial = document.createElement('span')
          initial.textContent = avatarInitial(row.label)
          if (row.id !== undefined) Object.assign(initial.style, avatarStyle(row.id))
          if (row.avatar) {
            const img = document.createElement('img')
            img.alt = ''
            img.onerror = () => img.replaceWith(initial)
            img.src = row.avatar
            item.prepend(img)
          } else {
            item.prepend(initial)
          }
        }
        item.onmousedown = (event) => event.preventDefault()
        item.onclick = () => {
          input.setRangeText(
            '@' + row.value.replace(/^@/, '') + ' ',
            pos - query[1].length - 1,
            pos,
            'end'
          )
          input.focus()
          changed()
        }
        mentionPanel.append(item)
      }
      mentionPanel.firstElementChild!.classList.add('active')
      mentionPanel.hidden = false
      positionAt(mentionPanel, selectionRect(), 240)
    }, 150)
    mentionTimer = timer
  }
  let composing = false
  on(input, 'compositionstart', () => {
    composing = true
    closeMentions()
  })
  on(input, 'compositionend', () => {
    composing = false
    updateMentions()
  })
  on(input, 'blur', () => {
    saveSelection()
    closeMentions()
  })
  on(input, 'click', closeMentions)
  // Android 发送键可在 compositionend 前触发已结束组词的换行，以本次输入事件为准。
  on(input, 'beforeinput', (event: InputEvent) => {
    if (!opts.onSend || event.isComposing || !event.cancelable) return
    if (event.inputType !== 'insertLineBreak' && event.inputType !== 'insertParagraph') return
    event.preventDefault()
    composing = false
    if (!mentionPanel.hidden) (mentionPanel.children[mentionIndex] as HTMLElement).click()
    else opts.onSend()
  })
  on(input, 'input', () => changed(true))
  on(input, 'scroll', () => {
    lines.scrollTop = input.scrollTop
    syncSelectionBar()
  })
  for (const type of ['select', 'click', 'keyup'])
    on(input, type, () => {
      // Android WebView 可能在失焦后派发选区归零的 select。
      if (document.activeElement !== input) return
      saveSelection()
      syncHeadingMenu()
      syncSelectionBar()
    })
  on(input, 'keydown', (event: KeyboardEvent) => {
    const send = event.key === 'Enter' && !event.defaultPrevented && opts.onSend
    // Android 联想输入期间也会派发 Shift+Enter，不能让它落到软键盘发送逻辑。
    if ((composing || event.isComposing || event.keyCode === 229) && !(send && event.shiftKey))
      return
    if (mentionTimer && event.key === 'Escape') {
      closeMentions()
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (!mentionPanel.hidden && ['ArrowUp', 'ArrowDown', 'Enter'].includes(event.key)) {
      event.preventDefault()
      event.stopPropagation()
      const list = mentionPanel.children
      if (event.key === 'Enter') return (list[mentionIndex] as HTMLElement).click()
      list[mentionIndex].classList.remove('active')
      mentionIndex =
        (mentionIndex + list.length + (event.key === 'ArrowDown' ? 1 : -1)) % list.length
      list[mentionIndex].classList.add('active')
      list[mentionIndex].scrollIntoView({ block: 'nearest' })
      return
    }
    if (send) {
      event.preventDefault()
      if (event.shiftKey) {
        saveSelection()
        insert('\n')
      } else if (!event.repeat) send()
      return
    }
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) closeMentions()
    const key =
      event.code.startsWith('Key') || event.code.startsWith('Digit')
        ? event.code.slice(-1).toLowerCase()
        : event.code === 'Backquote'
          ? '`'
          : event.key.toLowerCase()
    const pos = input.selectionStart
    if (key === 'escape') {
      // 全屏时 ESC 只退出全屏，不能冒泡把宿主的编辑弹窗一起关掉。
      if (shell.classList.contains('fullscreen')) {
        setFullscreen(false)
        event.preventDefault()
        event.stopPropagation()
      }
      mentionPanel.hidden = true
    }
    if (!fullEditor()) return
    if (key === 'enter' && !event.metaKey && !event.ctrlKey) {
      const line = input.value.slice(input.value.lastIndexOf('\n', Math.max(0, pos - 1)) + 1, pos)
      const match = line.match(/^(\s*)([-*+]|\d+\.)\s+(\[[ xX]\]\s+)?/)
      if (match && line.trim() !== match[0].trim()) {
        const prefix = match[3]
          ? `${match[1]}${match[2]} [ ] `
          : match[2].match(/^\d+\./)
            ? `${match[1]}${parseInt(match[2]) + 1}. `
            : `${match[1]}${match[2]} `
        input.setRangeText(`\n${prefix}`, pos, input.selectionEnd, 'end')
        changed()
        event.preventDefault()
      }
      return
    }
    if (key === 'tab' || (event.altKey && (key === 'arrowup' || key === 'arrowdown'))) {
      const next =
        key === 'tab'
          ? indentLine(input.value, pos, event.shiftKey)
          : moveTableRow(input.value, pos, key === 'arrowup' ? -1 : 1)
      if (key === 'tab' || next) event.preventDefault()
      if (next) {
        input.value = next.text
        input.setSelectionRange(next.cursor, next.cursor)
        changed()
      }
      return
    }
    if (!(event.metaKey || event.ctrlKey)) return
    saveSelection()
    const text = t('文本')
    if (key === 'b') insert((s) => `**${s || text}**`)
    else if (key === 'i' && !event.shiftKey) insert((s) => `*${s || text}*`)
    else if (key === 'u') insert((s) => `<u>${s || text}</u>`)
    else if (key === 'k' && !event.shiftKey) openPanel('link')
    else if (key === 'k' && event.shiftKey)
      insert(
        (s) =>
          `\`\`\`ts\n${s || (opts.locale === 'en' ? '// code here' : '// 在这里输入代码')}\n\`\`\``
      )
    else if (key === 't') {
      paintTable(3, 3)
      openPanel('table')
    } else if (key === 's' && !event.shiftKey && opts.onSaveDraft) opts.onSaveDraft()
    else if (key === 'm' && event.altKey) insert((s) => `$${s || 'E = mc^2'}$`)
    else if (key === 'm' && event.shiftKey) insert((s) => `$$\n${s || 'E = mc^2'}\n$$`)
    else if (key === 'l' && event.altKey) align('center')
    else if (
      key === 'i' &&
      event.shiftKey &&
      (opts.imageLibrary || opts.imageUploader) &&
      !config().hidden?.includes('image')
    )
      runCommand('image')
    else if (key === 'q' && event.shiftKey) linePrefix('> ')
    else if (key === 'l' && event.shiftKey) list('unordered')
    else if (key === 'o' && event.shiftKey) list('ordered')
    else if (key === '5' && event.shiftKey) insert((s) => `~~${s || text}~~`)
    else if (key === 'h' && event.shiftKey) insert((s) => `==${s || t('高亮内容')}==`)
    else if (key === '`' && event.shiftKey) insert((s) => '`' + (s || t('代码')) + '`')
    else if (/^[0-6]$/.test(key)) heading(Number(key))
    else return
    event.preventDefault()
  })
  /** 点选 / 拖入 / 剪贴板粘贴统一归一；截图工具常只给 clipboardData.items。 */
  const imageFiles = (event: ClipboardEvent | DragEvent): File[] => {
    const data = 'clipboardData' in event ? event.clipboardData : event.dataTransfer
    const fromFiles = Array.from(data?.files || [])
    const fromItems =
      data && 'items' in data
        ? (Array.from(data.items || [])
            .filter((item) => item.kind === 'file' && isImage(item.type))
            .map((item) => item.getAsFile())
            .filter(Boolean) as File[])
        : []
    return (fromFiles.length ? fromFiles : fromItems).filter((file) => isImage(file.type))
  }
  on(input, 'paste', (event: ClipboardEvent) => {
    const data = event.clipboardData
    if (!data || (!opts.onPasteFiles && !(opts.pasteImages && opts.imageUploader))) return
    const picked = opts.onPasteFiles ? Array.from(data.files) : imageFiles(event)
    if (!picked.length) return // 纯文本粘贴照旧
    event.preventDefault()
    const start = input.selectionStart
    const parts = clipboardParts(data, picked.length)
    const text = parts.join('')
    if (text) {
      saveSelection()
      insert(text)
    }
    if (opts.onPasteFiles) opts.onPasteFiles(picked)
    else void addFiles(picked, parts, start)
  })
  on(shell, 'dragover', (event: DragEvent) => {
    if (
      opts.imageUploader &&
      !config().hidden?.includes('image') &&
      event.dataTransfer?.types.includes('Files')
    )
      event.preventDefault()
  })
  on(shell, 'drop', (event: DragEvent) => {
    if (!opts.imageUploader || config().hidden?.includes('image')) return
    const picked = imageFiles(event)
    if (!picked.length) return
    event.preventDefault()
    event.stopPropagation()
    void addFiles(picked)
  })

  applyOptions()
  setFullscreen(false)

  return api
}
