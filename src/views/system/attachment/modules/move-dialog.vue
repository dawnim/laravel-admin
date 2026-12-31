<template>
  <EditDialog
    v-model="visible"
    :title="t('移动到分类')"
    :submit-label="t('确定移动')"
    width="min(500px,94vw)"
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
      <el-form-item>
        <i18n-t keypath="已选择 {count} 个文件" scope="global" tag="div" class="text-g-600 mb-2">
          <template #count
            ><span class="text-theme font-medium">{{ selectedRows.length }}</span></template
          >
        </i18n-t>
      </el-form-item>
      <el-form-item :label="t('目标分类')" prop="category_id">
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
  </EditDialog>
</template>
<script setup lang="ts">
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import type { AttachmentCategory } from '@/api/attachments'
  import { $t as t } from '@/locales'
  import { request } from '@/utils/http'
  const props = defineProps<{
    selectedRows: number[]
    treeData: Pick<AttachmentCategory, 'id' | 'name'>[]
  }>()
  const formData = reactive({ category_id: undefined as number | undefined })
  const rules: FormRules = {
    category_id: [{ required: true, message: t('请选择目标分类'), trigger: 'change' }]
  }

  const visible = defineModel<boolean>({ required: true })
  watch(visible, (open) => {
    if (open) formData.category_id = undefined
  })
  const emit = defineEmits<{ success: [] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const handleSubmit = async () => {
    if (saving.value) return
    saving.value = true
    try {
      if (!(await formRef.value?.validate().catch(() => false))) return
      const ids = props.selectedRows
      await request('/attachments', {
        method: 'PATCH',
        data: { ids, category_id: formData.category_id }
      })
      ElMessage.success(t('{count} 个文件已移动', { count: ids.length }))
      emit('success')
      visible.value = false
    } finally {
      saving.value = false
    }
  }
</script>
