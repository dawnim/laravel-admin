<template>
  <div v-if="buttons || fields" class="permission-details">
    <div v-if="buttons" class="group-row">
      <span>{{ t('按钮权限') }}</span>
      <div class="flex flex-wrap items-center gap-1.5">
        <div
          v-for="button in page.children"
          :key="button.key"
          class="inline-flex items-center gap-1"
        >
          <ElCheckbox
            v-if="button.id && canDelete"
            :aria-label="t(button.title)"
            :model-value="selected.includes(button.id)"
            @change="emit('select', button)"
          />
          <ElButton
            size="small"
            plain
            :type="active === button.key ? 'primary' : ''"
            :aria-pressed="active === button.key"
            :title="button.key"
            @click="active = button.key"
          >
            {{ t(button.title) }}
          </ElButton>
          <template v-if="button.id">
            <StatusSwitch
              v-if="canEdit"
              :label="t(button.title) + ' · ' + t('状态')"
              :model-value="button.status"
              :save="(status: number) => setStatus(button, status)"
            />
            <StatusTag v-else :status="button.status" />
            <ActionButton v-if="canEdit" type="secondary" @click="emit('edit', button)" />
            <ActionButton v-if="canDelete" type="error" @click="emit('remove', button.id)" />
          </template>
        </div>
      </div>
    </div>
    <div v-if="fields && page.field_permissions" class="group-row">
      <span>{{ t('字段权限') }}</span>
      <FieldPermissions
        class="max-w-[400px]"
        :fields="page.field_permissions"
        :active="active"
        @select="active = $event"
      />
    </div>
    <div
      v-if="active && (current ? buttons : fields && selectedField)"
      class="key-row flex items-center gap-2"
      aria-live="polite"
    >
      <span>{{ t('权限标识') }}</span>
      <ElLink :title="t('复制权限标识')" @click="copy(active)">
        <code>{{ active }}</code
        ><SvgIcon icon="ri:file-copy-line" class="ml-2" />
      </ElLink>
      <span v-if="!current?.id" class="inline-flex items-center gap-1">
        <SvgIcon icon="ri:lock-line" />{{ t('代码只读') }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { Menu } from '@/api/auth'
  import { $t as t } from '@/locales'
  import { useCopy } from '@/composables/useCopy'
  import FieldPermissions from '../../FieldPermissions.vue'

  const { page } = defineProps<{
    page: Menu
    buttons: boolean
    fields: boolean
    selected: number[]
    canEdit: boolean
    canDelete: boolean
    setStatus: (row: Menu, status: number) => Promise<void>
  }>()
  const active = defineModel<string>('active')
  const emit = defineEmits<{ select: [button: Menu]; edit: [button: Menu]; remove: [id: number] }>()
  const current = computed(() => page.children?.find((button) => button.key === active.value))
  const selectedField = computed(() =>
    page.field_permissions?.some((field) => Object.values(field.actions).includes(active.value!))
  )
  const copy = useCopy()
</script>

<style scoped>
  .permission-details {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 12px;
    padding: 6px 8px;
    font-size: var(--el-font-size-small);
    white-space: normal;
  }
  .permission-details > div {
    grid-column: 1 / -1;
  }
  .permission-details > div + div {
    padding-top: 10px;
    margin-top: 10px;
    border-top: 1px solid var(--el-border-color-lighter);
  }
  .permission-details > div > span {
    line-height: 24px;
    color: var(--el-text-color-secondary);
  }
  .group-row {
    display: grid;
    grid-template-columns: subgrid;
    row-gap: 4px;
  }
  .group-row :deep(table) {
    table-layout: auto;
    font-size: clamp(12px, 4cqw, var(--el-font-size-small));
  }
  .group-row :deep(thead th) {
    padding: 4px 1px;
    white-space: nowrap;
  }
  .group-row :deep(th:first-child) {
    padding-inline: 0;
  }
  @container (width < 640px) {
    .permission-details {
      grid-template-columns: minmax(0, 1fr);
      padding-inline: 0;
    }
    .key-row {
      flex-wrap: wrap;
      overflow-wrap: anywhere;
    }
  }
</style>
