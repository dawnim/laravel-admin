<template>
  <div class="login-left-view">
    <div class="logo">
      <Logo class="icon" size="46" />
      <h1 class="title">{{ AppConfig.systemInfo.name }}</h1>
    </div>

    <div class="island-scene">
      <ThemeSvg :src="lighthouse" size="100%" aria-hidden="true" />
      <button
        type="button"
        class="daylight"
        :title="label"
        :aria-label="label"
        @click="themeAnimation($event, next)"
      >
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <g v-if="settings.isDark" fill="#fff2c9">
            <path d="M67 19a42 42 0 1 0 34 55A36 36 0 0 1 67 19Z" />
            <path d="m85 22 2 10 9 3-9 2-2 10-3-10-9-2 9-3zM101 46l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
          </g>
          <g v-else>
            <linearGradient id="isle-sun" x2="0" y2="1">
              <stop stop-color="#ffdf87" />
              <stop offset="1" stop-color="#ffb453" />
            </linearGradient>
            <circle cx="60" cy="60" r="40" fill="url(#isle-sun)" />
            <path
              d="M60 3v7m0 100v7M3 60h7m100 0h7M20 20l5 5m70 70 5 5M20 100l5-5m70-70 5-5"
              stroke="#ffbd54"
              stroke-width="3"
              stroke-linecap="round"
            />
          </g>
        </svg>
      </button>
    </div>
    <h1 class="subtitle">{{ options.subtitle || $t('后台管理系统') }}</h1>
  </div>
</template>

<script setup lang="ts">
  import lighthouse from '@imgs/svg/lighthouse.svg?raw'
  import AppConfig from '@/config'
  import { themeModes } from '@/config/modules/theme'
  import { options } from '@/config/options'
  import { SystemThemeEnum } from '@/enums/appEnum'
  import { $t as t } from '@/locales'
  import { useSettingStore } from '@/store/modules/setting'
  import { themeAnimation } from '@/utils/ui/animation'

  const settings = useSettingStore()
  const next = computed(() => (settings.isDark ? SystemThemeEnum.LIGHT : SystemThemeEnum.DARK))
  const label = computed(() =>
    t('当前为{current}，点击切换到{next}', {
      current: t(themeModes[settings.systemThemeType].label),
      next: t(themeModes[next.value].label)
    })
  )
</script>

<style scoped>
  .login-left-view {
    position: relative;
    display: grid;
    width: 65vw;
    height: 100%;
    place-items: center;
    background: color-mix(in srgb, var(--el-color-primary) 7%, var(--default-box-color));
  }

  .logo {
    position: absolute;
    top: 15px;
    left: 15px;
    display: flex;
    gap: 10px;
    align-items: center;
    font-size: 20px;
  }

  .island-scene {
    position: relative;
    width: min(94%, 100dvh, 920px);
    aspect-ratio: 4/3;
  }

  @media (prefers-reduced-motion: no-preference) {
    .island-scene {
      animation: slideInLeft 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    }
    @keyframes slideInLeft {
      from {
        opacity: 0;
        transform: translateX(-30px);
      }
    }
  }

  /* 日月对齐插画中 (560, 168) 的光晕。 */
  .daylight {
    position: absolute;
    top: 18%;
    left: 62.5%;
    width: 15%;
    aspect-ratio: 1;
    cursor: pointer;
    border-radius: 50%;
    transition: transform 0.25s ease;
  }

  .daylight:hover {
    transform: scale(1.08) rotate(10deg);
  }

  .daylight:focus-visible {
    outline: 2px solid var(--el-color-primary);
    outline-offset: 3px;
  }

  .subtitle {
    position: absolute;
    bottom: 8%;
    font-size: 24px;
    color: var(--art-gray-900);
  }

  @media (width <= 1600px) {
    .login-left-view {
      width: 60vw;
    }
  }

  @media (width <= 1180px) {
    .login-left-view {
      display: none;
    }
  }
</style>
