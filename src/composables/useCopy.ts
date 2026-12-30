import { useClipboard } from '@vueuse/core'
import { ElMessage } from 'element-plus'
import { $t as t } from '@/locales'

export function useCopy() {
  const { copy } = useClipboard({ legacy: true })
  return async (value: string, success = t('复制成功'), onError?: () => void) => {
    try {
      await copy(value)
      ElMessage.success(success)
    } catch {
      if (onError) onError()
      else ElMessage.error(t('复制失败'))
    }
  }
}
