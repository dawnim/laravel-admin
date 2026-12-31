<!-- 个人中心页面 -->
<template>
  <div class="profile w-full p-0 bg-transparent border-none shadow-none">
    <div class="relative flex-b mt-2.5 max-md:block max-md:mt-1">
      <div class="w-112 shrink-0 mr-5 max-md:w-full max-md:mr-0">
        <div class="art-card-sm relative p-9 max-sm:px-5 pb-6 overflow-hidden text-center">
          <img
            class="absolute top-0 left-0 w-full h-50 object-cover"
            src="@imgs/user/user-bg.jpg?inline"
            alt=""
          />
          <ProfileAvatar :name="form.name" @saved="logs?.refresh()" />
          <h2 class="mt-5 text-xl font-normal truncate">{{ userInfo.username }}</h2>
          <div class="w-75 max-w-full mx-auto mt-2.5 text-left">
            <div class="mt-2.5 flex-c h-6">
              <SvgIcon icon="ri:user-line" class="text-g-700" />
              <span class="ml-2 text-sm truncate">{{ form.name }}</span>
            </div>
            <div class="mt-2.5 flex-c h-6">
              <SvgIcon
                :icon="
                  form.gender === 1
                    ? 'ri:men-line'
                    : form.gender === 2
                      ? 'ri:women-line'
                      : 'ri:genderless-line'
                "
                class="text-g-700"
              />
              <span class="ml-2 text-sm truncate">{{ t(genders[form.gender || 0]) }}</span>
            </div>
            <div class="mt-2.5 flex-c h-6">
              <SvgIcon icon="ri:mail-line" class="text-g-700" />
              <span class="ml-2 text-sm truncate" :title="form.email">{{ form.email }}</span>
            </div>
            <div class="mt-2.5 flex-c h-6">
              <SvgIcon icon="ri:phone-line" class="text-g-700" />
              <span class="ml-2 text-sm truncate">{{ form.phone }}</span>
            </div>
            <div class="mt-2.5 flex-c h-6">
              <SvgIcon icon="ri:dribbble-fill" class="text-g-700" />
              <span class="ml-2 text-sm truncate">{{ userInfo.department || t('未分配') }}</span>
            </div>
          </div>
        </div>

        <ProfileLogs ref="logs" />
      </div>
      <div class="flex-1 overflow-hidden max-md:w-full max-md:mt-3.5">
        <div class="art-card-sm">
          <h1 class="p-4 text-xl font-normal border-b border-g-300">{{ t('基本设置') }}</h1>

          <ElForm
            :model="form"
            class="box-border p-5 profile-fields"
            @submit.prevent="edit"
            ref="ruleFormRef"
            :rules="rules"
            label-width="86px"
            label-position="top"
          >
            <ElRow>
              <ElFormItem :label="t('姓名')" prop="name">
                <ElInput v-model.trim="form.name" maxlength="50" :disabled="!isEdit" />
              </ElFormItem>
              <ElFormItem :label="t('性别')" prop="gender">
                <ElRadioGroup v-model="form.gender" :disabled="!isEdit">
                  <ElRadio v-for="(label, value) in genders" :key="value" :value="value">
                    {{ t(label) }}
                  </ElRadio>
                </ElRadioGroup>
              </ElFormItem>
            </ElRow>

            <ElRow>
              <ElFormItem :label="t('邮箱')" prop="email">
                <ElInput v-model.trim="form.email" maxlength="255" :disabled="!isEdit" />
              </ElFormItem>
              <ElFormItem :label="t('手机')" prop="phone">
                <ElInput v-model.trim="form.phone" maxlength="32" :disabled="!isEdit" />
              </ElFormItem>
            </ElRow>

            <ElFormItem :label="t('个人介绍')" prop="bio" class="h-32">
              <ElInput
                type="textarea"
                :rows="4"
                v-model="form.bio"
                maxlength="500"
                :disabled="!isEdit"
              />
            </ElFormItem>

            <div class="flex-c justify-end [&_.el-button]:!w-27.5">
              <ElButton type="primary" native-type="submit" v-ripple :loading="saving">
                {{ isEdit ? t('保存') : t('编辑') }}
              </ElButton>
            </div>
          </ElForm>
        </div>

        <div class="art-card-sm min-h-128 my-5">
          <h1 class="p-4 text-xl font-normal border-b border-g-300">{{ t('更改密码') }}</h1>

          <ElForm
            :model="pwdForm"
            :rules="pwdRules"
            ref="pwdFormRef"
            class="box-border p-5"
            @submit.prevent="editPwd"
            label-width="86px"
            label-position="top"
          >
            <ElFormItem :label="t('当前密码')" prop="oldPassword">
              <ElInput
                v-model="pwdForm.oldPassword"
                autocomplete="current-password"
                type="password"
                :disabled="!isEditPwd"
                show-password
              />
            </ElFormItem>

            <ElFormItem :label="t('新密码')" prop="newPassword">
              <ElInput
                v-model="pwdForm.newPassword"
                autocomplete="new-password"
                type="password"
                :disabled="!isEditPwd"
                show-password
              />
            </ElFormItem>

            <ElFormItem :label="t('密码安全度')">
              <ElProgress
                :percentage="passwordSafePercent"
                :show-text="false"
                class="w-full"
                status="success"
                :stroke-width="12"
              />
            </ElFormItem>

            <ElFormItem :label="t('确认新密码')" prop="confirmPassword">
              <ElInput
                v-model="pwdForm.confirmPassword"
                autocomplete="new-password"
                type="password"
                :disabled="!isEditPwd"
                show-password
              />
            </ElFormItem>

            <div class="flex-c justify-end [&_.el-button]:!w-27.5">
              <ElButton type="primary" native-type="submit" v-ripple :loading="savingPwd">
                {{ isEditPwd ? t('保存') : t('编辑') }}
              </ElButton>
            </div>
          </ElForm>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import { useUserStore } from '@/store/modules/user'
  import { profile } from '@/api/auth'
  import { request } from '@/utils/http'
  import { validPassword } from '@/utils/password'
  import { $t as t } from '@/locales'
  import ProfileAvatar from './ProfileAvatar.vue'
  import ProfileLogs from './ProfileLogs.vue'

  const userStore = useUserStore()
  const userInfo = computed(() => userStore.info)
  const logs = ref<InstanceType<typeof ProfileLogs>>()
  const genders = ['保密', '男', '女']
  const ruleFormRef = ref<FormInstance>()
  const pwdFormRef = ref<FormInstance>()
  const isEdit = ref(false)
  const isEditPwd = ref(false)
  const saving = ref(false)
  const savingPwd = ref(false)

  function currentProfile() {
    const { name, gender, email, phone, bio } = userInfo.value
    return { name, gender, email, phone, bio }
  }
  const draft = ref(currentProfile())
  const form = computed(() => (isEdit.value ? draft.value : userInfo.value))
  const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })

  const rules = computed<FormRules>(() => ({
    name: [
      { required: true, message: t('请输入姓名'), trigger: 'blur' },
      { min: 2, max: 50, message: t('长度在 2 到 50 个字符'), trigger: 'blur' }
    ],
    gender: [{ required: true, message: t('请选择性别'), trigger: 'change' }],
    email: [
      { required: true, message: t('请输入邮箱'), trigger: 'blur' },
      { type: 'email', message: t('请输入有效邮箱'), trigger: 'blur' }
    ],
    phone: [{ required: true, message: t('请输入手机号'), trigger: 'blur' }]
  }))
  const pwdRules = computed<FormRules>(() => ({
    oldPassword: [{ required: true, message: t('请输入当前密码'), trigger: 'blur' }],
    newPassword: [
      { required: true, message: t('请输入新密码'), trigger: 'blur' },
      {
        validator: (_, value) => validPassword(value),
        message: t('密码至少 6 个字符，最多 72 字节'),
        trigger: 'blur'
      }
    ],
    confirmPassword: [
      { required: true, message: t('请确认新密码'), trigger: 'blur' },
      {
        validator: (_, value) => value === pwdForm.newPassword,
        message: t('两次输入的密码不一致'),
        trigger: 'blur'
      }
    ]
  }))

  const passwordSafePercent = computed(() => {
    const value = pwdForm.newPassword
    if ([...value].length < 6) return 0
    return (
      10 +
      (/\d/.test(value) ? 10 : 0) +
      (/[a-z]/.test(value) ? 10 : 0) +
      (/[A-Z]/.test(value) ? 30 : 0) +
      (/[^\p{L}\p{N}\s]/u.test(value) ? 40 : 0)
    )
  })

  async function edit() {
    if (!isEdit.value) {
      draft.value = currentProfile()
      isEdit.value = true
      return
    }
    if (saving.value) return
    saving.value = true
    try {
      if (!(await ruleFormRef.value?.validate().catch(() => false))) return
      await request('/profile', { method: 'PUT', data: draft.value })
      userStore.info = await profile()
      isEdit.value = false
      ElMessage.success(t('保存成功'))
      await logs.value?.refresh()
    } finally {
      saving.value = false
    }
  }

  async function editPwd() {
    if (!isEditPwd.value) {
      isEditPwd.value = true
      return
    }
    if (savingPwd.value) return
    savingPwd.value = true
    try {
      if (!(await pwdFormRef.value?.validate().catch(() => false))) return
      await request('/password', {
        method: 'PUT',
        data: { old_password: pwdForm.oldPassword, password: pwdForm.newPassword }
      })
      pwdFormRef.value?.resetFields()
      ElMessage.success(t('保存成功'))
      userStore.clear()
    } finally {
      savingPwd.value = false
    }
  }

  onDeactivated(() => {
    isEditPwd.value = false
    pwdFormRef.value?.resetFields()
  })
</script>

<style scoped>
  .profile {
    container-type: inline-size;
  }
  .profile-fields .el-row {
    gap: 0 20px;
  }
  .profile-fields .el-row .el-form-item {
    flex: 1;
    min-width: 0;
    margin-left: 0;
  }
  .profile :deep(.el-form-item--label-top > .el-form-item__label) {
    height: var(--el-component-custom-height);
    line-height: var(--el-component-custom-height);
  }
  @container (width < 904px) {
    .profile > .flex-b {
      display: block;
    }
    .profile > .flex-b > :first-child {
      width: 100%;
      margin-right: 0;
    }
  }
  @container (width < 432px) {
    .profile-fields .el-row .el-form-item {
      flex-basis: 100%;
    }
  }
</style>
