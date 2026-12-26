import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attachmentIdFromUrl, imageAccept, isImage } from '../src/utils/attachment'
import { dayRange } from '../src/utils/dateRange'
import { validPassword } from '../src/utils/password'

test('管理员密码按字符检查下限、按字节检查上限', () => {
  assert.equal(validPassword('12345'), false)
  assert.equal(validPassword('123456'), true)
  assert.equal(validPassword('五个字而已'), false)
  assert.equal(validPassword('六个字的密码'), true)
  assert.equal(validPassword('字'.repeat(24)), true)
  assert.equal(validPassword('字'.repeat(25)), false)
})

test('本地日期区间包括结束日，跨夏令时仍使用当地次日零点', () => {
  const old = process.env.TZ
  try {
    process.env.TZ = 'America/New_York'
    for (const [month, date, hours] of [
      [2, 8, 23],
      [10, 1, 25]
    ]) {
      const start = new Date(2026, month, date)
      const { from, until } = dayRange([start, start])
      assert.equal(from, start.getTime() / 1000)
      assert.equal(until! - from!, hours * 3600)
    }
    assert.deepEqual(dayRange(null), {})
  } finally {
    if (old) process.env.TZ = old
    else delete process.env.TZ
  }
})

test('复制的站内附件地址可回填，手填外链或清空不保留附件编号', () => {
  assert.equal(attachmentIdFromUrl('/admin/attachments/42/download'), 42)
  for (const url of [
    '',
    '/api/attachments/2/download',
    '/admin/site/logo?v=3',
    '/admin/attachments/0/download',
    '/admin/attachments/9007199254740993/download',
    'https://cdn.example.org/admin/attachments/42/download',
    '/admin/attachments/42/download/other'
  ])
    assert.equal(attachmentIdFromUrl(url), undefined)
})
test('聊天、图库和编辑器共用图片类型', () => {
  for (const type of ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']) {
    assert.ok(imageAccept.split(',').includes(type))
    assert.equal(isImage(type), true)
  }
  assert.equal(isImage('application/pdf'), false)
})
