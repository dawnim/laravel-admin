import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useWorktabStore } from '../src/store/modules/worktab'

const tabs = ['/home', '/a', '/b', '/c'].map((path, i) => ({
  path,
  name: path,
  title: path,
  fixedTab: !i,
  keepAlive: true
}))

test('刷新时保留当前账号的手动固定和查询，切换账号后清除历史标签', () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: tabs.map(({ path, name, fixedTab }) => ({
      path,
      name,
      component: {},
      meta: { fixedTab, keepAlive: true, title: path }
    }))
  })
  const store = useWorktabStore(createPinia())
  store.validateWorktabs(router, 1)
  tabs.forEach(store.openTab)
  store.toggleFixedTab('/b')
  const query = { search: 'first' }
  store.openTab({ ...tabs[2], query })
  router.removeRoute('/a')
  store.validateWorktabs(router, 1)
  assert.deepEqual(
    store.opened.map((tab) => tab.path),
    ['/home', '/b', '/c']
  )
  assert.equal(store.opened[1].fixedTab, true)
  assert.deepEqual(store.opened[1].query, query)
  store.validateWorktabs(router, 2)
  assert.deepEqual(store.opened, [])
})

test('关闭当前页时切换到相邻页，批量关闭保留固定页并跟随实际路由', () => {
  const store = useWorktabStore(createPinia())
  tabs.forEach(store.openTab)
  assert.equal(store.closeTabs('current', '/c', '/c', '/home')?.path, '/b')
  store.openTab(tabs[3])
  assert.equal(store.closeTabs('left', '/b', '/a', '/home')?.path, '/b')
  assert.equal(store.closeTabs('right', '/b', '/home', '/home'), undefined)
  assert.deepEqual(
    store.opened.map((tab) => tab.path),
    ['/home', '/b']
  )
  store.openTab(tabs[3])
  assert.equal(store.closeTabs('other', '/b', '/c', '/home')?.path, '/b')
  assert.equal(store.closeTabs('all', '/b', '/b', '/home')?.path, '/home')
  assert.deepEqual(
    store.opened.map((tab) => tab.path),
    ['/home']
  )
})

test('最后一个可关闭的标签回到固定首页，取消固定后关闭全部仍保留首页', () => {
  const store = useWorktabStore(createPinia())
  store.openTab(tabs[0])
  store.openTab(tabs[1])
  assert.equal(store.closeTabs('current', '/a', '/a', '/home')?.path, '/home')
  assert.equal(store.opened.length, 1)
  assert.equal(store.opened[0].fixedTab, true)
  store.toggleFixedTab('/home')
  store.openTab(tabs[1])
  assert.equal(store.closeTabs('all', '/a', '/a', '/home')?.path, '/home')
  assert.deepEqual(
    store.opened.map((item) => item.path),
    ['/home']
  )
})
