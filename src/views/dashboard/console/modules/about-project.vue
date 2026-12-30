<template>
  <div v-if="shortcuts.length" class="art-card @container flex-cb gap-5 p-5 mb-5 max-sm:mb-4">
    <div class="min-w-0 flex-1">
      <h2 class="text-2xl font-medium">{{ t('快速入口') }}</h2>
      <p class="text-g-700 mt-1 break-words">{{ options.title }}</p>
      <p v-if="options.subtitle" class="text-g-700 mt-1 break-words">{{ options.subtitle }}</p>
      <div class="grid grid-cols-1 @sm:grid-cols-2 gap-3.5 max-w-124 mt-9">
        <button
          type="button"
          class="flex-cb h-12.5 px-3.5 border border-g-300 c-p rounded-lg text-sm bg-g-100 duration-300 hover:-translate-y-1"
          v-for="link in shortcuts"
          :key="link.name"
          @click="handleMenuJump(link)"
        >
          <span class="text-g-700 truncate">{{ t(link.meta.title) }}</span>
          <SvgIcon icon="ri:arrow-right-s-line" class="text-lg text-g-600" />
        </button>
      </div>
    </div>
    <div class="island-scene hidden @2xl:block w-108 max-w-[40%] aspect-[5/3]" aria-hidden="true">
      <ThemeSvg :src="sailing" size="100%" />
    </div>
  </div>
</template>

<script setup lang="ts">
  import sailing from '@imgs/svg/sailing.svg?raw'
  import { options } from '@/config/options'
  import { useMenuStore } from '@/store/modules/menu'
  import { handleMenuJump } from '@/utils/navigation'
  import { $t as t } from '@/locales'

  const menu = useMenuStore()
  const shortcuts = computed(() =>
    menu.shortcuts.filter((item) => item.path !== '/dashboard').slice(0, 6)
  )
</script>
