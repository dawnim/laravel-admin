<template>
  <EditDialog
    v-model="visible"
    :title="t('设置首页')"
    :saving="saving"
    :reading="reading || loading"
    @submit="save"
  >
    <el-form ref="formRef" :model="form" label-width="120px" @submit.prevent="save">
      <el-form-item
        :label="t('首页')"
        prop="home_path"
        :rules="{ required: true, message: t('请选择首页') }"
      >
        <ElSelect v-model="form.home_path" :placeholder="t('请选择首页')" filterable>
          <ElOption
            v-for="page in homes"
            :key="page.path"
            :label="t(page.meta.title)"
            :value="page.path"
          />
        </ElSelect>
      </el-form-item>
    </el-form>
  </EditDialog>
</template>

<script setup lang="ts">
  import type { UserResource } from './edit-dialog.vue'
  import type { AppRouteRecord } from '@/types/router'
  import { $t as t } from '@/locales'

  const { resource, homes, loading } = defineProps<{
    resource: UserResource
    homes: AppRouteRecord[]
    loading: boolean
  }>()
  const { form, formRef, visible, saving, reading, submit } = resource

  function save() {
    if (!loading) return submit({ home_path: form.value.home_path })
  }
</script>
