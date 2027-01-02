import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import type { App } from 'vue'
import NProgress from 'nprogress'
import { staticRoutes } from './routes/staticRoutes'
import { configureNProgress, setPageTitle } from '@/utils/router'
import { buildMenuRoutes, setWorktab } from '@/utils/navigation'
import { realtime } from '@/realtime'
import { useUserStore } from '@/store/modules/user'
import { useSettingStore } from '@/store/modules/setting'
import { useMenuStore } from '@/store/modules/menu'
import { useWorktabStore } from '@/store/modules/worktab'
import { options, type Page } from '@/config/options'
import { menus, profile, type Menu } from '@/api/auth'
import type { AppRouteRecord } from '@/types/router'
import Layout from '@/views/index/index.vue'

export const HOME_PAGE_PATH = '/dashboard'
export const router = createRouter({ history: createWebHashHistory(), routes: staticRoutes })

const pages: Record<string, Page> = {
  '/monitor/service': () => import('@/views/monitor/service.vue'),
  '/monitor/devices': () => import('@/views/monitor/devices/index.vue'),
  '/monitor/cache': () => import('@/views/monitor/cache.vue'),
  '/monitor/database': () => import('@/views/monitor/database.vue'),
  '/system/settings': () => import('@/views/system/settings.vue'),
  '/dashboard': () => import('@/views/dashboard/console/index.vue'),
  '/profile': () => import('@/views/profile/index.vue'),
  '/system/files': () => import('@/views/system/files.vue'),
  '/system/attachments': () => import('@/views/system/attachments.vue'),
  '/system/users': () => import('@/views/system/users.vue'),
  '/system/roles': () => import('@/views/system/roles.vue'),
  '/system/departments': () => import('@/views/system/departments.vue'),
  '/system/positions': () => import('@/views/system/positions.vue'),
  '/system/menus': () => import('@/views/system/menu/index.vue'),
  '/monitor/mail-logs': () => import('@/views/monitor/logs.vue'),
  '/monitor/login-logs': () => import('@/views/monitor/logs.vue'),
  '/monitor/operation-logs': () => import('@/views/monitor/logs.vue'),
  '/monitor/alerts': () => import('@/views/monitor/alerts.vue'),
  '/exports': () => import('@/views/exports/index.vue'),
  '/tools/api': () => import('@/views/tools/api.vue'),
  '/tools/generator': () => import('@/views/tools/generator.vue'),
  '/tools/tasks': () => import('@/views/tools/tasks.vue'),
  '/monitor/queues': () => import('@/views/monitor/queues.vue')
}

function hasPage(rows: Menu[], path: string): boolean {
  return rows.some((row) =>
    row.children?.length ? hasPage(row.children, path) : row.type === 'page' && row.path === path
  )
}

function routes(list: AppRouteRecord[]): RouteRecordRaw[] {
  return list
    .filter((item) => !item.meta.link || item.meta.isIframe)
    .map(({ path, name, meta, children }) => {
      if (children?.length) {
        const items = routes(children)
        const target = items.find((item) => !item.meta?.isHide) ?? items[0]
        return { path, name, meta, children: items, redirect: target?.path }
      }
      if (meta.isIframe && meta.link) {
        return {
          path,
          name,
          meta,
          component: () => import('@/views/outside/Iframe.vue'),
          props: { url: meta.link, title: meta.title }
        }
      }
      const component = options.pages[path] || pages[path]
      return {
        path,
        name,
        meta,
        component: component || (() => import('@/views/exception/404/index.vue'))
      }
    }) as RouteRecordRaw[]
}

export async function loadNavigation() {
  const user = useUserStore(),
    menu = useMenuStore()
  const token = user.token
  const [account, rows] = await Promise.all([profile(), menus()])
  if (user.token !== token) return
  user.info = account
  const path = account.home_path
  const home =
    path && (options.pages[path] || pages[path]) && hasPage(rows, path) ? path : HOME_PAGE_PATH
  const list = buildMenuRoutes(rows, home)
  menu.setMenuList(list, home)
  const children = routes(list)
  if (!children.some((route) => route.path === '/profile')) {
    children.push({
      name: 'Profile',
      path: '/profile',
      meta: { title: '个人中心', icon: 'ri:user-3-line', isFirstLevel: true },
      component: pages['/profile']
    })
  }
  router.addRoute({
    path: '/',
    name: 'Layout',
    component: Layout,
    children,
    redirect: home
  })
  useWorktabStore().validateWorktabs(router, account.id)
  // 重新注册路由不会更新当前页面的 matched 和 meta。
  const { matched, name, params, query, hash } = router.currentRoute.value
  if (matched[0]?.name === 'Layout') {
    await router.replace(name && router.hasRoute(name) ? { name, params, query, hash } : home)
  }
}

export function initRouter(app: App) {
  const user = useUserStore()
  const setting = useSettingStore()
  configureNProgress()

  realtime.on('user.cache-cleared', async ({ id }) => {
    if (user.info.id !== id) return
    user.searchHistory = []
    await loadNavigation()
  })

  router.beforeEach(async (to) => {
    if (setting.showNprogress) NProgress.start()
    if (to.name === 'Login') return user.token ? '/' : true
    if (!user.token)
      return { name: 'Login', query: to.path === '/' ? {} : { redirect: to.fullPath } }
    if (to.path === '/500') return true
    if (!router.hasRoute('Layout')) {
      try {
        await loadNavigation()
      } catch {
        return user.token ? '/500' : { name: 'Login' }
      }
      return { path: to.path, query: to.query, hash: to.hash, replace: true }
    }
  })
  router.afterEach((to, _from, failure) => {
    NProgress.done()
    if (failure) return
    document.getElementById('app-main')?.scrollTo(0, 0)
    setPageTitle(to)
    setWorktab(to)
  })
  router.onError(() => NProgress.done())
  app.use(router)
}
