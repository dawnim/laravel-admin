<template>
  <ElDrawer
    v-model="open"
    :title="t('设备详情') + ' · #' + id"
    size="min(720px, 100%)"
    header-class="!mb-0"
    @closed="emit('close')"
  >
    <ElSkeleton v-if="!data" animated :rows="8" />
    <template v-else>
      <ElDescriptions border :column="compact ? 1 : 2">
        <ElDescriptionsItem :label="t('设备标识')" :span="2">
          <span class="font-mono break-all">{{ key || data.device.identifier }}</span>
          <ElButton
            v-if="identifier"
            type="primary"
            link
            class="ml-2"
            :loading="loading"
            @click="toggleKey"
          >
            {{ t(key ? '隐藏' : '查看完整标识') }}
          </ElButton>
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="t('平台')">{{
          t(platforms[data.device.platform])
        }}</ElDescriptionsItem>
        <ElDescriptionsItem v-for="(label, field) in fields" :key="field" :label="t(label)">
          <span class="break-all">{{ data.device[field] || '—' }}</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem :label="t('首次激活')">{{
          dateLabel(data.device.activated_at)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('最近活跃')">{{
          dateLabel(data.device.last_active_at)
        }}</ElDescriptionsItem>
      </ElDescriptions>
      <div class="flex-cb mt-6 mb-3">
        <h4 class="font-medium">{{ t('近 30 天活跃日历') }}</h4>
        <small class="text-g-500">{{ t('活跃 {days} 天', { days: data.days.length }) }}</small>
      </div>
      <div class="grid grid-cols-7 gap-1.5 text-center tabular-nums text-xs sm:text-sm">
        <div v-for="weekday in week" :key="weekday" class="text-g-500 text-xs">{{
          t(weekday)
        }}</div>
        <div
          v-for="day in calendar"
          :key="day.date"
          :title="day.date"
          class="py-1 rounded-md"
          :style="{ gridColumnStart: day.column }"
          :class="
            day.active ? 'bg-theme/15 text-theme font-medium' : 'bg-g-100 dark:bg-g-200 text-g-500'
          "
        >
          {{ day.date.slice(5) }}
        </div>
      </div>
      <h4 class="font-medium mt-6 mb-3">{{ t('关联用户') }}</h4>
      <ElTable :data="data.users" max-height="300">
        <ElTableColumn prop="name" :label="t('用户')" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="truncate">{{ row.name }}</div>
            <small class="text-g-500">{{ row.unique_id }}</small>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="active" :label="t('有效会话')" width="86">
          <template #default="{ row }"
            ><ElTag :type="row.active ? 'success' : 'info'" size="small">{{
              t(row.active ? '有' : '无')
            }}</ElTag></template
          >
        </ElTableColumn>
        <ElTableColumn prop="login_count" :label="t('关联会话数')" width="130" />
        <ElTableColumn :label="t('最近关联')" width="170"
          ><template #default="{ row }">{{ dateLabel(row.last_login_at) }}</template></ElTableColumn
        >
        <ElTableColumn :label="t('首次关联')" width="170"
          ><template #default="{ row }">{{
            dateLabel(row.first_login_at)
          }}</template></ElTableColumn
        >
      </ElTable>
    </template>
  </ElDrawer>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { platforms, type DeviceDetail } from './types'

  const { id, identifier } = defineProps<{ id: number; identifier: boolean }>()
  const emit = defineEmits<{ close: [] }>()
  const open = ref(true)
  const compact = useMediaQuery('(max-width: 565px)')
  const fields = {
    manufacturer: '制造商',
    model: '设备型号',
    os_version: '系统版本',
    channel: '分发渠道',
    first_version: '激活版本',
    app_version: '应用版本',
    resource_version: '资源版本',
    language: '语言',
    timezone: '时区',
    first_region: '首次地区',
    last_region: '最近地区'
  }
  const week = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  const data = shallowRef<DeviceDetail>()
  const calendar = computed(() => {
    const { today, days } = data.value!
    const end = Date.parse(today)
    return Array.from({ length: 30 }, (_, index) => {
      const d = new Date(end - (29 - index) * 86400000)
      const date = d.toISOString().slice(0, 10)
      return { date, column: d.getUTCDay() || 7, active: days.includes(date) }
    })
  })

  onMounted(async () => {
    try {
      data.value = await request<DeviceDetail>('/devices/' + id)
    } catch {
      open.value = false
    }
  })
  const key = ref('')
  const loading = ref(false)
  async function toggleKey() {
    if (key.value) {
      key.value = ''
      return
    }
    loading.value = true
    try {
      key.value = (
        await request<{ device_key: string }>('/devices/' + id + '/identifier')
      ).device_key
    } finally {
      loading.value = false
    }
  }
</script>
