<template>
  <ElDialog
    v-model="visible"
    :title="t('图片库')"
    width="min(1024px,94vw)"
    :close-on-click-modal="false"
    append-to-body
    align-center
  >
    <div class="picker-filters flex-c gap-2 mb-4">
      <ElTreeSelect
        v-model="categoryId"
        :data="categories"
        :props="{ label: 'name' }"
        node-key="id"
        :aria-label="t('分类')"
        :placeholder="t('全部文件')"
        check-strictly
        clearable
        filterable
        default-expand-all
        @change="load()"
      />
      <ElInput
        v-model.trim="keyword"
        clearable
        :placeholder="t('文件名')"
        @keyup.enter="load()"
        @clear="load()"
      />
      <ElButton type="primary" :aria-label="t('查询')" :title="t('查询')" @click="load()">
        <template #icon><SvgIcon icon="ri:search-line" /></template>{{ t('查询') }}
      </ElButton>
      <FileUpload
        v-if="hasAuth('admin.attachments.store')"
        :category-id="categoryId"
        :multiple="limit > 1"
        :accept="imageAccept"
        :title="t('上传图片')"
        type="default"
        @success="uploaded"
      />
    </div>
    <ElScrollbar ref="scroll" height="min(340px,45vh)" v-loading="loading">
      <ElEmpty v-if="!loading && !items.length" :description="t('暂无图片')" />
      <div class="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-3">
        <button
          v-for="item in items"
          type="button"
          :key="item.id"
          :title="item.name"
          :aria-pressed="index(item) >= 0"
          :disabled="limit > 1 && selected.length >= limit && index(item) === -1"
          @click="select(item)"
          :class="[
            'rounded-lg overflow-hidden relative cursor-pointer border-2 disabled:opacity-50 disabled:cursor-not-allowed',
            index(item) >= 0 ? 'border-primary' : 'border-transparent'
          ]"
        >
          <img :src="item.url" :alt="item.name" class="w-full aspect-square object-cover" />
          <span class="block px-2 pt-1 text-xs truncate">{{ item.name }}</span>
          <span class="block text-xs text-g-500 pb-1">{{ fileSize(item.size) }}</span>
          <span
            v-if="index(item) >= 0"
            class="absolute top-1 right-1 rounded-full size-6 bg-primary text-white leading-6"
            >{{ index(item) + 1 }}</span
          >
        </button>
      </div>
    </ElScrollbar>
    <ElPagination
      class="mt-3 justify-center"
      v-model:page-size="size"
      :page-sizes="[14, 28, 42, 56]"
      :current-page="current"
      :total="total"
      :layout="small ? 'prev, pager, next' : 'total, sizes, prev, pager, next, jumper'"
      :pager-count="5"
      @size-change="load()"
      @current-change="load"
    />
    <template #footer>
      <ElButton @click="visible = false">{{ t('取消') }}</ElButton>
      <ElButton type="primary" :disabled="!selected.length" @click="confirm"
        >{{ t('确定') }} ({{ selected.length }}/{{ limit }})</ElButton
      >
    </template>
  </ElDialog>
</template>
<script setup lang="ts">
  import { useMediaQuery } from '@vueuse/core'
  import { imageAccept, attachmentIdFromUrl } from '@/utils/attachment'
  import { buildTree } from '@/utils/tree'
  import { fileSize, type Attachment, type AttachmentCategory } from '@/api/attachments'
  import { request } from '@/utils/http'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useImageLibrary } from '@/composables/useImageLibrary'
  import type { EditorImage } from '@/editor/editor'
  import { $t as t } from '@/locales'
  const visible = defineModel<boolean>({ required: true })
  const props = withDefaults(defineProps<{ limit?: number; initialUrls?: string | string[] }>(), {
    limit: 10,
    initialUrls: ''
  })
  const emit = defineEmits<{ confirm: [images: EditorImage[]] }>()
  const library = useImageLibrary()
  const { hasAuth } = useAuth()
  const keyword = ref(''),
    loading = ref(false)
  const categoryId = ref<number>()
  const categoryRows = ref<AttachmentCategory[]>([])
  const categories = computed(() => [
    { id: 0, name: t('未分类') },
    ...buildTree(categoryRows.value)
  ])
  const small = useMediaQuery('(max-width: 700px)')
  const size = ref(14)
  const pending = new Set<number>()
  const items = ref<(EditorImage & { size: number })[]>([]),
    selected = ref<EditorImage[]>([])
  const scroll = ref<{ setScrollTop: (n: number) => void }>()
  const current = ref(1),
    total = ref(0)
  let attempt = 0
  async function load(page = 1, currentRef?: number) {
    const version = ++attempt
    loading.value = true
    try {
      const result = await library.list(
        keyword.value,
        page,
        categoryId.value,
        size.value,
        currentRef
      )
      if (version !== attempt) return
      current.value = page
      total.value = result.total
      items.value = result.items
      if (result.selected_id) pending.add(result.selected_id)
      for (const item of result.items) {
        if (pending.delete(Number(item.id)) && selected.value.length < props.limit)
          selected.value.push(item)
      }
      scroll.value?.setScrollTop(0)
    } finally {
      if (attempt === version) loading.value = false
    }
  }
  watch(
    visible,
    async (show) => {
      if (show) {
        selected.value = []
        pending.clear()
        for (const url of [props.initialUrls].flat()) {
          const id =
            attachmentIdFromUrl(url) ?? Number(/^\/admin\/site\/logo\?v=(\d+)$/.exec(url)?.[1])
          if (id) pending.add(id)
        }
        keyword.value = ''
        categoryId.value = undefined
        const [{ items }] = await Promise.all([
          request<{ items: AttachmentCategory[] }>('/attachment-categories', {
            params: { options: true }
          }),
          load(1, props.limit === 1 ? pending.values().next().value : undefined)
        ])
        categoryRows.value = items
      } else {
        attempt++
        items.value = []
        library.clear()
      }
    },
    { immediate: true }
  )
  async function uploaded(files: Attachment[]) {
    keyword.value = ''
    await load()
    // 秒传命中的原图可能位于另一分类或另一页。
    for (const file of files) {
      const item = await library.image(file)
      if (index(item) === -1) select(item)
    }
  }
  const index = (item: EditorImage) => selected.value.findIndex((row) => row.id === item.id)
  function select(item: EditorImage) {
    if (props.limit === 1) {
      pending.clear()
      selected.value = [item]
      return
    }
    const pos = index(item)
    if (pos !== -1) selected.value.splice(pos, 1)
    else if (selected.value.length < props.limit) selected.value.push(item)
  }
  function confirm() {
    emit(
      'confirm',
      selected.value.map((item) => ({ ...item, url: library.serialize(item.url) }))
    )
    visible.value = false
  }
</script>
<style scoped>
  @media (max-width: 520px) {
    .picker-filters .el-select {
      min-width: 106px;
    }
    .picker-filters :deep(.el-button) {
      width: var(--el-component-custom-height);
      padding: 0;
      margin: 0;
    }
    .picker-filters :deep(.el-button > span) {
      display: none;
    }
  }
</style>
