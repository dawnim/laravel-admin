<template>
  <ElDialog
    v-model="visible"
    width="min(960px,94vw)"
    :title="t('表结构信息') + ' · ' + table"
    align-center
    destroy-on-close
  >
    <div class="flex-cb gap-3 flex-wrap mb-4">
      <ElRadioGroup v-model="section">
        <ElRadioButton v-for="tab in tabs" :key="tab.key" :value="tab.key">
          {{ tab.title }}<span class="max-[420px]:hidden"> · </span>
          <span class="max-[420px]:block max-[420px]:mt-1">{{ info?.[tab.key]?.length || 0 }}</span>
        </ElRadioButton>
      </ElRadioGroup>
      <ElSelect
        v-model="table"
        @change="load"
        filterable
        :aria-label="t('数据表')"
        class="max-w-72"
      >
        <ElOption v-for="item in tables" :key="item.name" :value="item.name" />
      </ElSelect>
    </div>
    <el-table
      v-if="section === 'columns'"
      v-loading="reading"
      :data="info?.columns"
      height="min(460px,54vh)"
      style="width: 100%"
    >
      <el-table-column prop="Name" :label="t('字段名称')" min-width="180" show-overflow-tooltip />
      <el-table-column prop="Type" :label="t('字段类型')" min-width="120" show-overflow-tooltip />
      <el-table-column
        :formatter="columnKey"
        :label="t('字段索引')"
        width="100"
        show-overflow-tooltip
      />
      <el-table-column
        prop="Default"
        :formatter="defaultValue"
        :label="t('默认值')"
        width="100"
        show-overflow-tooltip
      />
      <el-table-column
        :label="t('允许空值')"
        width="100"
        :formatter="(row: Column) => (row.Nullable ? t('是') : t('否'))"
      />
      <el-table-column
        :label="t('自增')"
        width="90"
        :formatter="(row: Column) => (row.AutoIncrement ? t('是') : t('否'))"
      />
      <el-table-column prop="Comment" :label="t('字段注释')" min-width="200" showOverflowTooltip />
    </el-table>
    <DataTable
      v-else
      :key="section"
      :data="info?.[section] || []"
      :columns="columns"
      :loading="reading"
      :show-table-header="false"
      height="min(460px,54vh)"
    />
  </ElDialog>
</template>
<script setup lang="ts">
  import { request } from '@/utils/http'
  import type { ColumnOption } from '@/types'
  import { $t as t } from '@/locales'
  const tabs = computed(
    () =>
      [
        { key: 'columns', title: t('字段') },
        { key: 'indexes', title: t('索引') },
        { key: 'foreign_keys', title: t('外键') }
      ] as const
  )

  const visible = defineModel<boolean>({ required: true })
  const props = defineProps<{ name: string; tables: { name: string }[] }>()
  const table = ref(''),
    section = ref<Section>('columns')
  const info = shallowRef<Structure>(),
    reading = ref(false)
  watch(visible, (open) => {
    if (open) {
      section.value = 'columns'
      table.value = props.name
      load()
    }
  })

  type Column = { Name: string; Nullable: boolean; AutoIncrement: boolean; Default: unknown }
  type Index = { Primary: boolean; Unique: boolean; Columns: string[] }
  type Section = 'columns' | 'indexes' | 'foreign_keys'
  type Structure = { columns: Column[]; indexes: Index[]; foreign_keys: Record<string, unknown>[] }
  function defaultValue(row: Column) {
    return row.Default === '' ? "''" : String(row.Default ?? '—')
  }
  function columnKey(row: Column) {
    const indexes = info.value?.indexes?.filter((index) => index.Columns.includes(row.Name))
    if (!indexes?.length) return '—'
    if (indexes.some((index) => index.Primary)) return 'PRI'
    return indexes.some((index) => index.Unique && index.Columns.length === 1) ? 'UNI' : 'MUL'
  }
  const columns = computed<ColumnOption[]>(() => {
    const col = (prop: string, label: string, minWidth = 140) => ({
      prop,
      label: t(label),
      minWidth,
      showOverflowTooltip: true
    })
    const name = col('Name', '名称', 190)
    const fields = {
      ...col('Columns', '字段', 175),
      formatter: (r: { Columns: string[] }) => r.Columns?.join(', ') || '—'
    }
    if (section.value === 'indexes')
      return [
        name,
        fields,
        {
          ...col('Unique', '类型'),
          formatter: (r) => (r.Primary ? t('主键') : r.Unique ? t('唯一索引') : t('普通索引'))
        }
      ]
    return [
      name,
      fields,
      col('ForeignTable', '关联表'),
      { ...col('ForeignColumns', '关联字段'), formatter: (r) => r.ForeignColumns.join(', ') },
      col('OnUpdate', '更新规则'),
      col('OnDelete', '删除规则')
    ]
  })
  async function load() {
    const name = table.value
    reading.value = true
    info.value = undefined
    try {
      const data = await request<Structure>('/database/' + encodeURIComponent(name))
      if (table.value === name) info.value = data
    } finally {
      if (table.value === name) reading.value = false
    }
  }
</script>
