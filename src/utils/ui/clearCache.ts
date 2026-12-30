import { ElMessage, ElMessageBox } from 'element-plus'
import type { AdminUser } from '@/api/system'
import { $t as t } from '@/locales'
import { request } from '@/utils/http'

export async function clearCache(target: 'system' | Pick<AdminUser, 'id' | 'username'>) {
  const message =
    target === 'system'
      ? t('确定清理系统设置和业务缓存吗？')
      : t('确定清理管理员「{name}」的资料、菜单和权限缓存吗？', { name: target.username })
  const confirmed = await ElMessageBox.confirm(message, t('清理缓存'), {
    type: 'warning',
    confirmButtonText: t('清理'),
    cancelButtonText: t('取消')
  }).catch(() => false)
  if (!confirmed) return

  await request(target === 'system' ? '/cache' : `/users/${target.id}/cache`, { method: 'DELETE' })
  ElMessage.success(target === 'system' ? t('清理缓存成功') : t('已发送缓存刷新通知'))
}
