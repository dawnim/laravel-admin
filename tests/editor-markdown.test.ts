import { test } from 'node:test'
import assert from 'node:assert/strict'
import { helpSections } from '../src/editor/editor'
import { importMarkdownImages, renderChatMarkdown, renderMarkdown } from '../src/editor/markdown'
import { alignText, parseMedia } from '../src/editor/syntax'
import { indentLine, moveTableRow } from '../src/editor/tools'

for (const english of [false, true]) {
  test((english ? '英文' : '中文') + '七节帮助中的代码示例直接作为正文解析', () => {
    const sections = helpSections(english)
    assert.equal(sections.length, 7)
    const samples = sections.map(([, body]) => {
      const source = body.replace(/^(`{3,4})md\n([\s\S]*?)\n\1$/gm, '$2')
      return renderMarkdown(source)
    })
    const expected = [
      ['<table', 'Cmd/Ctrl+Alt+T', 'Shift+Tab'],
      ['<strong>', '<em>', '<s>', '<mark>', '<ins>', '<u>', '<sup>2', '<sub>2', '<code>'],
      [
        '<h1',
        '<h2',
        '<ul',
        '<ol',
        'type="checkbox"',
        'checked',
        'align="left"',
        'align="center"',
        'align="right"'
      ],
      ['language-ts', 'class="katex"', 'katex-display', 'md-mermaid'],
      [
        'md-callout-info',
        'md-callout-warning',
        'md-callout-tip',
        'md-callout-danger',
        'md-callout-success',
        '<details',
        '<summary>',
        'md-mask'
      ],
      [
        '<blockquote',
        'href="https://example.com"',
        '<img',
        '<table',
        'footnote-ref',
        'footnote-backref',
        '<abbr'
      ],
      ['😄', '<audio', '<video', '<iframe']
    ]
    expected.forEach((tags, index) => {
      for (const tag of tags)
        assert.ok(samples[index].includes(tag), sections[index][0] + ' ' + tag)
    })
    assert.doesNotMatch(samples[0], /Cmd\/Ctrl\+S<|Cmd\/Ctrl\+Shift\+I/)
    const configured = helpSections(english, {
      imageLibrary: { list: async () => [] },
      onSaveDraft: () => {},
      mediaUploader: async () => '/video.mp4',
      mentions: async () => []
    })
    assert.match(configured[0][1], /Cmd\/Ctrl\+S \|/)
    assert.match(configured[0][1], /Cmd\/Ctrl\+Shift\+I/)
    assert.match(configured[6][1], english ? /upload a local/ : /上传本地/)
    assert.match(configured[6][1], english ? /search for users/ : /查询并选择/)
  })
}

test('切换左右对齐不叠加标签，段内仍支持 Markdown，与相邻普通行独立', () => {
  const content = '**A**\nB'
  const result = alignText(alignText(alignText(content, 'right'), 'center'), 'left')
  assert.equal(result, '<p align="left">**A**</p>\n<p align="left">B</p>')
  const html = renderMarkdown('上文\n' + result + '\n下文')
  assert.match(html, /<p align="left" data-md-line="1"><strong>A<\/strong><\/p>/)
  assert.match(html, /<p align="left" data-md-line="2">B<\/p>/)
  assert.doesNotMatch(html, /&lt;p |align="center"|align="right"/)
})

test('折叠标题只输出纯文本，正文正常排版，代码示例与聊天均不激活扩展', () => {
  const body =
    ':::spoiler <img src=x onerror=alert(1)>\n**内容**\n:::\nMEDIA::video::https://example.com/movie.mp4\n<p align="right">右</p>'
  const html = renderMarkdown(body)
  assert.match(html, /<details class="md-spoiler" data-md-line="0"><summary>&lt;img/)
  assert.match(html, /<strong>内容<\/strong>/)
  assert.doesNotMatch(html, /<img|<details open/)
  assert.doesNotMatch(renderMarkdown('<p align="left" onclick="alert(1)">测试</p>'), /<p align/)
  for (const item of [renderChatMarkdown(body), renderMarkdown('~~~md\n' + body + '\n~~~')]) {
    assert.doesNotMatch(item, /<details|<video|<p align|<img/)
  }
})

test('播放器识别与网页域名白名单，媒体标记不能注入脚本或属性', () => {
  assert.equal(parseMedia('//cdn.example.com/MUSIC.MP3?token=123')?.type, 'audio')
  assert.equal(parseMedia('/uploads/f.mov')?.type, 'video')
  assert.equal(parseMedia('https://youtu.be/abcdef')?.url, 'https://www.youtube.com/embed/abcdef')
  assert.match(parseMedia('https://www.bilibili.com/video/BV123/')!.url, /player\.bilibili\.com/)
  const frame = renderMarkdown(
    'MEDIA::iframe::https://player.bilibili.com/player.html?bvid=BV1&a=2'
  )
  assert.match(frame, /<iframe .*sandbox="allow-scripts allow-same-origin allow-presentation"/)
  assert.match(frame, /bvid=BV1&amp;a=2/)
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,test',
    'https://www.youtube.com.bad.test/foo',
    'https://player.bilibili.com@bad.test/x',
    'http://www.youtube.com/embed/abc'
  ]) {
    assert.equal(parseMedia(url), undefined)
    assert.doesNotMatch(renderMarkdown('MEDIA::iframe::' + url), /<iframe/)
  }
  assert.doesNotMatch(renderMarkdown('MEDIA::audio::javascript:alert(1)'), /<audio/)
  assert.doesNotMatch(
    renderMarkdown('MEDIA::video::https://a.test/x"onerror="alert(1)'),
    /"onerror="/
  )
  assert.equal(parseMedia('https://custom.example/embed', undefined, true)?.type, 'iframe')
})

test('后台受保护的图片和媒体只由宿主加载，正文地址可持久保存', () => {
  const source =
    '![](attachment:7)\n![](/admin/attachments/8/download)\nMEDIA::video::/admin/attachments/19/download'
  const html = renderMarkdown(source, { privateAttachments: true })
  assert.match(html, /<img [^>]*data-ref="7"/)
  assert.match(html, /<img [^>]*data-attachment="8"/)
  assert.match(html, /<video [^>]*data-attachment="19"/)
  assert.doesNotMatch(html, /src=/)
  assert.match(renderMarkdown(source), /src="\/admin\/attachments\/19\/download"/)
})

test('提及支持业务链接，排除邮件、代码和已有链接', () => {
  const source = '@小明 @Alice test@example.org `@code` [@link](https://example.com)'
  const html = renderMarkdown(source, { mentionURL: (name) => '/people/' + name })
  assert.equal(html.match(/class="md-mention"/g)?.length, 2)
  assert.match(html, /href="\/people\/小明"/)
  assert.match(renderMarkdown('@Alice'), /<span class="md-mention">@Alice/)
  assert.doesNotMatch(
    renderMarkdown('@Alice', { mentionURL: () => 'javascript:alert(1)' }),
    /href=/
  )
})

test('反向缩进遇到无缩进不改正文，表格仅允许数据行互换且保留光标列', () => {
  assert.equal(indentLine('abc', 1, true), undefined)
  assert.deepEqual(indentLine('  abc', 1, true), { text: 'abc', cursor: 0 })
  assert.deepEqual(indentLine('a\nb', 3, false), { text: 'a\n  b', cursor: 5 })
  const header = '| A | B |\n|:---|---:|\n'
  const row1 = '| 1 | 2 |',
    row2 = '| abc | 4 |'
  const table = header + row1 + '\n' + row2
  assert.equal(moveTableRow(table, 0, 1), undefined)
  assert.equal(moveTableRow(table, header.length - 1, 1), undefined)
  assert.equal(moveTableRow(table, header.length + 2, -1), undefined)
  const moved = moveTableRow(table, header.length + 2, 1)!
  assert.equal(moved.text, header + row2 + '\n' + row1)
  assert.equal(moved.text[moved.cursor], '1')
  assert.deepEqual(moveTableRow(moved.text, moved.cursor, -1), {
    text: table,
    cursor: header.length + 2
  })
})

test('正文附件只解析图片节点，引用与转义的用户名不产生提及链接', () => {
  const html = renderMarkdown(
    '![海边](attachment:42) @linye \\@demo\n\n> @copy\n\n`![代码](attachment:99)`',
    {
      attachmentURL: (id) => '/images/' + id,
      mentionURL: (name) => '/u/' + name
    }
  )
  assert.match(html, /src="\/images\/42"/)
  assert.match(html, /href="\/u\/linye"/)
  assert.doesNotMatch(html, /\/u\/demo|\/u\/copy|\/images\/99/)
})

test('Markdown 仅导入正文图片，保留图片说明、同址链接和代码示例', async () => {
  const image = 'https://cdn.example.org/img(v2).png?id=2&token=test'
  const shared = '/media/ABCDEFGHIJKLMNOPQRSTUVWXYZ.webp'
  const text =
    '![封面](' +
    image +
    ' "标题") ![](<' +
    image +
    '>) [链接](' +
    image +
    ')\n\n' +
    '`![](' +
    image +
    ')`\n\n```md\n![](https://x.test/code.png)\n```\n\n![](' +
    shared +
    ')'
  const urls: string[] = []
  const imported = await importMarkdownImages(text, async (url) => {
    urls.push(url)
    return '/admin/attachments/' + urls.length + '/download'
  })
  assert.deepEqual(urls, [image, shared])
  assert.equal(
    imported,
    text
      .replace(image, '/admin/attachments/1/download')
      .replace(image, '/admin/attachments/1/download')
      .replace(shared, '/admin/attachments/2/download')
  )
})
