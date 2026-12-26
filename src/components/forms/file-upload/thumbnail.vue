<template>
  <button
    type="button"
    :aria-label="t('预览') + ' ' + file.name"
    class="flex-c gap-2 max-w-full min-w-0 text-theme cursor-pointer"
    @click="$emit('preview')"
  >
    <img v-if="url" class="rounded-md size-9 object-cover shrink-0" :src="url" alt="" />
    <SvgIcon v-else icon="ri:image-line" class="size-9 p-2 rounded-md bg-theme/10 shrink-0" />
    <span class="truncate">{{ file.name }}</span>
  </button>
</template>
<script setup lang="ts">
  import type { Attachment } from '@/api/attachments'
  import { $t as t } from '@/locales'

  defineProps<{ file: Attachment; url?: string }>()
  defineEmits<{ preview: [] }>()
</script>
