<template>
  <div class="art-full-height">
    <!-- 搜索面板 -->
    <DirectorySearch resource="roles" @search="search" />

    <ElCard class="art-table-card" shadow="never">
      <!-- 表格头部 -->
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
        <template #left>
          <ElSpace wrap>
            <ElButton v-if="can('store') && minimum <= 999" @click="open()" v-ripple>
              <template #icon>
                <SvgIcon icon="ri:add-fill" />
              </template>
              {{ t('新增') }}
            </ElButton>
            <ElButton v-if="can('destroy') && selected.length" @click="remove()" v-ripple>
              <template #icon>
                <SvgIcon icon="ri:delete-bin-5-line" />
              </template>
              {{ t('删除') }}
            </ElButton>
          </ElSpace>
        </template>
      </TableHeader>

      <!-- 表格 -->
      <DataTable
        row-key="id"
        :loading="loading"
        :data="rows"
        :columns="columns"
        :pagination="pagination"
        @sort-change="sort"
        @selection-change="select"
        @pagination:size-change="resize"
        @pagination:current-change="load"
      >
        <template #status="{ row }"
          ><StatusSwitch
            v-if="can('update') && !row.read_only"
            :model-value="row.status"
            :save="(value: number) => setStatus(row.id, value)" /><StatusTag
            v-else
            :status="row.status"
        /></template>
        <template #operation="{ row }">
          <div class="flex gap-2" v-if="!row.read_only">
            <ActionButton v-if="can('update')" type="secondary" @click="open(row.id)" />
            <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" />
            <ElDropdown v-if="can('update') && can('permissions')">
              <IconButton
                icon="ri:more-2-fill"
                :aria-label="t('更多')"
                class="!size-8 bg-g-200 dark:bg-g-300/45 text-sm"
              />
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem @click="access = { id: row.id }">
                    <div class="flex-c gap-2">
                      <SvgIcon icon="ri:user-3-line" />
                      <span>{{ t('菜单权限') }}</span>
                    </div>
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
          </div>
          <ElTag v-else type="info">{{ t('只读') }}</ElTag>
        </template>
      </DataTable>
    </ElCard>
    <EditDialog
      v-model="visible"
      :title="id ? t('编辑角色') : t('新增角色')"
      :saving="saving"
      :reading="reading"
      @submit="submit({ ...form, ...draft })"
    >
      <ElForm
        ref="formRef"
        :model="form"
        label-width="120px"
        @submit.prevent="submit({ ...form, ...draft })"
      >
        <EntityFields v-model="form" entity="角色">
          <ElFormItem
            :label="t('角色级别')"
            prop="level"
            :rules="{ required: true, message: t('请输入角色级别') }"
          >
            <ElInputNumber
              v-model="form.level"
              :min="minimum"
              :max="999"
              :precision="0"
              :placeholder="t('角色级别')"
            />
          </ElFormItem>
          <div class="text-xs text-g-500 sm:pl-32 pb-4">{{ t('数值越小，权限越高') }}</div>
        </EntityFields>
        <ElFormItem v-if="!id && can('permissions')" :label="t('角色授权')">
          <ElButton @click="access = {}">{{ t('菜单权限') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </EditDialog>
    <RolePermissions
      v-if="access"
      v-model="draft"
      :scopes="scopes"
      :role-id="access.id"
      @updated="load()"
      @closed="access = undefined"
    />
  </div>
</template>
<script setup lang="ts">
  import DirectorySearch from './DirectorySearch.vue'
  import RolePermissions, { type Grant } from './RolePermissions.vue'
  import { dateLabel } from '@/utils/format'
  import { useUserStore } from '@/store/modules/user'
  import { roles, entityForm } from '@/api/system'
  import { useList } from '@/composables/useList'
  import { useResource } from '@/composables/useResource'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { $t as t } from '@/locales'
  const access = ref<{ id?: number }>()
  const draft = ref<Grant>()
  const scopes = computed<Record<string, string>>(() => ({
    self: t('仅本人'),
    department: t('本部门'),
    tree: t('本部门及下级'),
    custom: t('指定部门'),
    all: t('全部数据')
  }))
  const user = useUserStore()
  const minimum = computed(() => (user.info.super_admin ? 1 : Number(user.info.level) + 1))
  const { rows, loading, load, search, resize, sort, pagination } = useList(roles.list)
  const {
    setStatus,
    can,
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
    remove
  } = useResource('roles', () => ({ ...entityForm(), level: Math.max(100, minimum.value) }), load)
  function open(record?: number) {
    draft.value = undefined
    return edit(record)
  }
  const { columns, columnChecks } = useTableColumns(() => [
    ...(can('destroy')
      ? [
          {
            type: 'selection' as const,
            width: 48,
            selectable: (row: { read_only?: boolean }) => !row.read_only,
            visible: false
          }
        ]
      : []),
    { prop: 'id', label: t('编号'), minWidth: 60, align: 'center' },
    { prop: 'name', label: t('角色名称'), minWidth: 120 },
    { prop: 'code', label: t('角色编码'), minWidth: 120 },
    {
      prop: 'level',
      label: t('角色级别'),
      sortable: 'custom',
      minWidth: 100
    },
    {
      prop: 'scope',
      label: t('数据范围'),
      minWidth: 144,
      visible: false,
      formatter: (row) => scopes.value[row.scope]
    },
    { prop: 'remark', label: t('角色描述'), minWidth: 150, showOverflowTooltip: true },
    { prop: 'sort', label: t('排序'), minWidth: 100 },
    { prop: 'status', label: t('状态'), useSlot: true, width: 100 },
    {
      prop: 'created_at',
      label: t('创建日期'),
      width: 180,
      sortable: 'custom',
      formatter: (row) => dateLabel(row.created_at)
    },
    {
      prop: 'operation',
      label: t('操作'),
      width: 140,
      fixed: 'right',
      useSlot: true,
      visible: can('update') || can('destroy')
    }
  ])
</script>
