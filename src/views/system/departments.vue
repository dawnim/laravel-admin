<template>
  <div class="art-full-height">
    <!-- 搜索面板 -->
    <DirectorySearch resource="departments" @search="search" />

    <ElCard class="art-table-card" shadow="never">
      <!-- 表格头部 -->
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
        <template #left>
          <ElSpace wrap>
            <ElButton v-if="can('store')" @click="edit()" v-ripple>
              <template #icon>
                <SvgIcon icon="ri:add-fill" />
              </template>
              {{ t('新增') }}
            </ElButton>
            <TreeToggle ref="toggle" :table="tableRef" :rows="tree" default-expanded />
          </ElSpace>
        </template>
      </TableHeader>

      <!-- 表格 -->
      <DataTable
        ref="tableRef"
        row-key="id"
        :loading="loading"
        :data="tree"
        :columns="columns"
        :default-expand-all="true"
        @sort-change="sort"
      >
        <!-- 操作列 -->
        <template #status="{ row }"
          ><StatusSwitch
            v-if="can('update')"
            :model-value="row.status"
            :save="(value: number) => setStatus(row.id, value)" /><StatusTag
            v-else
            :status="row.status"
        /></template>
        <template #operation="{ row }">
          <div class="flex gap-2">
            <ActionButton
              v-if="can('store')"
              type="primary"
              :tool-tip="t('新增下级')"
              @click="edit(undefined, { parent_id: row.id })"
            />
            <ActionButton v-if="can('update')" type="secondary" @click="edit(row.id)" />
            <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" />
          </div>
        </template>
      </DataTable>
    </ElCard>
    <EditDialog
      v-model="visible"
      :title="id ? t('编辑部门') : t('新增部门')"
      :saving="saving"
      :reading="reading"
      @submit="submit()"
    >
      <ElForm ref="formRef" :model="form" label-width="120px" @submit.prevent="submit()">
        <ElFormItem
          :label="t('上级部门')"
          prop="parent_id"
          :rules="{ required: true, message: t('请选择上级部门'), trigger: 'change' }"
        >
          <ElTreeSelect
            v-model="form.parent_id"
            :data="[{ id: 0, name: t('无上级部门'), children: parents }]"
            node-key="id"
            :props="{ label: 'name' }"
            check-strictly
            filterable
            :render-after-expand="false"
            clearable
            :placeholder="t('请选择上级部门')"
          />
        </ElFormItem>
        <EntityFields v-model="form" entity="部门">
          <ElFormItem :label="t('部门领导')" prop="leader">
            <DepartmentLeaders v-if="hasAuth('admin.users.index')" v-model="form.leader" />
            <ElInput v-else v-model.trim="form.leader" :placeholder="t('请输入部门领导')" />
          </ElFormItem>
        </EntityFields>
      </ElForm>
    </EditDialog>
  </div>
</template>
<script setup lang="ts">
  import TreeToggle from '@/components/forms/tree-toggle/index.vue'
  import DirectorySearch from './DirectorySearch.vue'
  import DepartmentLeaders from './DepartmentLeaders.vue'
  import { useAuth } from '@/hooks/core/useAuth'
  import { departments, entityForm, departmentTree, type Department } from '@/api/system'
  import type { Query } from '@/api/resource'
  import { useList } from '@/composables/useList'
  import { useResource } from '@/composables/useResource'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { dateLabel } from '@/utils/format'
  import { $t as t } from '@/locales'
  const { hasAuth } = useAuth()
  const tableRef = useTemplateRef('tableRef')
  const toggle = useTemplateRef('toggle')
  const {
    rows,
    loading,
    load,
    search: filterDepartments,
    sort
  } = useList((params, signal) => departments.list({ ...params, per_page: 0 }, signal))
  async function search(params: Query) {
    await filterDepartments(params)
    toggle.value?.setExpanded(true)
  }
  const tree = computed(() => departmentTree(rows.value))
  const parents = ref<Department[]>([])
  const { setStatus, can, form, formRef, id, visible, saving, reading, edit, submit, remove } =
    useResource(
      'departments',
      () => ({ ...entityForm(), leader: '', parent_id: undefined as number | undefined }),
      load
    )
  watch(visible, async (open) => {
    if (!open) return
    const { items } = await departments.list({ per_page: 0 })
    parents.value = departmentTree(items, id.value)
  })
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'name', label: t('部门名称'), minWidth: 200 },
    { prop: 'code', label: t('部门编码'), minWidth: 120 },
    { prop: 'leader', label: t('部门领导'), minWidth: 120 },
    { prop: 'remark', label: t('描述'), minWidth: 150, showOverflowTooltip: true },
    { prop: 'sort', label: t('排序'), width: 100 },
    { prop: 'status', label: t('状态'), useSlot: true, width: 100 },
    {
      prop: 'created_at',
      sortable: 'custom',
      label: t('创建日期'),
      width: 180,
      formatter: (row) => dateLabel(row.created_at)
    },
    {
      prop: 'operation',
      label: t('操作'),
      width: 140,
      fixed: 'right',
      useSlot: true,
      visible: can('store') || can('update') || can('destroy')
    }
  ])
</script>
