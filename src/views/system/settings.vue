<template>
  <div ref="root" class="art-full-height" v-loading="loading">
    <div class="settings-layout box-border flex gap-4 h-full min-h-0" :class="{ compact }">
      <ElCard class="left-card art-card-xs flex flex-col h-full mt-0" shadow="never">
        <template #header>
          <b>{{ t('系统设置') }}</b>
        </template>
        <ElSpace wrap class="group-actions mb-3">
          <ActionButton
            type="primary"
            icon="ri:refresh-line"
            :tool-tip="t('刷新')"
            @click="load()"
          />
          <template v-if="canManage">
            <ActionButton type="primary" :tool-tip="t('新增配置分组')" @click="manager?.edit()" />
            <ActionButton
              type="secondary"
              :disabled="!group?.definition"
              :tool-tip="t('编辑配置分组')"
              @click="manager?.edit(group?.definition)"
            />
            <ActionButton
              type="error"
              :disabled="!group?.definition"
              :tool-tip="t('删除配置分组')"
              @click="manager?.remove()"
            />
          </template>
        </ElSpace>
        <ElSelect v-if="compact" v-model="tab" :aria-label="t('配置名称')" filterable>
          <ElOption v-for="item in choices" :key="item.id" :value="item.id" :label="t(item.name)" />
        </ElSelect>
        <div v-else class="min-h-0 flex-1">
          <DataTable
            ref="groupTable"
            row-key="id"
            :data="pageRows"
            :columns="columns"
            :pagination="{ current: page, size: pageSize, total: filtered.length }"
            :pagination-options="{ layout: 'prev, pager, next', size: 'small', pagerCount: 5 }"
            @pagination:current-change="changePage"
            :current-row-key="tab"
            highlight-current-row
            :show-table-header="false"
            row-class-name="cursor-pointer"
            @row-click="select"
          >
            <template #id="{ row }">
              <ElRadio v-model="tab" :value="row.id" :aria-label="t(row.name)" />
            </template>
            <template #filter-header="{ column }">
              <ElPopover placement="bottom" :width="200" :trigger="['hover', 'click']">
                <template #reference>
                  <button
                    type="button"
                    class="flex items-center gap-2 text-theme c-p custom-header"
                    :class="{ 'font-bold': filters[column.property] }"
                  >
                    <span>{{ column.label }}</span>
                    <ElIcon><Search /></ElIcon>
                  </button>
                </template>
                <ElInput
                  v-model.trim="filters[column.property]"
                  size="small"
                  clearable
                  :placeholder="column.property === 'code' ? t('搜索配置标识') : t('搜索配置名称')"
                >
                  <template #prefix
                    ><ElIcon><Search /></ElIcon
                  ></template>
                </ElInput>
              </ElPopover>
            </template>
          </DataTable>
        </div>
      </ElCard>
      <ElCard
        :key="selected?.id"
        class="settings-panel art-card-xs flex flex-col h-full mt-0 min-w-0 flex-1"
        shadow="never"
      >
        <template #header>
          <div class="flex-cb gap-3">
            <b class="truncate" :title="t(selected?.name || '未选择配置')">{{
              t(selected?.name || '未选择配置')
            }}</b>
            <ActionButton
              v-if="group?.definition && canManage"
              type="primary"
              icon="ri:settings-4-line"
              :tool-tip="t('配置管理')"
              @click="manager?.manage()"
            />
          </div>
        </template>
        <ElEmpty v-if="!selected" :description="t('暂无数据')" />
        <ElForm
          v-else-if="!group"
          label-width="140px"
          :label-position="labelPosition"
          :disabled="!editable"
          @submit.prevent="save"
        >
          <ElFormItem :label="t('系统名称')" required
            ><ElInput v-model.trim="site.title" maxlength="40" show-word-limit
          /></ElFormItem>
          <ElFormItem :label="t('登录页说明')"
            ><ElInput v-model.trim="site.subtitle" maxlength="100" show-word-limit
          /></ElFormItem>
          <ElFormItem :label="t('系统图标')">
            <ImageInput v-model="site.logo" v-model:attachment-id="site.logo_id" />
          </ElFormItem>
          <ElFormItem :label="t('登录验证码')"><ElSwitch v-model="site.captcha" /></ElFormItem>
          <ElFormItem v-if="editable">
            <ElButton
              type="primary"
              :disabled="!site.title"
              :loading="saving"
              native-type="submit"
              >{{ t('保存修改') }}</ElButton
            >
          </ElFormItem>
        </ElForm>
        <template v-else>
          <ElForm
            label-width="140px"
            :label-position="labelPosition"
            :disabled="!editable && !!group.options.length"
            @submit.prevent="saveGroup(group)"
          >
            <ElEmpty v-if="!group.options.length" :description="t('暂无配置项')">
              <ElButton v-if="canManage" type="primary" @click="manager?.manage()">{{
                t('配置管理')
              }}</ElButton>
            </ElEmpty>
            <ElFormItem
              v-for="(item, i) in fields(group)"
              :key="item.key"
              :label-position="item.key === 'storage.driver' && width < 1240 ? 'top' : undefined"
              :label="t(item.label)"
              :required="required(item)"
            >
              <ElRadioGroup
                v-if="item.key === 'storage.driver'"
                v-model="item.value"
                class="radio-options disk-options"
              >
                <ElRadio v-for="(label, key) in disks" :key="key" :value="key">{{ label }}</ElRadio>
              </ElRadioGroup>
              <ElRadioGroup
                v-else-if="item.key === 'mail.driver'"
                v-model="item.value"
                class="radio-options"
              >
                <ElRadio value="default">{{ t('跟随系统') }} ({{ settings?.mailer }})</ElRadio>
                <ElRadio value="log">{{ t('仅记录日志') }}</ElRadio>
                <ElRadio value="smtp">SMTP</ElRadio>
              </ElRadioGroup>
              <ElRadioGroup
                v-else-if="item.key === 'smtp.security'"
                v-model="item.value"
                @change="changePort(group)"
              >
                <ElRadioButton value="starttls">STARTTLS</ElRadioButton>
                <ElRadioButton value="tls">TLS</ElRadioButton>
              </ElRadioGroup>
              <ElInputNumber
                v-else-if="item.key === 'smtp.port'"
                :model-value="Number(item.value)"
                :min="1"
                :max="65535"
                :precision="0"
                controls-position="right"
                @update:model-value="(value) => (item.value = String(value || ''))"
              />
              <ElSwitch v-else-if="item.type === 'boolean'" v-model="item.value" />
              <ElInput
                v-else-if="item.type === 'secret'"
                v-model="item.value"
                type="password"
                show-password
                autocomplete="new-password"
                :placeholder="item.configured ? t('已设置，留空保持原值') : t('尚未设置')"
              />
              <el-select
                v-else-if="item.type === 'select'"
                v-model="item.value"
                :options="group.definition?.fields[i].choices"
                :placeholder="t('请选择{field}', { field: t(item.label) })"
              />
              <el-radio-group
                v-else-if="item.type === 'radio'"
                v-model="item.value"
                :options="group.definition?.fields[i].choices"
              />
              <ElInput
                v-else-if="item.type === 'textarea'"
                type="textarea"
                :placeholder="t('请填写{field}', { field: t(item.label) })"
                :rows="4"
                v-model="item.value"
              />
              <ImageInput v-else-if="item.type === 'image'" v-model="item.value" />
              <FileInput v-else-if="item.type === 'file'" v-model="item.value" />
              <template v-else-if="item.type === 'editor'">
                <RichTextEditor v-if="editable" v-model="item.value" />
                <ElInput v-else type="textarea" :rows="4" :model-value="item.value" />
              </template>
              <ElInput
                v-else
                v-model.trim="item.value"
                clearable
                :placeholder="
                  item.key.endsWith('.endpoint')
                    ? 'https://'
                    : t('请填写{field}', { field: t(item.label) })
                "
              />
              <div
                v-if="group.definition?.fields[i].remark"
                class="w-full text-xs text-g-500 py-2"
                >{{ group.definition.fields[i].remark }}</div
              >
            </ElFormItem>
            <ElFormItem v-if="group.kind === 'storage' && settings">
              <div class="text-xs text-g-600 leading-5">
                <p v-if="!['default', 'local'].includes(String(group.options[0].value))">{{
                  t('请使用服务商提供的 S3 兼容接口')
                }}</p>
                {{ t('分片阈值') }} {{ fileSize(settings.direct_size) }} · {{ t('文件大小上限') }}
                {{ fileSize(settings.max_size) }}
              </div>
            </ElFormItem>
            <ElFormItem
              v-if="group.kind === 'mail' && settings && group.options[0].value === 'default'"
              :label="t('发件人')"
            >
              {{ settings.from }}
            </ElFormItem>
            <ElFormItem v-if="editable && group.options.length">
              <ElButton type="primary" native-type="submit" :loading="saving">{{
                t('保存修改')
              }}</ElButton>
            </ElFormItem>
          </ElForm>
          <ElForm
            v-if="group.kind === 'mail' && hasAuth('admin.settings.test-mail')"
            :label-position="labelPosition"
            label-width="140px"
            @submit.prevent="send"
          >
            <ElFormItem :label="t('测试邮件')">
              <div class="flex-c gap-2 w-full">
                <ElInput
                  v-model.trim="email"
                  class="max-w-75"
                  type="email"
                  required
                  clearable
                  :placeholder="t('使用已保存的配置发送')"
                />
                <ElButton
                  native-type="submit"
                  :loading="sending"
                  :disabled="!email"
                  :title="t('发送测试邮件')"
                >
                  <template #icon><SvgIcon icon="ri:mail-line" /></template>{{ t('发送') }}
                </ElButton>
              </div>
            </ElFormItem>
          </ElForm>
        </template>
      </ElCard>
    </div>
    <SettingManager
      v-if="canManage"
      ref="manager"
      :definition="group?.definition"
      @changed="refreshGroups"
    />
  </div>
