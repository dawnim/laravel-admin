<template>
  <ElButton v-ripple @click="setExpanded(!expanded)">
    <template #icon>
      <SvgIcon :icon="expanded ? 'ri:collapse-diagonal-line' : 'ri:expand-diagonal-line'" />
    </template>
    {{ expanded ? t('收起') : t('展开') }}
  </ElButton>
</template>

<script setup lang="ts" generic="T extends { children?: T[] }">
  import { $t as t } from '@/locales'
  import type { TableInstance } from 'element-plus'

  const props = defineProps<{
    table?: { elTableRef: TableInstance | null } | null
    rows: T[]
    defaultExpanded?: boolean
  }>()
  const expanded = ref(props.defaultExpanded)

  function setExpanded(value: boolean) {
    expanded.value = value
    function visit(rows: T[]) {
      for (const row of rows) {
        if (row.children?.length) {
          props.table?.elTableRef?.toggleRowExpansion(row, value)
          visit(row.children)
        }
      }
    }
    visit(props.rows)
  }

  watch(
    () => props.rows,
    () => setExpanded(expanded.value),
    { flush: 'post' }
  )
  defineExpose({ setExpanded })
</script>
