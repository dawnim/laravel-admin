<template>
  <div ref="pageRoot" class="art-full-height">
    <div class="box-border flex gap-4 h-full min-h-0">
      <component
        :is="narrow ? ElDrawer : ElCard"
        v-bind="
          narrow
            ? { modelValue: manage, size: 'min(380px,95%)', direction: 'ltr' }
            : { shadow: 'never', class: 'folders art-card-xs shrink-0' }
        "
        @update:model-value="manage = $event"
      >
        <template #header>
          <div class="flex-cb gap-2 grow mr-2">
            <b>{{ t('附件分类') }}</b>
            <ActionButton
              v-if="can('categories')"
              type="primary"
              :tool-tip="t('新增分类')"
              @click="showCategory()"
            />
          </div>
        </template>
        <ElScrollbar>
          <ElTree
            class="category-tree"
            :data="folders"
            node-key="id"
            :props="{ label: 'name' }"
            :current-node-key="categoryId ?? -1"
            :expand-on-click-node="false"
            default-expand-all
            highlight-current
            @node-click="choose"
          >
            <template #default="{ node, data }">
              <div class="flex-c min-w-0 grow gap-2 pr-1">
                <span class="truncate" :title="node.label">{{ node.label }}</span>
                <span class="text-xs text-g-600 ml-auto">{{ data.count }}</span>
                <div
                  v-if="data.id > 0 && can('categories')"
                  class="tree-node-actions"
                  @click.stop
                  @keydown.stop
                >
                  <ActionButton
                    type="secondary"
                    :tool-tip="t('编辑分类')"
                    @click="showCategory(data)"
                  />
                  <ActionButton type="error" :tool-tip="t('删除')" @click="deleteCategory(data)" />
                </div>
              </div>
            </template>
          </ElTree>
        </ElScrollbar>
      </component>
      <div class="flex flex-col flex-grow min-w-0">
        <ElCard class="art-table-card !mt-0 files-card" shadow="never">
          <!-- 表格头部 -->
          <TableHeader layout="" class="attachment-header mb-3">
            <template #left>
              <div class="flex justify-between items-center gap-2 flex-wrap">
                <ElSpace wrap>
                  <FileUpload
                    v-if="can('store')"
                    multiple
                    type="default"
                    :title="t('上传图片')"
                    :accept="imageAccept"
                    :category-id="categoryId"
                    @success="refresh(1)"
                  />
                  <FileUpload
                    v-if="can('store')"
                    multiple
                    type="default"
                    :category-id="categoryId"
                    @success="refresh(1)"
                  />
                  <ElButton
                    v-ripple
                    v-if="can('destroy')"
                    :disabled="!selected.length"
                    :loading="deleting"
                    @click="remove()"
                    ><template #icon><SvgIcon icon="ri:delete-bin-5-line" /></template
                    >{{ t('删除') }}</ElButton
                  >
                  <ElButton
                    v-ripple
                    v-if="can('update')"
                    :disabled="!selected.length"
                    @click="moveDialogVisible = true"
                    ><template #icon><SvgIcon icon="ri:swap-box-line" /></template
                    >{{ t('移动') }}</ElButton
                  >
                  <ElButton
                    v-ripple
                    v-if="can('store')"
                    class="network-upload"
                    :title="t('导入网络图片')"
                    :aria-label="t('导入网络图片')"
                    :loading="importing"
                    @click="importImage"
                    ><template #icon><SvgIcon icon="ri:image-line" /></template
                    >{{ t('导入网络图片') }}</ElButton
                  >
                  <ElButton v-ripple v-if="narrow" @click="manage = true"
                    ><template #icon><SvgIcon icon="ri:folder-settings-line" /></template
                    ><span class="truncate max-w-30">{{
                      categoryId == null ? t('管理分类') : categoryName(categoryId)
                    }}</span></ElButton
                  >
                </ElSpace>
                <div class="file-filters flex gap-2">
                  <ElSelect
                    v-model="searchForm.disk"
                    @visible-change="loadDisks"
                    :aria-label="t('存储模式')"
                    :placeholder="t('请选择存储模式')"
                    clearable
                    @change="handleSearch"
                  >
                    <ElOption
                      v-for="name in disks"
                      :key="name"
                      :label="diskLabel(name)"
                      :value="name"
                    />
                  </ElSelect>
                  <ElInput
                    v-model.trim="searchForm.keyword"
                    :placeholder="t('请输入文件名称')"
                    :suffix-icon="Search"
                    @keyup.enter="handleSearch"
                    @clear="handleSearch"
                    clearable
                  />
                </div>
              </div>
            </template>
          </TableHeader>

          <!-- 表格 -->
          <DataTable
            row-key="id"
            :loading="loading"
            :data="rows"
            :columns="columns"
            :pagination="pagination"
            @pagination:size-change="resize"
            @pagination:current-change="load"
            @sort-change="sort"
            @selection-change="select"
          >
            <template #preview="{ row }">
              <AttachmentThumbnail
                class="file-preview"
                v-if="can('download') && isImage(row.mime)"
                :file="row"
                :url="pictures[row.id]"
                @preview="preview(row.id)"
              />
              <SvgIcon
                v-else
                icon="ri:file-line"
                class="size-9 p-2 bg-g-100 text-g-600 rounded-md"
              />
            </template>
            <template #name="{ row }">
              <button
                v-if="can('download') && isImage(row.mime)"
                type="button"
                class="block max-w-full truncate hover:text-theme cursor-pointer"
                :title="row.name"
                @click="preview(row.id)"
                >{{ row.name }}</button
              >
              <span v-else>{{ row.name }}</span>
            </template>
            <template #uploader_name="{ row }">
              <div class="flex-c gap-1.5">
                <ElTag size="small" :type="isAdminFile(row) ? 'primary' : 'success'">
                  {{ isAdminFile(row) ? t('管理员') : t('用户') }}
                </ElTag>
                <span class="truncate" :title="(row.uploader_name || '') + ' #' + row.user_id">
                  {{ row.uploader_name || '#' + row.user_id }}
                </span>
              </div>
            </template>
            <template #operation="{ row }">
              <div class="flex gap-1.5">
                <template v-if="can('download')">
                  <ActionButton
                    type="success"
                    icon="ri:link"
                    :tool-tip="t('复制地址')"
                    @click="copyAddress(row)"
                  />
                  <ActionButton
                    type="primary"
                    icon="ri:download-line"
                    :tool-tip="t('下载')"
                    @click="download(row)"
                  />
                </template>
                <template v-if="isAdminFile(row)">
                  <ActionButton v-if="can('update')" type="secondary" @click="showDialog(row)" />
                  <ActionButton v-if="can('destroy')" type="error" @click="remove(row)" />
                </template>
              </div>
            </template>
          </DataTable>
        </ElCard>
      </div>
    </div>

    <ElImageViewer
      v-if="viewIndex >= 0"
      :initial-index="viewIndex"
      :url-list="previewURLs"
      :show-progress="gallery.length > 1"
      teleported
      @switch="loadImage"
      @close="viewIndex = -1"
    />

    <CategoryDialog
      v-model="categoryDialogVisible"
      :data="currentCategory"
      :parent-id="categoryId"
      :categories="group.items"
      @success="refresh()"
    />
    <MoveDialog
      v-model="moveDialogVisible"
      :tree-data="categories"
      :selected-rows="selected"
      @success="refresh()"
    />
    <FileEditDialog
      v-model="dialogVisible"
      :data="selectedFile"
      :tree-data="categories"
      @success="refresh()"
    />
  </div>
