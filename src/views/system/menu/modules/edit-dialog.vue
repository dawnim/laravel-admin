<template>
  <el-dialog
    v-model="visible"
    :title="data ? t('编辑菜单') : t('新增菜单')"
    width="min(820px, 94vw)"
    align-center
    :close-on-click-modal="false"
    :show-close="!saving"
    :close-on-press-escape="!saving"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      :validate-on-rule-change="false"
      label-width="120px"
    >
      <el-form-item :label="t('菜单类型')" prop="type">
        <ElRadioGroup v-model="formData.type" class="menu-types" @change="changeType">
          <ElRadioButton v-for="(type, key) in types" :key="key" :value="key">{{
            type.label
          }}</ElRadioButton>
        </ElRadioGroup>
      </el-form-item>
      <el-form-item :label="t('上级菜单')" prop="parent_key">
        <el-tree-select
          v-model="formData.parent_key"
          :data="parents"
          :render-after-expand="false"
          node-key="key"
          :props="{ label: 'title' }"
          :value-on-clear="''"
          :placeholder="t('顶级菜单')"
          filterable
          check-strictly
          clearable
        />
      </el-form-item>
      <el-row>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('菜单名称')" prop="title">
            <el-input v-model.trim="formData.title" :placeholder="t('请输入菜单名称')" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" v-if="formData.type === 'page' || formData.type === 'directory'">
          <el-form-item prop="path">
            <template #label>
              <MenuLabel :label="t('路由地址')" :tooltip="t('页面路径必须以单个 / 开头')" />
            </template>
            <el-autocomplete
              v-if="formData.type === 'page'"
              v-model="formData.path"
              :fetch-suggestions="suggestPaths"
              class="w-full"
              placeholder="/reports"
              clearable
            />
            <el-input v-else v-model.trim="formData.path" placeholder="/reports" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" v-if="formData.type !== 'button'">
          <el-form-item :label="t('菜单标识')" prop="key">
            <el-input v-model.trim="formData.key" :disabled="!!data" placeholder="reports"
              ><template #prepend>custom.</template></el-input
            >
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" v-if="formData.type !== 'button'">
          <el-form-item :label="t('菜单图标')" prop="icon">
            <IconPicker v-model="formData.icon" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12" v-if="formData.type === 'button'">
          <el-form-item :label="t('权限标识')" prop="key">
            <el-input v-model.trim="formData.key" :disabled="!!data" placeholder="reports.export"
              ><template #prepend>custom.</template></el-input
            >
          </el-form-item>
        </el-col>
        <el-col :span="24" v-if="formData.type === 'link'">
          <el-form-item :label="t('外链地址')" prop="link_url">
            <el-input v-model.trim="formData.link_url" placeholder="https://example.com" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item prop="sort">
            <template #label>
              <MenuLabel :label="t('排序')" :tooltip="t('数字越小越靠前')" />
            </template>
            <el-input-number
              v-model="formData.sort"
              :min="0"
              :placeholder="t('请输入排序')"
              controls-position="right"
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item prop="status">
            <template #label>
              <MenuLabel :label="t('状态')" :tooltip="t('禁用后，该菜单项将不可用')" />
            </template>
            <StatusSwitch v-model="formData.status" />
          </el-form-item>
        </el-col>
        <template v-if="formData.type !== 'button'"
          ><el-col :xs="24" :sm="12">
            <el-form-item prop="is_iframe">
              <template #label>
                <MenuLabel :label="t('是否内嵌')" :tooltip="t('外链模式下有效')" />
              </template>
              <ElSwitch
                v-model="formData.is_iframe"
                :disabled="formData.type !== 'link'"
                :aria-label="t('是否内嵌')"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item prop="is_keep_alive">
              <template #label>
                <MenuLabel :label="t('是否缓存')" :tooltip="t('切换标签时保留页面状态')" />
              </template>
              <ElSwitch
                :model-value="page && formData.is_keep_alive"
                @change="formData.is_keep_alive = !!$event"
                :disabled="!page"
                :aria-label="t('是否缓存')"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item prop="is_hidden">
              <template #label>
                <MenuLabel :label="t('是否隐藏')" :tooltip="t('隐藏菜单，仍可通过路由访问')" />
              </template>
              <ElSwitch v-model="formData.is_hidden" :aria-label="t('是否隐藏')" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item prop="is_fixed_tab">
              <template #label>
                <MenuLabel :label="t('是否固定')" :tooltip="t('固定在标签栏')" />
              </template>
              <ElSwitch
                :model-value="page && formData.is_fixed_tab"
                @change="formData.is_fixed_tab = !!$event"
                :disabled="!page"
                :aria-label="t('是否固定')"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item prop="is_full_page">
              <template #label>
                <MenuLabel :label="t('是否全屏')" :tooltip="t('不显示侧边栏和顶部导航')" />
              </template>
              <ElSwitch
                :model-value="page && formData.is_full_page"
                @change="formData.is_full_page = !!$event"
                :disabled="!page"
                :aria-label="t('是否全屏')"
              />
            </el-form-item>
          </el-col>
        </template>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="visible = false" :disabled="saving">{{ t('取消') }}</el-button>
      <el-button type="primary" @click="handleSubmit" :loading="saving">{{ t('提交') }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import IconPicker from '@/components/forms/icon-picker/index.vue'
  import MenuLabel from '../../MenuLabel.vue'
  import type { Menu } from '@/api/auth'
  import { options } from '@/config/options'
  import { $t as t } from '@/locales'
  import { menuFields, saveMenu } from '../menu'

  const { data, parent, items, types } = defineProps<{
    data?: Menu
    parent?: Menu
    items: Menu[]
    types: Record<string, { label: string }>
  }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ success: [] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  const initialFormData = {
    type: (parent?.type === 'page' ? 'button' : 'directory') as Menu['type'],
    key: '',
    title: '',
    path: '',
    icon: '',
    parent_key: parent?.key ?? '',
    status: 1,
    sort: 100,
    is_iframe: false,
    is_hidden: false,
    is_keep_alive: true,
    is_full_page: false,
    is_fixed_tab: false
  }
  const formData = reactive({
    ...initialFormData,
    ...(data && menuFields(data)),
    key: data?.key.slice(7) ?? '',
    link_url: data?.type === 'link' ? data.path : '',
    path: data && data.type !== 'link' ? data.path : ''
  })
  const page = computed(
    () => formData.type === 'page' || (formData.type === 'link' && formData.is_iframe)
  )
  if (!page.value) formData.is_keep_alive = true

  const rules = computed<FormRules>(() => ({
    title: [{ required: true, message: t('请输入菜单名称'), trigger: 'blur' }],
    path: [{ required: true, message: t('请输入路径'), trigger: 'blur' }],
    key: [
      {
        required: true,
        message: t(formData.type === 'button' ? '请输入权限标识' : '请输入菜单标识'),
        trigger: 'blur'
      }
    ],
    link_url: [{ required: true, message: t('请输入外链地址'), trigger: 'blur' }]
  }))
  function suggestPaths(query: string, done: (items: { value: string }[]) => void) {
    done(
      Object.keys(options.pages)
        .filter(
          (path) =>
            path.toLowerCase().includes(query.toLowerCase()) &&
            !hasMenu((row) => row.path === path && (!data?.id || row.id !== data.id))
        )
        .map((value) => ({ value }))
    )
  }
  function changeType() {
    formData.is_iframe = false
    formRef.value?.clearValidate()
    if (
      formData.type !== 'button' &&
      formData.parent_key &&
      hasMenu((row) => row.key === formData.parent_key && row.type === 'page')
    )
      formData.parent_key = ''
  }
  function hasMenu(matches: (row: Menu) => boolean, nodes: Menu[] = items): boolean {
    return nodes.some((row) => matches(row) || (row.children && hasMenu(matches, row.children)))
  }
  const parents = computed(() => {
    function directories(items: Menu[]): Menu[] {
      return items
        .filter(
          (row) =>
            (row.type === 'directory' || (formData.type === 'button' && row.type === 'page')) &&
            (!data?.id || row.id !== data.id)
        )
        .map((row) => ({ ...row, title: t(row.title), children: directories(row.children || []) }))
    }
    return directories(items)
  })

  async function handleSubmit() {
    if (saving.value) return
    saving.value = true
    try {
      if (!(await formRef.value?.validate().catch(() => false))) return
      const { link_url, ...input } = formData
      input.key = 'custom.' + input.key
      if (input.type === 'link') input.path = link_url
      await saveMenu(input, data?.id)
      emit('success')
      visible.value = false
      ElMessage.success(t('保存成功'))
    } finally {
      saving.value = false
    }
  }
</script>
<style lang="scss" scoped>
  :deep(.el-input-number) {
    width: 100%;
  }
  @media (max-width: 480px) {
    .menu-types {
      gap: 6px;
    }
    .menu-types :deep(.el-radio-button__inner) {
      border-radius: var(--el-border-radius-base);
    }
  }
</style>
