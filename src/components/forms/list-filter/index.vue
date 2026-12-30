<template>
  <SearchBar v-model="filters" single-row @search="search" @reset="reset">
    <ElFormItem :label="t('关键词')" prop="keyword">
      <ElInput
        v-model.trim="filters.keyword"
        clearable
        :placeholder="placeholder"
        @clear="search"
      />
    </ElFormItem>
    <ElFormItem v-if="!hideStatus" :label="t('状态')" prop="status">
      <StatusFilter v-model="filters.status" :log="log" @change="search" />
    </ElFormItem>
    <slot :search="search" />
  </SearchBar>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'
  import type { Query } from '@/api/resource'
  defineProps<{ placeholder: string; log?: boolean; hideStatus?: boolean }>()
  const emit = defineEmits<{ search: [params: Query]; reset: [] }>()
  const filters = ref<Query>({})
  function search() {
    emit('search', { ...filters.value })
  }
  function reset() {
    filters.value = {}
    emit('reset')
    search()
  }
</script>
