import { useOffsetPagination } from '@vueuse/core'
import type { ComputedRef } from 'vue'

// 数据表和任务接口一次返回全量记录，先排序再分页。
export function useLocalTable<T>(filtered: ComputedRef<T[]>) {
  const orderBy = shallowRef<{ prop: keyof T; order: string | null }>()
  const { currentPage, currentPageSize } = useOffsetPagination({
    total: () => filtered.value.length
  })
  function sort({ prop, order }: { prop: string | null; order: string | null }) {
    orderBy.value = prop ? { prop: prop as keyof T, order } : undefined
    currentPage.value = 1
  }
  const sorted = computed(() => {
    const data = filtered.value
    const sort = orderBy.value
    if (!sort?.order) return data
    const direction = sort.order === 'ascending' ? 1 : -1
    return [...data].sort(
      (a, b) => direction * (Number(a[sort.prop] || 0) - Number(b[sort.prop] || 0))
    )
  })
  const pageRows = computed(() => {
    const offset = (currentPage.value - 1) * currentPageSize.value
    return sorted.value.slice(offset, offset + currentPageSize.value)
  })
  return { currentPage, currentPageSize, pageRows, sort }
}