</template>
<script setup lang="ts">
  import { useCopy } from '@/composables/useCopy'
  import { Search } from '@element-plus/icons-vue'
  import FileEditDialog from './attachment/modules/edit-dialog.vue'
  import CategoryDialog from './attachment/modules/category-dialog.vue'
  import MoveDialog from './attachment/modules/move-dialog.vue'

  import { imageAccept, isImage } from '@/utils/attachment'
  import { ElMessage, ElMessageBox, ElCard, ElDrawer } from 'element-plus'
  import mittBus from '@/utils/sys/mittBus'
  import { useElementSize } from '@vueuse/core'
  import { download, fileSize, type Attachment, type AttachmentCategory } from '@/api/attachments'
  import { buildTree } from '@/utils/tree'
  import { request } from '@/utils/http'
  import { createResourceApi } from '@/api/resource'
  import type { PageData } from '@/types/common/response'
  import { useList } from '@/composables/useList'
  import { useImageLibrary } from '@/composables/useImageLibrary'
  import { useAuth } from '@/hooks/core/useAuth'
  import AttachmentThumbnail from '@/components/forms/file-upload/thumbnail.vue'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { dateLabel } from '@/utils/format'
  import { $t as t } from '@/locales'

  const isAdminFile = (row: Attachment) => row.owner_type === 'admin'
  const { hasAuth } = useAuth()
  const can = (action: string) => hasAuth('admin.attachments.' + action)
  const api = createResourceApi<Attachment>('/attachments')
  const pageRoot = ref<HTMLElement>()
  const { width } = useElementSize(pageRoot)
  // 窄屏改用抽屉，桌面保留原版左侧分类。
  const narrow = computed(() => width.value < 920)
  const categoryId = ref<number>(),
    manage = ref(false)
  interface Summary {
    items: AttachmentCategory[]
    total: number
    uncategorized: number
  }
  const group = ref<Summary>({
    items: [],
    total: 0,
    uncategorized: 0
  })
  const categories = computed(() => [
    { id: 0, name: t('未分类'), count: group.value.uncategorized },
    ...buildTree(group.value.items)
  ])
  const folders = computed(() => [
    { id: -1, name: t('全部文件'), count: group.value.total },
    ...categories.value
  ])
  const categoryName = (id: number) =>
    id === 0 ? t('未分类') : group.value.items.find((row) => row.id === id)?.name
  const diskLabel = (name: string) =>
    (
      ({
        local: t('本地存储'),
        oss: 'OSS',
        cos: 'COS',
        s3: 'S3',
        qiniu: t('七牛云'),
        upyun: t('又拍云')
      }) as Record<string, string>
    )[name.replace(/^admin-/, '')] ?? name
  const path = '/attachment-categories'
  const disks = ref<string[]>()
  async function loadDisks(open: boolean) {
    if (open && !disks.value)
      disks.value = await request('/attachment-disks', { params: { all: true } })
  }
  let summary = true
  onActivated(() => {
    summary = true
    disks.value = undefined
  })
  const { rows, pagination, loading, load, search, resize, sort } = useList<Attachment>(
    async (params, signal) => {
      const data = await request<PageData<Attachment> & { summary?: Summary }>('/attachments', {
        params: { ...params, all: true, category_id: categoryId.value, summary },
        signal
      })
      if (data.summary) {
        group.value = data.summary
        summary = false
      }
      return data
    }
  )
  // 预览沿用当前页的顺序。大图切换到时再读取，翻页释放临时地址。
  const library = useImageLibrary()
  const gallery = computed(() =>
    can('download') ? rows.value.filter((row) => isImage(row.mime)) : []
  )
  const pictures = ref<Record<number, string>>({})
  const viewIndex = ref(-1)
  const previewURLs = computed(() =>
    gallery.value.map(
      (row) =>
        pictures.value[row.id] || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>'
    )
  )
  function loadImage(index: number) {
    const { id } = gallery.value[index]
    const page = pictures.value
    return library.imageURL(id).then((url) => {
      page[id] = url
    })
  }
  async function preview(id: number) {
    const page = gallery.value
    const index = page.findIndex((row) => row.id === id)
    await loadImage(index)
    if (gallery.value === page) viewIndex.value = index
  }
  watch(gallery, (images) => {
    viewIndex.value = -1
    library.clear()
    pictures.value = {}
    images.forEach((row, index) => {
      if (row.size <= 2 * 1024 * 1024) void loadImage(index)
    })
  })
  onDeactivated(() => (viewIndex.value = -1))
  const selected = ref<number[]>([])
  function select(items: Attachment[]) {
    selected.value = items.map((item) => item.id)
  }
  function choose({ id }: { id: number }) {
    categoryId.value = id < 0 ? undefined : id
    manage.value = false
    load(1)
  }
  const searchForm = reactive<{ keyword?: string; disk?: string }>({})
  function handleSearch() {
    search({ ...searchForm })
  }
  const copy = useCopy()
  function copyAddress(row: Attachment) {
    const message = isAdminFile(row)
      ? t('地址已复制，可粘贴到后台表单')
      : t('地址已复制，仅限有权限的管理员访问')
    return copy(row.url, message, () => {
      ElMessageBox.alert(
        h('code', { style: { userSelect: 'all' } }, row.url),
        t('请手动复制地址')
      ).catch(() => {})
    })
  }
  const importing = ref(false)
  async function importImage() {
    const input = await ElMessageBox.prompt(t('公网图片地址，最大 8 MiB'), t('导入网络图片'), {
      inputType: 'url',
      inputPlaceholder: 'https://',
      inputPattern: /^https?:\/\/\S+$/i,
      inputErrorMessage: t('请输入有效的图片地址')
    }).catch(() => null)
    if (!input) return
    importing.value = true
    try {
      const item = await request<Attachment>('/attachments/remote', {
        method: 'POST',
        data: { url: input.value.trim(), category_id: categoryId.value }
      })
      ElMessage.success(item.reused ? t('文件已存在，已复用原附件') : t('上传成功'))
      await refresh(1)
    } finally {
      importing.value = false
    }
  }
  const categoryDialogVisible = ref(false)
  const currentCategory = ref<AttachmentCategory>()
  function showCategory(row?: AttachmentCategory) {
    currentCategory.value = row
    categoryDialogVisible.value = true
  }
  async function deleteCategory(row: AttachmentCategory) {
    if (group.value.items.some((category) => category.parent_id === row.id))
      return ElMessage.warning(t('请先移动或删除下级分类'))
    const ok = await ElMessageBox.confirm(
      t('删除分类后文件将移入未分类，确定删除吗？'),
      t('确认删除'),
      {
        type: 'warning',
        confirmButtonText: t('删除'),
        cancelButtonText: t('取消'),
        confirmButtonClass: 'el-button--danger'
      }
    ).catch(() => false)
    if (!ok) return
    await request(path + '/' + row.id, { method: 'DELETE' })
    if (categoryId.value === row.id) categoryId.value = undefined
    ElMessage.success(t('删除成功'))
    await refresh()
  }
  function refresh(page?: number) {
    summary = true
    disks.value = undefined
    return load(page)
  }
  const refreshLibrary = () => refresh(1)
  onMounted(() => mittBus.on('attachmentAdded', refreshLibrary))
  onBeforeUnmount(() => mittBus.off('attachmentAdded', refreshLibrary))
  const dialogVisible = ref(false)
  const moveDialogVisible = ref(false)
  const selectedFile = ref<Attachment>()
  function showDialog(row: Attachment) {
    selectedFile.value = row
    dialogVisible.value = true
  }
  const deleting = ref(false)
  async function remove(row?: Attachment) {
    const ids = row ? [row.id] : selected.value
    const ok = await ElMessageBox.confirm(
      row
        ? t('确定删除文件「{name}」吗？', { name: row.name })
        : t('确定删除选中的 {count} 条记录吗？', { count: ids.length }),
      t('确认删除'),
      {
        type: 'warning',
        confirmButtonText: t('删除'),
        cancelButtonText: t('取消'),
        confirmButtonClass: 'el-button--danger'
      }
    ).catch(() => false)
    if (!ok) return
    deleting.value = true
    try {
      if (row) await api.remove(row.id)
      else await api.removeMany(ids)
      ElMessage.success(t('删除成功'))
    } finally {
      deleting.value = false
      await refresh()
    }
  }
  const { columns } = useTableColumns(() => [
    {
      type: 'selection',
      width: 46,
      selectable: isAdminFile,
      visible: can('update') || can('destroy')
    },
    { prop: 'preview', label: t('预览'), width: 64, useSlot: true, visible: can('download') },
    { prop: 'name', label: t('文件名称'), minWidth: 136, useSlot: true, showOverflowTooltip: true },
    { prop: 'uploader_name', label: t('上传用户'), minWidth: 150, useSlot: true },
    {
      prop: 'category_id',
      label: t('分类'),
      minWidth: 68,
      formatter: (row) => categoryName(row.category_id),
      showOverflowTooltip: true
    },
    { prop: 'disk', label: t('存储模式'), width: 88, formatter: (row) => diskLabel(row.disk) },
    {
      prop: 'mime',
      label: t('文件类型'),
      minWidth: 96,
      formatter: (row) => row.mime.split(';')[0],
      showOverflowTooltip: true
    },
    { prop: 'size', label: t('文件大小'), width: 84, formatter: (row) => fileSize(row.size) },
    {
      prop: 'created_at',
      label: t('上传时间'),
      width: 170,
      sortable: 'custom',
      formatter: (row) => dateLabel(row.created_at)
    },
    {
      prop: 'operation',
      label: t('操作'),
      width: 18 + (can('download') ? 80 : 0) + (can('update') ? 40 : 0) + (can('destroy') ? 40 : 0),
      fixed: 'right',
      useSlot: true,
      visible: can('update') || can('destroy') || can('download')
    }
  ])
