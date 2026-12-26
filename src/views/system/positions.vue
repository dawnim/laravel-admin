<template>
  <div class="art-full-height">
    <!-- 搜索面板 -->
    <DirectorySearch resource="positions" @search="search" />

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
            <ElButton v-if="can('destroy')" :disabled="!selected.length" @click="remove()" v-ripple>
              <template #icon>
                <SvgIcon icon="ri:delete-bin-5-line" />
              </template>
              {{ t('删除') }}
            </ElButton>
            <TransferActions
              resource="positions"
              :title="t('岗位')"
              :filters="filters"
              :allow-import="can('import')"
              :allow-export="can('export')"
              @changed="load(1)"
            />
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
            <ActionButton v-if="can('update')" type="secondary" @click="edit(row.id)" />
            <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" />
          </div>
        </template>
      </DataTable>
    </ElCard>
    <EditDialog
      v-model="visible"
      :title="id ? t('编辑岗位') : t('新增岗位')"
      :saving="saving"
      :reading="reading"
      @submit="submit()"
    >
      <ElForm ref="formRef" :model="form" label-width="120px" @submit.prevent="submit()">
        <EntityFields v-model="form" entity="岗位" />
      </ElForm>
    </EditDialog>
  </div>
</template>
<script setup lang="ts">
  import DirectorySearch from './DirectorySearch.vue'
  import { positions, entityForm } from '@/api/system'
  import { useList } from '@/composables/useList'
  import { useResource } from '@/composables/useResource'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { dateLabel } from '@/utils/format'
  import { $t as t } from '@/locales'

  const { rows, filters, pagination, loading, load, search, resize, sort } = useList(positions.list)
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
  } = useResource('positions', entityForm, load)
  const { columns, columnChecks } = useTableColumns(() => [
    { type: 'selection', width: 48, visible: can('destroy') },
    { prop: 'id', label: t('编号'), width: 100, align: 'center' },
    { prop: 'name', label: t('岗位名称'), minWidth: 120 },
    { prop: 'code', label: t('岗位编码'), minWidth: 120 },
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
      width: 100,
      fixed: 'right',
      useSlot: true,
      visible: can('update') || can('destroy')
    }
  ])
</script>
