<template>
  <div class="art-full-height">
    <!-- 搜索面板 -->
    <TableSearch :types="types" @search="search" />

    <ElCard class="art-table-card" shadow="never">
      <!-- 表格头部 -->
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton v-if="can('store')" @click="showDialog('add')" v-ripple>
              <template #icon>
                <SvgIcon icon="ri:add-fill" />
              </template>
              {{ t('新增') }}
            </ElButton>
            <ElButton v-if="can('destroy')" :disabled="!selected.length" @click="remove()" v-ripple>
              <template #icon>
                <SvgIcon icon="ri:delete-bin-5-line" />
              </template>
              {{ t('删除') }}
            </ElButton>
            <TreeToggle ref="toggle" :table="tableRef" :rows="filtered" default-expanded />
          </ElSpace>
        </template>
      </TableHeader>
      <DataTable
        ref="tableRef"
        row-key="key"
        default-expand-all
        :loading="loading"
        :data="filtered"
        :columns="columns"
        @selection-change="select"
      >
        <template #title="{ row }">{{ t(row.title) }}</template>
        <template #type="{ row }">
          <ColorTag :color="types[row.type].color">{{ types[row.type].label }}</ColorTag>
        </template>
        <template #icon="{ row }"><SvgIcon v-if="row.icon" :icon="row.icon" /></template>
        <template #status="{ row }"
          ><StatusSwitch
            v-if="can('update') && editable(row)"
            :model-value="row.status"
            :save="(value: number) => setStatus(row, value)" /><StatusTag
            v-else
            :status="row.status"
        /></template>
        <template #source="{ row }">{{ sources[row.source] }}</template>
        <template #operation="{ row }">
          <div class="flex min-h-8 items-center justify-center gap-1">
            <ActionButton
              v-if="can('store') && ['directory', 'page'].includes(row.type)"
              type="primary"
              :tool-tip="row.type === 'page' ? t('新增按钮') : t('新增下级')"
              @click="showDialog('add', row)"
            />
            <template v-if="editable(row)">
              <ActionButton
                v-if="can('update')"
                type="secondary"
                @click="showDialog('edit', row)"
              />
              <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" />
            </template>
            <ElTooltip v-else :content="sources[row.source]">
              <span class="inline-flex items-center gap-1 text-xs text-g-500">
                <SvgIcon icon="ri:lock-line" />{{ t('只读') }}
              </span>
            </ElTooltip>
          </div>
        </template>
      </DataTable>
    </ElCard>
    <EditDialog
      v-if="dialogVisible"
      v-model="dialogVisible"
      :data="dialogData"
      :parent="parent"
      :items="rows"
      :types="types"
      @success="refreshData"
    />
  </div>
</template>

<script setup lang="ts">
  import TableSearch from './modules/table-search.vue'
  import EditDialog from './modules/edit-dialog.vue'
  import { menuFields, saveMenu } from './menu'
  import type { Query } from '@/api/resource'
  import { useResource } from '@/composables/useResource'
  import type { Menu } from '@/api/auth'
  import { request } from '@/utils/http'
  import { loadNavigation } from '@/router'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { $t as t } from '@/locales'
  import TreeToggle from '@/components/forms/tree-toggle/index.vue'
  import ColorTag from '@/components/forms/color-tag/index.vue'

  const tableRef = useTemplateRef('tableRef')
  const toggle = useTemplateRef('toggle')
  const loading = ref(false)
  const rows = ref<Menu[]>([])
  const types = computed<Record<string, { label: string; color: string }>>(() => ({
    directory: { label: t('目录'), color: '#909399' },
    page: { label: t('菜单'), color: '#1e90ff' },
    button: { label: t('按钮'), color: '#ff4500' },
    link: { label: t('外链'), color: '#8a5cf6' }
  }))
  const sources = computed<Record<string, string>>(() => ({
    system: t('系统代码'),
    app: t('业务代码'),
    custom: t('自定义')
  }))

  const {
    can,
    selected,
    remove,
    visible: dialogVisible
  } = useResource('menus', () => ({}), refreshData)
  const dialogData = shallowRef<Menu>()
  const parent = shallowRef<Menu>()
  function showDialog(type: 'add' | 'edit', row?: Menu) {
    dialogData.value = type === 'edit' ? row : undefined
    parent.value = type === 'add' ? row : undefined
    dialogVisible.value = true
  }
  function refreshData() {
    return Promise.all([load(), loadNavigation()])
  }
  function editable(row: Menu) {
    return row.source === 'custom' && !!row.id
  }
  function select(items: Menu[]) {
    // 批量删除时子项先于父项。
    const keys = new Set(items.map((item) => item.key))
    const ids: number[] = []
    function visit(nodes: Menu[]) {
      for (const row of nodes) {
        if (row.children) visit(row.children)
        if (row.id && keys.has(row.key)) ids.push(row.id)
      }
    }
    visit(rows.value)
    selected.value = ids
  }
  const filters = ref<Query>({})
  const filtered = computed(() => {
    const { status, type } = filters.value
    const title = String(filters.value.title || '').toLowerCase()
    const path = String(filters.value.path || '').toLowerCase()
    if (!title && !path && !status && !type) return rows.value
    function filter(items: Menu[]): Menu[] {
      return items.flatMap((row) => {
        const matches =
          (!status || row.status === status) &&
          (!type || row.type === type) &&
          t(row.title).toLowerCase().includes(title) &&
          [row.path, row.key].some((value) => value.toLowerCase().includes(path))
        if (matches && !status && !type) return [row]
        const children = filter(row.children || [])
        return matches || children.length ? [{ ...row, children }] : []
      })
    }
    return filter(rows.value)
  })
  function search(query: Query) {
    filters.value = query
    nextTick(() => toggle.value?.setExpanded(true))
  }
  async function load() {
    loading.value = true
    try {
      rows.value = await request<Menu[]>('/menus', { params: { all: 1 } })
    } finally {
      loading.value = false
    }
  }
  onMounted(load)
  async function setStatus(row: Menu, status: number) {
    await saveMenu({ ...menuFields(row), status }, row.id)
    await refreshData()
  }

  const { columns, columnChecks } = useTableColumns<Menu>(() => [
    { type: 'selection', width: 48, selectable: editable, visible: can('destroy') },
    { prop: 'title', label: t('菜单名称'), minWidth: 150, useSlot: true },
    { prop: 'type', label: t('菜单类型'), width: 88, align: 'center', useSlot: true },
    { prop: 'icon', label: t('图标'), width: 60, align: 'center', useSlot: true },
    {
      prop: 'key',
      label: t('组件名称'),
      minWidth: 152,
      formatter: (row) => (row.type === 'button' ? '' : row.key)
    },
    { prop: 'path', label: t('路由'), minWidth: 164 },
    {
      prop: 'permission',
      label: t('权限标识'),
      minWidth: 204,
      formatter: (row) => {
        if (row.type === 'button') return row.key
        const count = row.type === 'page' && row.children?.length
        return count ? t('{count}个权限标识', { count }) : ''
      }
    },
    { prop: 'sort', label: t('排序'), width: 60 },
    { prop: 'status', label: t('状态'), useSlot: true, width: 84, showOverflowTooltip: false },
    { prop: 'source', label: t('来源'), useSlot: true, visible: false, width: 112 },
    {
      prop: 'operation',
      label: t('操作'),
      width: 128,
      align: 'center',
      fixed: 'right',
      showOverflowTooltip: false,
      useSlot: true
    }
  ])
</script>
