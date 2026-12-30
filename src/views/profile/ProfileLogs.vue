<template>
  <div class="art-card-sm pt-5 h-128 my-5 flex flex-col">
    <div class="art-card-header border-b border-g-300 max-sm:pr-3">
      <h1 class="p-4 text-xl font-normal max-sm:px-3 max-sm:text-base">
        <button
          type="button"
          class="relative flex-c cursor-pointer hover:text-theme"
          :title="t('查看全部')"
          :aria-label="t('查看全部')"
          @click="showAll = true"
        >
          {{ t('日志信息') }}
          <SvgIcon icon="ri:arrow-right-s-line" class="absolute left-full text-base text-g-500" />
        </button>
      </h1>
      <ElRadioGroup v-model="logType" @change="refresh">
        <ElRadioButton value="login" :label="t('登录日志')" />
        <ElRadioButton value="operation" :label="t('操作日志')" />
      </ElRadioGroup>
    </div>
    <div :aria-busy="loading" class="mt-7.5 min-h-0 flex-1 overflow-y-auto">
      <ElTimeline v-if="rows.length" class="pl-5 pr-4">
        <ElTimelineItem
          v-for="item in rows"
          :key="item.id"
          :timestamp="timestamp(item)"
          placement="top"
          class="break-words"
        >
          <div class="py-2 text-xs flex flex-wrap gap-x-2">
            <span>IP {{ item.ip || '—' }}</span>
            <span>{{ t('地区') }} <IpLocation :value="item.ip_location" /></span>
            <span v-if="logType === 'login'">{{ t('操作系统') }} {{ os(item.user_agent) }}</span>
            <span v-else>{{ t('资源') }} {{ resourceLabel(item) }}</span>
          </div>
        </ElTimelineItem>
      </ElTimeline>
      <ElSkeleton v-else-if="loading" animated :count="5" :rows="1" class="px-5" />
      <ElEmpty v-else :description="t('暂无数据')" :image-size="80" />
    </div>
    <ElDrawer
      v-model="showAll"
      :title="t(logType === 'login' ? '登录日志' : '操作日志')"
      size="min(1080px, 100%)"
      append-to-body
      destroy-on-close
    >
      <Logs :personal="logType" />
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { ElTimeline, ElTimelineItem } from 'element-plus'
  import { useList } from '@/composables/useList'
  import { $t as t } from '@/locales'
  import type { PageData } from '@/types/common/response'
  import { dateLabel } from '@/utils/format'
  import { useOperationLabels } from '@/utils/operationLog'
  import { request } from '@/utils/http'
  import { os } from '@/utils/device'
  import Logs from '@/views/monitor/logs.vue'

  const { resourceLabel, actionLabel } = useOperationLabels()
  interface Log {
    id: number
    created_at: number
    status: number
    ip: string
    ip_location?: string
    user_agent: string
    action?: string
    resource?: string
  }

  const showAll = ref(false)
  const logType = ref<'login' | 'operation'>('login')
  const { rows, loading, pagination, load } = useList((params, signal) =>
    request<PageData<Log>>('/me/' + logType.value + '-logs', { params, signal })
  )
  pagination.size = 5

  function refresh() {
    rows.value = []
    return load()
  }
  defineExpose({ refresh })

  function timestamp(item: Log) {
    const time = dateLabel(item.created_at)
    if (logType.value === 'login')
      return t(item.status === 1 ? '您于 {time} 登录系统' : '您于 {time} 登录失败', { time })
    return t(
      item.status === 1 ? '您于 {time} 执行了「{action}」' : '您于 {time} 执行「{action}」失败',
      {
        time,
        action: actionLabel(item)
      }
    )
  }
</script>
