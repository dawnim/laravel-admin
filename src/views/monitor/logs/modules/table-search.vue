<template>
  <SearchBar v-model="formData" :gutter="8" single-row @search="handleSearch" @reset="handleReset">
    <template v-if="mail">
      <el-form-item :label="t('发件人')" prop="sender">
        <el-input
          v-model.trim="formData.sender"
          :placeholder="t('请输入发件人')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
      <el-form-item :label="t('收件人')" prop="email">
        <el-input
          v-model.trim="formData.email"
          :placeholder="t('请输入收件人')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
      <el-form-item :label="t('邮件主题')" prop="subject">
        <el-input
          v-model.trim="formData.subject"
          :placeholder="t('邮件主题')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
    </template>
    <template v-else>
      <el-form-item
        v-if="!personal"
        :label="t(operation ? '操作用户' : '登录用户')"
        prop="username"
      >
        <el-input
          v-model.trim="formData.username"
          :placeholder="t(operation ? '请输入操作用户' : '请输入登录用户')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
      <el-form-item v-if="operation" :label="t('操作路由')" prop="route">
        <el-input
          v-model.trim="formData.route"
          :placeholder="t('请输入操作路由')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
      <el-form-item :label="t(operation ? '操作IP' : '登录IP')" prop="ip">
        <el-input
          v-model.trim="formData.ip"
          :placeholder="t(operation ? '请输入操作IP' : '请输入登录IP')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
    </template>
    <ElFormItem :label="t(statusLabel)" prop="status">
      <StatusFilter v-model="formData.status" log @change="handleSearch" />
    </ElFormItem>
    <ElFormItem class="range-filter">
      <DateRangePicker v-model="range" @change="handleSearch" />
    </ElFormItem>
  </SearchBar>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  import type { Query } from '@/api/resource'
  import { dayRange } from '@/utils/dateRange'
  defineProps<{ mail: boolean; operation: boolean; personal?: string; statusLabel: string }>()
  const emit = defineEmits<{ search: [params: Query] }>()
  const formData = ref<{
    username?: string
    ip?: string
    route?: string
    sender?: string
    email?: string
    subject?: string
    status?: number
  }>({})
  const range = ref<[Date, Date] | null>()
  function handleReset() {
    formData.value = {}
    range.value = undefined
    handleSearch()
  }
  function handleSearch() {
    emit('search', { ...formData.value, ...dayRange(range.value) })
  }
</script>
<style scoped>
  .single-row:has(.el-form-item:nth-child(5))
    :deep(.search-fields .el-form-item:not(.range-filter):not(:has(.el-select))) {
    flex-basis: 104px;
  }
</style>
