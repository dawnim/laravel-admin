import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apiCategories } from '../src/views/tools/apiCategories'

test('接口目录按完整路径统计，同名模块不会跨端合并', () => {
  const roots = apiCategories([
    { category: ['后台管理', '消息中心', '即时聊天'] },
    { category: ['后台管理', '消息中心', '站内通知'] },
    { category: ['前台应用', '消息中心', '即时聊天'] },
    { category: ['前台应用', '消息中心', '即时聊天'] }
  ])
  assert.deepEqual(
    roots.map((group) => group.count),
    [4, 2, 2]
  )
  assert.equal(roots[1].children[0].children[0].count, 1)
  assert.equal(roots[2].children[0].children[0].count, 2)
  assert.equal(roots[2].children[0].children[0].value, '前台应用 / 消息中心 / 即时聊天')
})
