<template>
  <pre class="code-pre"><code class="hljs markdown-body" v-html="highlightedCode"></code></pre>
</template>

<script setup lang="ts">
  import hljs from 'highlight.js/lib/common'
  const props = defineProps<{ code: string; language: string }>()
  const highlightedCode = computed(
    () => hljs.highlight(props.code, { language: props.language, ignoreIllegals: true }).value
  )
</script>
<style scoped>
  .code-pre {
    flex: 1;
    min-height: 200px;
    padding: 16px;
    background: var(--el-fill-color-light);
    border-radius: 8px;
    overflow: auto;
    font-size: 14px;
    line-height: 1.5;
    tab-size: 2;
  }
  .code-pre :deep(.hljs-addition) {
    color: var(--el-color-success);
  }
  .code-pre :deep(.hljs-deletion) {
    color: var(--el-color-danger);
  }
</style>
