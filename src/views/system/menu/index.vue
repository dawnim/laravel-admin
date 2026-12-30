<template>
  <div class="art-full-height">
    <!-- 搜索面板 -->
    <TableSearch :types="types" @search="filters = $event" />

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
            <ElButton
              v-ripple
              :disabled="!tree.branches.length"
              @click="view.open = new Set(expanded ? [] : tree.branches)"
            >
              <template #icon>
                <SvgIcon
                  :icon="expanded ? 'ri:collapse-diagonal-line' : 'ri:expand-diagonal-line'"
                />
              </template>
              {{ expanded ? t('收起菜单') : t('展开菜单') }}
            </ElButton>
          </ElSpace>
        </template>
      </TableHeader>
      <DataTable
        ref="tableRef"
        row-key="key"
        :loading="loading"
        :data="tree.items"
        :columns="columns"
        :expand-row-keys="expandedKeys"
        :tree-props="{ checkStrictly: true }"
        :span-method="span"
        :row-class-name="({ row }) => (tree.pages.has(row.parent_key) ? 'permission-detail' : '')"
        @expand-change="expandRow"
        @selection-change="select"
      >
        <template #title="{ row }">
          <PermissionDetails
            v-if="tree.pages.has(row.parent_key)"
            :page="tree.pages.get(row.parent_key)!"
            :buttons="view.open.has(row.parent_key)"
            :fields="view.fields.has(row.parent_key)"
            v-model:active="view.active[row.parent_key]"
            :selected="selected"
            :can-edit="can('update')"
            :can-delete="can('destroy')"
            :set-status="setStatus"
            @select="tableRef?.elTableRef?.toggleRowSelection($event)"
            @edit="showDialog('edit', $event)"
            @remove="remove($event)"
          />
          <span
            v-else
            :class="{ 'text-theme': view.open.has(row.key) || view.fields.has(row.key) }"
          >
            {{ t(row.title) }}
          </span>
        </template>
        <template #permission="{ row }">
          <div v-if="row.type === 'page'" class="flex items-center gap-2">
            <template v-for="group in groups" :key="group.key">
              <ElButton
                v-if="row[group.items]?.length"
                size="small"
                plain
                class="!ml-0 !px-2"
                :type="view[group.key].has(row.key) ? 'primary' : ''"
                :aria-expanded="view[group.key].has(row.key)"
                :aria-label="t(row.title) + ' · ' + t(group.label)"
                @click="toggle(view[group.key], row.key)"
              >
                {{ t(group.name) }} {{ row[group.items].length }}
                <SvgIcon
                  :icon="
                    view[group.key].has(row.key) ? 'ri:arrow-down-s-line' : 'ri:arrow-right-s-line'
                  "
                />
              </ElButton>
            </template>
          </div>
          <ElLink
            v-else-if="row.type === 'button'"
            :title="t('复制权限标识')"
            @click="copy(row.key)"
            >{{ row.key }}</ElLink
          >
        </template>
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
          <div
            v-if="!tree.pages.has(row.parent_key)"
            class="flex min-h-8 items-center justify-center gap-1"
          >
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
  import PermissionDetails from './modules/permission-details.vue'
  import { menuFields, menuTree, menuView, saveMenu } from './menu'
  import type { Query } from '@/api/resource'
  import { useResource } from '@/composables/useResource'
  import type { Menu } from '@/api/auth'
  import { request } from '@/utils/http'
  import { loadNavigation } from '@/router'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { $t as t } from '@/locales'
  import { useCopy } from '@/composables/useCopy'
  import ColorTag from '@/components/forms/color-tag/index.vue'
  import type { TableProps } from 'element-plus'

  const tableRef = useTemplateRef('tableRef')
  const copy = useCopy()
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
  const groups = [
    { key: 'open', name: '按钮', label: '按钮权限', items: 'children' },
    { key: 'fields', name: '字段', label: '字段权限', items: 'field_permissions' }
  ] as const
  const initial = reactive(menuView())
  const tree = computed(() => menuTree(rows.value, filters.value))
  // 搜索结果独立展开，清空后恢复搜索前的目录、按钮和字段状态。
  const view = computed(() =>
    Object.values(filters.value).some(Boolean) ? reactive(tree.value.matches) : initial
  )
  const expandedKeys = computed(() => [...view.value.open, ...view.value.fields])
  const expanded = computed(
    () => tree.value.branches.length && tree.value.branches.every((key) => view.value.open.has(key))
  )
  function toggle(keys: Set<string>, key: string) {
    if (keys.has(key)) keys.delete(key)
    else keys.add(key)
  }
  function expandRow(row: Menu, open: boolean) {
    if (open) view.value.open.add(row.key)
    else {
      view.value.open.delete(row.key)
      view.value.fields.delete(row.key)
    }
  }
  // 每组只渲染一行明细，保留两侧独立的选择列和操作列。
  const span: TableProps['spanMethod'] = ({ row, column, columnIndex }) => {
    const page = tree.value.pages.get(row.parent_key)
    if (!page) return
    if (page.children?.[0].key !== row.key) return [0, 0]
    if (column.type === 'selection' || column.property === 'operation') return
    if (column.property !== 'title') return [0, 0]
    const end = columns.value.at(-1)?.prop === 'operation' ? 1 : 0
    return [1, columns.value.length - columnIndex - end]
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

  const selectionWidth = '40px'
  const operationWidth = '128px'
  const { columns, columnChecks } = useTableColumns<Menu>(() => [
    {
      type: 'selection',
      width: selectionWidth,
      selectable: editable,
      visible: can('destroy'),
      fixed: 'left'
    },
    {
      prop: 'title',
      className: 'menu-title',
      label: t('菜单名称'),
      minWidth: 138,
      useSlot: true,
      fixed: 'left',
      disabled: true
    },
    { prop: 'type', label: t('菜单类型'), width: 80, align: 'center', useSlot: true },
    { prop: 'icon', label: t('图标'), width: 54, align: 'center', useSlot: true },
    {
      prop: 'key',
      label: t('组件名称'),
      minWidth: 152,
      formatter: (row) => (row.type === 'button' ? '' : row.key)
    },
    { prop: 'path', label: t('路由'), minWidth: 128 },
    {
      prop: 'permission',
      label: t('权限明细'),
      minWidth: 184,
      useSlot: true,
      showOverflowTooltip: false
    },
    { prop: 'sort', label: t('排序'), width: 60 },
    { prop: 'status', label: t('状态'), useSlot: true, width: 78, showOverflowTooltip: false },
    { prop: 'source', label: t('来源'), useSlot: true, visible: false, width: 112 },
    {
      prop: 'operation',
      label: t('操作'),
      width: operationWidth,
      align: 'center',
      fixed: 'right',
      showOverflowTooltip: false,
      useSlot: true
    }
  ])
</script>

<style scoped>
  :deep(.el-table) {
    container-type: inline-size;
  }
  :deep(.permission-detail > .menu-title:not(:first-child)) {
    --detail-left: v-bind(selectionWidth);
  }
  :deep(.permission-detail > .menu-title:has(+ .el-table-fixed-column--right)) {
    --detail-right: v-bind(operationWidth);
  }
  :deep(.permission-detail > .menu-title > .cell) {
    position: sticky;
    left: var(--detail-left, 0px);
    max-width: calc(100cqw - var(--detail-left, 0px) - var(--detail-right, 0px));
  }
  :deep(.permission-detail > td) {
    background: var(--el-fill-color-lighter);
  }
  :deep(
    .permission-detail > td > .cell > :is(.el-checkbox, .el-table__indent, .el-table__placeholder)
  ) {
    display: none;
  }
</style>
