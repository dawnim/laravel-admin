<template>
  <ElFormItem
    :label="t(entity + '名称')"
    prop="name"
    :rules="{ required: true, message: t('请输入' + entity + '名称'), trigger: 'blur' }"
  >
    <ElInput
      v-model.trim="model.name"
      maxlength="100"
      :placeholder="t('请输入' + entity + '名称')"
    />
  </ElFormItem>
  <ElFormItem
    :label="t(entity === '角色' ? '角色标识' : entity + '编码')"
    prop="code"
    :rules="{ required: true, message: t('请输入' + entity + '编码'), trigger: 'blur' }"
  >
    <ElInput
      v-model.trim="model.code"
      maxlength="100"
      :placeholder="t('请输入' + entity + '编码')"
    />
  </ElFormItem>
  <slot />
  <ElFormItem :label="t('描述')" prop="remark">
    <ElInput
      v-model="model.remark"
      type="textarea"
      :rows="3"
      :placeholder="t('请输入' + entity + '描述')"
    />
  </ElFormItem>
  <ElFormItem :label="t('排序')" prop="sort">
    <ElInputNumber :placeholder="t('请输入排序')" v-model="model.sort" :min="0" :precision="0" />
  </ElFormItem>
  <ElFormItem :label="t('启用')" prop="status">
    <StatusSwitch v-model="model.status" />
  </ElFormItem>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  import type { Entity } from '@/api/system'
  defineProps<{ entity: '部门' | '角色' | '岗位' }>()
  const model = defineModel<Omit<Entity, 'id' | 'created_at'>>({ required: true })
</script>
