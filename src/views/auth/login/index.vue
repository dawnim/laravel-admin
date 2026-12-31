<template>
  <div class="flex w-full h-dvh overflow-auto bg-box">
    <LoginLeftView />
    <div class="relative flex-1 min-w-0">
      <AuthTopBar />
      <section class="auth-right-wrap">
        <div class="form">
          <h3 class="title">{{ t('欢迎回来') }}</h3>
          <p class="sub-title">{{ t('输入您的账号和密码登录') }}</p>
          <ElForm
            ref="formRef"
            :key="locale"
            class="mt-[25px]"
            :model="form"
            :rules="rules"
            @submit.prevent="submit"
          >
            <ElFormItem prop="username">
              <ElInput
                class="custom-height"
                v-model.trim="form.username"
                name="username"
                autocomplete="username"
                :aria-label="t('账号')"
                :placeholder="t('请输入账号')"
              />
            </ElFormItem>
            <ElFormItem prop="password">
              <ElInput
                class="custom-height"
                v-model="form.password"
                name="password"
                type="password"
                autocomplete="current-password"
                :aria-label="t('密码')"
                :placeholder="t('请输入密码')"
                show-password
              />
            </ElFormItem>
            <ElFormItem prop="captcha" v-if="captchaData?.enabled">
              <ElInput
                class="custom-height"
                v-model.trim="form.captcha"
                autocomplete="off"
                :aria-label="t('验证码')"
                :placeholder="t('请输入验证码')"
              >
                <template #append
                  ><button type="button" @click="refreshCaptcha"
                    ><img
                      :src="captchaData.image"
                      :alt="t('刷新验证码')"
                      class="h-9 cursor-pointer" /></button
                ></template>
              </ElInput>
            </ElFormItem>
            <div class="flex-cb mt-2 text-sm">
              <ElCheckbox v-model="form.remember">{{ t('记住登录') }}</ElCheckbox>
            </div>
            <div class="mt-7.5">
              <ElButton
                class="w-full custom-height"
                type="primary"
                native-type="submit"
                :loading="loading"
                v-ripple
                >{{ t('登录') }}</ElButton
              >
            </div>
          </ElForm>
        </div>
      </section>
    </div>
  </div>
</template>
<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { ElNotification, type FormInstance, type FormRules } from 'element-plus'
  import { options } from '@/config/options'
  import { useUserStore } from '@/store/modules/user'
  import { login, captcha, type Login } from '@/api/auth'

  defineOptions({ name: 'Login' })
  const { t, locale } = useI18n()
  const user = useUserStore(),
    router = useRouter(),
    route = useRoute()
  const formRef = ref<FormInstance>()
  const loading = ref(false)
  const form = reactive<Login>({ username: '', password: '', remember: false })
  const rules = computed<FormRules>(() => ({
    username: [{ required: true, message: t('请输入账号'), trigger: 'blur' }],
    password: [{ required: true, message: t('请输入密码'), trigger: 'blur' }],
    captcha: [{ required: true, message: t('请输入验证码'), trigger: 'blur' }]
  }))
  const captchaData = ref<Awaited<ReturnType<typeof captcha>>>()
  async function refreshCaptcha() {
    captchaData.value = await captcha()
    form.captcha_id = captchaData.value.id
    form.captcha = undefined
  }
  onMounted(refreshCaptcha)
  async function submit() {
    if (loading.value) return
    loading.value = true
    try {
      if (!(await formRef.value?.validate().catch(() => false))) return
      const { token } = await login(form)
      user.setToken(token, form.remember)
      const target = route.query.redirect
      await router.replace(typeof target === 'string' && target.startsWith('/') ? target : '/')
      if (user.token)
        ElNotification.success({
          title: t('登录成功'),
          message: t('欢迎回来') + '，' + options.title,
          duration: 2500
        })
    } catch {
      if (captchaData.value?.enabled) await refreshCaptcha()
    } finally {
      loading.value = false
    }
  }
</script>
<style scoped>
  @import './style.css';
</style>
