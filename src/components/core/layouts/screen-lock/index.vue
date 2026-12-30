<!-- 锁屏 -->
<template>
  <div class="layout-lock-screen">
    <!-- 锁屏弹窗 -->
    <div v-if="!isLock">
      <ElDialog
        v-model="visible"
        :width="370"
        :show-close="false"
        @open-auto-focus="lockInputRef?.focus()"
        @closed="formRef?.resetFields()"
      >
        <div class="flex-c flex-col">
          <Avatar
            :user-id="userInfo.id"
            :src="userInfo.avatar"
            :alt="userInfo.name || userInfo.username"
            :size="64"
          />
          <div class="mt-7.5 mb-3.5 text-base font-medium">{{ userInfo.username }}</div>
          <ElForm
            ref="formRef"
            :model="formData"
            :rules="rules"
            class="w-[90%]"
            @submit.prevent="handleLock"
          >
            <ElFormItem prop="password">
              <ElInput
                v-model="formData.password"
                type="password"
                :placeholder="$t('请输入锁屏密码')"
                :show-password="true"
                autocomplete="new-password"
                ref="lockInputRef"
                class="w-full mt-9"
              >
                <template #suffix>
                  <ElIcon class="c-p" @click="handleLock">
                    <Lock />
                  </ElIcon>
                </template>
              </ElInput>
            </ElFormItem>
            <ElButton type="primary" class="w-full mt-0.5" @click="handleLock" v-ripple>
              {{ $t('锁定') }}
            </ElButton>
          </ElForm>
        </div>
      </ElDialog>
    </div>

    <!-- 解锁界面 -->
    <div v-else class="unlock-content" @animationend="shaking = false">
      <div class="flex-c flex-col w-80">
        <Avatar
          :user-id="userInfo.id"
          :src="userInfo.avatar"
          :alt="userInfo.name || userInfo.username"
          :size="64"
          class="mt-5"
        />
        <div class="mt-3 mb-3.5 text-base font-medium">
          {{ userInfo.username }}
        </div>
        <ElForm
          ref="unlockFormRef"
          :model="unlockForm"
          :rules="rules"
          class="w-full !px-2.5"
          @submit.prevent="handleUnlock"
        >
          <ElFormItem prop="password">
            <ElInput
              v-model="unlockForm.password"
              type="password"
              :placeholder="$t('请输入解锁密码')"
              :show-password="true"
              autocomplete="new-password"
              ref="unlockInputRef"
              class="mt-5"
              :class="{ 'shake-animation': shaking }"
            >
              <template #suffix>
                <ElIcon class="c-p" @click="handleUnlock">
                  <Unlock />
                </ElIcon>
              </template>
            </ElInput>
          </ElFormItem>

          <ElButton type="primary" class="w-full mt-2" @click="handleUnlock" v-ripple>
            {{ $t('解锁') }}
          </ElButton>
          <div class="w-full text-center">
            <ElButton
              text
              class="mt-2.5 !text-g-600 hover:!text-theme hover:!bg-transparent"
              @click="toLogin"
            >
              {{ $t('返回登录') }}
            </ElButton>
          </div>
        </ElForm>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'

  import Avatar from '@/components/core/base/avatar/index.vue'
  import { Lock, Unlock } from '@element-plus/icons-vue'
  import type { FormInstance, FormRules, InputInstance } from 'element-plus'
  import { useI18n } from 'vue-i18n'
  import { useUserStore } from '@/store/modules/user'
  import { mittBus } from '@/utils/sys'

  // 国际化
  const { t } = useI18n()

  // Store
  const userStore = useUserStore()
  const { info: userInfo, lockPassword, isLock } = storeToRefs(userStore)

  // 响应式数据
  const visible = ref<boolean>(false)
  const lockInputRef = ref<InputInstance>()
  const unlockInputRef = ref<InputInstance>()
  const shaking = ref(false)

  // 表单相关
  const formRef = ref<FormInstance>()
  const unlockFormRef = ref<FormInstance>()

  const formData = reactive({
    password: ''
  })

  const unlockForm = reactive({
    password: ''
  })

  // 表单验证规则
  const rules = computed<FormRules>(() => ({
    password: [
      {
        required: true,
        message: isLock.value ? t('请输入解锁密码') : t('请输入锁屏密码'),
        trigger: 'blur'
      }
    ]
  }))

  // 本地锁屏只遮挡当前界面，不代替服务端认证。
  async function fingerprint(value: string) {
    const bytes = new TextEncoder().encode(value)
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    return btoa(String.fromCharCode(...new Uint8Array(digest)))
  }

  const handleLock = async () => {
    if (!(await formRef.value?.validate().catch(() => false))) return
    lockPassword.value = await fingerprint(formData.password)
    visible.value = false
    formData.password = ''
  }

  const handleUnlock = async () => {
    if (!(await unlockFormRef.value?.validate().catch(() => false))) return
    if ((await fingerprint(unlockForm.password)) === lockPassword.value) {
      lockPassword.value = ''
    } else {
      shaking.value = true
      ElMessage.error(t('密码错误'))
      unlockInputRef.value?.focus()
    }
    unlockForm.password = ''
  }

  const toLogin = userStore.logOut
  const openLockScreen = () => {
    visible.value = true
  }
  watch(unlockInputRef, (input) => input?.focus(), { flush: 'post' })
  onMounted(() => mittBus.on('openLockScreen', openLockScreen))
  onUnmounted(() => mittBus.off('openLockScreen', openLockScreen))
</script>

<style lang="scss" scoped>
  .layout-lock-screen :deep(.el-dialog) {
    border-radius: 10px;
  }

  .unlock-content {
    position: fixed;
    inset: 0;
    z-index: 2500;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background-color: #fff;
    background-image: url('@imgs/lock/bg_light.webp?inline');
    background-size: cover;
    transition: transform 0.3s ease-in-out;
  }

  .dark {
    .unlock-content {
      background-image: url('@imgs/lock/bg_dark.webp?inline');
    }
  }

  @keyframes shake {
    0%,
    100% {
      transform: translateX(0);
    }

    10%,
    30%,
    50%,
    70%,
    90% {
      transform: translateX(-10px);
    }

    20%,
    40%,
    60%,
    80% {
      transform: translateX(10px);
    }
  }

  .shake-animation {
    animation: shake 0.5s ease-in-out;
  }
</style>
