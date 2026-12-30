<template>
  <div :class="personal ? 'personal-logs' : 'art-full-height'">
    <!-- 搜索面板 -->
    <TableSearch
      :operation="operation"
      :mail="mail"
      :personal="personal"
      :status-label="statusLabel"
      @search="search"
    />

    <ElCard class="art-table-card" shadow="never">
      <!-- 表格头部 -->
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
        <template #left>
          <ElSpace v-if="canDelete" wrap>
            <ElButton v-ripple :disabled="!selected.length" @click="remove()">
              <template #icon><SvgIcon icon="ri:delete-bin-5-line" /></template>{{ t('删除') }}
            </ElButton>
            <ElButton v-ripple @click="showCleanup = true">
              <template #icon><SvgIcon icon="ri:delete-bin-5-line" /></template>
              {{ t('按日期清理') }}
            </ElButton>
          </ElSpace>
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
        @sort-change="sort"
        @selection-change="select"
      >
        <template #status="{ row }"><StatusTag :status="row.status" log /></template>
        <template #ip_location="{ value }"><IpLocation :value="value" /></template>
        <template #detail="{ row }">
          <div class="flex gap-2">
            <ActionButton type="success" :disabled="opening" @click="openDetail(row)" />
            <ActionButton v-if="canDelete" type="error" @click="remove(row.id)" />
          </div>
        </template>
      </DataTable>
    </ElCard>
    <ElDialog
      v-model="showCleanup"
      :title="t('清理日志')"
      width="min(480px,94vw)"
      align-center
      :close-on-click-modal="false"
      @closed="cutoff = undefined"
    >
      <ElDatePicker
        v-model="cutoff"
        type="date"
        :disabled-date="disabledDate"
        :placeholder="t('选择截止日期')"
        style="width: 100%"
      />
      <p class="leading-6 mt-4 text-g-700">{{
        cutoff
          ? t('将永久删除 {date} 之前的全部{title}，不含当天。此操作无法撤销。', {
              date: dateLabel(cutoff.getTime() / 1000),
              title
            })
          : t('按当前时区计算，保留所选日期及之后的记录。')
      }}</p>
      <template #footer>
        <ElButton :disabled="cleaning" @click="showCleanup = false">{{ t('取消') }}</ElButton>
        <ElButton type="danger" :disabled="!cutoff" :loading="cleaning" @click="cleanup">{{
          t('确认清理')
        }}</ElButton>
      </template>
    </ElDialog>
    <ElDialog
      :model-value="!!detail"
      :title="mail ? t('邮件详情') : operation ? t('操作详情') : t('登录详情')"
      align-center
      width="min(760px,94vw)"
      @close="detail = undefined"
    >
      <ElDescriptions v-if="detail" :column="1" border label-width="110px">
        <template v-if="mail">
          <ElDescriptionsItem :label="t('SMTP 服务器')">{{
            detail.gateway || '—'
          }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('发件邮箱')">{{ detail.sender || '—' }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('收件邮箱')">{{ detail.email }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('邮件主题')">{{ detail.subject }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('发送方式')">{{ detail.mailer }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('管理员 ID')">{{ detail.user_id }}</ElDescriptionsItem>
        </template>
        <template v-else>
          <ElDescriptionsItem :label="t('用户名')">{{ detail.username }}</ElDescriptionsItem>
          <ElDescriptionsItem label="IP">{{ detail.ip }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('地区')">
            <IpLocation :value="detail.ip_location" />
          </ElDescriptionsItem>
          <template v-if="operation">
            <ElDescriptionsItem :label="t('操作路由')">{{
              detail.route || '—'
            }}</ElDescriptionsItem>
            <ElDescriptionsItem :label="t('资源')"
              >{{ resourceLabel(detail) }} ({{ detail.resource }}) ·
              {{ detail.resource_id || '—' }}</ElDescriptionsItem
            >
            <ElDescriptionsItem :label="t('操作')"
              >{{ actionLabel(detail) }} ({{ detail.action }})</ElDescriptionsItem
            >
          </template>
          <ElDescriptionsItem :label="t('设备')">{{ detail.user_agent }}</ElDescriptionsItem>
        </template>
        <ElDescriptionsItem :label="t('时间')">{{
          dateLabel(detail.created_at)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('状态')"
          ><StatusTag log :status="detail.status"
        /></ElDescriptionsItem>
        <ElDescriptionsItem :label="t('说明')">{{ detail.message || '—' }}</ElDescriptionsItem>
      </ElDescriptions>
      <ElTable
        v-if="operation && changes.length"
        :data="changes"
        border
        class="mt-4"
        max-height="360"
      >
        <ElTableColumn prop="field" :label="t('字段')" min-width="105" />
        <ElTableColumn prop="before" :label="t('变动前')" min-width="140" />
        <ElTableColumn prop="after" :label="t('变动后')" min-width="140" />
      </ElTable>
    </ElDialog>
  </div>
</template>
<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import { useResource } from '@/composables/useResource'
  import { request } from '@/utils/http'
  import type { PageData } from '@/types/common/response'
  import { useList } from '@/composables/useList'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import TableSearch from './logs/modules/table-search.vue'
  import { dateLabel } from '@/utils/format'
  import { os, browser } from '@/utils/device'
  import { useOperationLabels } from '@/utils/operationLog'
  import { $t as t } from '@/locales'
  const { resourceLabel, actionLabel } = useOperationLabels()
  interface Log {
    id: number
    resource?: string
    resource_id?: number
    action?: string
    username?: string
    user_id?: number
    email?: string
    sender?: string
    gateway?: string
    route?: string
    subject?: string
    mailer?: string
    ip?: string
    ip_location?: string
    status: number
    message: string
    user_agent?: string
    created_at: number
    before?: Record<string, unknown>
    after?: Record<string, unknown>
  }
  const { personal } = defineProps<{ personal?: 'login' | 'operation' }>()
  // KeepAlive 按路径缓存页面，记录当前实例的资源，避免其他标签切换时改写查询目标。
  const resource = personal ? personal + '-logs' : useRoute().path.slice('/monitor/'.length)
  const api = (personal ? '/me/' : '/') + resource
  const operation = resource === 'operation-logs',
    mail = resource === 'mail-logs'
  const statusLabel = mail ? '发送状态' : operation ? '状态' : '登录状态'
  const title = computed(() => (mail ? t('邮件日志') : operation ? t('操作日志') : t('登录日志')))
  const { rows, loading, load, search, resize, pagination, sort } = useList((params, signal) =>
    request<PageData<Log>>(api, { params, signal })
  )
  const { select, selected, remove, can } = useResource(resource, () => ({}), load)
  const canDelete = computed(() => !personal && can('destroy'))
  const showCleanup = ref(false),
    cleaning = ref(false),
    cutoff = ref<Date>()
  const disabledDate = (date: Date) => date.getTime() <= 0 || date.getTime() > Date.now()
  async function cleanup() {
    if (!cutoff.value || cleaning.value) return
    cleaning.value = true
    try {
      const before = Math.floor(cutoff.value.getTime() / 1000)
      const { deleted } = await request<{ deleted: number }>(api, {
        method: 'DELETE',
        params: { before }
      })
      showCleanup.value = false
      ElMessage.success(t('已清理 {count} 条记录', { count: deleted }))
      await load(1)
    } finally {
      cleaning.value = false
    }
  }
  const detail = ref<Log>()
  const opening = ref(false)
  async function openDetail(row: Log) {
    opening.value = true
    try {
      detail.value = operation ? await request<Log>(`${api}/${row.id}`) : row
    } finally {
      opening.value = false
    }
  }
  function display(value: unknown) {
    return typeof value === 'string' ? value : (JSON.stringify(value) ?? '—')
  }
  const changes = computed(() => {
    const before = detail.value?.before || {},
      after = detail.value?.after || {}
    const fields = new Set([...Object.keys(before), ...Object.keys(after)])
    return Array.from(fields)
      .filter((key) => display(before[key]) !== display(after[key]))
      .map((field) => ({ field, before: display(before[field]), after: display(after[field]) }))
  })
  const { columns, columnChecks } = useTableColumns<Log>(() => [
    ...(canDelete.value ? [{ type: 'selection' as const, width: 48 }] : []),
    { prop: 'id', label: t('编号'), width: 100, align: 'center' },
    ...(mail
      ? [
          {
            prop: 'gateway',
            label: t('SMTP 服务器'),
            minWidth: 134,
            showOverflowTooltip: true,
            formatter: (r: Log) => r.gateway || '—'
          },
          {
            prop: 'sender',
            label: t('发件人'),
            minWidth: 180,
            showOverflowTooltip: true,
            formatter: (r: Log) => r.sender || '—'
          },
          { prop: 'email', label: t('收件人'), minWidth: 194, showOverflowTooltip: true },
          { prop: 'subject', label: t('邮件主题'), minWidth: 190, showOverflowTooltip: true },
          { prop: 'mailer', label: t('发送方式'), width: 120 }
        ]
      : [
          {
            prop: 'username',
            label: operation ? t('操作用户') : t('登录用户'),
            minWidth: 126,
            visible: !personal
          }
        ]),
    ...(operation
      ? [
          { prop: 'resource', label: t('资源'), minWidth: 118, formatter: resourceLabel },
          {
            prop: 'route',
            label: t('操作路由'),
            minWidth: 185,
            showOverflowTooltip: true,
            formatter: (row: Log) => row.route || '—'
          },
          { prop: 'resource_id', label: t('对象 ID'), width: 90 },
          { prop: 'action', label: t('操作类型'), minWidth: 110, formatter: actionLabel }
        ]
      : []),
    { prop: 'status', label: t(statusLabel), useSlot: true, width: operation ? 88 : 112 },
    ...(!mail
      ? [
          {
            prop: 'ip',
            label: t(operation ? '操作IP' : '登录IP'),
            minWidth: 142,
            showOverflowTooltip: true
          },
          {
            prop: 'ip_location',
            label: t('地区'),
            minWidth: 210,
            showOverflowTooltip: false,
            useSlot: true
          }
        ]
      : []),
    ...(!mail && !operation
      ? [
          {
            prop: 'os',
            label: t('操作系统'),
            minWidth: 120,
            formatter: (r: Log) => os(r.user_agent)
          },
          {
            prop: 'browser',
            label: t('浏览器'),
            minWidth: 120,
            formatter: (r: Log) => browser(r.user_agent)
          }
        ]
      : []),
    {
      prop: 'message',
      label: t(mail ? '发送结果' : operation ? '说明' : '登录信息'),
      minWidth: 150,
      showOverflowTooltip: true
    },
    {
      prop: 'created_at',
      label: t(mail ? '发送时间' : operation ? '操作时间' : '登录时间'),
      sortable: 'custom',
      width: 184,
      formatter: (row) => dateLabel(row.created_at)
    },
    {
      prop: 'detail',
      label: t('操作'),
      width: canDelete.value ? 115 : 80,
      useSlot: true,
      fixed: 'right'
    }
  ])
</script>
<style scoped>
  .personal-logs :deep(.el-card) {
    border: 0;
  }
  .personal-logs :deep(.el-card__body) {
    height: 520px;
    padding: 8px 0;
  }
</style>
