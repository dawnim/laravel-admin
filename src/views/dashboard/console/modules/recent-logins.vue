<template>
  <section class="art-card p-5 h-128 overflow-hidden mb-5 max-sm:mb-4">
    <div class="art-card-header items-center">
      <div class="title">
        <h4>{{ t('最近登录') }}</h4>
      </div>
      <RouterLink
        v-if="hasAuth('admin.login-logs.index')"
        to="/monitor/login-logs"
        class="flex-c gap-1 text-xs text-theme"
      >
        {{ t('查看全部') }}<SvgIcon icon="ri:arrow-right-s-line" />
      </RouterLink>
    </div>
    <DataTable
      :data="rows || []"
      :loading="!rows"
      row-key="id"
      size="large"
      :border="false"
      :stripe="false"
      :header-cell-style="{ background: 'transparent' }"
      :empty-text="t('暂无登录记录')"
    >
      <ElTableColumn :label="t('用户名')" prop="username" min-width="132" />
      <ElTableColumn label="IP" prop="ip" min-width="144" show-overflow-tooltip />
      <ElTableColumn
        prop="ip_location"
        :label="t('地区')"
        min-width="210"
        :show-overflow-tooltip="false"
      >
        <template #default="{ row }"><IpLocation :value="row.ip_location" /></template>
      </ElTableColumn>
      <ElTableColumn :label="t('状态')" min-width="114">
        <template #default="{ row }">
          <span :class="row.status === 1 ? 'text-success' : 'text-danger'">
            {{ row.status === 1 ? t('登录成功') : t('登录失败') }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn :label="t('时间')" min-width="184">
        <template #default="{ row }">{{ dateLabel(row.created_at) }}</template>
      </ElTableColumn>
    </DataTable>
  </section>
</template>
<script setup lang="ts">
  import type { Summary } from '@/api/dashboard'
  import { useAuth } from '@/hooks/core/useAuth'
  import { $t as t } from '@/locales'
  import { dateLabel } from '@/utils/format'
  defineProps<{ rows?: Summary['recent'] }>()
  const { hasAuth } = useAuth()
</script>
