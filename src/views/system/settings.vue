<template>
  <div ref="root" class="art-full-height" :aria-busy="loading" :inert="loading">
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
            :data="settings ? pageRows : []"
            :loading="loading"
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
        <ElSkeleton v-if="loading && !settings" animated>
          <template #template>
            <div
              v-for="i in 4"
              :key="i"
              class="flex gap-3 mb-5"
              :class="labelPosition === 'top' ? 'flex-col' : 'items-center'"
            >
              <ElSkeletonItem
                class="!w-20 shrink-0"
                :class="{ 'ml-12': labelPosition === 'right' }"
              />
              <ElSkeletonItem :class="i === 4 ? 'max-w-12 !h-5 !rounded-full' : '!h-9'" />
            </div>
          </template>
        </ElSkeleton>
        <ElEmpty v-else-if="!settings" :description="t('加载失败')" />
        <ElEmpty v-else-if="!selected" :description="t('暂无数据')" />
        <ElForm
          v-else-if="!group"
          label-width="140px"
          :label-position="labelPosition"
          :disabled="!editable"
          @submit.prevent="save"
        >
          <ElFormItem :label="t('系统名称')" required
            ><ElInput v-model.trim="settings.site.title" maxlength="40" show-word-limit
          /></ElFormItem>
          <ElFormItem :label="t('登录页说明')"
            ><ElInput v-model.trim="settings.site.subtitle" maxlength="100" show-word-limit
          /></ElFormItem>
          <ElFormItem :label="t('系统图标')">
            <ImageInput
              v-model="settings.site.logo"
              v-model:attachment-id="settings.site.logo_id"
              personal
            />
          </ElFormItem>
          <ElFormItem :label="t('登录验证码')"
            ><ElSwitch v-model="settings.site.captcha"
          /></ElFormItem>
          <ElDivider content-position="left">{{ t('页脚设置') }}</ElDivider>
          <div class="footer-fields grid gap-x-4">
            <ElFormItem :label="t('版权归属')">
              <ElInput
                v-model.trim="settings.site.copyright"
                maxlength="80"
                placeholder="TealIsle"
              />
            </ElFormItem>
            <ElFormItem :label="t('隐藏源码和文档')">
              <ElSwitch v-model="settings.site.hide_project_links" />
            </ElFormItem>
            <ElFormItem :label="t('ICP备案号')">
              <ElInput v-model.trim="settings.site.icp" maxlength="64" />
            </ElFormItem>
            <ElFormItem :label="t('公安备案号')">
              <ElInput v-model.trim="settings.site.police" maxlength="64" />
            </ElFormItem>
            <ElFormItem :label="t('项目源码地址')">
              <ElInput
                v-model.trim="settings.site.source_url"
                inputmode="url"
                maxlength="512"
                placeholder="https://github.com/dawnim/laravel-simple"
              />
            </ElFormItem>
            <ElFormItem :label="t('使用文档地址')">
              <ElInput
                v-model.trim="settings.site.docs_url"
                inputmode="url"
                maxlength="512"
                placeholder="https://docs.tealisle.com/"
              />
            </ElFormItem>
          </div>
          <ElFormItem v-if="editable">
            <ElButton
              type="primary"
              :disabled="!settings.site.title || pending"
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
            :disabled="
              (!editable && !!group.options.length) ||
              (group.kind === 'telegram' && (saving || !!telegramTest))
            "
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
              <template v-else-if="item.type === 'secret'">
                <div class="flex-c flex-wrap gap-2 w-full">
                  <ElInput
                    v-model="item.value"
                    class="min-w-0 flex-[1_1_180px]"
                    type="password"
                    show-password
                    autocomplete="new-password"
                    :placeholder="item.configured ? t('已设置，留空保持原值') : t('尚未设置')"
                  />
                  <ElButton
                    v-if="editable && item.key === 'telegram.token'"
                    :loading="!!fetching"
                    :disabled="(!item.value?.trim() && !item.configured) || undefined"
                    type="primary"
                    plain
                    @click="discover(item.value?.trim())"
                  >
                    <template #icon><SvgIcon icon="ri:refresh-line" /></template>
                    {{ t('获取群组') }}
                  </ElButton>
                </div>
                <div
                  v-if="editable && item.key === 'telegram.token'"
                  class="w-full text-xs text-g-500 pt-2 leading-5 break-words"
                >
                  <p>{{ t('群组留空或未勾选推送内容时，不发送通知。') }}</p>
                  <p v-if="!discovery">{{ t('请使用专用机器人，避免多个程序同时轮询。') }}</p>
                  <p v-else-if="discovery.webhook">{{
                    t('机器人已设置 Webhook，无法获取群组。请手动填写群 ID。')
                  }}</p>
                  <template v-else>
                    <p v-if="discovery.limited">{{ t('待处理消息较多，群组列表可能不完整。') }}</p>
                    <p>{{
                      t('找不到群组？在群里发送 {command} 后重新获取。', {
                        command: '/start@' + discovery.username
                      })
                    }}</p>
                  </template>
                </div>
              </template>
              <TelegramChats
                v-else-if="item.type === 'telegram_group'"
                v-model="item.value"
                :choices="chats.names"
                :multiple="item.multiple"
              />
              <ElCheckboxGroup
                v-else-if="item.type === 'telegram_events'"
                :model-value="item.value.split(',').filter(Boolean)"
                class="telegram-events"
                @update:model-value="(values) => (item.value = values.join(','))"
              >
                <ElCheckbox
                  v-for="option in item.choices"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ t(option.label) }}
                </ElCheckbox>
              </ElCheckboxGroup>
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
              <ElButton
                type="primary"
                native-type="submit"
                :loading="saving"
                :disabled="pending || !!telegramTest"
              >
                {{ t('保存修改') }}
              </ElButton>
            </ElFormItem>
          </ElForm>
          <ElForm
            v-if="group.kind === 'storage' && hasAuth('admin.settings.test-storage')"
            :label-position="labelPosition"
            label-width="140px"
            @submit.prevent="testStorage(group)"
          >
            <ElFormItem :label="t('测试存储')">
              <ElButton native-type="submit" :loading="testing" :disabled="saving">
                <template #icon><SvgIcon icon="ri:cloud-line" /></template>{{ t('读写测试') }}
              </ElButton>
              <span class="text-xs text-g-600 ml-3">{{ t('写入、读取并删除临时文件') }}</span>
            </ElFormItem>
          </ElForm>
          <ElForm
            v-if="group.kind === 'telegram' && hasAuth('admin.settings.test-telegram')"
            :label-position="labelPosition"
            label-width="140px"
            @submit.prevent="testTelegram"
          >
            <ElFormItem :label="t('测试消息')">
              <div class="flex-c flex-wrap gap-2 w-full">
                <ElSelect
                  v-if="!telegramHint && chats.selected.length > 1"
                  v-model="testChat"
                  class="max-w-75"
                  :disabled="!!telegramTest"
                  :placeholder="t('请选择测试群')"
                >
                  <ElOption
                    v-for="chat in chats.selected"
                    :key="chat.id"
                    :value="chat.id"
                    :label="chat.title ? `${chat.title} (${chat.id})` : chat.id"
                  />
                </ElSelect>
                <ElButton
                  native-type="submit"
                  :loading="!!telegramTest"
                  :disabled="!!telegramHint || !testChat || saving"
                >
                  <template #icon><SvgIcon icon="ri:send-plane-fill" /></template>
                  {{ queued ? t('已排队，等待发送') : t('发送测试消息') }}
                </ElButton>
                <span v-if="telegramHint" class="text-xs text-g-600">{{ t(telegramHint) }}</span>
              </div>
            </ElFormItem>
          </ElForm>
          <ElForm
            v-if="group.kind === 'mail' && hasAuth('admin.settings.test-mail')"
            :label-position="labelPosition"
            label-width="140px"
            @submit.prevent="send(group)"
          >
            <ElFormItem :label="t('测试邮件')">
              <div class="flex-c gap-2 w-full">
                <ElInput
                  v-model.trim="email"
                  class="max-w-75"
                  type="email"
                  required
                  clearable
                  :placeholder="t('请输入收件邮箱')"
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
  import TelegramChats from './TelegramChats.vue'
  import { telegramRecipients, type TelegramChat } from './telegram'
  import SettingManager, { type Definition } from './SettingManager.vue'
  import { ElMessage } from 'element-plus'
  import { Search } from '@element-plus/icons-vue'
  import { promiseTimeout, useResizeObserver } from '@vueuse/core'
  import { request } from '@/utils/http'
  import { applySite } from '@/config/options'
  import { useAuth } from '@/hooks/core/useAuth'
  import { providePendingAttachments } from '@/composables/useAttachmentInput'
  import { fileSize } from '@/api/attachments'
  import { $t as t } from '@/locales'

  const RichTextEditor = defineAsyncComponent(
    () => import('@/components/forms/rich-text-editor/index.vue')
  )
  const manager = ref<InstanceType<typeof SettingManager>>()
  const pending = providePendingAttachments()
  type Setting = { key: string; label: string } & (
    | {
        type: 'text' | 'textarea' | 'radio' | 'select' | 'editor' | 'image' | 'file'
        value: string
      }
    | { type: 'telegram_group'; value: string; multiple: boolean; choices: TelegramChat[] }
    | { type: 'telegram_events'; value: string; choices: { value: string; label: string }[] }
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
      ...groups.value.filter((g) => ['storage', 'mail', 'telegram'].includes(g.kind)),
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
    if (group.kind !== 'storage' && group.kind !== 'mail') return group.options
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
    if (item.key === 'telegram.token' && item.type === 'secret')
      return (
        !item.configured && !!group.value?.options.find((f) => f.key === 'telegram.enabled')?.value
      )
    return (
      ['smtp.host', 'smtp.port', 'smtp.from'].includes(item.key) ||
      item.key.endsWith('.bucket') ||
      (item.key.endsWith('.endpoint') && item.key !== 's3.endpoint') ||
      (item.type === 'secret' && !item.configured && /\.(access_key|secret_key)$/.test(item.key))
    )
  }
  function formValues(group: Group) {
    if (editable.value)
      return Object.fromEntries(fields(group).map((option) => [option.key, option.value]))
  }
  async function saveGroup(group: Group) {
    if (!editable.value || saving.value || pending.value) return
    saving.value = true
    try {
      const data = await request<Group[]>('/settings/options', {
        method: 'PUT',
        data: {
          values: formValues(group),
          revision: group.definition?.revision,
          telegram_chats:
            group.kind === 'telegram'
              ? chats.value.selected.filter((chat) => chat.title)
              : undefined
        }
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
    copyright: string
    icp: string
    police: string
    source_url: string
    docs_url: string
    hide_project_links: boolean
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
  const settings = ref<Settings>()
  const email = ref(''),
    loading = ref(true),
    saving = ref(false),
    sending = ref(false)
  onMounted(load)
  async function load() {
    loading.value = true
    try {
      const [base, options] = await Promise.all([
        request<Settings>('/settings'),
        request<Group[]>('/settings/options')
      ])
      settings.value = base
      groups.value = options
    } finally {
      loading.value = false
    }
  }
  async function save() {
    if (!editable.value || !settings.value?.site.title || saving.value || pending.value) return
    const { site } = settings.value
    if (
      [site.source_url, site.docs_url].some(
        (url) => url && (!/^https:\/\//i.test(url) || !URL.canParse(url))
      )
    )
      return ElMessage.warning(t('请输入有效的 HTTPS 地址'))
    saving.value = true
    try {
      settings.value.site = await request<Site>('/settings', { method: 'PUT', data: site })
      applySite(settings.value.site)
      ElMessage.success(t('保存成功'))
    } finally {
      saving.value = false
    }
  }
  const testing = ref(false)
  async function testStorage(group: Group) {
    testing.value = true
    try {
      const result = await request<{ duration: number }>('/settings/test-storage', {
        method: 'POST',
        data: { values: formValues(group) }
      })
      ElMessage.success(t('读写和删除成功，用时 {ms} ms', { ms: result.duration }))
    } finally {
      testing.value = false
    }
  }
  async function send(group: Group) {
    sending.value = true
    try {
      const mode = await request<string>('/settings/test-mail', {
        method: 'POST',
        data: { email: email.value, values: formValues(group) }
      })
      ElMessage.success(mode === 'log' ? t('邮件已写入日志') : t('发送成功'))
    } finally {
      sending.value = false
    }
  }

  const telegramOptions = computed(() => groups.value.find((g) => g.kind === 'telegram')?.options)
  interface Discovery {
    username: string
    chats: TelegramChat[]
    webhook: boolean
    limited: boolean
  }
  const discovery = shallowRef<Discovery>()
  const fetching = shallowRef<AbortController>()
  const chats = computed(() => {
    const groups = telegramOptions.value?.filter((f) => f.type === 'telegram_group') ?? []
    return telegramRecipients(groups, discovery.value?.chats ?? [])
  })
  watch(
    () => telegramOptions.value?.find((f) => f.key === 'telegram.token')?.value,
    () => {
      fetching.value?.abort()
      discovery.value = undefined
    }
  )

  async function discover(token = '') {
    fetching.value = new AbortController()
    const { signal } = fetching.value
    try {
      const data = await request<Discovery>('/settings/telegram-chats', {
        method: 'POST',
        data: { token },
        signal
      })
      if (signal.aborted) return
      discovery.value = data
      if (data.chats.length)
        ElMessage.success(t('已获取 {count} 个群组', { count: data.chats.length }))
    } catch (error) {
      if (!signal.aborted) throw error
    } finally {
      fetching.value = undefined
    }
  }

  const savedBot = shallowRef<Record<string, unknown>>({})
  const testChat = ref('')
  watch(telegramOptions, (options = []) => {
    savedBot.value = Object.fromEntries(options.map((f) => [f.key, f.value ?? '']))
    testChat.value = chats.value.selected.length === 1 ? chats.value.selected[0].id : ''
  })
  const telegramHint = computed(() => {
    if (telegramOptions.value?.some((f) => (f.value ?? '') !== savedBot.value[f.key]))
      return '请先保存修改'
    if (!savedBot.value['telegram.enabled']) return '请先启用机器人'
    if (!chats.value.selected.length) return '请先选择接收群'
    return ''
  })
  const telegramTest = shallowRef<AbortController>()
  const queued = ref(false)
  function cancelTelegramRequests() {
    fetching.value?.abort()
    telegramTest.value?.abort()
  }
  watch(tab, cancelTelegramRequests)
  onDeactivated(cancelTelegramRequests)
  onScopeDispose(cancelTelegramRequests)

  async function testTelegram() {
    if (telegramTest.value || telegramHint.value || !testChat.value || saving.value) return
    telegramTest.value = new AbortController()
    const { signal } = telegramTest.value
    const url = '/settings/test-telegram'
    try {
      const { id } = await request<{ id: number }>(url, {
        method: 'POST',
        data: { chat_id: testChat.value },
        signal
      })
      queued.value = true
      const deadline = Date.now() + 12000
      do {
        await promiseTimeout(1000)
        if (signal.aborted) return
        const result = await request<{ status: 'pending' | 'sent' | 'failed' }>(`${url}/${id}`, {
          signal
        })
        if (result.status === 'sent') return ElMessage.success(t('测试消息已发送'))
        if (result.status === 'failed')
          return ElMessage.error(t('发送失败，请检查机器人 Token、群 ID 和发言权限。'))
      } while (Date.now() < deadline)
      ElMessage.info(t('测试消息仍在排队，请查看队列监控。'))
    } catch (error) {
      if (!signal.aborted) throw error
    } finally {
      queued.value = false
      telegramTest.value = undefined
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
  @container (width >= 900px) {
    .footer-fields {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .telegram-events {
    display: flex;
    flex-wrap: wrap;
    column-gap: 20px;
  }
  .telegram-events .el-checkbox {
    margin-right: 0;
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
