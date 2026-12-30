<template>
  <div class="art-full-height">
    <SearchBar v-model="filters" single-row @search="query" @reset="reset">
      <ElFormItem :label="t('告警')" prop="keyword">
        <ElInput
          v-model.trim="filters.keyword"
          :placeholder="t('规则或对象')"
          clearable
          @clear="query"
        />
      </ElFormItem>
      <ElFormItem :label="t('风险等级')" prop="level">
        <ElSelect v-model="filters.level" :placeholder="t('全部等级')" clearable @change="query">
          <ElOption value="high" :label="t('高风险')" />
          <ElOption value="warning" :label="t('提醒')" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem :label="t('状态')" prop="status">
        <ElSelect v-model="filters.status" :placeholder="t('全部状态')" clearable @change="query">
          <ElOption
            v-for="(label, value) in states"
            :key="value"
            :value="Number(value)"
            :label="t(label)"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem class="range-filter"
        ><DateRangePicker v-model="range" @change="query"
      /></ElFormItem>
    </SearchBar>
    <ElCard shadow="never" class="art-table-card">
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
        <template #left>
          <ElButton
            v-if="hasAuth('admin.alerts.rules')"
            v-ripple
            type="primary"
            plain
            @click="openRules"
          >
            <template #icon><SvgIcon icon="ri:shield-check-line" /></template>{{ t('审计规则') }}
          </ElButton>
        </template>
      </TableHeader>
      <DataTable
        row-key="id"
        :loading="loading"
        :data="rows"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="resize"
        @pagination:current-change="load"
      >
        <template #level="{ row }">
          <ElTag :type="row.level === 'high' ? 'danger' : 'warning'">{{
            t(row.level === 'high' ? '高风险' : '提醒')
          }}</ElTag>
        </template>
        <template #status="{ row }">
          <ElTag :type="row.status === 1 ? 'warning' : row.status === 2 ? 'success' : 'info'">{{
            t(states[row.status])
          }}</ElTag>
        </template>
        <template #detail="{ row }">
          <ActionButton type="success" :tool-tip="t('查看详情')" @click="show(row)" />
        </template>
      </DataTable>
    </ElCard>

    <ElDrawer
      v-model="detailVisible"
      :title="t('告警详情')"
      size="min(900px,100%)"
      header-class="!mb-0"
      destroy-on-close
    >
      <template v-if="detail">
        <div class="flex items-center gap-3 mb-3">
          <strong>{{ t(detail.alert.summary) }}</strong>
          <ElTag>{{ t(states[detail.alert.status]) }}</ElTag>
        </div>
        <div class="text-g-600 text-sm break-all"
          >{{ detail.alert.subject }} · {{ dateLabel(detail.alert.created_at) }} · {{ t('命中数') }}
          {{ detail.alert.hits }}</div
        >
        <h3 class="mt-6 mb-3">{{ t('关联记录') }}</h3>
        <ElTable :data="detail.records" max-height="340">
          <ElTableColumn prop="id" label="#" width="70" />
          <ElTableColumn prop="username" :label="t('账号')" min-width="96" show-overflow-tooltip />
          <ElTableColumn prop="ip" label="IP" min-width="142" show-overflow-tooltip />
          <ElTableColumn prop="ip_location" :label="t('地区')" min-width="200">
            <template #default="{ row }"><IpLocation :value="row.ip_location" /></template>
          </ElTableColumn>
          <ElTableColumn prop="action" :label="t('操作')" min-width="160" show-overflow-tooltip />
          <ElTableColumn :label="t('时间')" width="180"
            ><template #default="{ row }">{{ dateLabel(row.created_at) }}</template></ElTableColumn
          >
        </ElTable>
        <p class="mt-2 text-xs text-g-500">{{ t('最多展示 20 条记录，已清理的日志不再显示。') }}</p>
        <template v-if="detail.actions.length">
          <h3 class="mt-6 mb-3">{{ t('处理记录') }}</h3>
          <ElTimeline>
            <ElTimelineItem
              v-for="action in detail.actions"
              :key="action.id"
              :timestamp="dateLabel(action.created_at)"
            >
              <strong>{{ action.username }}</strong> ·
              {{ t(action.status === 1 ? '重新打开' : states[action.status]) }}
              <p v-if="action.remark" class="mt-1 break-all">{{ action.remark }}</p>
            </ElTimelineItem>
          </ElTimeline>
        </template>
        <ElInput
          v-if="hasAuth('admin.alerts.resolve')"
          v-model.trim="remark"
          type="textarea"
          :rows="3"
          maxlength="512"
          class="mt-5"
          :placeholder="t('处理说明（选填）')"
        />
      </template>
      <template v-if="hasAuth('admin.alerts.resolve')" #footer>
        <ElButton v-if="detail?.alert.status === 1" :disabled="saving" @click="resolve(3)">{{
          t('忽略')
        }}</ElButton>
        <ElButton
          type="primary"
          :loading="saving"
          @click="resolve(detail?.alert.status === 1 ? 2 : 1)"
        >
          {{ t(detail?.alert.status === 1 ? '标记已处理' : '重新打开') }}
        </ElButton>
      </template>
    </ElDrawer>

    <ElDialog
      v-model="rulesVisible"
      width="min(760px,94vw)"
      :title="t('审计规则')"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
    >
      <ElTabs v-if="config" v-model="tab">
        <ElTabPane name="rules" :label="t('触发条件')">
          <p class="mb-3 text-sm text-g-600">{{
            t('每分钟检查一次，同一对象每五分钟合并提醒。导出按行数统计，其他规则按次数统计。')
          }}</p>
          <ElTable :data="config.rules" max-height="54vh">
            <ElTableColumn :label="t('规则')" :min-width="compact ? 106 : 170"
              ><template #default="{ row }">{{ t(row.title) }}</template></ElTableColumn
            >
            <ElTableColumn v-if="!compact" :label="t('风险等级')" width="112"
              ><template #default="{ row }"
                ><ElTag :type="row.level === 'high' ? 'danger' : 'warning'">{{
                  t(row.level === 'high' ? '高风险' : '提醒')
                }}</ElTag></template
              ></ElTableColumn
            >
            <ElTableColumn :label="t('阈值')" :width="compact ? 108 : 156">
              <template #default="{ row }"
                ><ElInputNumber
                  v-model="row.threshold"
                  :min="1"
                  :max="10000000"
                  :precision="0"
                  :disabled="!row.enabled"
                  controls-position="right"
                  :controls="!compact"
                  class="!w-full !max-w-30"
              /></template>
            </ElTableColumn>
            <ElTableColumn :label="t('启用')" :width="compact ? 82 : 100"
              ><template #default="{ row }"
                ><StatusSwitch
                  :model-value="row.enabled ? 1 : 2"
                  :label="t(row.title)"
                  @update:model-value="row.enabled = $event === 1" /></template
            ></ElTableColumn>
          </ElTable>
        </ElTabPane>
        <ElTabPane name="channels" :label="t('通知渠道')">
          <p class="mb-4 text-sm text-g-600">{{
            t('默认向超级管理员发送站内通知。以下渠道可选，清空后停用。')
          }}</p>
          <ElForm label-position="top">
            <ElFormItem :label="t('收件邮箱')"
              ><ElInput
                v-model.trim="config.email"
                type="email"
                clearable
                placeholder="admin@example.com"
            /></ElFormItem>
            <ElFormItem
              v-for="key in bots"
              :key="key"
              :label="t(key === 'wecom' ? '企业微信机器人' : '飞书机器人')"
            >
              <ElInput
                v-model.trim="config[key]"
                type="password"
                clearable
                autocomplete="new-password"
                placeholder="Webhook URL"
                @focus="selectSecret"
              />
            </ElFormItem>
          </ElForm>
        </ElTabPane>
        <ElTabPane name="preview" :label="t('历史试算')">
          <p class="mb-3 text-sm text-g-600">{{
            t('用当前规则分析历史日志，不保存告警，也不发送通知。')
          }}</p>
          <ElSpace wrap class="mb-3">
            <ElRadioGroup v-model="hours" @change="preview = undefined">
              <ElRadio :value="1">{{ t('近一小时') }}</ElRadio>
              <ElRadio :value="24">{{ t('近一天') }}</ElRadio>
              <ElRadio :value="168">{{ t('近七天') }}</ElRadio>
            </ElRadioGroup>
            <ElButton type="primary" plain :loading="testing" @click="evaluate">{{
              t('开始试算')
            }}</ElButton>
          </ElSpace>
          <template v-if="preview">
            <p class="mb-2">{{
              t('预计触发 {count} 条告警，最多显示 100 条。', { count: preview.total })
            }}</p>
            <ElTable :data="preview.items" max-height="42vh">
              <ElTableColumn :label="t('规则')" min-width="160"
                ><template #default="{ row }">{{ t(row.summary) }}</template></ElTableColumn
              >
              <ElTableColumn
                prop="subject"
                :label="t('对象')"
                min-width="140"
                show-overflow-tooltip
              />
              <ElTableColumn prop="hits" :label="t('命中数')" width="90" />
              <ElTableColumn :label="t('触发时间')" width="182"
                ><template #default="{ row }">{{
                  dateLabel(row.created_at)
                }}</template></ElTableColumn
              >
            </ElTable>
          </template>
        </ElTabPane>
      </ElTabs>
      <template #footer>
        <ElButton @click="rulesVisible = false">{{ t('取消') }}</ElButton>
        <ElButton type="primary" :loading="saving" @click="saveRules">{{ t('保存修改') }}</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { useList } from '@/composables/useList'
  import type { PageData } from '@/types/common/response'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { dayRange } from '@/utils/dateRange'
  import { $t as t } from '@/locales'

  interface Alert {
    id: number
    summary: string
    subject: string
    level: string
    hits: number
    status: number
    created_at: number
  }
  interface Detail {
    alert: Alert
    records: {
      id: number
      username: string
      ip: string
      ip_location?: string
      action: string
      created_at: number
    }[]
    actions: { id: number; username: string; remark: string; status: number; created_at: number }[]
  }
  interface Config {
    rules: { key: string; title: string; level: string; threshold: number; enabled: boolean }[]
    email: string
    wecom: string
    feishu: string
  }
  const { hasAuth } = useAuth()
  const compact = useMediaQuery('(max-width: 640px)')
  const { rows, loading, load, search, resize, pagination } = useList((params, signal) =>
    request<PageData<Alert>>('/alerts', { params, signal })
  )
  const states: Record<number, string> = { 1: '待处理', 2: '已处理', 3: '已忽略' }
  const filters = ref<{ keyword?: string; level?: string; status?: number }>({})
  const range = ref<[Date, Date] | null>()
  function query() {
    search({ ...filters.value, ...dayRange(range.value) })
  }
  function reset() {
    filters.value = {}
    range.value = undefined
    query()
  }
  const { columns, columnChecks } = useTableColumns<Alert>(() => [
    { prop: 'id', label: t('编号'), width: 85 },
    { prop: 'summary', label: t('规则'), minWidth: 170, formatter: (row) => t(row.summary) },
    { prop: 'level', label: t('风险等级'), width: 116, useSlot: true },
    { prop: 'subject', label: t('对象'), minWidth: 146, showOverflowTooltip: true },
    { prop: 'hits', label: t('命中数'), width: 100 },
    {
      prop: 'created_at',
      label: t('触发时间'),
      width: 184,
      formatter: (row) => dateLabel(row.created_at)
    },
    { prop: 'status', label: t('状态'), width: 106, useSlot: true },
    { prop: 'detail', label: t('操作'), fixed: 'right', width: 78, useSlot: true }
  ])

  const detailVisible = ref(false),
    rulesVisible = ref(false),
    saving = ref(false),
    testing = ref(false)
  const detail = shallowRef<Detail>()
  const remark = ref('')
  async function show(row: Alert) {
    detail.value = await request<Detail>(`/alerts/${row.id}`)
    remark.value = ''
    detailVisible.value = true
  }
  async function resolve(status: number) {
    if (!detail.value) return
    saving.value = true
    try {
      await request(`/alerts/${detail.value.alert.id}/actions`, {
        method: 'POST',
        data: { status, remark: remark.value }
      })
      detailVisible.value = false
      ElMessage.success(t('保存成功'))
      await load()
    } finally {
      saving.value = false
    }
  }
  const bots = ['wecom', 'feishu'] as const
  const tab = ref('rules'),
    hours = ref(24)
  const config = ref<Config>()
  const preview = shallowRef<{ total: number; items: Alert[] }>()
  async function openRules() {
    config.value = await request<Config>('/alerts/rules')
    tab.value = 'rules'
    rulesVisible.value = true
  }
  watch(
    () => config.value?.rules,
    () => {
      preview.value = undefined
    },
    { deep: true }
  )
  function selectSecret(event: FocusEvent) {
    const input = event.target as HTMLInputElement
    input.select()
  }
  async function evaluate() {
    testing.value = true
    try {
      const until = Math.floor(Date.now() / 1000) + 1
      preview.value = await request('/alerts/preview', {
        method: 'POST',
        data: { from: until - hours.value * 3600, until, rules: config.value?.rules }
      })
    } finally {
      testing.value = false
    }
  }
  async function saveRules() {
    saving.value = true
    try {
      await request('/alerts/rules', { method: 'PUT', data: config.value })
      rulesVisible.value = false
      ElMessage.success(t('保存成功'))
    } finally {
      saving.value = false
    }
  }
</script>

<style scoped>
  @container (width < 900px) {
    .single-row :deep(.el-form-item:has(.el-select) .el-form-item__label) {
      position: absolute;
      clip-path: inset(50%);
    }
  }
</style>
