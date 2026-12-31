<template>
  <ElDialog
    v-model="visible"
    :title="t('菜单权限')"
    width="min(640px, 94vw)"
    align-center
    class="el-dialog-border"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @closed="emit('closed')"
  >
    <ElScrollbar height="min(70vh, calc(100dvh - 180px))" :aria-busy="loading">
      <ElSkeleton v-if="loading" animated :rows="10" class="px-1" />
      <ElForm v-else ref="formRef" :model="form" label-position="top" class="px-1">
        <ElFormItem :label="t('数据范围')">
          <ElRadioGroup v-model="form.scope" @change="form.department_ids = []">
            <ElRadio
              v-for="(label, key) in scopes"
              :key="key"
              :value="key"
              :label="label"
              :disabled="key === 'custom' && !canListDepartments"
            />
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem
          v-if="form.scope === 'custom'"
          :label="t('指定部门')"
          prop="department_ids"
          :rules="{ type: 'array', required: true, message: t('请选择部门') }"
        >
          <ElTreeSelect
            v-model="form.department_ids"
            :disabled="!canListDepartments"
            :data="tree"
            multiple
            check-strictly
            show-checkbox
            node-key="id"
            :props="{ label: 'name' }"
            filterable
          />
        </ElFormItem>
        <ElInput v-model="keyword" clearable class="mb-2" :placeholder="t('搜索菜单或权限标识')" />
      </ElForm>
      <ElTree
        v-if="!loading"
        ref="permissionTree"
        class="permission-tree"
        node-key="key"
        :indent="0"
        :key="query"
        :props="{ class: (data) => ({ 'permission-details': data.type === 'details' }) }"
        :data="nodes.rows"
        :default-expand-all="!!query"
        :default-expanded-keys="expandedKeys"
        :auto-expand-parent="false"
        :empty-text="query ? t('暂无数据') : t('暂无可授予的权限')"
      >
        <template #default="{ data }">
          <div
            v-if="data.type === 'details'"
            class="details"
            :class="{ grouped: data.fields.length }"
            @click.stop
          >
            <div v-if="data.fields.length && data.buttons.length" class="grant-row">
              <GrantCheck
                v-model="form.permissions"
                :keys="data.buttonKeys"
                :label="t('按钮权限')"
              />
            </div>
            <ElCheckboxGroup v-if="data.buttons.length" v-model="form.permissions" class="buttons">
              <ElCheckbox
                v-for="button in data.buttons"
                :key="button.key"
                :value="button.key"
                :title="button.key"
                :label="t(button.title)"
              />
            </ElCheckboxGroup>
            <template v-if="data.fields.length">
              <div class="grant-row field-heading">
                <GrantCheck
                  v-model="form.permissions"
                  :keys="data.fieldKeys"
                  :label="t('字段权限')"
                />
                <button
                  type="button"
                  class="field-toggle"
                  :aria-expanded="!!openFields[data.key]"
                  @click="openFields[data.key] = !openFields[data.key]"
                >
                  {{ openFields[data.key] ? t('收起') : t('展开') }}
                  <SvgIcon
                    :icon="openFields[data.key] ? 'ri:arrow-up-s-line' : 'ri:arrow-down-s-line'"
                  />
                </button>
              </div>
              <FieldPermissions
                v-if="openFields[data.key]"
                v-model="form.permissions"
                :fields="data.fields"
              />
            </template>
          </div>
          <div v-else class="grant-row" :title="data.key">
            <GrantCheck v-model="form.permissions" :keys="data.keys" :label="t(data.title)">
              <ElTag v-if="data.type !== 'button'" :type="types[data.type].color" size="small">
                {{ t(types[data.type].label) }}
              </ElTag>
            </GrantCheck>
          </div>
        </template>
      </ElTree>
    </ElScrollbar>
    <template #footer>
      <div class="flex flex-wrap gap-2 items-center justify-end [&_.el-button]:!ml-0">
        <span v-if="!loading" class="mr-auto text-xs text-g-500">{{
          t('已选择 {count} 项', { count: form.permissions.length })
        }}</span>
        <ElButton v-ripple :disabled="!branches.length" @click="toggleExpandAll">
          <template #icon
            ><SvgIcon :icon="expanded ? 'ri:collapse-diagonal-line' : 'ri:expand-diagonal-line'"
          /></template>
          {{ expanded ? t('收起菜单') : t('展开菜单') }}
        </ElButton>
        <ElButton type="primary" :loading="saving" :disabled="loading" @click="save">{{
          t('保存')
        }}</ElButton>
      </div>
    </template>
  </ElDialog>