</template>
<script setup lang="ts">
  import SettingManager, { type Definition } from './SettingManager.vue'
  import { ElMessage } from 'element-plus'
  import { Search } from '@element-plus/icons-vue'
  import { useResizeObserver } from '@vueuse/core'
  import { request } from '@/utils/http'
  import { applySite } from '@/config/options'
  import { useAuth } from '@/hooks/core/useAuth'
  import { fileSize } from '@/api/attachments'
  import { $t as t } from '@/locales'

  const RichTextEditor = defineAsyncComponent(
    () => import('@/components/forms/rich-text-editor/index.vue')
  )
  const manager = ref<InstanceType<typeof SettingManager>>()
  type Setting = { key: string; label: string } & (
    | {
        type: 'text' | 'textarea' | 'radio' | 'select' | 'editor' | 'image' | 'file'
        value: string
      }
    | { type: 'boolean'; value: boolean }
    | { type: 'secret'; value?: string; configured: boolean }
  )
  interface Group {
    kind: string
    name: string
    options: Setting[]
    definition?: Definition
  }
  const groups = ref<Group[]>([])
  const root = ref<HTMLElement>()
  const width = ref(0)
  // 切走缓存标签后容器宽度为零，保留原布局和筛选状态。
  useResizeObserver(root, ([entry]) => {
    if (entry.contentRect.width) width.value = entry.contentRect.width
  })
  const compact = computed(() => width.value < 960)
  const labelPosition = computed(() => (width.value < 640 ? 'top' : 'right'))
  const tab = ref('site')
  const filters = reactive<Record<string, string>>({ name: '', code: '' })
  const choices = computed(() => {
    const sections = [
      ...groups.value.filter((g) => g.kind === 'storage' || g.kind === 'mail'),
      ...groups.value.filter((g) => !g.kind || g.definition)
    ]
    return [
      { id: 'site', name: '基本设置', code: 'site', group: undefined },
      ...sections.map((group) => ({
        id: group.kind || group.name,
        name: group.name,
        code: group.kind || group.options[0]?.key.split('.')[0] || '',
        group
      }))
    ]
  })
  const filtered = computed(() =>
    compact.value
      ? choices.value
      : choices.value.filter(
          (row) =>
            t(row.name).toLowerCase().includes(filters.name.toLowerCase()) &&
            row.code.toLowerCase().includes(filters.code.toLowerCase())
        )
  )
  const groupTable = useTemplateRef('groupTable')
  const pageSize = ref(10)
  // 用表格的实际行高计算容量，跟随窗口和表格密度变化。
  useResizeObserver(
    () => groupTable.value?.$el.querySelector('.el-table__body-wrapper'),
    ([entry]) => {
      const row = entry.target.querySelector('tr')
      if (entry.contentRect.height && row?.offsetHeight)
        pageSize.value = Math.max(1, Math.floor(entry.contentRect.height / row.offsetHeight))
    }
  )
  const page = computed(() => {
    const index = filtered.value.findIndex((item) => item.id === tab.value)
    return Math.floor(Math.max(0, index) / pageSize.value) + 1
  })
  const pageRows = computed(() => {
    const start = (page.value - 1) * pageSize.value
    return filtered.value.slice(start, start + pageSize.value)
  })
  function changePage(current: number) {
    const first = filtered.value[(current - 1) * pageSize.value]
    if (first) select(first)
  }
  watch(filtered, (items) => {
    if (items.length && !items.some((item) => item.id === tab.value)) select(items[0])
  })
  const columns = computed(() => [
    { prop: 'id', label: t('选中'), width: 64, align: 'center', useSlot: true },
    {
      prop: 'name',
      label: t('配置名称'),
      formatter: (row: { name: string }) => t(row.name),
      minWidth: 110,
      useHeaderSlot: true,
      headerSlotName: 'filter-header'
    },
    {
      prop: 'code',
      label: t('配置标识'),
      minWidth: 106,
      useHeaderSlot: true,
      headerSlotName: 'filter-header'
    }
  ])
  const selected = computed(() => filtered.value.find((item) => item.id === tab.value))
  const group = computed(() => selected.value?.group)
  function select(row: { id: string }) {
    tab.value = row.id
  }
  const disks = computed(() => ({
    default: t('跟随系统') + ' (' + settings.value?.disk + ')',
    local: t('本地存储'),
    s3: 'S3',
    oss: t('阿里云 OSS'),
    cos: t('腾讯云 COS'),
    qiniu: t('七牛云'),
    upyun: t('又拍云')
  }))
  function fields(group: Group) {
    if (!group.kind || group.definition) return group.options
    const driver = group.options[0].value
    const detail = groups.value.find((g) => g.kind === driver)
    return group.options.concat(detail?.options || [])
  }
  function changePort(group: Group) {
    const list = fields(group)
    const port = list.find((f) => f.key === 'smtp.port')
    if (port && ['465', '587'].includes(String(port.value)))
      port.value = list.find((f) => f.key === 'smtp.security')?.value === 'tls' ? '465' : '587'
  }
  function required(item: Setting) {
    if (group.value?.definition) return false
    return (
      ['smtp.host', 'smtp.port', 'smtp.from'].includes(item.key) ||
      item.key.endsWith('.bucket') ||
      (item.key.endsWith('.endpoint') && item.key !== 's3.endpoint') ||
      (item.type === 'secret' && !item.configured && /\.(access_key|secret_key)$/.test(item.key))
    )
  }
  async function saveGroup(group: Group) {
    if (!editable.value || saving.value) return
    saving.value = true
    try {
      const values = Object.fromEntries(fields(group).map((option) => [option.key, option.value]))
      const data = await request<Group[]>('/settings/options', {
        method: 'PUT',
        data: { values, revision: group.definition?.revision }
      })
      for (const g of groups.value) {
        const updated = data.find((row) => row.name === g.name && row.kind === g.kind)
        if (
          updated &&
          (g === group || (!group.definition && group.kind && g.kind === group.options[0].value))
        )
          g.options = updated.options
      }
      ElMessage.success(t('保存成功'))
    } finally {
      saving.value = false
    }
  }
  interface Site {
    title: string
    subtitle: string
    logo: string
    logo_id?: number
    captcha: boolean
  }
  interface Settings {
    site: Site
    disk: string
    direct_size: number
    max_size: number
    mailer: string
    from: string
  }
  const { hasAuth } = useAuth()
  const canManage = computed(() => hasAuth('admin.settings.manage'))
  async function refreshGroups(code: string) {
    const updated = await request<Group[]>('/settings/options')
    groups.value = updated.map((item) =>
      item.kind === code
        ? item
        : groups.value.find((g) => g.kind === item.kind && g.name === item.name) || item
    )
    tab.value = code
    filters.name = filters.code = ''
  }
  const editable = computed(() => hasAuth('admin.settings.update'))
  const settings = ref<Settings>(),
    site = ref<Site>({ title: '', subtitle: '', logo: '', captcha: false })
  const email = ref(''),
    loading = ref(true),
    saving = ref(false),
    sending = ref(false)
  onMounted(load)
  async function load() {
    loading.value = true
    filters.name = filters.code = ''
    tab.value = 'site'
    try {
      const [base, options] = await Promise.all([
        request<Settings>('/settings'),
        request<Group[]>('/settings/options')
      ])
      settings.value = base
      groups.value = options
      const { title, subtitle, logo, captcha } = settings.value.site
      site.value = { title, subtitle, logo, captcha }
    } finally {
      loading.value = false
    }
  }
  async function save() {
    if (!editable.value || !site.value.title || saving.value) return
    saving.value = true
    try {
      site.value = await request<Site>('/settings', { method: 'PUT', data: site.value })
      applySite(site.value)
      ElMessage.success(t('保存成功'))
    } finally {
      saving.value = false
    }
  }
  async function send() {
    sending.value = true
    try {
      const mode = await request<string>('/settings/test-mail', {
        method: 'POST',
        data: { email: email.value }
      })
      ElMessage.success(mode === 'log' ? t('邮件已写入日志') : t('发送成功'))
    } finally {
      sending.value = false
    }
  }
