<template>
  <SearchBar v-model="form" single-row @search="apply" @reset="reset">
    <ElFormItem :label="t('设备')">
      <ElInput
        v-model.trim="form.keyword"
        :placeholder="t('厂商或型号')"
        clearable
        @clear="apply"
      />
    </ElFormItem>
    <ElFormItem v-if="access.detail" :label="t('用户编号')">
      <ElInput
        v-model.trim="form.unique_id"
        :placeholder="t('用户编号')"
        inputmode="numeric"
        clearable
        @clear="apply"
      />
    </ElFormItem>
    <ElFormItem :label="t('应用版本')">
      <ElInput
        v-model.trim="form.app_version"
        :placeholder="t('应用版本')"
        clearable
        @clear="apply"
      />
    </ElFormItem>
    <ElFormItem v-if="errors">
      <ElSelect v-model="form.error_code" :placeholder="t('全部异常')" clearable @change="apply">
        <ElOption v-for="(label, code) in codes" :key="code" :label="t(label)" :value="code" />
      </ElSelect>
    </ElFormItem>
    <ElFormItem>
      <ElInput
        v-model.trim="form.device_id"
        :placeholder="t('设备编号')"
        inputmode="numeric"
        clearable
        @clear="apply"
      />
    </ElFormItem>
  </SearchBar>
  <ElCard class="art-table-card" shadow="never">
    <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
      <template #left>
        <div class="flex-c gap-2">
          <h4 class="font-medium">{{ t(errors ? '客户端异常' : '设备列表') }}</h4>
          <ElTag size="small">{{ pagination.total.toLocaleString() }}</ElTag>
          <small v-if="errors" class="text-g-500 max-sm:hidden">{{
            t('同一设备、版本和错误码按天合并')
          }}</small>
        </div>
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
      <template #device="{ row }">
        <div class="flex-c gap-2">
          <SvgIcon :icon="icons[row.platform]" class="text-xl text-theme shrink-0" />
          <div class="truncate">
            <div class="truncate">{{ row.model || t(platforms[row.platform]) }}</div>
            <div class="text-g-500 text-xs truncate"
              >{{ t(platforms[row.platform]) }} {{ row.os_version }} · #{{
                row.device_id || row.id
              }}</div
            >
          </div>
        </div>
      </template>
      <template #error_code="{ row }">
        <span :title="row.error_code">{{
          codes[row.error_code] ? t(codes[row.error_code]) : row.error_code
        }}</span>
      </template>
      <template #version="{ row }">
        <span>{{ row.app_version || '—' }}</span>
        <span class="text-g-500"> / {{ row.resource_version || '—' }}</span>
      </template>
      <template #time="{ row }">{{
        dateLabel(errors ? row.last_at : row.last_active_at)
      }}</template>
      <template #detail="{ row }">
        <ActionButton
          type="success"
          :tool-tip="t('查看详情')"
          @click="selected = row.device_id || row.id"
        />
      </template>
    </DataTable>
  </ElCard>
  <DeviceDrawer
    v-if="selected"
    :id="selected"
    :identifier="access.identifier"
    @close="selected = 0"
  />
</template>

<script setup lang="ts">
  import { $t as t } from '@/locales'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { useList } from '@/composables/useList'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import type { PageData } from '@/types/common/response'
  import { platforms, type Summary, type Device } from './types'
  import DeviceDrawer from './DeviceDrawer.vue'

  const { platform, channel, errors, access, user } = defineProps<{
    platform?: string
    channel?: string
    errors: boolean
    access: Summary['access']
    user: string
  }>()
  const icons: Record<string, string> = {
    android: 'ri:android-line',
    ios: 'ri:apple-line',
    web: 'ri:global-line',
    pwa: 'ri:smartphone-line',
    weapp: 'ri:wechat-line'
  }
  const codes: Record<string, string> = {
    location_timeout: '定位超时',
    location_unavailable: '定位不可用',
    place_lookup: '附近地点查询失败',
    update_download: '更新下载失败',
    update_verify: '更新校验失败',
    update_rollback: '更新回滚',
    native_plugin: '原生插件异常',
    js_error: '脚本错误',
    unhandled_rejection: '未处理的异步异常'
  }

  interface ClientError extends Pick<
    Device,
    'id' | 'platform' | 'model' | 'os_version' | 'app_version' | 'resource_version'
  > {
    device_id: number
    error_code: string
    occurrences: number
    last_at: number
  }
  const form = ref<Record<string, string>>(user ? { unique_id: user } : {})
  const route = useRoute()
  const router = useRouter()
  const selected = ref(0)
  const { rows, filters, loading, pagination, resize, search, load } = useList((params, signal) =>
    request<PageData<Device | ClientError>>(errors ? '/devices/errors' : '/devices', {
      params: { ...params, platform, channel },
      signal
    })
  )
  filters.value = { ...form.value }
  function apply() {
    if (!errors && (form.value.unique_id || '') !== user)
      return router.replace({
        query: { ...route.query, unique_id: form.value.unique_id || undefined }
      })
    return search({ ...form.value })
  }
  function reset() {
    form.value = {}
    apply()
  }
  watch([() => user, () => platform, () => channel], ([id], [previous]) => {
    if (id !== previous && id !== (form.value.unique_id || ''))
      form.value = id ? { unique_id: id } : {}
    apply()
  })
  onDeactivated(() => {
    selected.value = 0
  })

  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'device', label: t('设备'), minWidth: 180, useSlot: true },
    ...(errors
      ? [
          { prop: 'error_code', label: t('异常类型'), minWidth: 156, useSlot: true },
          { prop: 'occurrences', label: t('发生次数'), minWidth: 100 }
        ]
      : [
          { prop: 'identifier', label: t('设备标识'), minWidth: 160, showOverflowTooltip: true },
          { prop: 'channel', label: t('分发渠道'), minWidth: 105, showOverflowTooltip: true },
          { prop: 'user_count', label: t('关联用户'), minWidth: 96 },
          { prop: 'last_region', label: t('最近地区'), minWidth: 120, showOverflowTooltip: true },
          {
            prop: 'activated_at',
            label: t('首次激活'),
            width: 178,
            formatter: (row: Device) => dateLabel(row.activated_at),
            visible: false
          }
        ]),
    {
      prop: 'version',
      label: t('应用 / 资源'),
      minWidth: 144,
      useSlot: true,
      showOverflowTooltip: true
    },
    { prop: 'time', label: t(errors ? '最近发生' : '最近活跃'), width: 176, useSlot: true },
    ...(access.detail
      ? [{ prop: 'detail', label: t('操作'), fixed: 'right' as const, width: 80, useSlot: true }]
      : [])
  ])
</script>
