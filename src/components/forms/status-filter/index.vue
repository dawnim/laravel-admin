<template>
  <ElSelect v-model="status" :placeholder="t('请选择')" clearable>
    <ElOption :value="1" :label="log ? t('成功') : t('正常')" />
    <ElOption :value="2" :label="log ? t('失败') : t('停用')" />
  </ElSelect>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  defineProps<{ log?: boolean }>()
  const status = defineModel<number>()
</script>
