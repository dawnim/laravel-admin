<template>
  <EditDialog
    v-model="visible"
    :title="data ? t('编辑配置') : t('新增配置')"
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
      <el-form-item :label="t('配置标识')" prop="key">
        <el-input v-model.trim="formData.key" maxlength="47" :placeholder="t('请输入配置标识')" />
      </el-form-item>
      <el-form-item :label="t('配置标题')" prop="label">
        <el-input v-model.trim="formData.label" maxlength="64" :placeholder="t('请输入配置标题')" />
      </el-form-item>
      <el-form-item :label="t('组件类型')" prop="type">
        <el-select
          v-model="formData.type"
          :options="inputComponent"
          :disabled="!!data && data.type === 'secret'"
        />
      </el-form-item>
      <el-form-item
        :label="t('组件数据')"
        prop="choices"
        v-if="['select', 'radio'].includes(formData.type)"
      >
        <el-row
          :gutter="10"
          class="mb-2 w-full"
          v-for="(item, index) in formData.choices"
          :key="index"
        >
          <el-col :span="10">
            <el-input v-model.trim="item.label" :placeholder="t('选项名称')"></el-input>
          </el-col>
          <el-col :span="10">
            <el-input v-model.trim="item.value" :placeholder="t('选项值')"></el-input>
          </el-col>
          <el-col :span="4">
            <el-button type="danger" :aria-label="t('删除')" @click="removeConfigSelectData(index)">
              <template #icon>
                <SvgIcon icon="ri:delete-bin-5-line" />
              </template>
            </el-button>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-button type="primary" :aria-label="t('添加选项')" @click="addConfigSelectData">
              <template #icon>
                <SvgIcon icon="ri:add-fill" />
              </template>
            </el-button>
          </el-col>
        </el-row>
      </el-form-item>
      <el-form-item :label="t('排序')" prop="sort">
        <el-input-number v-model="formData.sort" :precision="0" :placeholder="t('请输入排序')" />
      </el-form-item>
      <el-form-item :label="t('描述')" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          :rows="3"
          :placeholder="t('请输入配置描述')"
        />
      </el-form-item>
    </el-form>
  </EditDialog>
</template>
<script setup lang="ts">
  import type { FormInstance, FormRules, FormItemRule } from 'element-plus'
  import { $t as t } from '@/locales'
  import type { SettingField } from '../../SettingManager.vue'

  const visible = defineModel<boolean>({ required: true })
  const formRef = ref<FormInstance>()
  const props = defineProps<{
    data?: SettingField
    saving: boolean
    types: Record<string, string>
    codeRules: FormItemRule[]
  }>()
  const emit = defineEmits<{ submit: [value: SettingField] }>()
  const inputComponent = computed(() =>
    Object.entries(props.types).map(([value, name]) => ({
      label: t(name),
      value,
      disabled: !!props.data && value === 'secret'
    }))
  )
  const addConfigSelectData = () => {
    formData.value.choices.push({ label: '', value: '' })
  }
  const removeConfigSelectData = (index: number) => {
    formData.value.choices.splice(index, 1)
  }
  const rules = computed<FormRules>(() => ({
    key: props.codeRules,
    label: [{ required: true, message: t('请输入配置标题'), trigger: 'blur' }],
    type: [{ required: true, message: t('请选择'), trigger: 'change' }],
    choices: [
      { required: true, type: 'array', min: 1, message: t('请添加选项'), trigger: 'change' }
    ]
  }))
  const initialFormData = { key: '', label: '', type: 'text', sort: 100, remark: '', choices: [] }
  const formData = ref<SettingField>({ ...initialFormData })
  watch(visible, (open) => {
    if (!open) return
    const data = props.data
    formData.value = data
      ? { ...data, previous: data.key, choices: data.choices?.map((c) => ({ ...c })) || [] }
      : { ...initialFormData, choices: [] }
  })
  const handleSubmit = async () => {
    if (await formRef.value?.validate().catch(() => false)) emit('submit', formData.value)
  }
</script>
