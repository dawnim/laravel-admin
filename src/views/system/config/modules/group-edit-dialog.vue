<template>
  <EditDialog
    v-model="visible"
    :title="data ? t('编辑配置分组') : t('新增配置分组')"
    :saving="saving"
    @submit="handleSubmit"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      @submit.prevent="handleSubmit"
      label-width="100px"
    >
      <el-form-item :label="t('配置名称')" prop="name">
        <el-input v-model.trim="formData.name" maxlength="64" :placeholder="t('请输入配置名称')" />
      </el-form-item>
      <el-form-item :label="t('配置标识')" prop="code">
        <el-input v-model.trim="formData.code" maxlength="47" :placeholder="t('请输入配置标识')" />
      </el-form-item>
      <el-form-item :label="t('备注')" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          :rows="3"
          :placeholder="t('请输入备注')"
        />
      </el-form-item>
    </el-form>
  </EditDialog>
</template>
<script setup lang="ts">
  import type { FormInstance, FormRules, FormItemRule } from 'element-plus'
  import { $t as t } from '@/locales'
  import type { Definition } from '../../SettingManager.vue'

  const visible = defineModel<boolean>({ required: true })
  const formRef = ref<FormInstance>()
  const props = defineProps<{ data?: Definition; saving: boolean; codeRules: FormItemRule[] }>()
  const emit = defineEmits<{ submit: [value: Definition] }>()
  const rules = computed<FormRules>(() => ({
    name: [{ required: true, message: t('请输入配置名称'), trigger: 'blur' }],
    code: props.codeRules
  }))
  const initialFormData = { name: '', code: '', remark: '', fields: [] }
  const formData = ref<Definition>({ ...initialFormData })
  watch(visible, (open) => {
    if (open) formData.value = { ...initialFormData, ...props.data }
  })
  const handleSubmit = async () => {
    if (await formRef.value?.validate().catch(() => false)) emit('submit', formData.value)
  }
</script>
