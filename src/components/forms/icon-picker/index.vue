<template>
  <ElPopover
    v-model:visible="visible"
    trigger="click"
    placement="bottom-start"
    width="min(460px, calc(100vw - 24px))"
    :disabled="disabled"
    @show="load"
    @after-enter="search?.focus()"
    @after-leave="query = ''"
  >
    <template #reference>
      <div class="w-full">
        <ElInput
          :model-value="value"
          :disabled="disabled"
          :placeholder="t('点击选择图标')"
          readonly
          class="picker-input"
          @keydown.enter.prevent="visible = true"
        >
          <template #prepend>
            <div class="w-8 flex-cc">
              <SvgIcon :icon="value || 'ri:search-line'" class="text-lg" />
            </div>
          </template>
          <template #suffix>
            <button
              v-if="value && !disabled"
              type="button"
              :aria-label="t('清除图标')"
              class="flex-cc cursor-pointer hover:text-theme"
              @click.stop="select('')"
            >
              <SvgIcon icon="ri:close-circle-line" class="text-base" />
            </button>
          </template>
        </ElInput>
      </div>
    </template>
    <ElInput
      ref="search"
      v-model="query"
      :placeholder="t('搜索图标或输入图标名')"
      clearable
      class="mb-3"
      @keydown.enter.prevent="chooseFirst"
    >
      <template #prefix><SvgIcon icon="ri:search-line" /></template>
    </ElInput>
    <div class="picker-list" :key="term">
      <template v-if="term">
        <IconGrid v-if="results.length" :icons="results" :selected="value" @pick="select" />
        <ElButton v-else-if="custom" link type="primary" @click="select(term)">
          {{ t('使用图标') }} {{ term }}
        </ElButton>
        <p v-else class="text-center text-g-500 py-8">{{ t('未找到相关图标') }}</p>
      </template>
      <ElCollapse v-else v-model="active" accordion>
        <ElCollapseItem
          v-for="(names, key) in groups"
          :key="key"
          :title="key === '常用图标' ? t(key) : t(`iconCategory.${key}`, key)"
          :name="key"
        >
          <IconGrid v-if="active === key" :icons="names" :selected="value" @pick="select" />
        </ElCollapseItem>
      </ElCollapse>
    </div>
  </ElPopover>
</template>

<script setup lang="ts">
  import type { InputInstance } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import IconGrid from './IconGrid.vue'

  const { t } = useI18n()

  defineProps<{ disabled?: boolean }>()
  const value = defineModel<string>()
  const visible = ref(false)
  const search = useTemplateRef<InputInstance>('search')
  const query = ref('')
  const active = ref('常用图标')
  // 保留字面量，构建时将内置菜单图标选入首屏。
  const common = [
    'ri:dashboard-line',
    'ri:settings-3-line',
    'ri:user-settings-line',
    'ri:shield-user-line',
    'ri:organization-chart',
    'ri:briefcase-line',
    'ri:menu-line',
    'ri:folder-image-line',
    'ri:settings-4-line',
    'ri:folder-download-line',
    'ri:file-download-line',
    'ri:computer-line',
    'ri:server-line',
    'ri:database-2-line',
    'ri:table-line',
    'ri:login-circle-line',
    'ri:file-list-3-line',
    'ri:mail-line',
    'ri:stack-line',
    'ri:archive-2-line',
    'ri:tools-line',
    'ri:timer-line',
    'ri:code-s-slash-line',
    'ri:article-line'
  ]
  const groups = shallowRef<Record<string, string[]>>({ 常用图标: common })
  async function load() {
    active.value = '常用图标'
    const { categories } = await import('@iconify-json/ri/metadata.json')
    groups.value = {
      常用图标: common,
      ...Object.fromEntries(
        Object.entries(categories).map(([key, names]) => [key, names.map((name) => 'ri:' + name)])
      )
    }
  }
  const icons = computed(() => [...new Set(Object.values(groups.value).flat())])
  const term = computed(() => query.value.trim().toLowerCase())
  const results = computed(() =>
    icons.value.filter((name) => name.includes(term.value)).slice(0, 100)
  )
  const custom = computed(
    () => !term.value.startsWith('ri:') && /^[a-z0-9-]+:[a-z0-9-]+$/.test(term.value)
  )

  function chooseFirst() {
    if (results.value.length) select(results.value[0])
    else if (custom.value) select(term.value)
  }

  function select(icon: string) {
    value.value = icon
    visible.value = false
  }
</script>

<style scoped>
  .picker-input:not(.is-disabled) :deep(.el-input__inner) {
    cursor: pointer;
  }
  .picker-list {
    height: min(300px, 36vh);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
</style>