</template>
<script setup lang="ts">
  import { ElMessage, type ElTree, type FormInstance, type TagProps } from 'element-plus'
  import type { FieldPermission, Menu } from '@/api/auth'
  import FieldPermissions from './FieldPermissions.vue'
  import GrantCheck from './GrantCheck.vue'
  import { roles, departments, departmentTree, type Department, type Role } from '@/api/system'
  import { useAuth } from '@/hooks/core/useAuth'
  import { request } from '@/utils/http'
  import { $t as t } from '@/locales'

  export type Grant = Pick<Role, 'scope' | 'department_ids' | 'permissions'>
  interface Permission extends Pick<Menu, 'key' | 'title' | 'type' | 'field_permissions'> {
    children?: Permission[]
  }
  interface TreeRow extends Omit<Permission, 'children'> {
    keys: string[]
    children?:
      | TreeRow[]
      | {
          type: 'details'
          key: string
          buttons: Permission[]
          buttonKeys: string[]
          fields: FieldPermission[]
          fieldKeys: string[]
        }[]
  }
  const types: Record<string, { label: string; color: TagProps['type'] }> = {
    directory: { label: '目录', color: 'info' },
    page: { label: '菜单', color: 'primary' },
    link: { label: '外链', color: 'success' }
  }
  const { roleId } = defineProps<{ roleId?: number; scopes: Record<string, string> }>()
  const draft = defineModel<Grant>()
  const emit = defineEmits<{ closed: []; updated: [] }>()
  const { hasAuth } = useAuth()
  const canListDepartments = hasAuth('admin.departments.index')
  const visible = ref(true)
  const loading = ref(true)
  const saving = ref(false)
  const formRef = ref<FormInstance>()
  const form = ref<Grant>({ scope: 'self', department_ids: [], permissions: [] })
  const permissions = ref<Permission[]>([])
  const tree = ref<Department[]>([])
  const permissionTree = ref<InstanceType<typeof ElTree>>()
  const keyword = ref('')
  const branches = computed(() =>
    Object.values(permissionTree.value?.store.nodesMap ?? {}).filter(
      (node) => node.visible && !node.isLeaf
    )
  )
  const expanded = computed(
    () => branches.value.length > 0 && branches.value.every((node) => node.expanded)
  )

  function toggleExpandAll() {
    const next = !expanded.value
    for (const node of branches.value) node.expanded = next
  }

  const query = computed(() => keyword.value.trim().toLowerCase())
  const initialFields = reactive<Record<string, boolean>>({})
  const expandedKeys = ref<string[]>([])

  // 搜索仅改变可见项，分组选中只影响当前展示的权限。
  const nodes = computed(() => {
    const matchesFields: Record<string, boolean> = {}
    const matches = (item: Permission) =>
      t(item.title).toLowerCase().includes(query.value) ||
      item.key.toLowerCase().includes(query.value)
    function visit(items: Permission[], showAll = false): TreeRow[] {
      const result: TreeRow[] = []
      for (const item of items) {
        const show = showAll || matches(item)
        const children = item.children || []
        if (item.type === 'directory') {
          const pages = visit(children, show)
          if (pages.length)
            result.push({ ...item, keys: pages.flatMap((p) => p.keys), children: pages })
        } else if (item.type === 'page') {
          const buttons = show ? children : children.filter(matches)
          const fields = (item.field_permissions || []).filter(
            (field) =>
              show ||
              t('字段权限').toLowerCase().includes(query.value) ||
              t(field.title).toLowerCase().includes(query.value) ||
              field.name.toLowerCase().includes(query.value) ||
              Object.values(field.actions).some((key) => key.toLowerCase().includes(query.value))
          )
          const key = item.key + ':details'
          if (fields.length && !show) matchesFields[key] = true
          const buttonKeys = buttons.map((b) => b.key)
          const fieldKeys = fields.flatMap((f) => Object.values(f.actions))
          const keys = [...buttonKeys, ...fieldKeys]
          if (keys.length)
            result.push({
              ...item,
              keys,
              children: [{ type: 'details', key, buttons, buttonKeys, fields, fieldKeys }]
            })
        } else if (show)
          result.push({ key: item.key, title: item.title, type: item.type, keys: [item.key] })
      }
      return result
    }
    return { rows: visit(permissions.value), matchesFields }
  })

  const openFields = computed(() =>
    query.value ? reactive({ ...initialFields, ...nodes.value.matchesFields }) : initialFields
  )
  watch(query, (_, previous) => {
    if (!previous)
      expandedKeys.value = branches.value.filter((n) => n.expanded).map((n) => n.data.key)
  })

  onMounted(async () => {
    try {
      const [grant, allowed, depts] = await Promise.all([
        roleId ? roles.get(roleId) : draft.value,
        request<Permission[]>('/permissions'),
        canListDepartments ? departments.list({ per_page: 0 }) : undefined
      ])
      if (grant)
        form.value = {
          scope: grant.scope,
          department_ids: [...(grant.department_ids || [])],
          permissions: [...(grant.permissions || [])]
        }
      permissions.value = allowed
      if (depts) tree.value = departmentTree(depts.items)
      loading.value = false
    } catch {
      visible.value = false
    }
  })

  async function save() {
    if (saving.value || loading.value) return
    saving.value = true
    try {
      if (!(await formRef.value?.validate().catch(() => false))) return
      if (!roleId) {
        draft.value = form.value
        visible.value = false
        return
      }
      await roles.update(roleId, form.value)
      ElMessage.success(t('保存成功'))
      visible.value = false
      emit('updated')
    } finally {
      saving.value = false
    }
  }
</script>

<style scoped>
  .permission-tree :deep(.el-tree-node__children) {
    margin-left: 18px;
  }
  .permission-tree :deep(.permission-details > .el-tree-node__content) {
    height: auto;
    background: transparent !important;
    cursor: default;
  }
  .permission-tree :deep(.el-checkbox) {
    margin: 0;
    height: auto;
    min-height: 30px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .grant-row,
  .field-toggle,
  .buttons {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .grant-row,
  .details {
    flex: 1;
    min-width: 0;
    padding-right: 4px;
  }
  .details {
    margin-bottom: 6px;
  }
  .grouped {
    padding: 4px 12px 6px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--el-border-radius-base);
  }
  .buttons {
    flex-wrap: wrap;
    gap: 0 18px;
  }
  .buttons + .field-heading {
    margin-top: 6px;
    padding-top: 4px;
    border-top: 1px solid var(--el-border-color-lighter);
  }
  .field-toggle {
    color: var(--el-color-primary);
    font-size: 12px;
    cursor: pointer;
    gap: 2px;
  }
  @media (width < 600px) {
    .permission-tree :deep(.el-tree-node__children) {
      margin-left: 6px;
    }
    .permission-tree :deep(.permission-details .is-leaf) {
      display: none;
    }
    .grouped {
      padding-inline: 6px;
    }
  }
</style>
