<template>
  <div class="art-full-height">
    <div class="box-border flex gap-4 h-full max-md:block max-md:gap-0 max-md:h-auto">
      <div
        v-if="hasAuth('admin.departments.index')"
        class="flex-shrink-0 w-[clamp(176px,16vw,256px)] h-full max-md:w-full max-md:h-auto max-md:mb-5"
      >
        <ElCard class="tree-card art-card-xs flex flex-col h-full mt-0" shadow="never">
          <template #header>
            <b>{{ t('部门列表') }}</b>
          </template>
          <ElInput
            v-model="departmentSearch"
            :placeholder="t('搜索部门')"
            clearable
            class="mb-3"
            @input="departmentRef?.filter($event)"
          />
          <ElScrollbar max-height="calc(100% - 52px)">
            <ElTree
              ref="departmentRef"
              :data="[{ name: t('全部部门'), id: 0, children: tree }]"
              :props="{ label: 'name' }"
              :filter-node-method="
                (value, node) => node.name.toLowerCase().includes(value.trim().toLowerCase())
              "
              node-key="id"
              default-expand-all
              highlight-current
              @node-click="filterDepartment"
            />
          </ElScrollbar>
        </ElCard>
      </div>

      <div class="flex flex-col flex-grow min-w-0">
        <!-- 搜索栏 -->
        <DirectorySearch resource="users" @search="apply" @reset="reset" />

        <ElCard class="flex flex-col flex-1 min-h-0 art-table-card" shadow="never">
          <!-- 表格头部 -->
          <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
            <template #left>
              <ElSpace wrap>
                <ElButton v-if="can('store')" @click="open()" v-ripple>
                  <template #icon>
                    <SvgIcon icon="ri:add-fill" />
                  </template>
                  {{ t('新增') }}
                </ElButton>
                <ElButton v-if="can('destroy') && selected.length" @click="remove()" v-ripple>
                  <template #icon>
                    <SvgIcon icon="ri:delete-bin-5-line" />
                  </template>
                  {{ t('删除') }}
                </ElButton>
              </ElSpace>
            </template>
          </TableHeader>

          <!-- 表格 -->
          <DataTable
            row-key="id"
            :loading="loading"
            :data="rows"
            :columns="columns"
            :pagination="pagination"
            @sort-change="sort"
            @selection-change="select"
            @pagination:size-change="resize"
            @pagination:current-change="load"
          >
            <!-- 操作列 -->
            <template #status="{ row }"
              ><StatusSwitch
                v-if="can('update') && !row.read_only && can('status')"
                :model-value="row.status"
                :save="(value: number) => setStatus(row.id, value)" /><StatusTag
                v-else
                :status="row.status"
            /></template>
            <template #home_path="{ row }">
              <ElTag type="warning" disable-transitions>{{ homeLabel(row.home_path) }}</ElTag>
            </template>
            <template #operation="{ row }">
              <div class="flex gap-2" v-if="manageable(row)">
                <ActionButton v-if="can('update')" type="secondary" @click="open(row.id)" />
                <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" />
                <ElDropdown v-if="canSetHome || canSetPassword || can('cache')">
                  <IconButton
                    icon="ri:more-2-fill"
                    :aria-label="t('更多')"
                    class="!size-8 bg-g-200 dark:bg-g-300/45 text-sm"
                  />
                  <template #dropdown>
                    <ElDropdownMenu>
                      <ElDropdownItem v-if="canSetHome" @click="open(row.id, 'home')">
                        <div class="flex-c gap-2">
                          <SvgIcon icon="ri:home-office-line" /><span>{{ t('设置首页') }}</span>
                        </div>
                      </ElDropdownItem>
                      <ElDropdownItem v-if="canSetPassword" @click="changePassword(row.id)">
                        <div class="flex-c gap-2">
                          <SvgIcon icon="ri:key-line" /><span>{{ t('修改密码') }}</span>
                        </div>
                      </ElDropdownItem>
                      <ElDropdownItem v-if="can('cache')" @click="clearCache(row)">
                        <div class="flex-c gap-2">
                          <SvgIcon icon="ri:eraser-line" /><span>{{ t('清理缓存') }}</span>
                        </div>
                      </ElDropdownItem>
                    </ElDropdownMenu>
                  </template>
                </ElDropdown>
              </div>
              <ElTag v-else type="info">{{ t('只读') }}</ElTag>
            </template>
          </DataTable>
        </ElCard>
      </div>
    </div>
    <UserEditDialog
      v-if="mode === 'profile'"
      :resource="resource"
      :options="options"
      @roles-change="ensureHome"
    />
    <WorkDialog v-else :resource="resource" :homes="availableHomes" :loading="!options" />
  </div>
