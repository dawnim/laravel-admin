import { $t as t } from '@/locales'

type Operation = { resource?: string; action?: string }
const actions: Record<string, string> = {
  store: '新增',
  update_options: '保存配置',
  update: '修改',
  destroy: '删除',
  cache: '清理缓存',
  run: '执行',
  rules: '审计规则',
  resolve: '处理告警',
  'test-storage': '测试存储',
  retry: '重试',
  write: '生成到项目',
  'test-mail': '发送测试邮件',
  'test-telegram': '发送 Telegram 测试消息',
  import: '导入',
  export: '导出'
}
const resources: Record<string, string> = {
  profile: '个人中心',
  'task-logs': '执行记录',
  'setting-groups': '配置管理',
  password: '密码',
  'attachment-categories': '附件分类'
}

export function useOperationLabels() {
  const router = useRouter()
  const titles = new Map(router.getRoutes().map((route) => [route.name, route.meta.title]))
  function resourceLabel({ resource = '' }: Operation) {
    const title =
      resources[resource] || titles.get('admin.' + resource) || titles.get('app.' + resource)
    return title ? t(String(title)) : resource
  }
  function actionLabel({ action = '', resource }: Operation) {
    if (resource === 'cache' && action === 'destroy') return t('清理缓存')
    return actions[action] ? t(actions[action]) : action
  }
  return { resourceLabel, actionLabel }
}
