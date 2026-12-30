/**
 * 组件与权限指令共用服务端下发的权限key。
 * @author Art Design Pro Team
 */
import { useUserStore } from '@/store/modules/user'

export function useAuth() {
  const user = useUserStore()
  return {
    allowField: (key: string, action: string) =>
      user.info.field_access?.[key]?.includes(action) ?? true,
    hasAuth: (key: string): boolean =>
      !!user.info.super_admin || !!user.info.permissions?.includes(key)
  }
}
