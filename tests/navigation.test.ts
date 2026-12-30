import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Menu } from '../src/api/auth'
import { buildMenuRoutes, getFirstMenuPath, visibleMenuPages } from '../src/utils/navigation/route'

const page: Menu = {
  type: 'page',
  key: 'custom.report',
  title: '报表',
  path: '/report',
  icon: '',
  parent_key: '',
  source: 'custom',
  sort: 0,
  status: 1,
  is_iframe: false,
  is_hidden: false,
  is_fixed_tab: false,
  is_keep_alive: false,
  is_full_page: false
}

test('隐藏全屏页保留直达路由，目录跳转选择下一可见项', () => {
  const hidden = { ...page, is_hidden: true, is_full_page: true }
  const directory: Menu = { ...page, type: 'directory', path: '/reports', children: [hidden] }
  const rows = buildMenuRoutes([directory, { ...page, path: '/home' }], '/home')
  assert.equal(rows[0].meta.isHide, true)
  assert.equal(rows[0].children?.[0].path, '/report')
  assert.equal(rows[0].children?.[0].meta.isFullPage, true)
  assert.equal(getFirstMenuPath(rows), '/home')
  assert.equal(rows[1].meta.fixedTab, true)
})

test('搜索和快捷入口共享可见页面，保留嵌套外链并排除隐藏目录', () => {
  const link: Menu = {
    ...page,
    key: 'custom.docs',
    type: 'link',
    path: 'https://example.org',
    is_iframe: true
  }
  const group: Menu = { ...page, type: 'directory', key: 'custom.group', children: [link] }
  const rows = buildMenuRoutes(
    [
      { ...group, key: 'custom.hidden', is_hidden: true, children: [page] },
      { ...group, key: 'custom.top', children: [group] }
    ],
    '/home'
  )
  assert.deepEqual(
    visibleMenuPages(rows).map((item) => item.path),
    ['/outside/custom.docs']
  )
})

test('页面和内嵌页分别按菜单设置固定及缓存', () => {
  const frame: Menu = {
    ...page,
    type: 'link',
    is_iframe: true,
    key: 'custom.frame',
    path: 'https://example.com',
    is_fixed_tab: true,
    is_keep_alive: true
  }
  const [report, embedded] = buildMenuRoutes([page, frame], '/home')
  assert.equal(report.meta.keepAlive, false)
  assert.equal(report.meta.fixedTab, false)
  assert.equal(embedded.meta.keepAlive, true)
  assert.equal(embedded.meta.fixedTab, true)
  assert.equal(embedded.path, '/outside/custom.frame')
})

test('同一外链按是否内嵌决定使用站内路由还是外部地址', () => {
  const link: Menu = { ...page, type: 'link', path: 'https://example.org/report?q=1' }
  const [outside] = buildMenuRoutes([link], '/home')
  assert.equal(outside.meta.isIframe, false)
  assert.equal(outside.meta.link, link.path)
  const [inside] = buildMenuRoutes([{ ...link, is_iframe: true }], '/home')
  assert.equal(inside.meta.isIframe, true)
  assert.equal(inside.meta.link, link.path)
  assert.equal(inside.path, '/outside/custom.report')
})

test('控制面板作为一级目录，工作概览默认固定且可从混合菜单进入', () => {
  const dashboard = {
    ...page,
    key: 'admin.dashboard',
    path: '/dashboard',
    parent_key: 'admin.overview',
    is_keep_alive: true
  }
  const [group] = buildMenuRoutes(
    [
      {
        ...page,
        type: 'directory',
        key: 'admin.overview',
        path: '/overview',
        children: [dashboard]
      }
    ],
    '/dashboard'
  )
  const [workspace] = visibleMenuPages([group])
  assert.equal(getFirstMenuPath([group]), '/dashboard')
  assert.equal(workspace.meta.isFirstLevel, false)
  assert.equal(workspace.meta.fixedTab, true)
  assert.equal(workspace.meta.keepAlive, true)
})
