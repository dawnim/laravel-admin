<template>
  <ElSelect v-model="timezone" filterable allow-create default-first-option>
    <ElOption v-for="zone in zones" :key="zone" :value="zone" :label="zone" />
  </ElSelect>
</template>
<script setup lang="ts">
  const timezone = defineModel<string>({ required: true })
  const zones = ['UTC', ...Intl.supportedValuesOf('timeZone')]
</script>
