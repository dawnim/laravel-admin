<template>
  <div class="generator grid gap-4">
    <ElCard shadow="never">
      <div class="flex-cb flex-wrap gap-3">
        <ElRadioGroup v-model="draft.new" @change="reset">
          <ElRadioButton :value="false">{{ t('现有表') }}</ElRadioButton>
          <ElRadioButton :value="true">{{ t('新建表') }}</ElRadioButton>
        </ElRadioGroup>
        <div class="generator-actions">
          <ElRadioGroup v-model="mode" :aria-label="t('生成方式')">
            <ElRadioButton value="simple">CrudPage</ElRadioButton>
            <ElRadioButton value="full">{{ t('完整页面') }}</ElRadioButton>
          </ElRadioGroup>
          <label class="flex-c gap-2"
            ><ElSwitch v-model="draft.transfers" />{{ t('导入导出') }}</label
          >
          <ElButton :disabled="!ready" :loading="previewing" @click="preview">
            <template #icon><SvgIcon icon="ri:code-s-slash-line" /></template>{{ t('预览代码') }}
          </ElButton>
          <ElButton
            :type="canWrite ? 'default' : 'primary'"
            :disabled="!ready"
            :loading="downloading"
            @click="download"
          >
            <template #icon><SvgIcon icon="ri:download-2-line" /></template>{{ t('下载代码') }}
          </ElButton>
          <ElButton
            v-if="canWrite"
            type="primary"
            :disabled="!ready"
            :loading="writing"
            @click="write"
          >
            <template #icon><SvgIcon icon="ri:save-line" /></template>{{ t('写入项目') }}
          </ElButton>
        </div>
      </div>
      <div class="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 mt-5">
        <label
          ><span>{{ t('数据表') }}</span>
          <ElInput
            v-if="draft.new"
            v-model.trim="draft.table"
            placeholder="articles"
            maxlength="48"
          />
          <ElSelect
            v-else
            v-model="draft.table"
            filterable
            :placeholder="t('选择数据表')"
            @change="describe"
          >
            <ElOption v-for="table in tables" :key="table" :label="table" :value="table" />
          </ElSelect>
        </label>
        <label
          ><span>{{ t('菜单名称') }}</span
          ><ElInput v-model.trim="draft.title" maxlength="60" :placeholder="t('请输入菜单名称')"
        /></label>
        <label>
          <span>{{ t('上级菜单') }}</span>
          <ElSelect v-model="draft.parent_key" filterable clearable :placeholder="t('顶级菜单')">
            <ElOption
              v-for="item in parents"
              :key="item.name"
              :label="t(item.meta.title)"
              :value="String(item.name)"
            />
          </ElSelect>
        </label>
        <label>
          <span>{{ t('页面目录') }}</span>
          <ElInput
            v-model.trim="draft.directory"
            :placeholder="t('可选，如 shop')"
            maxlength="100"
            clearable
          />
        </label>
      </div>
      <div
        v-if="draft.table"
        class="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-xs text-g-600 break-all"
      >
        <span
          >{{ t('接口路径') }} <code>/admin/{{ draft.table }}</code></span
        >
        <span
          >{{ t('页面目录') }}
          <code
            >admin/src/views/{{ draft.directory ? draft.directory + '/' : ''
            }}{{ draft.table }}.vue</code
          ></span
        >
      </div>
    </ElCard>
    <div class="grid gap-4 grid-cols-1 xl:grid-cols-3 items-start">
      <ElCard class="min-w-0 xl:col-span-2" shadow="never" v-loading="reading">
        <div class="flex-cb mb-4">
          <b>{{ t('字段配置') }}</b>
          <ElButton v-if="draft.new" type="primary" link @click="draft.fields.push(blank())">
            <template #icon><SvgIcon icon="ri:add-line" /></template>{{ t('添加字段') }}
          </ElButton>
          <ElTag v-else type="info">{{ draft.fields.length }} {{ t('个字段') }}</ElTag>
        </div>
        <VueDraggable
          v-model="draft.fields"
          target=".el-table__body-wrapper tbody"
          handle=".drag"
          :animation="160"
        >
          <ElTable
            :data="draft.fields"
            :empty-text="draft.new ? t('请添加字段') : t('请选择数据表')"
            max-height="520"
          >
            <ElTableColumn label="" width="48" align="center">
              <template #default="{ $index }">
                <button
                  type="button"
                  class="drag cursor-grab text-g-600 p-1"
                  :aria-label="t('拖动排序')"
                  :title="t('拖动排序')"
                  @keydown.up.prevent="move($index, -1)"
                  @keydown.down.prevent="move($index, 1)"
                >
                  <SvgIcon icon="ri:draggable" class="text-lg" />
                </button>
              </template>
            </ElTableColumn>
            <ElTableColumn :label="t('字段名')" min-width="130" show-overflow-tooltip>
              <template #default="{ row }"
                ><ElInput
                  v-if="draft.new"
                  v-model.trim="row.name"
                  placeholder="title"
                  @change="guess(row as Field)"
                /><code v-else>{{ row.name }}</code></template
              >
            </ElTableColumn>
            <ElTableColumn :label="t('标题')" min-width="124">
              <template #default="{ row }"
                ><ElInput v-model.trim="row.label" :placeholder="t('标题')" maxlength="100"
              /></template>
            </ElTableColumn>
            <ElTableColumn :label="t('控件')" min-width="124">
              <template #default="{ row }">
                <ElSelect
                  v-model="row.type"
                  :disabled="!draft.new && !textField(row.type)"
                  @change="setType(row as Field)"
                >
                  <ElOption
                    v-for="(label, type) in types"
                    :key="type"
                    :label="label"
                    :value="type"
                    :disabled="!draft.new && !textField(type)"
                  />
                </ElSelect>
              </template>
            </ElTableColumn>
            <ElTableColumn
              v-for="flag in flags"
              :key="flag.prop"
              :label="flag.label"
              align="center"
              width="64"
            >
              <template #default="{ row }">
                <ElCheckbox
                  v-if="flag.prop === 'form'"
                  :model-value="!row.readonly"
                  :disabled="locked(row.name)"
                  @change="setWritable(row as Field, !!$event)"
                />
                <ElCheckbox
                  v-else
                  v-model="row[flag.prop]"
                  :disabled="
                    (flag.prop === 'required' && row.readonly) ||
                    (flag.prop === 'search' && !['text', 'textarea'].includes(row.type))
                  "
                />
              </template>
            </ElTableColumn>
            <ElTableColumn v-if="draft.new" width="48" fixed="right">
              <template #default="{ $index }"
                ><ElButton
                  type="danger"
                  link
                  :aria-label="t('删除')"
                  @click="draft.fields.splice($index, 1)"
                  ><SvgIcon icon="ri:delete-bin-line" /></ElButton
              ></template>
            </ElTableColumn>
          </ElTable>
        </VueDraggable>
        <ElAlert
          v-if="pendingMigration"
          class="mt-4"
          type="success"
          :closable="false"
          :title="t('已写入项目，运行 go run . migrate 后重启应用并刷新页面')"
        />
        <p v-else-if="draft.new" class="mt-4 text-sm text-g-600">{{
          t('自动生成主键和创建、修改时间。执行迁移后生效。')
        }}</p>
      </ElCard>
      <ElCard shadow="never" class="min-w-0">
        <div class="flex-cb mb-4 gap-2 flex-wrap">
          <b>{{ t('页面预览') }}</b>
          <ElRadioGroup v-model="view" size="small">
            <ElRadioButton value="list">{{ t('列表') }}</ElRadioButton>
            <ElRadioButton value="create">{{ t('新增') }}</ElRadioButton>
            <ElRadioButton value="edit">{{ t('编辑') }}</ElRadioButton>
          </ElRadioGroup>
        </div>
        <div class="rounded-lg bg-g-100 dark:bg-g-200 p-4 min-h-40">
          <div class="text-sm mb-4 font-medium">{{ draft.title }}</div>
          <template v-if="view === 'list'">
            <ElInput
              v-if="draft.fields.some((f) => f.search)"
              :placeholder="t('请输入关键词')"
              class="mb-3"
              readonly
            />
            <div v-if="draft.transfers" class="flex gap-2 mb-3">
              <ElTag type="info"><SvgIcon icon="ri:file-upload-line" /> {{ t('导入') }}</ElTag>
              <ElTag type="info"><SvgIcon icon="ri:file-download-line" /> {{ t('导出') }}</ElTag>
            </div>
            <ElTable :data="[]" :empty-text="t('暂无数据')">
              <ElTableColumn prop="id" label="ID" width="60" />
              <ElTableColumn
                v-for="f in draft.fields.filter((f) => f.list)"
                :key="f.name"
                :prop="f.name"
                :label="f.label"
                min-width="88"
              />
            </ElTable>
          </template>
          <ElForm v-else :key="view" label-position="top">
            <ElFormItem
              v-for="f in draft.fields.filter((f) => !f.readonly && !locked(f.name))"
              :key="f.name"
              :label="f.label"
              :required="f.required"
            >
              <StatusSwitch
                v-if="f.name === 'status' && f.type === 'number'"
                v-model="previewForm[f.name]"
              />
              <ElSwitch v-else-if="f.type === 'boolean'" v-model="previewForm[f.name]" />
              <ElInputNumber
                v-else-if="f.type === 'number'"
                v-model="previewForm[f.name]"
                controls-position="right"
              />
              <ElButton v-else-if="editor(f.type)" @click="editField = f"
                >{{ t('预览') }} {{ types[f.type] }}</ElButton
              >
              <ElInput
                v-else
                v-model="previewForm[f.name]"
                :type="f.type === 'textarea' ? 'textarea' : 'text'"
                :placeholder="f.label"
              />
            </ElFormItem>
          </ElForm>
        </div>
      </ElCard>
    </div>
    <ElDialog
      :model-value="!!editField"
      width="min(1040px,94vw)"
      :title="editField?.label"
      align-center
      destroy-on-close
      @close="editField = undefined"
    >
      <template v-if="editField">
        <MarkdownEditor
          v-if="editField.type === 'markdown'"
          v-model="previewForm[editField.name]"
          height="360px"
        />
        <RichTextEditor v-else v-model="previewForm[editField.name]" height="320px" />
      </template>
    </ElDialog>
    <ElDrawer v-model="open" :title="t('预览代码')" size="100%" destroy-on-close>
      <div v-if="current" class="flex flex-col gap-3 h-full">
        <div class="flex-c gap-2 overflow-x-auto shrink-0">
          <ElTag v-for="action in actions" :key="action" type="info"
            >app.{{ draft.table }}.{{ action }}</ElTag
          >
        </div>
        <ElAlert
          v-if="conflict"
          type="warning"
          :closable="false"
          :title="t('部分文件已有修改，解压前请对照合并。')"
          class="shrink-0"
        />
        <ElTabs v-model="index" type="card" class="source-tabs shrink-0">
          <ElTabPane v-for="(file, i) in files" :key="file.path" :name="i">
            <template #label>
              <span class="flex-c gap-2" :title="file.path">
                <span class="truncate max-w-48">{{ file.path.replace(/\/.+\//, '/…/') }}</span>
                <ElTag size="small" :type="stateColors[file.state]">{{ states[file.state] }}</ElTag>
              </span>
            </template>
          </ElTabPane>
        </ElTabs>
        <div class="flex-c flex-wrap gap-3 shrink-0">
          <ElSelect
            v-model="index"
            class="flex-1 min-w-[min(15rem,100%)]"
            filterable
            :aria-label="t('文件名')"
            :title="current.path"
          >
            <ElOption v-for="(file, i) in files" :key="file.path" :value="i" :label="file.path" />
          </ElSelect>
          <ElRadioGroup v-if="current.diff" v-model="compare">
            <ElRadioButton :value="false">{{ t('生成代码') }}</ElRadioButton>
            <ElRadioButton :value="true">{{ t('查看差异') }}</ElRadioButton>
          </ElRadioGroup>
          <ElSpace wrap>
            <ElButton v-ripple @click="saveFile">
              <template #icon><SvgIcon icon="ri:download-2-line" /></template
              >{{ t('下载当前文件') }}
            </ElButton>
            <ElButton v-ripple type="primary" @click="handleCopy(content)">
              <template #icon><SvgIcon icon="ri:file-copy-line" /></template>{{ t('复制') }}
            </ElButton>
          </ElSpace>
        </div>
        <CodeBlock :key="current.path + language" :code="content" :language="language" />
      </div>
      <template #footer>
        <ElButton :loading="downloading" @click="download">{{ t('下载代码') }}</ElButton>
        <ElButton
          v-if="canWrite"
          type="primary"
          :loading="writing"
          :disabled="conflict"
          @click="write"
          >{{ t('写入项目') }}</ElButton
        >
      </template>
    </ElDrawer>
  </div>
</template>
<script setup lang="ts">
  import { useCopy } from '@/composables/useCopy'
  import { h } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useUserStore } from '@/store/modules/user'
  import { request, requestFile } from '@/utils/http'
  import { $t as t } from '@/locales'
  import { VueDraggable } from 'vue-draggable-plus'
  import { useMenuStore } from '@/store/modules/menu'
  import '@/editor/markdown.css'
  const MarkdownEditor = defineAsyncComponent(
    () => import('@/components/forms/markdown-editor/index.vue')
  )
  const RichTextEditor = defineAsyncComponent(
    () => import('@/components/forms/rich-text-editor/index.vue')
  )
  const parents = computed(() =>
    useMenuStore().menuList.filter(
      (row) => row.children?.length && !String(row.name).startsWith('custom.')
    )
  )
  const editField = ref<Field>()
  const previewForm = ref<Record<string, any>>({})
  const compare = ref(false)
  interface Field {
    name: string
    label: string
    type: string
    list: boolean
    required: boolean
    readonly: boolean
    search: boolean
  }
  interface Draft {
    table: string
    title: string
    parent_key?: string
    directory?: string
    transfers?: boolean
    new: boolean
    fields: Field[]
  }
  interface Source {
    path: string
    state: 'create' | 'same' | 'conflict' | 'append'
    diff?: string
    code: string
  }
  const types = computed<Record<string, string>>(() => ({
    markdown: t('Markdown 编辑器'),
    richtext: t('富文本编辑器'),
    text: t('文本'),
    textarea: t('多行文本'),
    boolean: t('开关'),
    decimal: t('小数'),
    number: t('整数')
  }))
  const flags = computed(() => [
    { prop: 'list', label: t('列表') },
    { prop: 'search', label: t('搜索') },
    { prop: 'form', label: t('表单') },
    { prop: 'required', label: t('必填') }
  ])
  const states = computed(() => ({
    create: t('新增'),
    same: t('无变化'),
    conflict: t('冲突'),
    append: t('追加')
  }))
  const stateColors = {
    create: 'success',
    same: 'info',
    conflict: 'danger',
    append: 'primary'
  } as const
  const tables = ref<string[]>([])
  const draft = ref<Draft>({ table: '', title: '', new: false, fields: [] })
  const actions = computed(() => [
    'index',
    'store',
    'update',
    'destroy',
    ...(draft.value.transfers ? ['import', 'export'] : [])
  ])
  const canWrite = computed(() => useUserStore().info.super_admin)
  const writing = ref(false)
  const mode = ref('simple')
  const open = ref(false),
    reading = ref(false),
    previewing = ref(false),
    downloading = ref(false)
  const view = ref('list'),
    files = ref<Source[]>([]),
    index = ref(0)
  const current = computed(() => files.value[index.value])
  const diff = computed(() => compare.value && current.value.diff)
  const language = computed(() => {
    if (diff.value) return 'diff'
    if (current.value.path.endsWith('.go')) return 'go'
    if (current.value.path.endsWith('.vue')) return 'xml'
    return 'plaintext'
  })
  const content = computed(() => diff.value || current.value.code)
  const CodeBlock = defineAsyncComponent(() => import('./code/components/code-block.vue'))
  const conflict = computed(() => files.value.some((f) => f.state === 'conflict'))
  const pendingTables = reactive(new Set<string>())
  const pendingMigration = computed(() => draft.value.new && pendingTables.has(draft.value.table))
  const ready = computed(
    () =>
      !pendingMigration.value &&
      !reading.value &&
      draft.value.table &&
      draft.value.title &&
      draft.value.fields.length &&
      draft.value.fields.every((f) => f.name && f.label)
  )
  const blank = (): Field => ({
    name: '',
    label: '',
    type: 'text',
    list: true,
    search: false,
    required: true,
    readonly: false
  })
  const locked = (name: string) =>
    name.endsWith('_at') ||
    ['owner_id', 'user_id', 'admin_id', 'department_id', 'created_by', 'updated_by'].includes(name)
  const editor = (type: string) => type === 'markdown' || type === 'richtext'
  const textField = (type: string) => ['text', 'textarea'].includes(type) || editor(type)
  watch([view, () => draft.value.table], () => {
    previewForm.value = { status: 1 }
  })
  watch(index, () => {
    compare.value = false
  })
  function move(i: number, offset: number) {
    const list = draft.value.fields
    if (i + offset < 0 || i + offset >= list.length) return
    list.splice(i + offset, 0, ...list.splice(i, 1))
  }
  function guess(row: Field) {
    const names: Record<string, string> = {
      title: t('标题'),
      name: t('名称'),
      status: t('状态'),
      content: t('内容'),
      sort: t('排序'),
      remark: t('备注')
    }
    if (!row.label) {
      row.label = names[row.name] || row.name
      row.search = row.name === 'title' || row.name === 'name'
    }
    if (row.name === 'status' || row.name === 'sort' || row.name.endsWith('_at'))
      row.type = 'number'
    if (row.name === 'content') row.type = 'textarea'
    if (locked(row.name)) {
      row.readonly = true
      row.required = false
    }
    setType(row)
  }
  function setWritable(row: Field, writable: boolean) {
    row.readonly = !writable
    if (!writable) row.required = false
  }
  function setType(row: Field) {
    if (!textField(row.type) || editor(row.type)) row.search = false
    if (editor(row.type) || row.type === 'textarea') row.list = false
    delete previewForm.value[row.name]
  }
  const handleCopy = useCopy()
  function saveFile() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([current.value.code], { type: 'text/plain;charset=utf-8' })
    )
    a.download = current.value.path.split('/').pop()!
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  function reset() {
    if (draft.value.new) draft.value = { table: '', title: '', new: true, fields: [blank()] }
    else if (tables.value.length) describe(tables.value[0])
    else draft.value = { table: '', title: '', new: false, fields: [] }
  }
  async function describe(name: string) {
    draft.value.table = name
    reading.value = true
    try {
      const result = await request<Draft>('/generator/' + name)
      if (!draft.value.new && draft.value.table === name) draft.value = result
    } finally {
      reading.value = false
    }
  }
  const definition = computed(() => ({ ...draft.value, mode: mode.value }))
  function generate() {
    return request<Source[]>('/generator', { method: 'POST', data: definition.value })
  }
  async function preview() {
    previewing.value = true
    try {
      files.value = await generate()
      compare.value = false
      index.value = 0
      open.value = true
    } finally {
      previewing.value = false
    }
  }
  async function write() {
    writing.value = true
    try {
      if (!open.value) files.value = await generate()
      if (conflict.value) {
        index.value = files.value.findIndex((file) => file.state === 'conflict')
        open.value = true
        ElMessage.warning(t('有文件冲突，请先查看差异'))
        return
      }
      const changes = files.value.filter((file) => file.state !== 'same')
      if (!changes.length) return ElMessage.info(t('项目文件已是最新'))
      const ok = await ElMessageBox.confirm(
        h('div', [
          h('p', t('将写入以下 {count} 个文件', { count: changes.length })),
          ...changes.map((file) =>
            h(
              'div',
              { class: 'font-mono text-xs mt-2 break-all' },
              states.value[file.state] + ' · ' + file.path
            )
          )
        ]),
        t('写入项目'),
        { confirmButtonText: t('写入项目'), cancelButtonText: t('取消') }
      ).catch(() => false)
      if (!ok) return
      const result = await request<{ files: string[] }>('/generator/write', {
        method: 'POST',
        data: definition.value
      })
      open.value = false
      if (draft.value.new) pendingTables.add(draft.value.table)
      ElMessage.success(
        t('已写入 {count} 个文件', { count: result.files.length }) +
          '，' +
          (draft.value.new ? t('运行 go run . migrate 后重启应用') : t('重启应用后生效'))
      )
    } finally {
      writing.value = false
    }
  }
  async function download() {
    downloading.value = true
    try {
      await requestFile('/generator?download=1', draft.value.table + '.zip', {
        method: 'POST',
        data: definition.value
      })
    } finally {
      downloading.value = false
    }
  }
  onMounted(async () => {
    tables.value = await request<string[]>('/generator')
    if (!tables.value.length) draft.value.new = true
    reset()
  })
</script>
<style scoped>
  .generator {
    align-content: start;
  }
  .generator :deep(.el-card) {
    border-radius: var(--custom-radius, 10px);
  }
  .generator :deep(.el-table .cell:has(.el-button.is-link)) {
    padding: 0 4px;
    text-align: center;
  }

  .generator .grid > label > span {
    display: block;
    color: var(--el-text-color-regular);
    font-size: 14px;
    margin-bottom: 8px;
  }
  .generator-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .generator-actions :deep(.el-button) {
    margin: 0;
  }
  @media (max-width: 640px) {
    .generator-actions {
      width: 100%;
    }
    .generator-actions > :is(label, .el-button) {
      flex: 1 0 calc(50% - 5px);
      white-space: nowrap;
    }
    .generator-actions :deep(.el-radio-group) {
      flex-basis: 100%;
    }
  }
  .source-tabs :deep(.el-tabs__header) {
    margin-bottom: 0;
  }
</style>
