<template>
  <SearchBar v-model="formData" single-row @search="handleSearch" @reset="handleReset">
    <template v-if="resource === 'users'">
      <el-form-item :label="t('用户名')" prop="username">
        <el-input
          v-model.trim="formData.username"
          :placeholder="t('请输入用户名')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
      <el-form-item :label="t('手机号')" prop="phone">
        <el-input
          v-model.trim="formData.phone"
          :placeholder="t('请输入手机号')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
    </template>
    <template v-else>
      <el-form-item :label="t(entity + '名称')" prop="name">
        <el-input
          v-model.trim="formData.name"
          :placeholder="t('请输入' + entity + '名称')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
      <el-form-item :label="t(entity + '编码')" prop="code">
        <el-input
          v-model.trim="formData.code"
          :placeholder="t('请输入' + entity + '编码')"
          clearable
          @clear="handleSearch"
        />
      </el-form-item>
    </template>
    <el-form-item :label="t('状态')" prop="status">
      <StatusFilter v-model="formData.status" @change="handleSearch" />
    </el-form-item>
  </SearchBar>
</template>

<script setup lang="ts">
  import { $t as t } from '@/locales'
  import type { Query } from '@/api/resource'
  const { resource } = defineProps<{ resource: 'departments' | 'roles' | 'positions' | 'users' }>()
  const entity = computed(
    () => ({ departments: '部门', roles: '角色', positions: '岗位', users: '管理员' })[resource]
  )
  const emit = defineEmits<{ search: [params: Query]; reset: [] }>()
  const formData = ref<{
    username?: string
    phone?: string
    name?: string
    code?: string
    status?: number
  }>({})
  function handleReset() {
    formData.value = {}
    emit('reset')
    handleSearch()
  }
  function handleSearch() {
    emit('search', { ...formData.value })
  }
</script>
