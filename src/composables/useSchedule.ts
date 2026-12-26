import { request } from '@/utils/http'
import { useResource } from './useResource'
import { ElMessage, ElMessageBox } from 'element-plus'
import { $t as t } from '@/locales'

export function useSchedule<T extends object>(path: string, defaults: () => T) {
  const rows = shallowRef<(T & { id: number; source?: string; next_at: number })[]>([])
  const loading = ref(false)
  const base = '/' + path
  const resource = useResource(path, defaults, load, 'admin.' + path.split('/')[0], 'PUT')
  async function load() {
    loading.value = true
    try {
      rows.value = (await request<{ items: typeof rows.value }>(base)).items
    } finally {
      loading.value = false
    }
  }
  async function setEnabled(record: number, status: number) {
    await request(base + '/' + record, { method: 'PATCH', data: { enabled: status === 1 } })
    ElMessage.success(t('保存成功'))
    await load()
  }
  const running = ref<number>()
  async function run(row: { id: number; name: string }) {
    if (
      !(await ElMessageBox.confirm(
        t('确认立即执行「{name}」吗？', { name: row.name }),
        t('立即执行'),
        { type: 'warning' }
      ).catch(() => false))
    )
      return false
    running.value = row.id
    try {
      await request(base + '/' + row.id + '/run', { method: 'POST', timeout: 120000 })
      ElMessage.success(t('已提交执行'))
      await load()
      return true
    } finally {
      running.value = undefined
    }
  }
  onMounted(load)
  onActivated(() => {
    if (!loading.value) load()
  })
  return { ...resource, rows, loading, load, setEnabled, running, run }
}
