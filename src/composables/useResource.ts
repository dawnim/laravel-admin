import { ref, shallowRef } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance } from 'element-plus'
import { $t as t } from '@/locales'
import { createResourceApi } from '@/api/resource'
import { request } from '@/utils/http'
import { useAuth } from '@/hooks/core/useAuth'

export function useResource<T extends object>(
  name: string,
  defaults: () => T,
  refresh: () => unknown,
  permission = 'admin.' + name,
  method: 'PATCH' | 'PUT' = 'PATCH'
) {
  const api = createResourceApi<T & { id: number }, T>('/' + name)
  const { hasAuth, allowField: allowed } = useAuth()
  const allowField = (field: string, action: string) => allowed(permission + '.' + field, action)
  const can = (action: string) => hasAuth(permission + '.' + action)
  const formRef = shallowRef<FormInstance>()
  const form = ref(defaults())
  const id = ref<number>()
  const visible = ref(false),
    saving = ref(false),
    reading = ref(false)
  const selected = shallowRef<number[]>([])
  function select(rows: { id: number }[]) {
    selected.value = rows.map((row) => row.id)
  }
  async function edit(record?: number, patch?: Partial<T>) {
    id.value = record
    const data = defaults()
    form.value = Object.assign(data, patch)
    visible.value = true
    reading.value = !!record
    if (!record) return
    const draft = form.value
    try {
      const item = await api.get(record)
      if (form.value !== draft || !visible.value) return
      const fields = Object.keys(data) as (keyof T)[]
      for (const key of fields) if (key in item) data[key] = item[key]
      form.value = { ...data }
      reading.value = false
    } catch {
      if (form.value === draft) reading.value = visible.value = false
    }
  }
  async function submit(input: T = form.value as T) {
    if (saving.value || reading.value) return
    saving.value = true
    try {
      if (!(await formRef.value?.validate().catch(() => false))) return
      const initial = id.value && method === 'PATCH' ? defaults() : undefined
      input = Object.fromEntries(
        Object.entries(input).filter(
          ([key, value]) =>
            allowField(key, 'write') &&
            (!initial || allowField(key, 'read') || value !== initial[key as keyof T])
        )
      ) as T
      if (id.value) await api[method === 'PUT' ? 'replace' : 'update'](id.value, input)
      else await api.create(input)
      visible.value = false
      ElMessage.success(t('保存成功'))
      await refresh()
    } finally {
      saving.value = false
    }
  }
  async function setStatus(record: number, status: number) {
    await request('/' + name + '/' + record, { method: 'PATCH', data: { status } })
    ElMessage.success(t('保存成功'))
    await refresh()
  }
  async function remove(record?: number) {
    const ids = record ? [record] : selected.value
    if (!ids.length) return
    const confirmed = await ElMessageBox.confirm(
      t('确定删除选中的 {count} 条记录吗？', { count: ids.length }),
      t('确认删除'),
      {
        type: 'warning',
        confirmButtonText: t('删除'),
        cancelButtonText: t('取消'),
        confirmButtonClass: 'el-button--danger'
      }
    ).catch(() => false)
    if (!confirmed) return
    if (record) await api.remove(record)
    else await api.removeMany(ids)
    selected.value = []
    ElMessage.success(t('删除成功'))
    await refresh()
  }
  return {
    can,
    allowField,
    form,
    formRef,
    id,
    visible,
    saving,
    reading,
    edit,
    submit,
    select,
    selected,
    setStatus,
    remove
  }
}
