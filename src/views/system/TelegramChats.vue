<template>
  <ElSelect
    v-model="selected"
    :multiple="multiple"
    value-on-clear=""
    filterable
    clearable
    automatic-dropdown
    default-first-option
    :reserve-keyword="false"
    :allow-create="!choices.has(query) && chatID.test(query)"
    :filter-method="(value: string) => (query = value.trim().toLowerCase())"
    :placeholder="t('选择群组或输入群 ID')"
    :no-data-text="t('可获取群组，或输入群 ID 后按回车')"
    @paste="paste"
  >
    <ElOption v-for="[id, title] in filtered" :key="id" :value="id" :label="title || id">
      <div class="flex-c gap-3">
        <span class="truncate">{{ title || id }}</span>
        <span v-if="title" class="text-xs text-g-500 ml-auto">{{ id }}</span>
      </div>
    </ElOption>
  </ElSelect>
</template>

<script setup lang="ts">
  import { $t as t } from '@/locales'

  const props = defineProps<{ choices: Map<string, string>; multiple: boolean }>()
  const ids = defineModel<string>({ required: true })
  const query = ref('')
  const chatID = computed(() =>
    props.multiple ? /^(-?[1-9]\d{0,18}|@[a-z0-9_]{1,63})$/ : /^-[1-9]\d{0,18}$/
  )
  const filtered = computed(() =>
    [...props.choices].filter(
      ([id, title]) =>
        chatID.value.test(id) &&
        (id.includes(query.value) || title.toLowerCase().includes(query.value))
    )
  )
  const selected = computed({
    get: () => (props.multiple ? ids.value.split(',').filter(Boolean) : ids.value),
    set: (values: string[] | string) => {
      ids.value = Array.isArray(values)
        ? [...new Set(values.map((id) => id.trim().toLowerCase()))].join(',')
        : values.trim()
    }
  })

  function paste(event: ClipboardEvent) {
    const values = event.clipboardData
      ?.getData('text')
      .toLowerCase()
      .split(/[,，\s]+/)
      .filter(Boolean)
    if (!values?.length || !values.every((value) => chatID.value.test(value))) return
    if (!props.multiple && values.length > 1) return
    event.preventDefault()
    selected.value = Array.isArray(selected.value) ? selected.value.concat(values) : values[0]
  }
</script>
