<template>
  <div class="art-full-height">
    <ElCard class="art-table-card" shadow="never">
      <TableHeader
        :loading="loading || refreshing"
        layout="refresh,size,fullscreen,settings"
        @refresh="refresh"
      >
        <template #left>
          <ElSpace wrap>
            <ElRadioGroup v-model="section">
              <ElRadioButton value="plans">{{ t('备份计划') }}</ElRadioButton>
              <ElRadioButton value="files">{{ t('备份记录') }}</ElRadioButton>
            </ElRadioGroup>
            <ElButton v-if="section === 'plans' && can('store')" v-ripple @click="edit()"
              ><template #icon><SvgIcon icon="ri:add-fill" /></template
              >{{ t('新增计划') }}</ElButton
            >
          </ElSpace>
        </template>
      </TableHeader>
      <DataTable
        v-if="section === 'plans'"
        key="plans"
        row-key="id"
        :loading="loading"
        :data="rows"
        :columns="plans"
      >
        <template #enabled="{ row }">
          <StatusSwitch
            v-if="can('update')"
            :model-value="row.enabled ? 1 : 2"
            :save="(status: number) => setEnabled(row.id, status)"
          />
          <StatusTag v-else :status="row.enabled ? 1 : 2" />
        </template>
        <template #operation="{ row }">
          <div class="flex gap-2">
            <ActionButton
              v-if="can('run')"
              type="primary"
              icon="ri:play-fill"
              :tool-tip="t('立即备份')"
              :disabled="!!running"
              @click="runPlan(row)"
            />
            <ActionButton v-if="can('update')" type="secondary" @click="edit(row.id)" />
            <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" />
          </div>
        </template>
      </DataTable>
      <DataTable
        v-else
        key="files"
        row-key="id"
        :loading="refreshing"
        :data="files"
        :columns="records"
      >
        <template #status="{ row }"><JobState :status="row.status" :error="row.error" /></template>
        <template #restore_status="{ row }"
          ><JobState :status="row.restore_status" :error="row.restore_error"
        /></template>
        <template #operation="{ row }">
          <div class="flex gap-2">
            <ActionButton type="success" :tool-tip="t('详情')" @click="detailID = row.id" />
            <ActionButton
              v-if="can('restore')"
              type="error"
              icon="ri:restart-line"
              :tool-tip="t('恢复')"
              :disabled="restoring || !!pendingRestore || row.status !== 'success'"
              @click="restore(row)"
            />
          </div>
        </template>
      </DataTable>
    </ElCard>
    <ElDialog
      :model-value="!!detail"
      :title="t('备份详情')"
      width="min(660px,94vw)"
      class="edit-dialog"
      align-center
      @close="detailID = undefined"
    >
      <ElDescriptions v-if="detail" :column="1" border label-width="116px" class="break-all">
        <ElDescriptionsItem :label="t('计划名称')">{{ detail.name }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('数据库')"
          >{{ detail.environment }} · {{ detail.database }} · {{ detail.dialect }}
          {{ detail.database_version }}</ElDescriptionsItem
        >
        <ElDescriptionsItem :label="t('应用版本')">{{ detail.version }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('备份范围')">{{ detail.objects || '—' }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('备份类型')">{{
          detail.weekly ? t('周备') : t('日备')
        }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('存储磁盘')"
          >{{ detail.disk }} · {{ fileSize(detail.size) }}</ElDescriptionsItem
        >
        <ElDescriptionsItem :label="t('时区')">{{ detail.timezone }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('备份时间')"
          >{{ dateLabel(detail.created_at, detail.timezone) }} →
          {{ dateLabel(detail.finished_at, detail.timezone) }}</ElDescriptionsItem
        >
        <ElDescriptionsItem label="SHA-256">{{ detail.checksum || '—' }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('备份状态')"
          ><JobState :status="detail.status" /> {{ detail.error }}</ElDescriptionsItem
        >
        <template v-if="detail.restore_status">
          <ElDescriptionsItem :label="t('恢复时间')"
            >{{ dateLabel(detail.restore_at, detail.timezone) }} →
            {{ dateLabel(detail.restore_finished_at, detail.timezone) }}</ElDescriptionsItem
          >
          <ElDescriptionsItem :label="t('恢复状态')"
            ><JobState :status="detail.restore_status" />
            {{ detail.restore_error }}</ElDescriptionsItem
          >
        </template>
      </ElDescriptions>
    </ElDialog>
    <EditDialog
      v-model="visible"
      :title="id ? t('编辑计划') : t('新增计划')"
      :reading="reading"
      :saving="saving"
      @submit="submit()"
    >
      <ElForm ref="formRef" :model="form" label-width="120px">
        <ElFormItem
          :label="t('计划名称')"
          prop="name"
          :rules="{ required: true, message: t('请输入名称') }"
          ><ElInput v-model.trim="form.name" maxlength="100"
        /></ElFormItem>
        <ElFormItem :label="t('数据库连接')" prop="connection" required
          ><ElInput v-model.trim="form.connection"
        /></ElFormItem>
        <ElFormItem :label="t('每天执行')" prop="time" required
          ><ElTimeSelect
            v-model="form.time"
            start="00:00"
            end="23:45"
            step="00:15"
            :clearable="false"
        /></ElFormItem>
        <ElFormItem :label="t('时区')" prop="timezone" required
          ><TimezoneSelect v-model="form.timezone"
        /></ElFormItem>
        <ElFormItem :label="t('保留日备')" prop="daily" required
          ><ElInputNumber
            controls-position="right"
            v-model="form.daily"
            :min="1"
            :max="365"
            :precision="0"
        /></ElFormItem>
        <ElFormItem :label="t('保留周备')" prop="weekly" required
          ><ElInputNumber
            controls-position="right"
            v-model="form.weekly"
            :min="0"
            :max="52"
            :precision="0"
        /></ElFormItem>
        <ElFormItem :label="t('存储磁盘')" prop="disk" required
          ><ElInput v-model.trim="form.disk"
        /></ElFormItem>
        <ElFormItem :label="t('状态')"
          ><StatusSwitch
            :model-value="form.enabled ? 1 : 2"
            @update:model-value="form.enabled = $event === 1"
        /></ElFormItem>
      </ElForm>
    </EditDialog>
  </div>
</template>
<script setup lang="ts">
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useIntervalFn } from '@vueuse/core'
  import { useSchedule } from '@/composables/useSchedule'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { dateLabel } from '@/utils/format'
  import { request } from '@/utils/http'
  import { fileSize } from '@/api/attachments'
  import { $t as t } from '@/locales'

  interface Backup {
    id: string
    name: string
    dialect: string
    database_version: string
    version: string
    objects: string
    weekly: boolean
    disk: string
    size: number
    finished_at: number
    restore_at: number
    restore_finished_at: number
    checksum: string
    error: string
    restore_error: string
    database: string
    environment: string
    timezone: string
    created_at: number
    status: string
    restore_status: string
  }
  const defaults = () => ({
    name: '',
    connection: 'default',
    timezone: 'Asia/Shanghai',
    time: '02:00',
    daily: 7,
    weekly: 4,
    disk: 'local',
    enabled: false
  })
  const {
    can,
    rows,
    load,
    loading,
    edit,
    form,
    formRef,
    id,
    visible,
    reading,
    saving,
    submit,
    remove,
    setEnabled,
    run,
    running
  } = useSchedule('backups/plans', defaults)
  const section = ref<'plans' | 'files'>('plans')
  const files = shallowRef<Backup[]>([]),
    refreshing = ref(false),
    restoring = ref(false)
  const detailID = ref<string>()
  const detail = computed(() => files.value.find((row) => row.id === detailID.value))
  const active = (status: string) => status === 'queued' || status === 'running'
  const pendingRestore = computed(() => files.value.find((item) => active(item.restore_status)))
  async function refresh() {
    if (section.value === 'plans') return load()
    const pending = pendingRestore.value
    refreshing.value = true
    try {
      const page = await request<{ items: Backup[] }>('/backups', {
        validateStatus: (status) => status === 200 || (!!pending && status === 503)
      })
      if (!page) return
      files.value = page.items
      const result = pending && files.value.find((item) => item.id === pending.id)
      if (result?.restore_status === 'success') ElMessage.success(t('数据库已恢复'))
      if (result?.restore_status === 'failed') ElMessage.error(t('恢复失败，请查看备份详情'))
    } finally {
      refreshing.value = false
    }
  }
  watch(section, refresh)
  const { pause, resume } = useIntervalFn(() => {
    if (
      section.value === 'files' &&
      !document.hidden &&
      !refreshing.value &&
      files.value.some((item) => active(item.status) || active(item.restore_status))
    )
      return refresh()
  }, 5000)
  onActivated(() => {
    resume()
    if (section.value === 'files') refresh()
  })
  onDeactivated(pause)
  async function runPlan(row: { id: number; name: string }) {
    if (await run(row)) section.value = 'files'
  }
  async function restore(row: Backup) {
    const details = [
      row.environment,
      row.database,
      dateLabel(row.created_at, row.timezone),
      row.timezone
    ].join(' · ')
    const ok = await ElMessageBox.confirm(
      h('div', [
        h('strong', { style: 'overflow-wrap:anywhere' }, details),
        h(
          'p',
          { style: 'margin-top:12px' },
          t('恢复会覆盖现有数据，备份之后的写入将丢失。旧备份会自动升级表结构。外部文件和 Redis 不会恢复，完成后可能需要重新登录。')
        )
      ]),
      t('确认恢复数据库'),
      {
        type: 'warning',
        confirmButtonText: t('确认恢复'),
        confirmButtonClass: 'el-button--danger',
        cancelButtonText: t('取消')
      }
    ).catch(() => false)
    if (!ok) return
    restoring.value = true
    try {
      const result = await request<Backup>('/backups/' + encodeURIComponent(row.id) + '/restore', {
        method: 'POST',
        timeout: 120000,
        data: { confirm: true }
      })
      files.value = files.value.map((item) => (item.id === result.id ? result : item))
      ElMessage.success(t(result.restore_status === 'success' ? '数据库已恢复' : '已提交恢复'))
    } finally {
      restoring.value = false
    }
  }
  const { columns: plans } = useTableColumns(() => [
    { prop: 'name', label: t('计划名称'), minWidth: 170, showOverflowTooltip: true },
    { prop: 'connection', label: t('数据库连接'), width: 126, showOverflowTooltip: true },
    { prop: 'time', label: t('每天执行'), width: 102 },
    { prop: 'timezone', label: t('时区'), minWidth: 150, showOverflowTooltip: true },
    { prop: 'daily', label: t('保留日备'), width: 98 },
    { prop: 'weekly', label: t('保留周备'), width: 98 },
    { prop: 'disk', label: t('存储磁盘'), width: 108, showOverflowTooltip: true },
    {
      prop: 'next_at',
      label: t('下次执行'),
      width: 178,
      formatter: (row) => dateLabel(row.next_at, row.timezone)
    },
    { prop: 'enabled', label: t('状态'), width: 88, useSlot: true },
    {
      prop: 'operation',
      label: t('操作'),
      width: 140,
      fixed: 'right',
      useSlot: true,
      visible: can('run') || can('update') || can('destroy')
    }
  ])
  const { columns: records } = useTableColumns(() => [
    { prop: 'name', label: t('计划名称'), minWidth: 170, showOverflowTooltip: true },
    { prop: 'environment', label: t('环境'), width: 118, showOverflowTooltip: true },
    { prop: 'database', label: t('数据库'), minWidth: 160, showOverflowTooltip: true },
    { prop: 'timezone', label: t('时区'), minWidth: 150, showOverflowTooltip: true },
    {
      prop: 'created_at',
      label: t('备份时间'),
      width: 178,
      formatter: (row) => dateLabel(row.created_at, row.timezone)
    },
    { prop: 'size', label: t('大小'), width: 112, formatter: (row) => fileSize(row.size) },
    { prop: 'disk', label: t('存储磁盘'), width: 108, showOverflowTooltip: true },
    { prop: 'status', label: t('备份状态'), width: 108, useSlot: true },
    { prop: 'restore_status', label: t('恢复状态'), width: 108, useSlot: true },
    {
      prop: 'restore_at',
      label: t('恢复时间'),
      width: 178,
      formatter: (row) => dateLabel(row.restore_at, row.timezone)
    },
    {
      prop: 'operation',
      label: t('操作'),
      width: can('restore') ? 110 : 72,
      fixed: 'right',
      useSlot: true
    }
  ])
</script>
