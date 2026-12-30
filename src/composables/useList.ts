import { reactive, ref, shallowRef, onMounted, onActivated, onBeforeUnmount } from 'vue'
import axios from 'axios'
import type { Query } from '@/api/resource'
import type { PageData } from '@/types/common/response'

export function useList<T>(list: (params: Query, signal: AbortSignal) => Promise<PageData<T>>) {
  const rows = shallowRef<T[]>([])
  const loading = ref(false)
  const pagination = reactive({ current: 1, size: 10, total: 0 })
  let active: AbortController | undefined
  const filters = shallowRef<Query>({})
  async function load(page = pagination.current) {
    active?.abort()
    const request = (active = new AbortController())
    loading.value = true
    try {
      const result = await list(
        { ...filters.value, page, per_page: pagination.size },
        request.signal
      )
      if (request.signal.aborted) return
      const last = Math.max(1, Math.ceil(result.total / pagination.size))
      if (page > last) return await load(last)
      pagination.current = result.page
      pagination.total = result.total
      rows.value = result.items
    } catch (error) {
      if (!axios.isCancel(error)) throw error
    } finally {
      if (active === request) loading.value = false
    }
  }
  const search = (params: Query) => {
    const { sort_by, sort_order } = filters.value
    filters.value = { sort_by, sort_order, ...params }
    return load(1)
  }
  const resize = (size: number) => {
    pagination.size = size
    pagination.current = 1
    return load()
  }
  function sort({ prop, order }: { prop: string | null; order: string | null }) {
    filters.value.sort_by = order && prop ? prop : undefined
    filters.value.sort_order = order ? (order === 'ascending' ? 'asc' : 'desc') : undefined
    return load(1)
  }
  onMounted(() => load())
  onActivated(() => {
    if (!loading.value) return load()
  })
  onBeforeUnmount(() => active?.abort())
  return { rows, filters, loading, pagination, load, search, resize, sort }
}