</script>
<style scoped>
  .folders {
    display: flex;
    flex-direction: column;
    width: clamp(188px, 21%, 256px);
  }
  .folders :deep(.el-card__body) {
    min-height: 0;
    overflow: hidden;
    padding: 12px;
  }
  .category-tree :deep(.el-tree-node__content) {
    height: 32px;
  }
  .file-preview :deep(.truncate) {
    display: none;
  }
  .tree-node-actions {
    display: flex;
    gap: 4px;
  }
  @media (hover: hover) {
    .tree-node-actions {
      opacity: 0;
      width: 0;
      overflow: hidden;
      transition: opacity 0.2s;
    }
    .category-tree :deep(.el-tree-node__content:is(:hover, :focus-within)) .tree-node-actions {
      opacity: 1;
      width: auto;
    }
  }
  .files-card {
    container-type: inline-size;
  }
  .attachment-header :deep(> div:first-child) {
    width: 100%;
  }
  .attachment-header :deep(> div:last-child) {
    display: none;
  }
  .file-filters {
    flex: 1 1 280px;
    max-width: min(408px, 100%);
  }
  .file-filters .el-select {
    flex: 0 0 clamp(132px, 17cqw, 160px);
  }
  .file-filters .el-input {
    flex: 1;
  }
  @container (width < 1024px) {
    .attachment-header :deep(.el-button) {
      padding-inline: 8px;
    }
    .network-upload :deep(> span) {
      display: none;
    }
  }
</style>
