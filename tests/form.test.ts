import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apiOrigin, configure } from '../src/config/options'
import {
  attachmentIdFromUrl,
  imageAccept,
  imageAddress,
  isImage,
  sharedAttachmentPath
} from '../src/utils/attachment'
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
test('只解析本站复制的完整公开地址或相对路径', () => {
  const origin = 'http://localhost:8000'
  const path = '/media/ABCDEFGHIJKLMNOPQRSTUVWXYZ.png'
  assert.equal(sharedAttachmentPath(' ' + origin + path + '\n', origin), path)
  assert.equal(sharedAttachmentPath(path, origin), path)
  for (const text of [
    'https://localhost:8000' + path,
    origin + '@other.com' + path,
    '//other.com' + path,
    origin + path + '?redirect=1',
    '![](' + path + ')',
    '/admin/attachments/42/download',
    '/media/file.png',
    path + '/file'
  ])
    assert.equal(sharedAttachmentPath(text, origin), undefined)
})
test('后台跨域部署时，公开地址和回填都以 API 域名为准', () => {
  const admin = 'https://dashboard.example.org'
  const api = 'http://localhost:8000'
  const path = '/media/ABCDEFGHIJKLMNOPQRSTUVWXYZ.png'
  assert.equal(apiOrigin(admin), admin)
  configure({ baseURL: api + '/admin' })
  const origin = apiOrigin(admin)
  assert.equal(new URL(path, origin).href, api + path)
  assert.equal(sharedAttachmentPath(api + path, origin), path)
  assert.equal(sharedAttachmentPath(admin + path, origin), undefined)
  configure({ baseURL: '/admin' })
})
test('聊天、图库和编辑器共用图片类型', () => {
  for (const type of ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']) {
    assert.ok(imageAccept.split(',').includes(type))
    assert.equal(isImage(type), true)
  }
  assert.equal(isImage('application/pdf'), false)
})

test('聊天仅导入可识别的图片地址，保留网页链接及其查询参数', () => {
  const origin = 'http://localhost:8000'
  for (const url of [
    'https://cdn.example.org/a.JpEg?token=1#abc',
    '/media/ABCDEFGHIJKLMNOPQRSTUVWXYZ.webp',
    origin + '/media/ABCDEFGHIJKLMNOPQRSTUVWXYZ.png'
  ]) {
    assert.equal(imageAddress(url, origin), true)
  }
  for (const url of [
    'https://example.org/?redirect=foo.jpg',
    'http://intranet/a.png',
    'https://example.org/icon.svg',
    '这是 https://example.org/photo.jpg',
    'https://example.org/file.jpg other',
    '/media/ABCDEFGHIJKLMNOPQRSTUVWXYZ.pdf'
  ]) {
    assert.equal(imageAddress(url, origin), false)
  }
})
