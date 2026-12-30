<template>
  <div class="field-table">
    <table :aria-label="t('字段权限')">
      <thead>
        <tr>
          <th scope="col">{{ t('字段') }}</th>
          <th v-for="(label, action) in actions" :key="action" scope="col">{{ t(label) }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="field in fields" :key="field.name">
          <th scope="row" :title="field.name">
            {{ t(field.title) }}
            <small v-if="!grants && field.name !== t(field.title)">{{ field.name }}</small>
          </th>
          <td v-for="(label, action) in actions" :key="action">
            <span v-if="!field.actions[action]" class="text-g-500">—</span>
            <ElCheckbox
              v-else-if="grants"
              :aria-label="t(field.title) + ' · ' + t(label)"
              :title="field.actions[action]"
              :model-value="grants.includes(field.actions[action])"
              :disabled="
                action !== 'read' && action !== 'write' && !grants.includes(field.actions.read!)
              "
              @change="toggle(field, action, !!$event)"
            />
            <button
              v-else
              type="button"
              :aria-label="t(field.title) + ' · ' + t(label)"
              :aria-pressed="active === field.actions[action]"
              :title="field.actions[action]"
              @click="emit('select', field.actions[action])"
            >
              <SvgIcon icon="ri:check-line" />
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
  import type { FieldAction, FieldPermission } from '@/api/auth'
  import { $t as t } from '@/locales'

  defineProps<{ fields: FieldPermission[]; active?: string }>()
  const grants = defineModel<string[]>()
  const emit = defineEmits<{ select: [key: string] }>()
  const actions = { read: '查看', write: '修改', filter: '筛选', sort: '排序', export: '导出' }

  function toggle(field: FieldPermission, action: FieldAction, checked: boolean) {
    const { read, filter, sort, export: download } = field.actions
    const key = field.actions[action]!
    const remove = action === 'read' ? [read, filter, sort, download] : [key]
    grants.value = checked
      ? [...grants.value!, key]
      : grants.value!.filter((k) => !remove.includes(k))
  }
</script>

<style scoped>
  .field-table {
    min-width: 0;
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    text-align: center;
    white-space: normal;
    color: var(--el-text-color-regular);
    font-size: var(--el-font-size-small);
  }
  th {
    font-weight: normal;
    overflow-wrap: anywhere;
    line-height: 1.3;
  }
  th:first-child {
    width: 24%;
    padding-inline: 8px;
    text-align: left;
  }
  thead {
    background: var(--el-fill-color-light);
    color: var(--el-text-color-secondary);
  }
  thead th {
    padding-block: 7px;
  }
  tbody tr + tr {
    border-top: 1px solid var(--el-border-color-lighter);
  }
  small {
    color: var(--el-text-color-secondary);
    font-size: inherit;
  }
  td {
    height: 34px;
    line-height: 1;
    vertical-align: middle;
  }
  td :deep(.el-checkbox),
  button {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  button {
    border-radius: var(--el-border-radius-base);
    color: var(--el-color-primary);
    font-size: 16px;
    cursor: pointer;
  }
  button:hover,
  button[aria-pressed='true'] {
    background: var(--el-color-primary-light-9);
  }
</style>
