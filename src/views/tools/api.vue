<template>
  <div ref="pageRoot" class="art-full-height">
    <div class="box-border flex gap-4 h-full min-h-0">
      <ElCard v-if="!narrow" class="tree-card art-card-xs shrink-0" shadow="never">
        <template #header>
          <b>{{ t('接口分类') }}</b>
        </template>
        <ElScrollbar>
          <ElTree
            :data="categories"
            node-key="value"
            :indent="14"
            :current-node-key="selected"
            :default-expanded-keys="['后台管理', '前台应用']"
            highlight-current
            @node-click="choose"
          >
            <template #default="{ data }">
              <div
                class="flex-c grow min-w-0 gap-2 pr-2"
                :class="{ 'font-medium': data.children.length }"
              >
                <span class="truncate" :title="t(data.label)">{{ t(data.label) }}</span>
                <span class="ml-auto text-xs text-g-600 tabular-nums">{{ data.count }}</span>
              </div>
            </template>
          </ElTree>
        </ElScrollbar>
      </ElCard>
      <div class="flex flex-col grow min-w-0">
        <SearchBar v-model="filters" single-row @search="search" @reset="reset">
          <ElFormItem :label="compact ? '' : t('请求方式')" prop="method">
            <ElSelect
              v-model="filters.method"
              :placeholder="t('请求方式')"
              clearable
              @change="search"
            >
              <ElOption v-for="method in methods" :key="method" :value="method" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="t('关键词')" prop="keyword" class="!shrink">
            <ElInput
              v-model.trim="filters.keyword"
              clearable
              :placeholder="t(compact ? '关键词' : '分类、路由、处理函数或权限')"
              @clear="search"
              @keyup.enter="search"
            />
          </ElFormItem>
        </SearchBar>
        <ElCard class="art-table-card" shadow="never">
          <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load">
            <template #left>
              <div class="flex-c gap-3">
                <ElTreeSelect
                  v-if="narrow"
                  v-model="selected"
                  class="!w-44 max-sm:!w-36"
                  :aria-label="t('接口分类')"
                  :data="categories"
                  :props="{ label: (node) => t(node.label) }"
                  :default-expanded-keys="['后台管理', '前台应用']"
                  check-strictly
                  @change="reset"
                />
                <b v-else class="truncate" :title="categoryTitle">{{ categoryTitle }}</b>
                <ElButton
                  v-ripple
                  class="shrink-0"
                  plain
                  type="primary"
                  :title="t('导出当前分类')"
                  @click="download"
                >
                  <template #icon><SvgIcon icon="ri:download-2-line" /></template>OpenAPI
                </ElButton>
              </div>
            </template>
          </TableHeader>
          <DataTable
            :data="pageRows"
            :columns="columns"
            :loading="loading"
            :pagination="{ current: currentPage, size: currentPageSize, total: filtered.length }"
            @pagination:current-change="currentPage = $event"
            @pagination:size-change="currentPageSize = $event"
          >
            <template #method="{ row }"
              ><ElTag
                :type="
                  row.method === 'DELETE' ? 'danger' : row.method === 'GET' ? 'success' : 'primary'
                "
                >{{ row.method }}</ElTag
              ></template
            >
            <template #path="{ row }"
              ><ElLink type="primary" @click="open(row)">{{ row.path }}</ElLink></template
            >
            <template #operation="{ row }"
              ><ActionButton type="success" :tool-tip="t('查看')" @click="open(row)"
            /></template>
          </DataTable>
        </ElCard>
      </div>
    </div>
    <ElDrawer v-model="visible" :title="active?.method + ' ' + active?.path" size="min(680px,100%)">
      <template v-if="active">
        <ElDescriptions border :column="1" label-width="110">
          <ElDescriptionsItem :label="t('接口分类')">{{
            active.category.map((name) => t(name)).join(' / ')
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('处理函数')">{{ active.handler }}</ElDescriptionsItem>
          <ElDescriptionsItem v-if="active.source" :label="t('路由注册')">{{
            active.source
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('权限标识')">{{
            active.permissions?.join(' · ') || '—'
          }}</ElDescriptionsItem>
          <ElDescriptionsItem v-if="active.table" :label="t('数据表')"
            >{{ active.table }} · {{ active.model }}</ElDescriptionsItem
          >
          <ElDescriptionsItem
            v-for="(fields, name) in { input: active.input, output: active.output }"
            :key="name"
            :label="t(name === 'input' ? '请求字段' : '响应字段')"
          >
            <code v-for="(type, field) in fields" :key="field" class="block"
              >{{ field }} · {{ type }}</code
            >
            <span v-if="!fields">—</span>
          </ElDescriptionsItem>
        </ElDescriptions>
        <ElForm
          v-if="active.method === 'GET' && active.path.startsWith('/admin/')"
          class="mt-5"
          @submit.prevent="run"
        >
          <ElFormItem v-for="(_, key) in params" :key="key" :label="String(key)"
            ><ElInput v-model="params[key]"
          /></ElFormItem>
          <ElButton type="primary" :loading="sending" native-type="submit">{{
            t('发送请求')
          }}</ElButton>
        </ElForm>
        <pre v-if="response" class="mt-4 text-xs whitespace-pre-wrap break-all">{{ response }}</pre>
      </template>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { useElementSize } from '@vueuse/core'
  import { apiCategories, type ApiCategory } from './apiCategories'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { useLocalTable } from '@/views/monitor/useLocalTable'
  import { request, requestFile } from '@/utils/http'
  import { $t as t } from '@/locales'

  interface Endpoint {
    category: string[]
    method: string
    path: string
    handler: string
    source?: string
    permissions?: string[]
    table?: string
    model?: string
    input?: Record<string, string>
    output?: Record<string, string>
  }
  const endpoints = shallowRef<Endpoint[]>([])
  const pageRoot = ref<HTMLElement>()
  const { width } = useElementSize(pageRoot)
  const narrow = computed(() => width.value < 980)
  const compact = computed(() => width.value < 480)
  const categories = computed(() => apiCategories(endpoints.value))
  const selected = ref('后台管理')
  const scope = computed(() => (selected.value === '*' ? [] : selected.value.split(' / ')))
  const categoryTitle = computed(
    () => scope.value.map((name) => t(name)).join(' / ') || t('全部接口')
  )
  const scoped = computed(() =>
    endpoints.value.filter((row) => scope.value.every((part, i) => row.category[i] === part))
  )
  const methods = computed(() => [...new Set(scoped.value.map((row) => row.method))])
  const filters = ref({ method: '', keyword: '' })
  const query = ref('')
  const filtered = computed(() =>
    scoped.value.filter(
      (row) =>
        (!filters.value.method || row.method === filters.value.method) &&
        (!query.value ||
          [
            row.path,
            row.handler,
            row.source,
            row.table,
            row.model,
            ...row.category,
            ...row.category.map((name) => t(name)),
            ...(row.permissions || [])
          ]
            .join(' ')
            .toLowerCase()
            .includes(query.value))
    )
  )
  const { currentPage, currentPageSize, pageRows } = useLocalTable(filtered)
  const loading = ref(false)
  const { columns, columnChecks } = useTableColumns(() => [
    {
      prop: 'category',
      label: t('业务模块'),
      width: 116,
      showOverflowTooltip: true,
      formatter: (row: Endpoint) => t(row.category.at(-1)!)
    },
    { prop: 'method', label: t('请求方式'), width: 100, useSlot: true },
    { prop: 'path', label: t('路由'), minWidth: 260, useSlot: true, showOverflowTooltip: true },
    {
      prop: 'handler',
      label: t('处理函数'),
      minWidth: 182,
      showOverflowTooltip: true,
      formatter: (row: Endpoint) => row.handler.split('/').pop()
    },
    {
      prop: 'permissions',
      label: t('权限标识'),
      minWidth: 172,
      showOverflowTooltip: true,
      formatter: (row: Endpoint) => row.permissions?.join(', ') || '—'
    },
    { prop: 'operation', label: t('操作'), width: 80, fixed: 'right', useSlot: true }
  ])
  function choose(node: ApiCategory) {
    selected.value = node.value
    reset()
  }
  function reset() {
    filters.value = { method: '', keyword: '' }
    search()
  }
  function search() {
    currentPage.value = 1
    query.value = filters.value.keyword.toLowerCase()
  }
  function download() {
    const params = new URLSearchParams({ format: 'openapi' })
    for (const part of scope.value) params.append('category', part)
    requestFile('/api-docs', 'openapi.json', { params })
  }
  async function load() {
    loading.value = true
    try {
      const rows = await request<Endpoint[]>('/api-docs')
      const order = new Intl.Collator('zh-CN')
      endpoints.value = rows.sort((a, b) => order.compare(a.category.join('/'), b.category.join('/')))
      search()
    } finally {
      loading.value = false
    }
  }
  onMounted(load)
  const active = shallowRef<Endpoint>()
  const visible = ref(false),
    sending = ref(false),
    response = ref('')
  const params = ref<Record<string, string>>({})
  function open(row: Endpoint) {
    active.value = row
    params.value = Object.fromEntries([...row.path.matchAll(/\{([^}]+)\}/g)].map((m) => [m[1], '']))
    response.value = ''
    visible.value = true
  }
  async function run() {
    const row = active.value!
    const url = row.path
      .slice(6)
      .replace(/\{([^}]+)\}/g, (_, k) => encodeURIComponent(params.value[k]))
    if (Object.values(params.value).some((value) => !value || value === '.' || value === '..'))
      return
    sending.value = true
    try {
      const data = await request(url)
      if (row === active.value) response.value = JSON.stringify(data, null, 2)
    } finally {
      sending.value = false
    }
  }
</script>

<style scoped>
  .tree-card {
    display: flex;
    flex-direction: column;
    width: clamp(208px, 19%, 254px);
  }
  .tree-card :deep(.el-card__body) {
    min-height: 0;
    padding: 12px;
  }
  .tree-card :deep(.el-tree-node__content) {
    height: 34px;
  }
</style>
