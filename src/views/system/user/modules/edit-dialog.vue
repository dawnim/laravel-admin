<template>
  <FormDialog
    v-model="visible"
    :title="id ? t('编辑管理员') : t('新增管理员')"
    width="min(800px,94vw)"
    :saving="saving"
    :reading="reading || !options"
    @submit="save"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="100px"
      :validate-on-rule-change="false"
      @submit.prevent="save"
    >
      <el-form-item :label="t('头像')" prop="avatar">
        <ImageInput v-model="form.avatar" v-model:attachment-id="form.avatar_id" avatar />
      </el-form-item>
      <el-row>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('用户名')" prop="username">
            <el-input v-model.trim="form.username" autocomplete="off" maxlength="64" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('真实姓名')" prop="name">
            <el-input v-model.trim="form.name" maxlength="100" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row v-if="!id">
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('密码')" prop="password">
            <el-input
              type="password"
              autocomplete="new-password"
              v-model="form.password"
              show-password
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('确认密码')" prop="confirm">
            <el-input
              type="password"
              autocomplete="new-password"
              v-model="form.confirm"
              show-password
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('邮箱')" prop="email">
            <el-input v-model.trim="form.email" maxlength="255" :placeholder="t('请输入邮箱')" />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('手机号')" prop="phone">
            <el-input v-model.trim="form.phone" maxlength="32" :placeholder="t('请输入手机号')" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('部门')" prop="department_id">
            <el-tree-select
              v-model="form.department_id"
              :data="assignable"
              :props="{ label: 'name' }"
              node-key="id"
              filterable
              :placeholder="t('请选择部门')"
              :render-after-expand="false"
              check-strictly
              clearable
            />
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('角色')" prop="role_ids">
            <el-select
              v-model="form.role_ids"
              :disabled="!can('roles')"
              multiple
              clearable
              filterable
              :placeholder="t('请选择角色')"
              @change="emit('rolesChange')"
            >
              <el-option
                v-for="role in options?.roles"
                :key="role.id"
                :value="role.id"
                :label="optionName(role)"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('岗位')" prop="position_ids">
            <el-select
              v-model="form.position_ids"
              multiple
              clearable
              filterable
              :placeholder="t('请选择岗位')"
            >
              <el-option
                v-for="post in options?.positions"
                :key="post.id"
                :value="post.id"
                :label="optionName(post)"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :xs="24" :sm="12">
          <el-form-item :label="t('性别')" prop="gender">
            <ElRadioGroup v-model="form.gender">
              <ElRadio :value="0">{{ t('保密') }}</ElRadio>
              <ElRadio :value="1">{{ t('男') }}</ElRadio>
              <ElRadio :value="2">{{ t('女') }}</ElRadio>
            </ElRadioGroup>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item :label="t('状态')" prop="status">
            <StatusSwitch v-model="form.status" :disabled="!!id && !can('status')" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row>
        <el-col :span="24">
          <el-form-item :label="t('备注')" prop="remark">
            <el-input
              v-model="form.remark"
              maxlength="255"
              type="textarea"
              :rows="3"
              :placeholder="t('请输入备注')"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
  </FormDialog>
</template>

<script setup lang="ts">
  import type { FormRules } from 'element-plus'
  import { departmentTree, type Entity, type Department, type AdminUser } from '@/api/system'
  import type { useResource } from '@/composables/useResource'
  import FormDialog from '@/components/forms/edit-dialog/index.vue'
  import { validPassword } from '@/utils/password'
  import { $t as t } from '@/locales'

  export type UserFields = Partial<AdminUser> & {
    password?: string
    confirm?: string
    avatar_id?: number
  }
  export type UserResource = ReturnType<typeof useResource<UserFields>>
  type Option = Pick<Entity, 'id' | 'name' | 'status'> & { permissions?: string[] }
  export type UserOptions = {
    roles: Option[]
    positions: Option[]
    departments: Department[]
    unassigned: boolean
  }
  const { resource, options } = defineProps<{
    resource: UserResource
    options?: UserOptions
  }>()
  const { can, form, formRef, id, visible, saving, reading, submit } = resource
  const assignable = computed(() => {
    if (!options) return []
    const tree = departmentTree(options.departments)
    return options.unassigned ? [{ id: 0, name: t('未分配') }, ...tree] : tree
  })
  function optionName(item: Option) {
    return item.status === 1 ? item.name : item.name + ' (' + t('停用') + ')'
  }
  const emit = defineEmits<{ rolesChange: [] }>()

  const rules = computed<FormRules>(() => ({
    username: [
      { required: true, message: t('请输入用户名'), trigger: 'blur' },
      { min: id.value ? 1 : 2, message: t('用户名至少 2 个字符'), trigger: 'blur' }
    ],
    name: [{ required: true, message: t('请输入姓名'), trigger: 'blur' }],
    password: [
      { required: true, message: t('请输入密码'), trigger: 'blur' },
      {
        validator: (_, value) => !value || validPassword(value),
        message: t('密码至少 6 个字符，最多 72 字节'),
        trigger: 'blur'
      }
    ],
    confirm: [
      { required: true, message: t('请确认密码'), trigger: 'blur' },
      {
        validator: (_, value) => !value || value === form.value.password,
        message: t('两次输入的密码不一致'),
        trigger: 'blur'
      }
    ],
    email: [{ type: 'email', message: t('请输入有效邮箱'), trigger: 'blur' }],
    department_id: [{ required: true, message: t('请选择部门'), trigger: 'change' }],
    role_ids: [
      {
        type: 'array',
        required: !id.value && can('roles') && !!options?.roles.length,
        message: t('请选择角色'),
        trigger: 'change'
      }
    ]
  }))

  function save() {
    if (options)
      return submit({
        ...form.value,
        confirm: undefined,
        password: form.value.password || undefined
      })
  }
</script>
