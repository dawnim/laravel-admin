<template>
  <ElCheckbox
    :model-value="count === keys.length"
    :indeterminate="count > 0 && count < keys.length"
    @click.stop
    @change="toggle(!!$event)"
  >
    {{ label }}
  </ElCheckbox>
  <slot />
  <span v-if="keys.length > 1" class="ml-auto text-xs text-g-500 tabular-nums"
    >{{ count }} / {{ keys.length }}</span
  >
</template>

<script setup lang="ts">
  const { keys } = defineProps<{ keys: string[]; label: string }>()
  const grants = defineModel<string[]>({ required: true })
  const count = computed(() => keys.filter((key) => grants.value.includes(key)).length)

  function toggle(checked: boolean) {
    const next = new Set(grants.value)
    for (const key of keys) {
      if (checked) next.add(key)
      else next.delete(key)
    }
    grants.value = [...next]
  }
</script>
