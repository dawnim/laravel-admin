<template>
  <ElDialog
    v-model="visible"
    :title="t('菜单权限')"
    width="min(600px, 94vw)"
    align-center
    class="el-dialog-border"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @closed="emit('closed')"
  >
    <ElScrollbar height="min(70vh, calc(100dvh - 180px))" v-loading="loading">
      <ElForm ref="formRef" :model="form" label-position="top" class="px-1">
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
        <ElInput
          v-model="keyword"
          clearable
          class="mb-2"
          :placeholder="t('搜索菜单或权限标识')"
          @input="filterPermissions"
        />
      </ElForm>
      <ElTree
        v-if="!loading"
        ref="permissionTree"
        node-key="key"
        :data="permissions"
        :empty-text="keyword ? t('暂无数据') : t('暂无可授予的权限')"
        :filter-node-method="matchesPermission"
        show-checkbox
        :default-checked-keys="form.permissions"
        @check="checkPermissions"
      >
        <template #default="{ data }">
          <div class="flex-c gap-2" :title="data.key">
            <span>{{ t(data.title) }}</span>
            <ElTag :type="types[data.type].color" size="small">
              {{ t(types[data.type].label) }}
            </ElTag>
          </div>
        </template>
      </ElTree>
    </ElScrollbar>
    <template #footer>
      <div class="flex flex-wrap gap-2 justify-end [&_.el-button]:!ml-0">
        <ElButton v-ripple :disabled="loading" @click="toggleExpandAll">
          <template #icon
            ><SvgIcon :icon="expanded ? 'ri:collapse-diagonal-line' : 'ri:expand-diagonal-line'"
          /></template>
          {{ expanded ? t('收起') : t('展开') }}
        </ElButton>
        <ElButton type="primary" :loading="saving" :disabled="loading" @click="save">{{
          t('保存')
        }}</ElButton>
      </div>
    </template>
  </ElDialog>
</template>
<script setup lang="ts">
  import {
    ElMessage,
    type ElTree,
    type FormInstance,
    type FilterNodeMethodFunction,
    type TagProps
  } from 'element-plus'
  import type { Menu } from '@/api/auth'
  import { roles, departments, departmentTree, type Department, type Role } from '@/api/system'
  import { useAuth } from '@/hooks/core/useAuth'
  import { request } from '@/utils/http'
  import { $t as t } from '@/locales'

  export type Grant = Pick<Role, 'scope' | 'department_ids' | 'permissions'>
  interface Permission extends Pick<Menu, 'key' | 'title' | 'type'> {
    children?: Permission[]
  }
  const types: Record<string, { label: string; color: TagProps['type'] }> = {
    directory: { label: '目录', color: 'info' },
    page: { label: '菜单', color: 'primary' },
    button: { label: '按钮', color: 'danger' },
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
  const expanded = ref(false)

  const toggleExpandAll = () => {
    const tree = permissionTree.value
    if (!tree) return

    const nodes = tree.store.nodesMap
    Object.values(nodes).forEach((node) => {
      node.expanded = !expanded.value
    })

    expanded.value = !expanded.value
  }

  function checkPermissions() {
    const tree = permissionTree.value!
    // 例如生产环境未注册代码生成器，编辑其他按钮时保留未展示的授权。
    const hidden = form.value.permissions.filter((key) => !tree.getNode(key))
    form.value.permissions = [...hidden, ...tree.getCheckedKeys(true).map(String)]
  }
  function filterPermissions() {
    permissionTree.value?.filter(keyword.value.trim().toLowerCase())
  }
  const matchesPermission: FilterNodeMethodFunction = (value, _data, node) => {
    for (let current: typeof node | null = node; current?.level; current = current.parent) {
      if (
        t(current.data.title).toLowerCase().includes(value) ||
        current.data.key.toLowerCase().includes(value)
      )
        return true
    }
    return false
  }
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
    if (!(await formRef.value?.validate().catch(() => false))) return
    if (!roleId) {
      draft.value = form.value
      visible.value = false
      return
    }
    saving.value = true
    try {
      await roles.update(roleId, form.value)
      ElMessage.success(t('保存成功'))
      visible.value = false
      emit('updated')
    } finally {
      saving.value = false
    }
  }
</script>
