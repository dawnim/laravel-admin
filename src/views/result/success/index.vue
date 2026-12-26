<template>
  <ResultPage
    type="success"
    :title="$t('提交成功')"
    :message="$t('操作已完成。')"
    icon-code="ri:check-fill"
  >
    <template v-if="detail" #content>
      <p>{{ detail }}</p>
    </template>
    <template #buttons>
      <ElButton v-if="canGoBack" type="primary" v-ripple @click="$router.back()">{{
        $t('返回上一页')
      }}</ElButton>
      <ElButton :type="canGoBack ? 'default' : 'primary'" v-ripple @click="$router.push('/')">{{
        $t('返回首页')
      }}</ElButton>
      <ElButton v-ripple @click="print">{{ $t('打印') }}</ElButton>
    </template>
  </ResultPage>
</template>
<script setup lang="ts">
  defineOptions({ name: 'ResultSuccess' })
  const canGoBack = Boolean(window.history.state?.back)
  const detail = window.history.state?.detail
  const print = () => window.print()
</script>
<style scoped>
  :deep(.btn-group) {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 10px;
  }
  .el-button {
    margin: 0;
  }
  @media print {
    :deep(.btn-group) {
      display: none;
    }
  }
</style>
