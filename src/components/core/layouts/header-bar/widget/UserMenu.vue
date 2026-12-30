<!-- 用户菜单 -->
<template>
  <ElPopover
    v-model:visible="menuOpen"
    placement="bottom-end"
    :width="240"
    :hide-after="100"
    :offset="10"
    :trigger="menuOpen ? 'hover' : 'click'"
    :show-arrow="false"
    popper-class="user-menu-popover"
    popper-style="padding: 5px 16px;"
  >
    <template #reference>
      <button
        type="button"
        @mousemove="menuOpen = true"
        class="flex-cc rounded-full mr-5 c-p max-sm:mr-4"
        :aria-label="$t('用户菜单')"
      >
        <Avatar
          :user-id="userInfo.id"
          :src="userInfo.avatar"
          :alt="userInfo.name || userInfo.username"
          :size="34"
          class="max-sm:!size-6.5"
        />
      </button>
    </template>
    <template #default>
      <div class="pt-3">
        <div class="flex-c pb-1 px-0">
          <Avatar
            :user-id="userInfo.id"
            :src="userInfo.avatar"
            :alt="userInfo.name || userInfo.username"
            :size="40"
            class="mr-3"
          />
          <div class="w-[calc(100%-60px)] h-full">
            <span class="block text-sm font-medium text-g-800 truncate">{{
              userInfo.username
            }}</span>
            <span class="block mt-0.5 text-xs text-g-500 truncate">{{
              userInfo.email || userInfo.name
            }}</span>
          </div>
        </div>
        <div class="py-4 mt-3 border-t border-g-300/80" @click="menuOpen = false">
          <button type="button" class="btn-item" @click="router.push('/profile')">
            <SvgIcon icon="ri:user-3-line" />
            <span>{{ $t('个人中心') }}</span>
          </button>
          <button
            v-if="hasAuth('admin.cache.destroy')"
            type="button"
            class="btn-item"
            @click="clearCache('system')"
          >
            <SvgIcon icon="ri:eraser-line" />
            <span>{{ $t('清理缓存') }}</span>
          </button>
          <button type="button" class="btn-item" @click="mittBus.emit('openLockScreen')">
            <SvgIcon icon="ri:lock-line" />
            <span>{{ $t('锁定屏幕') }}</span>
          </button>
          <div class="w-full h-px my-2 bg-g-300/80"></div>
          <button type="button" class="log-out c-p w-full" @click="loginOut">
            {{ $t('退出登录') }}
          </button>
        </div>
      </div>
    </template>
  </ElPopover>
</template>

<script setup lang="ts">
  import Avatar from '@/components/core/base/avatar/index.vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import { ElMessageBox } from 'element-plus'
  import { useUserStore } from '@/store/modules/user'
  import { useAuth } from '@/hooks/core/useAuth'
  import { clearCache } from '@/utils/ui/clearCache'
  import { mittBus } from '@/utils/sys'

  const router = useRouter()
  const { t } = useI18n()
  const { hasAuth } = useAuth()
  const userStore = useUserStore()
  const { getUserInfo: userInfo } = storeToRefs(userStore)
  // 抽屉关闭时指针可能停在头像上，仅在主动移动或点击时展开。
  const menuOpen = ref(false)

  async function loginOut() {
    const confirmed = await ElMessageBox.confirm(t('您是否要退出登录'), t('提示'), {
      confirmButtonText: t('确定'),
      cancelButtonText: t('取消'),
      customClass: 'login-out-dialog'
    }).catch(() => false)
    if (confirmed) await userStore.logOut()
  }
</script>

<style scoped>
  @reference '@styles/core/tailwind.css';

  .btn-item {
    @apply flex w-full items-center gap-2 p-2 mb-3 select-none rounded-md cursor-pointer text-base;

    span {
      @apply text-sm;
    }

    &:hover {
      background-color: var(--art-gray-200);
    }
  }

  .log-out {
    @apply block py-1.5 mt-5 text-xs text-center border border-g-400 rounded-md transition-all duration-200 hover:shadow-xl;
  }
</style>
