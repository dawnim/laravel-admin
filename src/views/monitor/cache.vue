<template>
  <div class="art-full-height">
    <ElCard shadow="never">
      <div class="flex-c flex-wrap gap-3">
        <span class="text-lg font-medium">{{ t('缓存管理') }}</span>
        <ElTag v-if="summary">{{ summary.store }} {{ summary.redis_version }}</ElTag>
        <span v-if="summary?.prefix" class="text-g-600 text-sm break-all"
          >{{ t('前缀') }} · {{ summary.prefix }}</span
        >
      </div>
      <div v-if="summary?.redis_version" class="grid gap-3 grid-cols-2 lg:grid-cols-4 mt-5">
        <div v-for="item in totals" :key="item.name" class="rounded-lg p-3 bg-g-100 dark:bg-g-200">
          <div class="text-g-600 text-sm break-all">{{ item.name }}</div>
          <div class="text-lg sm:text-2xl font-semibold tabular-nums mt-2 break-all">{{
            item.value
          }}</div>
        </div>
      </div>
    </ElCard>
    <ElCard shadow="never" class="art-table-card">
      <TableHeader layout="refresh,size,fullscreen" :loading="loading" @refresh="load">
        <template #left
          ><span class="text-lg font-medium">{{ t('缓存键') }}</span></template
        >
      </TableHeader>
      <DataTable :data="summary?.items || []" :columns="columns" :loading="loading">
        <template #key="{ row }"
          ><code>{{ row.key }}</code></template
        >
        <template #access="{ row }">
          <ElTag v-if="row.update && hasAuth('admin.cache.update')" type="success">{{
            t('可编辑')
          }}</ElTag>
          <ElTag v-else-if="row.read && hasAuth('admin.cache.show')">{{ t('可查看') }}</ElTag>
          <ElTag v-else type="info">{{ row.inspect ? t('仅键名') : t('受保护') }}</ElTag>
        </template>
        <template #action="{ row }">
          <div class="flex-c gap-2">
            <ActionButton
              v-if="row.inspect && summary?.store === 'redis'"
              type="success"
              :tool-tip="
                row.update && hasAuth('admin.cache.update') ? t('管理实例') : t('查看实例')
              "
              @click="inspect(row)"
            />
            <ElPopconfirm
              v-if="row.clear && !row.key.endsWith('*') && hasAuth('admin.cache.destroy')"
              :title="t('确认清理此缓存？')"
              @confirm="clear(row.name)"
            >
              <template #reference>
                <ElButton v-ripple>
                  <template #icon><SvgIcon icon="ri:eraser-line" /></template>{{ t('清理缓存') }}
                </ElButton>
              </template>
            </ElPopconfirm>
            <ElTag v-else-if="!row.inspect || summary?.store !== 'redis'" type="info">{{
              t('只读')
            }}</ElTag>
          </div>
        </template>
      </DataTable>
    </ElCard>
    <ElDrawer
      v-model="showKeys"
      :title="t('缓存实例') + ' · ' + t(selected?.description || '缓存管理')"
      size="min(840px, 100%)"
      destroy-on-close
    >
      <div class="flex flex-col h-full gap-4">
        <div class="flex-cb gap-2 flex-wrap"
          ><span class="text-sm text-g-600 break-all"
            >{{ t('连接') }} · {{ selected?.connection }} · {{ t('前缀') }} ·
            {{ summary?.prefix || '—' }}</span
          >
          <ElButton v-if="editable" v-ripple @click="create">
            <template #icon><SvgIcon icon="ri:add-fill" /></template>{{ t('新增') }}
          </ElButton>
        </div>
        <ElTable :data="keys" v-loading="scanning" height="100%">
          <ElTableColumn prop="key" :label="t('键名')" min-width="182" show-overflow-tooltip />
          <ElTableColumn prop="type" :label="t('类型')" width="94" />
          <ElTableColumn :label="t('剩余时间')" width="120">
            <template #default="{ row }">{{ row.ttl < 0 ? t('永久') : row.ttl + ' s' }}</template>
          </ElTableColumn>
          <ElTableColumn v-if="readable || clearable" :label="t('操作')" width="176" fixed="right">
            <template #default="{ row }">
              <ElButton
                v-if="readable && row.type === 'string'"
                link
                type="primary"
                @click="open(row.key)"
              >
                {{ editable ? t('查看 / 编辑') : t('查看') }}
              </ElButton>
              <ElPopconfirm
                v-if="clearable"
                :title="t('确认清理此缓存？')"
                @confirm="clear(selected!.name, row.key)"
              >
                <template #reference
                  ><ElButton link type="danger"
                    ><template #icon><SvgIcon icon="ri:eraser-line" /></template
                    >{{ t('清理') }}</ElButton
                  ></template
                >
              </ElPopconfirm>
            </template>
          </ElTableColumn>
        </ElTable>
        <div class="flex gap-3 justify-end">
          <ElButton :disabled="scanning" @click="scan('0')">{{ t('刷新') }}</ElButton>
          <ElButton
            v-if="cursor !== '0'"
            :loading="scanning"
            type="primary"
            @click="scan(cursor)"
            >{{ t('继续扫描') }}</ElButton
          >
        </div>
      </div>
    </ElDrawer>
    <ElDialog
      v-model="editor"
      append-to-body
      destroy-on-close
      align-center
      width="min(660px, 94vw)"
      :title="creating ? t('新增缓存') : t('缓存内容')"
    >
      <ElForm label-position="top">
        <ElFormItem :label="t('键名')">
          <ElInput
            v-if="creating"
            v-model.trim="suffix"
            :maxlength="255 - keyPrefix.length"
            :placeholder="t('请输入键名')"
          >
            <template #prepend>{{ keyPrefix }}</template>
          </ElInput>
          <code v-else class="break-all">{{ value.key }}</code>
        </ElFormItem>
        <ElFormItem>
          <template #label>
            <div class="flex-c flex-wrap gap-2">
              <span>{{ t('内容') }}</span>
              <ElTag size="small">{{ isJSON ? 'JSON' : t('文本') }}</ElTag>
              <ElButton v-if="editable" link type="primary" @click="format">{{
                t('格式化 JSON')
              }}</ElButton>
              <ElButton link type="primary" @click="copyText(text)">{{ t('复制') }}</ElButton>
            </div>
          </template>
          <ElInput
            type="textarea"
            v-model="text"
            :autosize="{ minRows: 8, maxRows: 16 }"
            :readonly="!editable"
            :input-style="{ fontFamily: 'monospace' }"
          />
          <span v-if="value.json && !isJSON" class="text-danger text-xs">{{
            t('请输入有效的 JSON')
          }}</span>
        </ElFormItem>
        <ElFormItem :label="t('过期时间')">
          <div v-if="editable" class="flex-c gap-2 flex-wrap">
            <ElRadioGroup v-model="expiry">
              <ElRadio v-if="!creating" value="keep"
                >{{ t('保持不变') }} · {{ value.ttl < 0 ? t('永久') : value.ttl + ' s' }}</ElRadio
              >
              <ElRadio value="permanent">{{ t('永久') }}</ElRadio>
              <ElRadio value="seconds">{{ t('指定秒数') }}</ElRadio>
            </ElRadioGroup>
            <ElInputNumber
              v-if="expiry === 'seconds'"
              v-model="ttl"
              :min="1"
              :max="31536000"
              :precision="0"
              controls-position="right"
            />
          </div>
          <span v-else>{{ value.ttl < 0 ? t('永久') : value.ttl + ' s' }}</span>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="editor = false">{{ t('关闭') }}</ElButton>
        <ElButton
          v-if="editable"
          type="primary"
          :loading="saving"
          :disabled="
            (creating && !suffix) || (expiry === 'seconds' && !ttl) || (value.json && !isJSON)
          "
          @click="save"
          >{{ t('保存') }}</ElButton
        >
      </template>
    </ElDialog>
  </div>
