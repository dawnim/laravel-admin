<template>
  <div class="art-full-height">
    <SearchBar v-model="filters" single-row @search="search" @reset="reset">
      <ElFormItem :label="t('表名称')" prop="name">
        <ElInput
          v-model.trim="filters.name"
          :placeholder="t('请输入表名称')"
          clearable
          @clear="search"
        />
      </ElFormItem>
    </SearchBar>
    <ElCard shadow="never" class="art-table-card">
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refresh">
        <template #left
          ><ElSpace
            ><ElTag>{{ dialect }}</ElTag
            >{{ tables.length }} {{ t('张表') }}</ElSpace
          ></template
        >
      </TableHeader>
      <DataTable
        row-key="name"
        :data="pageRows"
        :columns="listColumns"
        :loading="loading"
        :pagination="{ current: currentPage, size: currentPageSize, total: filtered.length }"
        @sort-change="sort"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="currentPageSize = $event"
      >
        <template #operation="{ row }">
          <ActionButton
            type="primary"
            icon="ri:node-tree"
            :tool-tip="t('表结构')"
            @click="show(row.name)"
          />
        </template>
      </DataTable>
    </ElCard>
    <TableDialog v-model="visible" :name="table" :tables="tables" />
  </div>
</template>
<script setup lang="ts">
  import { fileSize } from '@/api/attachments'
  import { dateLabel } from '@/utils/format'
  import { request } from '@/utils/http'
  import TableDialog from './database/modules/table-dialog.vue'
  import { $t as t } from '@/locales'

  import { useLocalTable } from '@/views/monitor/useLocalTable'
  import { useTableColumns } from '@/hooks/core/useTableColumns'

  interface Table {
    name: string
    comment?: string
    engine?: string
    collation?: string
    estimated_rows?: number
    data_bytes?: number
    index_bytes?: number
    created_at?: number
    updated_at?: number
  }
  const table = ref(''),
    tables = shallowRef<Table[]>([]),
    dialect = ref(''),
    loading = ref(false)
  const filters = ref({ name: '' })
  const keyword = ref('')
  const filtered = computed(() => {
    return tables.value.filter((item) => item.name.toLowerCase().includes(keyword.value))
  })
  const { currentPage, currentPageSize, pageRows, sort } = useLocalTable(filtered)
  function search() {
    keyword.value = filters.value.name.toLowerCase()
    currentPage.value = 1
  }
  function reset() {
    filters.value.name = ''
    search()
  }
  const { columns: listColumns, columnChecks } = useTableColumns<Table>(() => [
    { prop: 'name', label: t('表名称'), minWidth: 200, showOverflowTooltip: true },
    {
      prop: 'comment',
      label: t('表注释'),
      minWidth: 150,
      showOverflowTooltip: true,
      formatter: (row) => row.comment || '—'
    },
    {
      prop: 'engine',
      label: t('表引擎'),
      width: 120,
      formatter: (row) => row.engine || dialect.value
    },
    {
      prop: 'updated_at',
      label: t('更新时间'),
      width: 180,
      sortable: 'custom',
      formatter: (row) => dateLabel(row.updated_at || 0)
    },
    {
      prop: 'estimated_rows',
      label: t('估计行数'),
      width: 120,
      sortable: 'custom',
      formatter: (row) => row.estimated_rows?.toLocaleString() ?? '—'
    },
    {
      prop: 'data_bytes',
      label: t('数据大小'),
      width: 120,
      sortable: 'custom',
      formatter: (row) => (row.data_bytes == null ? '—' : fileSize(row.data_bytes))
    },
    {
      prop: 'index_bytes',
      label: t('索引大小'),
      width: 120,
      sortable: 'custom',
      formatter: (row) => (row.index_bytes == null ? '—' : fileSize(row.index_bytes))
    },
    {
      prop: 'collation',
      label: t('排序规则'),
      width: 180,
      formatter: (row) => row.collation || '—'
    },
    {
      prop: 'created_at',
      label: t('创建时间'),
      width: 180,
      sortable: 'custom',
      formatter: (row) => dateLabel(row.created_at || 0)
    },
    { prop: 'operation', label: t('操作'), width: 100, fixed: 'right', useSlot: true }
  ])
  const visible = ref(false)
  function show(name: string) {
    table.value = name
    visible.value = true
  }
  async function refresh() {
    loading.value = true
    try {
      const data = await request<{ dialect: string; tables: string[]; stats?: Table[] }>(
        '/database'
      )
      dialect.value = data.dialect
      const stats = new Map(data.stats?.map((item) => [item.name, item]))
      tables.value = data.tables.map((name) => stats.get(name) ?? { name })
    } finally {
      loading.value = false
    }
  }
  onMounted(refresh)
</script>
