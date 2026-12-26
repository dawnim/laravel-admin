<template>
  <SearchBar v-model="formData" single-row @search="handleSearch" @reset="handleReset">
    <el-form-item :label="t('菜单名称')" prop="title">
      <el-input
        v-model="formData.title"
        :placeholder="t('请输入菜单名称')"
        clearable
        @clear="handleSearch"
      />
    </el-form-item>

    <el-form-item :label="t('路由或权限')" prop="path">
      <el-input
        v-model="formData.path"
        :placeholder="t('路由或权限标识')"
        clearable
        @clear="handleSearch"
      />
    </el-form-item>

    <el-form-item :label="t('状态')" prop="status">
      <StatusFilter v-model="formData.status" @change="handleSearch" />
    </el-form-item>

    <ElFormItem :label="t('菜单类型')" prop="type">
      <ElSelect v-model="formData.type" :placeholder="t('请选择')" clearable @change="handleSearch">
        <ElOption v-for="(item, key) in types" :key="key" :value="key" :label="item.label" />
      </ElSelect>
    </ElFormItem>
  </SearchBar>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  import type { Query } from '@/api/resource'
  defineProps<{ types: Record<string, { label: string }> }>()
  const emit = defineEmits<{ search: [params: Query] }>()
  const formData = ref<{ title?: string; path?: string; status?: number; type?: string }>({})
  function handleReset() {
    formData.value = {}
    handleSearch()
  }
  function handleSearch() {
    emit('search', { ...formData.value })
  }
</script>