</template>
<script setup lang="ts">
  import { useCopy } from '@/composables/useCopy'
  import { ElMessage } from 'element-plus'
  import { request } from '@/utils/http'
  import { useAuth } from '@/hooks/core/useAuth'
  import { fileSize } from '@/api/attachments'
  import { $t as t } from '@/locales'
  const { hasAuth } = useAuth()
  interface Entry {
    name: string
    description: string
    key: string
    read: boolean
    update: boolean
    clear: boolean
    inspect: boolean
    connection: string
  }
  interface Key {
    key: string
    ttl: number
    type: string
  }
  interface Value {
    key: string
    value: string
    json: boolean
    ttl: number
  }
  interface Cache {
    store: string
    prefix: string
    redis_version: string
    used_memory: string
    maxmemory: string
    connected_clients: string
    keyspace_hits: string
    keyspace_misses: string
    items: Entry[]
  }
  const summary = ref<Cache>(),
    loading = ref(false)
  const totals = computed(() => {
    const s = summary.value
    if (!s) return []
    const hits = Number(s.keyspace_hits),
      total = hits + Number(s.keyspace_misses)
    return [
      {
        name: t('已用内存'),
        value:
          fileSize(Number(s.used_memory)) +
          (Number(s.maxmemory) ? ' / ' + fileSize(Number(s.maxmemory)) : '')
      },
      { name: t('客户端连接'), value: s.connected_clients },
      { name: t('累计命中'), value: hits.toLocaleString() },
      { name: t('命中率'), value: total ? ((100 * hits) / total).toFixed(2) + '%' : '—' }
    ]
  })
  const columns = computed(() =>
    [
      { prop: 'key', label: t('键名'), minWidth: 248, useSlot: true },
      {
        prop: 'description',
        label: t('用途'),
        minWidth: 150,
        formatter: (row: Entry) => t(row.description)
      },
      {
        prop: 'access',
        label: t('内容权限'),
        minWidth: 110,
        useSlot: true,
        visible: summary.value?.store === 'redis'
      },
      {
        prop: 'connection',
        label: t('连接'),
        minWidth: 120,
        visible: summary.value?.store === 'redis'
      },
      { prop: 'action', label: t('操作'), fixed: 'right' as const, width: 166, useSlot: true }
    ].filter((item) => item.visible !== false)
  )
  async function load() {
    loading.value = true
    try {
      summary.value = await request<Cache>('/cache')
    } finally {
      loading.value = false
    }
  }
  async function clear(name: string, key?: string) {
    await request('/cache/' + name, { method: 'DELETE', params: { key } })
    ElMessage.success(t('清理成功'))
    if (key) keys.value = keys.value.filter((item) => item.key !== key)
    else await load()
  }
  const showKeys = ref(false),
    scanning = ref(false),
    selected = ref<Entry>(),
    cursor = ref('0')
  const keys = shallowRef<Key[]>([])
  async function inspect(row: Entry) {
    selected.value = row
    keys.value = []
    cursor.value = '0'
    showKeys.value = true
    await scan('0')
  }
  async function scan(from: string) {
    const name = selected.value?.name
    scanning.value = true
    try {
      const result = await request<{ items: Key[]; cursor: string }>('/cache', {
        params: { name, cursor: from }
      })
      if (selected.value?.name !== name) return
      const rows = new Map((from === '0' ? [] : keys.value).map((item) => [item.key, item]))
      for (const item of result.items) rows.set(item.key, item)
      keys.value = [...rows.values()]
      cursor.value = result.cursor
    } finally {
      if (selected.value?.name === name) scanning.value = false
    }
  }
  const editable = computed(() => selected.value?.update && hasAuth('admin.cache.update'))
  const readable = computed(() => selected.value?.read && hasAuth('admin.cache.show'))
  const clearable = computed(() => selected.value?.clear && hasAuth('admin.cache.destroy'))
  const editor = ref(false),
    saving = ref(false),
    creating = ref(false)
  const keyPrefix = computed(() => selected.value?.key.slice(0, -1) || '')
  const suffix = ref(''),
    text = ref(''),
    ttl = ref(3600),
    expiry = ref('keep')
  const value = ref<Value>({ key: '', value: '', json: false, ttl: -1 })
  const isJSON = computed(() => {
    try {
      JSON.parse(text.value)
      return true
    } catch {
      return false
    }
  })
  function create() {
    creating.value = true
    suffix.value = ''
    value.value = { key: '', value: '', json: false, ttl: -1 }
    text.value = ''
    expiry.value = 'seconds'
    ttl.value = 3600
    editor.value = true
  }
  async function open(key: string) {
    const name = selected.value?.name
    const data = await request<Value>('/cache/' + name, { params: { key } })
    if (!showKeys.value || selected.value?.name !== name) return
    creating.value = false
    value.value = data
    text.value = data.value
    expiry.value = 'keep'
    ttl.value = data.ttl > 0 ? data.ttl : 3600
    editor.value = true
  }
  function format() {
    try {
      const parsed = JSON.parse(text.value, (_, item) => {
        if (typeof item === 'number' && Number.isInteger(item) && !Number.isSafeInteger(item))
          throw new RangeError()
        return item
      })
      text.value = JSON.stringify(parsed, null, 2)
    } catch (error) {
      ElMessage.warning(
        error instanceof RangeError ? t('数值超出安全范围，已保留原文') : t('请输入有效的 JSON')
      )
    }
  }
  const copyText = useCopy()
  async function save() {
    saving.value = true
    try {
      const key = creating.value ? keyPrefix.value + suffix.value : value.value.key
      await request('/cache/' + selected.value?.name, {
        method: creating.value ? 'POST' : 'PATCH',
        params: { key },
        data: {
          previous: value.value.value,
          value: text.value,
          ttl: expiry.value === 'keep' ? -1 : expiry.value === 'permanent' ? 0 : ttl.value
        }
      })
      editor.value = false
      ElMessage.success(t('保存成功'))
      await scan('0')
    } finally {
      saving.value = false
    }
  }
  onMounted(load)
  onActivated(() => {
    if (!loading.value) load()
  })
</script>
