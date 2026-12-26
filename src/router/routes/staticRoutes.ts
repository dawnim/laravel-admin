import type { AppRouteRecordRaw } from '@/utils/router'

export const staticRoutes: AppRouteRecordRaw[] = [
  {
    path: '/auth/login',
    name: 'Login',
    component: () => import('@views/auth/login/index.vue'),
    meta: { title: '登录', isHideTab: true }
  },
  {
    path: '/result/success',
    name: 'ResultSuccess',
    component: () => import('@views/result/success/index.vue'),
    meta: { title: '提交成功', isHideTab: true }
  },
  {
    path: '/result/fail',
    name: 'ResultFail',
    component: () => import('@views/result/fail/index.vue'),
    meta: { title: '提交失败', isHideTab: true }
  },
  {
    path: '/403',
    name: 'Exception403',
    component: () => import('@views/exception/403/index.vue'),
    meta: { title: '403', isHideTab: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'Exception404',
    component: () => import('@views/exception/404/index.vue'),
    meta: { title: '404', isHideTab: true }
  },
  {
    path: '/500',
    name: 'Exception500',
    component: () => import('@views/exception/500/index.vue'),
    meta: { title: '500', isHideTab: true }
  }
]
