<template>
  <FormDialog
    v-model="visible"
    :title="t('编辑文件')"
    width="min(800px,94vw)"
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
      <el-form-item :label="t('文件名称')" prop="name">
        <el-input v-model.trim="formData.name" maxlength="200" :placeholder="t('请输入文件名称')" />
      </el-form-item>
      <el-form-item :label="t('分类')" prop="category_id">
        <el-tree-select
          v-model="formData.category_id"
          :data="treeData"
          :props="{ label: 'name' }"
          node-key="id"
          filterable
          default-expand-all
          :render-after-expand="false"
          check-strictly
          clearable
          :placeholder="t('请选择目标分类')"
        />
      </el-form-item>
    </el-form>
  </FormDialog>
</template>
<script setup lang="ts">
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import FormDialog from '@/components/forms/edit-dialog/index.vue'
  import { $t as t } from '@/locales'
  import type { Attachment, AttachmentCategory } from '@/api/attachments'
  import { request } from '@/utils/http'
  const props = defineProps<{
    data?: Attachment
    treeData: Pick<AttachmentCategory, 'id' | 'name'>[]
  }>()
  const formData = reactive({ name: '', category_id: 0 })
  const rules: FormRules = {
    name: [{ required: true, message: t('请输入文件名称'), trigger: 'blur' }],
    category_id: [{ required: true, message: t('请选择目标分类'), trigger: 'change' }]
  }

  const visible = defineModel<boolean>({ required: true })
  watch(visible, (open) => {
    if (open && props.data) {
      const { name, category_id } = props.data
      Object.assign(formData, { name, category_id })
    }
  })
  const emit = defineEmits<{ success: [] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const handleSubmit = async () => {
    if (!props.data || saving.value) return
    saving.value = true
    try {
      if (!(await formRef.value?.validate().catch(() => false))) return
      await request('/attachments/' + props.data.id, { method: 'PUT', data: formData })
      ElMessage.success(t('保存成功'))
      emit('success')
      visible.value = false
    } finally {
      saving.value = false
    }
  }
</script>
