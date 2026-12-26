<template>
  <ResultPage
    type="fail"
    :title="$t('提交失败')"
    :message="$t('请核对信息后重新提交。')"
    icon-code="ri:close-fill"
  >
    <template v-if="errors?.length" #content>
      <p v-for="(error, index) in errors" :key="index">
        <SvgIcon icon="ri:close-circle-line" class="text-red-500 mr-1 shrink-0" />
        <span>{{ error }}</span>
      </p>
    </template>
    <template #buttons>
      <ElButton v-if="canGoBack" type="primary" v-ripple @click="$router.back()">{{
        $t('返回修改')
      }}</ElButton>
      <ElButton :type="canGoBack ? 'default' : 'primary'" v-ripple @click="$router.push('/')">{{
        $t('返回首页')
      }}</ElButton>
    </template>
  </ResultPage>
</template>
<script setup lang="ts">
  defineOptions({ name: 'ResultFail' })
  const canGoBack = Boolean(window.history.state?.back)
  const errors = window.history.state?.errors as string[] | undefined
</script>
