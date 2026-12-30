<template>
  <ElSkeleton animated :throttle="100" aria-busy="true" class="flex h-dvh overflow-hidden">
    <template #template>
      <aside
        v-if="menuType !== MenuTypeEnum.TOP"
        class="bg-box shrink-0 border-r border-g-300 px-4 max-[800px]:hidden"
        :style="{ width: menuOpen ? getMenuOpenWidth : MenuWidth.CLOSE }"
      >
        <div class="flex-c h-14 gap-3 mb-4">
          <Logo :size="32" />
          <ElSkeletonItem v-if="menuOpen" class="!w-24" />
        </div>
        <div v-for="n in 6" :key="n" class="flex-cc h-11 gap-3">
          <ElSkeletonItem class="!size-4" />
          <ElSkeletonItem v-if="menuOpen" class="mr-auto !w-1/2" />
        </div>
      </aside>
      <div class="min-w-0 flex-1">
        <div class="flex-cb bg-box h-14 px-5 border-b border-g-300">
          <ElSkeletonItem class="max-w-[35%]" />
          <ElSkeletonItem variant="circle" class="!size-8" />
        </div>
        <div v-if="showWorkTab" class="flex-c h-11 px-5 gap-2">
          <ElSkeletonItem v-for="n in 3" :key="n" class="!w-24 !h-7" />
        </div>
        <div class="p-5 pt-1">
          <div class="art-card-sm p-5 flex-cb gap-6 mb-3">
            <ElSkeletonItem v-for="n in 3" :key="n" class="!h-8" />
          </div>
          <ElSkeleton class="art-card-sm p-5" animated :rows="10" />
        </div>
      </div>
    </template>
  </ElSkeleton>
</template>

<script setup lang="ts">
  import { MenuTypeEnum, MenuWidth } from '@/enums/appEnum'
  import { useSettingStore } from '@/store/modules/setting'

  const { menuType, menuOpen, getMenuOpenWidth, showWorkTab } = storeToRefs(useSettingStore())
</script>
