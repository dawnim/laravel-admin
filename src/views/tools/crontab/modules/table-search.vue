<template>
  <SearchBar v-model="formData" single-row @search="handleSearch" @reset="handleReset">
    <el-form-item :label="t('任务名称')" prop="name">
      <el-input
        v-model.trim="formData.name"
        :placeholder="t('请输入任务名称')"
        clearable
        @clear="handleSearch"
      />
    </el-form-item>
    <el-form-item :label="t('请求方式')" prop="method">
      <ElSelect
        v-model="formData.method"
        :placeholder="t('请选择')"
        clearable
        @change="handleSearch"
      >
        <ElOption value="MONITOR" :label="t('可用性监控')" />
        <ElOption value="GET" />
        <ElOption value="POST" />
      </ElSelect>
    </el-form-item>
    <ElFormItem :label="t('来源')">
      <ElSelect
        v-model="formData.source"
        :placeholder="t('请选择')"
        clearable
        @change="handleSearch"
      >
        <ElOption v-for="(label, key) in sources" :key="key" :value="key" :label="label" />
      </ElSelect>
    </ElFormItem>

    <el-form-item :label="t('状态')" prop="status">
      <StatusFilter v-model="formData.status" @change="handleSearch" />
    </el-form-item>
  </SearchBar>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  export interface TaskFilters {
    name?: string
    method?: string
    source?: string
    status?: number
  }
  defineProps<{ sources: Record<string, string> }>()
  const emit = defineEmits<{ search: [filters: TaskFilters] }>()
  const formData = ref<TaskFilters>({})
  function handleSearch() {
    emit('search', { ...formData.value })
  }
  function handleReset() {
    formData.value = {}
    handleSearch()
  }
</script>
