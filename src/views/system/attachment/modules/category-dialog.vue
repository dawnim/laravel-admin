<template>
  <EditDialog
    v-model="visible"
    :title="data ? t('编辑分类') : t('新增分类')"
    :saving="saving"
    @submit="handleSubmit"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      @submit.prevent="handleSubmit"
      label-width="120px"
    >
      <el-form-item :label="t('上级分类')" prop="parent_id">
        <el-tree-select
          v-model="formData.parent_id"
          :data="treeData"
          :props="{ label: 'name' }"
          node-key="id"
          filterable
          default-expand-all
          :placeholder="t('请选择上级分类')"
          :render-after-expand="false"
          check-strictly
          clearable
        />
      </el-form-item>
      <el-form-item :label="t('分类名称')" prop="name">
        <el-input v-model.trim="formData.name" maxlength="80" :placeholder="t('请输入分类名称')" />
      </el-form-item>
      <el-form-item :label="t('排序')" prop="sort">
        <el-input-number v-model="formData.sort" :precision="0" :placeholder="t('请输入排序')" />
      </el-form-item>
    </el-form>
  </EditDialog>
</template>
<script setup lang="ts">
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import type { AttachmentCategory } from '@/api/attachments'
  import { $t as t } from '@/locales'
  import { buildTree } from '@/utils/tree'
  import { request } from '@/utils/http'
  const props = defineProps<{
    data?: AttachmentCategory
    categories: AttachmentCategory[]
    parentId?: number
  }>()
  const treeData = computed(() => [
    { id: 0, name: t('全部文件'), children: buildTree(props.categories, props.data?.id) }
  ])
  const rules: FormRules = {
    parent_id: [{ required: true, message: t('请选择上级分类'), trigger: 'change' }],
    name: [{ required: true, message: t('请输入分类名称'), trigger: 'blur' }]
  }
  const formData = reactive({ parent_id: 0, name: '', sort: 100 })

  const visible = defineModel<boolean>({ required: true })
  watch(visible, (open) => {
    if (!open) return
    const { parent_id = props.parentId ?? 0, name = '', sort = 100 } = props.data ?? {}
    Object.assign(formData, { parent_id, name, sort })
  })
  const emit = defineEmits<{ success: [] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const handleSubmit = async () => {
    if (saving.value) return
    saving.value = true
    try {
      if (!(await formRef.value?.validate().catch(() => false))) return
      const id = props.data?.id
      await request(id ? '/attachment-categories/' + id : '/attachment-categories', {
        method: id ? 'PUT' : 'POST',
        data: formData
      })
      ElMessage.success(t('保存成功'))
      emit('success')
      visible.value = false
    } finally {
      saving.value = false
    }
  }
</script>