</template>
<script setup lang="ts">
  import DirectorySearch from './DirectorySearch.vue'
  import UserEditDialog, { type UserFields, type UserOptions } from './user/modules/edit-dialog.vue'
  import WorkDialog from './user/modules/work-dialog.vue'
  import { users, departments, departmentTree, type Department } from '@/api/system'
  import { clearCache } from '@/utils/ui/clearCache'
  import { validPassword } from '@/utils/password'
  import { request } from '@/utils/http'
  import { useList } from '@/composables/useList'
  import { useResource } from '@/composables/useResource'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { useMenuStore } from '@/store/modules/menu'
  import { HOME_PAGE_PATH } from '@/router'
  import type { AppRouteRecord } from '@/types/router'
  import { useAuth } from '@/hooks/core/useAuth'
  import type { Query } from '@/api/resource'
  import { ElMessage, ElMessageBox, type ElTree } from 'element-plus'
  import { dateLabel } from '@/utils/format'
  import { $t as t } from '@/locales'
  const menu = useMenuStore()
  function pages(items: AppRouteRecord[]): AppRouteRecord[] {
    return items.flatMap((item) =>
      item.children ? pages(item.children) : item.meta.link || item.meta.isIframe ? [] : [item]
    )
  }
  const homes = computed(() => pages(menu.menuList))
  const availableHomes = computed(() => {
    const allowed = new Set(
      (options.value?.roles || [])
        .filter((role) => role.status === 1 && form.value.role_ids?.includes(role.id))
        .flatMap((role) => role.permissions || [])
    )
    return homes.value.filter(
      (page) => page.path === HOME_PAGE_PATH || allowed.has(String(page.name) + '.index')
    )
  })
  function ensureHome() {
    if (!availableHomes.value.some((page) => page.path === form.value.home_path))
      form.value.home_path = HOME_PAGE_PATH
  }
  function manageable(row: { read_only?: boolean }) {
    return !row.read_only
  }
  const { hasAuth } = useAuth()
  const departmentSearch = ref('')
  const options = shallowRef<UserOptions>()
  const departmentRef = useTemplateRef<InstanceType<typeof ElTree>>('departmentRef')
  const tree = ref<Department[]>([])
  const { rows, loading, load, search, resize, sort, pagination, filters } = useList(users.list)
  const resource = useResource<UserFields>(
    'users',
    () => ({
      username: '',
      avatar: '',
      avatar_id: undefined,
      home_path: HOME_PAGE_PATH,
      gender: 0,
      remark: '',
      confirm: undefined,
      password: undefined,
      name: '',
      phone: '',
      email: '',
      status: 1,
      department_id: undefined,
      role_ids: [],
      position_ids: []
    }),
    load
  )
  const { setStatus, can, select, selected, remove, form, id, visible, edit } = resource
  const canSetHome = computed(() => can('update') && can('home'))
  const canSetPassword = computed(() => can('update') && can('password'))
  const departmentId = computed(() => Number(filters.value.department_id || 0))
  function apply(params: Query) {
    return search({ ...params, department_id: departmentId.value || undefined })
  }
  function reset() {
    filters.value = { ...filters.value, department_id: undefined }
    departmentSearch.value = ''
    departmentRef.value?.filter('')
    departmentRef.value?.setCurrentKey(0)
  }
  function filterDepartment(row: Department) {
    return search({ ...filters.value, department_id: row.id || undefined })
  }
  async function getDeptList() {
    if (!hasAuth('admin.departments.index')) return
    tree.value = departmentTree((await departments.list({ per_page: 0 })).items)
    await nextTick()
    departmentRef.value?.filter(departmentSearch.value)
    departmentRef.value?.setCurrentKey(departmentId.value)
  }
  if (useRoute().meta.keepAlive) onActivated(getDeptList)
  else onMounted(getDeptList)
  async function changePassword(userId: number) {
    const input = await ElMessageBox.prompt(t('请输入新密码'), t('提示'), {
      type: 'warning',
      inputType: 'password',
      confirmButtonText: t('确定'),
      cancelButtonText: t('取消'),
      inputValidator: (value) => validPassword(value || '') || t('密码至少 6 个字符，最多 72 字节')
    }).catch(() => null)
    if (!input) return
    await request('/users/' + userId, { method: 'PATCH', data: { password: input.value } })
    ElMessage.success(t('保存成功'))
  }

  type Mode = 'profile' | 'home'
  const mode = ref<Mode>('profile')
  async function open(record?: number, action: Mode = 'profile') {
    mode.value = action
    options.value = undefined
    try {
      const [, data] = await Promise.all([
        edit(record, { department_id: departmentId.value || undefined }),
        request<UserOptions>('/users/options', {
          params: { action: record ? 'update' : 'store', user_id: record }
        })
      ])
      if (id.value !== record || !visible.value) return
      options.value = data
      if (!record && !data.departments.some((d) => d.id === departmentId.value)) {
        form.value.department_id = undefined
      }
    } catch {
      if (id.value === record) visible.value = false
    }
  }

  function homeLabel(path: string) {
    path ||= HOME_PAGE_PATH
    const page = homes.value.find((page) => page.path === path)
    return page ? t(page.meta.title) : path
  }
  const { columns, columnChecks } = useTableColumns(() => [
    ...(can('destroy')
      ? [{ type: 'selection' as const, width: 48, selectable: manageable, visible: false }]
      : []),
    { type: 'index', label: t('序号'), width: 60 },
    {
      prop: 'avatar',
      label: t('用户名'),
      minWidth: 200,
      displayType: 'imageAndText',
      primaryText: 'username',
      secondaryText: 'email'
    },
    { prop: 'name', label: t('姓名'), minWidth: 115, visible: false },
    {
      prop: 'phone',
      label: t('手机号'),
      width: 120,
      formatter: (row) => row.phone || '—'
    },
    {
      prop: 'department',
      label: t('部门'),
      minWidth: 150,
      formatter: (row) => row.department || t('未分配')
    },
    {
      prop: 'roles',
      label: t('角色'),
      minWidth: 132,
      visible: false,
      showOverflowTooltip: true,
      formatter: (row) => row.roles?.join('、') || '—'
    },
    { prop: 'status', label: t('状态'), useSlot: true, width: 80 },
    { prop: 'home_path', label: t('首页'), width: 100, useSlot: true },
    {
      prop: 'last_login_at',
      sortable: 'custom',
      label: t('上次登录'),
      width: 170,
      formatter: (row) => dateLabel(row.last_login_at)
    },
    { prop: 'remark', label: t('备注'), minWidth: 160, showOverflowTooltip: true, visible: false },
    {
      prop: 'operation',
      label: t('操作'),
      width: 140,
      fixed: 'right',
      useSlot: true,
      visible: can('update') || can('destroy') || can('cache')
    }
  ])
</script>
<style scoped>
  .tree-card :deep(.el-card__body) {
    height: calc(100% - 62px);
  }
  @media (max-width: 767px) {
    .tree-card :deep(.el-card__body) {
      max-height: 176px;
      overflow: auto;
    }
  }
</style>
