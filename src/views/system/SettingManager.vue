<template>
  <GroupEditDialog
    v-model="groupOpen"
    :data="draft"
    :saving="saving"
    :code-rules="codeRules"
    @submit="saveGroup"
  />
  <el-drawer
    v-model="drawer"
    :title="t('配置管理')"
    size="min(100%, max(70%, 800px))"
    destroy-on-close
    :close-on-click-modal="false"
    append-to-body
  >
    <div class="art-full-height">
      <!-- 表格头部 -->
      <div class="art-table-header mb-3">
        <ElSpace wrap>
          <ElButton @click="editField()" v-ripple>
            <template #icon>
              <SvgIcon icon="ri:add-fill" />
            </template>
            {{ t('新增') }}
          </ElButton>
          <ElButton :disabled="selection.length === 0" @click="removeFields(selection)" v-ripple>
            <template #icon>
              <SvgIcon icon="ri:delete-bin-5-line" />
            </template>
            {{ t('删除') }}
          </ElButton>
        </ElSpace>
      </div>
      <!-- 表格 -->
      <DataTable
        row-key="key"
        :data="rows"
        :columns="columns"
        :loading="saving"
        :pagination="pagination"
        @selection-change="(items: SettingField[]) => (selection = items)"
        @pagination:current-change="(value: number) => (page = value)"
        @pagination:size-change="
          (value: number) => {
            size = value
            page = 1
          }
        "
        @sort-change="
          (sort: { order: string | null }) => {
            ascending = sort.order === 'ascending'
            page = 1
          }
        "
      >
        <template #type="{ row }">{{ t(types[row.type]) }}</template>
        <!-- 操作列 -->
        <template #operation="{ row }">
          <div class="flex gap-2">
            <ActionButton type="secondary" @click="editField(row)" />
            <ActionButton type="error" @click="removeFields([row])" />
          </div>
        </template>
      </DataTable>

      <ConfigEditDialog
        v-model="fieldOpen"
        :data="field"
        :saving="saving"
        :code-rules="codeRules"
        :types="types"
        @submit="saveField"
      />
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
  import GroupEditDialog from './config/modules/group-edit-dialog.vue'
  import ConfigEditDialog from './config/modules/config-edit-dialog.vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { request } from '@/utils/http'
  import { $t as t } from '@/locales'

  export interface SettingField {
    key: string
    previous?: string
    label: string
    type: string
    remark: string
    sort: number
    choices: { label: string; value: string }[]
  }
  export interface Definition {
    code: string
    revision?: string
    name: string
    remark: string
    fields: SettingField[]
  }
  const props = defineProps<{ definition?: Definition }>()
  const emit = defineEmits<{ changed: [code: string] }>()
  const types: Record<string, string> = {
    text: '文本框',
    textarea: '文本域',
    select: '下拉选择框',
    radio: '单选框',
    image: '图片上传',
    file: '文件上传',
    editor: '富文本编辑器',
    boolean: '开关',
    secret: '密钥'
  }
  const codeRules = computed(() => [
    { required: true, message: t('请输入配置标识') },
    {
      pattern: /^[a-z][a-z0-9_-]{0,46}$/,
      message: t('以小写字母开头，可用小写字母、数字、下划线和短横线')
    }
  ])
  const groupOpen = ref(false),
    fieldOpen = ref(false),
    drawer = ref(false),
    saving = ref(false)
  const draft = ref<Definition>()
  const field = ref<SettingField>()
  const selection = ref<SettingField[]>([])
  const page = ref(1),
    size = ref(10),
    ascending = ref(false)
  const fields = computed(() => props.definition?.fields || [])
  const pagination = computed(() => ({
    current: page.value,
    size: size.value,
    total: fields.value.length
  }))
  const rows = computed(() => {
    const list = ascending.value ? [...fields.value].sort((a, b) => a.sort - b.sort) : fields.value
    return list.slice((page.value - 1) * size.value, page.value * size.value)
  })
  const columns = computed<ColumnOption<SettingField>[]>(() => [
    { type: 'selection' },
    { prop: 'key', label: t('配置标识'), minWidth: 120 },
    { prop: 'label', label: t('配置标题'), minWidth: 120 },
    { prop: 'type', label: t('组件类型'), minWidth: 122, useSlot: true },
    { prop: 'sort', label: t('排序'), width: 100, sortable: 'custom' },
    { prop: 'remark', label: t('备注'), minWidth: 130 },
    { prop: 'operation', label: t('操作'), useSlot: true, width: 110, fixed: 'right' }
  ])
  function edit(group?: Definition) {
    draft.value = group
    groupOpen.value = true
  }
  function manage() {
    selection.value = []
    page.value = 1
    ascending.value = false
    drawer.value = true
  }
  function editField(row?: SettingField) {
    field.value = row
    fieldOpen.value = true
  }
  async function commit(code: string, data?: Definition) {
    if (saving.value) return
    saving.value = true
    try {
      await request('/settings/groups' + (code ? '/' + code : ''), {
        method: !data ? 'DELETE' : code ? 'PUT' : 'POST',
        params: data ? undefined : { revision: props.definition?.revision },
        data
      })
      groupOpen.value = fieldOpen.value = false
      selection.value = []
      emit('changed', data?.code || 'site')
      ElMessage.success(t(data ? '保存成功' : '删除成功'))
    } finally {
      saving.value = false
    }
  }
  function saveGroup(value: Definition) {
    return commit(draft.value?.code || '', value)
  }
  function saveField(value: SettingField) {
    const group = props.definition
    if (!group) return
    const next = value.previous
      ? fields.value.map((f) => (f.key === value.previous ? value : f))
      : [...fields.value, value]
    return commit(group.code, { ...group, fields: next })
  }
  const confirm = (message: string) =>
    ElMessageBox.confirm(message, t('确认删除'), {
      type: 'warning',
      confirmButtonText: t('确定'),
      cancelButtonText: t('取消')
    }).catch(() => false)
  async function remove() {
    const group = props.definition
    if (group && (await confirm(t('确定删除「{name}」和全部配置项吗？', { name: group.name }))))
      await commit(group.code)
  }
  async function removeFields(selected: SettingField[]) {
    const group = props.definition
    if (
      !group ||
      !(await confirm(t('确定删除选中的 {count} 条记录吗？', { count: selected.length })))
    )
      return
    const keys = new Set(selected.map((f) => f.key))
    const next = fields.value.filter((f) => !keys.has(f.key))
    await commit(group.code, { ...group, fields: next })
    page.value = Math.min(page.value, Math.max(1, Math.ceil(next.length / size.value)))
  }
  defineExpose({ edit, manage, remove })
</script>