</script>
<style scoped>
  .settings-layout > .el-card > :deep(.el-card__body) {
    min-height: 0;
    flex: 1;
  }
  .settings-panel > :deep(.el-card__body) {
    overflow: auto;
    scrollbar-width: none;
  }
  .left-card {
    width: clamp(310px, 29%, 412px);
    flex-shrink: 0;
    transition-property: background-color, border-color, box-shadow;
  }
  .left-card :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    padding: 10px;
    overflow: hidden;
  }
  .left-card :deep(.el-table) {
    margin-top: 0;
  }
  .left-card :deep(.el-scrollbar__bar) {
    display: none;
  }
  .left-card :deep(.el-radio__label) {
    display: none;
  }
  .settings-layout.compact {
    flex-direction: column;
  }
  .compact .left-card {
    height: auto;
    width: 100%;
  }
  .compact .left-card :deep(.el-card__body) {
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding: 12px 20px;
  }
  .compact .group-actions {
    margin-bottom: 0;
  }
  .compact .left-card .el-select {
    flex: 1;
    min-width: 164px;
  }
  .settings-panel {
    container-type: inline-size;
  }
  .settings-panel .disk-options {
    flex-wrap: nowrap;
    width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
    column-gap: clamp(8px, 1.5cqw, 20px);
  }
  .disk-options :deep(.el-radio__label) {
    padding-left: 6px;
  }
  @container (width < 730px) {
    .settings-panel .disk-options {
      column-gap: 8px;
    }
    .disk-options :deep(.el-radio__label) {
      font-size: 13px;
    }
  }
  @container (width < 600px) {
    .settings-panel .disk-options {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      width: 100%;
    }
    .disk-options :deep(.el-radio:first-child) {
      grid-column: 1 / -1;
    }
  }
</style>
