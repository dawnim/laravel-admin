import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderMarkdown, renderChatMarkdown } from '../src/editor/markdown'
import { editorHistory } from '../src/editor/tools'

test('原始标签按文本显示，不允许脚本链接', () => {
  for (const render of [renderMarkdown, renderChatMarkdown]) {
    const html = render('<script>alert(1)</script> [无效](javascript:alert(1))')
    assert.doesNotMatch(html, /<script|href="javascript:/i)
    assert.match(html, /&lt;script/)
    assert.match(render('[文档](https://example.com)'), /rel="noopener noreferrer"/)
  }
  assert.doesNotMatch(renderChatMarkdown('![图片](https://example.com/avatar.jpg)'), /<img/i)
})
test('正文与预览共用标题定位、代码块、公式和任务列表', () => {
  const html = renderMarkdown(
    '# 标题\n\n- [x] 验收\n\nH~2~O x^2^ ==高亮== $x+1$\n\n~~~mermaid\nflowchart TD\n~~~'
  )
  for (const expected of [
    'data-md-line="0"',
    'md-heading-0',
    'type="checkbox"',
    '<sub>2</sub>',
    '<sup>2</sup>',
    '<mark>高亮</mark>',
    'class="katex"',
    'md-mermaid'
  ]) {
    assert.ok(html.includes(expected), expected)
  }
})
test('连续键入合并，批量插入可一次撤销，修改后清空重做记录', () => {
  const history = editorHistory('')
  history.record({ text: 'A', cursor: 1 }, true)
  history.record({ text: 'AB', cursor: 2 }, true)
  history.record({ text: 'AB\n图片1\n图片2', cursor: 10 }, false)
  assert.equal(history.step(-1)?.text, 'AB')
  assert.equal(history.step(-1)?.text, '')
  assert.equal(history.step(1)?.text, 'AB')
  history.record({ text: 'ABC', cursor: 3 }, true)
  assert.equal(history.step(1), undefined)
  history.reset('新的文档')
  assert.equal(history.step(-1), undefined)
})
