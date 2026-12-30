import { test } from 'node:test'
import assert from 'node:assert/strict'
import { configure, options, applySite } from '../src/config/options'
import { dateLabel } from '../src/utils/format'

test('后台默认显示青屿Admin，站点可自定义名称', () => {
  configure({})
  applySite({ title: '内容管理' })
  assert.equal(options.title, '内容管理')
  applySite({})
  assert.equal(options.title, '青屿Admin')
})

test('宿主传入选项优先，未指定项由站点设置提供', () => {
  configure({ title: '文档管理', baseURL: '/admin/' })
  applySite({ title: '新名称', subtitle: '登录', logo: '/logo.svg' })
  assert.equal(options.title, '文档管理')
  assert.equal(options.logo, '/logo.svg')
  assert.equal(options.subtitle, '登录')
  assert.equal(options.baseURL, '/admin')
})
test('时间按秒和浏览器本地时区显示，未发生的时间留空', () => {
  const date = new Date(2024, 1, 29, 8, 9, 10)
  assert.equal(dateLabel(date.getTime() / 1000), '2024-02-29 08:09:10')
  assert.equal(dateLabel(0), '—')
})
