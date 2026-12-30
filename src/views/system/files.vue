<template>
  <div class="art-full-height">
    <div class="grid gap-3 grid-cols-2 sm:grid-cols-4 mb-3">
      <div v-for="item in totals" :key="item.label" class="art-card-sm flex-cb gap-2 px-4 py-3">
        <div class="min-w-0">
          <div class="text-sm text-g-600">{{ item.label }}</div>
          <div class="font-semibold tabular-nums mt-1 text-lg lg:text-xl">{{ item.value }}</div>
        </div>
        <SvgIcon
          :icon="item.icon"
          class="size-10 p-2 rounded-lg shrink-0 max-lg:hidden"
          :class="item.color"
        />
      </div>
    </div>
    <SearchBar v-model="form" single-row :gutter="6" @search="apply" @reset="reset">
      <ElFormItem>
        <ElInput
          v-model.trim="form.sha256"
          placeholder="SHA256"
          :clearable="!!form.sha256"
          @clear="apply"
        />
      </ElFormItem>
      <ElFormItem>
        <ElSelect
          v-model="form.mime"
          :placeholder="t('文件类型')"
          clearable
          allow-create
          filterable
          @change="apply"
        >
          <ElOption label="PNG" value="image/png" />
          <ElOption label="JPEG" value="image/jpeg" />
          <ElOption label="WebP" value="image/webp" />
          <ElOption label="GIF" value="image/gif" />
          <ElOption label="AVIF" value="image/avif" />
          <ElOption :label="t('图片')" value="image" />
          <ElOption :label="t('视频')" value="video" />
          <ElOption :label="t('音频')" value="audio" />
          <ElOption label="PDF" value="application/pdf" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElSelect v-model="form.disk" :placeholder="t('存储方式')" clearable @change="apply">
          <ElOption v-for="name in disks" :key="name" :value="name" :label="diskLabel(name)" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElSelect v-model="form.scope" :placeholder="t('使用场景')" clearable @change="apply">
          <ElOption v-for="(title, name) in scopes" :key="name" :value="name" :label="t(title)" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="tab !== 'pending'">
        <ElSelect v-model="form.state" :placeholder="t('引用状态')" clearable @change="apply">
          <ElOption v-for="(state, key) in states" :key="key" :value="key" :label="state.label" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem class="range-filter">
        <DateRangePicker v-model="range" @change="apply" />
      </ElFormItem>
    </SearchBar>
    <ElCard shadow="never" class="art-table-card">
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
        <template #left>
          <ElSpace wrap>
            <ElRadioGroup v-model="tab">
              <ElRadioButton value="all">{{ t('全部资源') }}</ElRadioButton>
              <ElRadioButton value="pending">{{ t('待审核') }}</ElRadioButton>
              <ElRadioButton value="retained">{{ t('已保留') }}</ElRadioButton>
            </ElRadioGroup>
            <ElButton v-if="can('scan')" v-ripple :loading="scanning" @click="scan">
              <template #icon><SvgIcon icon="ri:scan-2-line" /></template>{{ t('立即扫描') }}
            </ElButton>
            <ElButton
              v-if="can('update')"
              v-ripple
              :disabled="
                busy ||
                !selected.length ||
                !selected.every(tab === 'retained' ? isRetained : canRetain)
              "
              @click="retain(selected, tab !== 'retained')"
            >
              <template #icon><SvgIcon icon="ri:bookmark-line" /></template
              >{{ tab === 'retained' ? t('取消保留') : t('保留') }}
            </ElButton>
            <ElButton
              v-if="can('destroy')"
              v-ripple
              :disabled="busy || !selected.length || !selected.every((item) => item.can_delete)"
              @click="remove(selected)"
            >
              <template #icon><SvgIcon icon="ri:delete-bin-5-line" /></template>{{ t('删除') }}
            </ElButton>
          </ElSpace>
        </template>
      </TableHeader>
      <DataTable
        row-key="id"
        :loading="loading || busy"
        :data="rows"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="resize"
        @pagination:current-change="load"
        @selection-change="selected = $event"
      >
        <template #preview="{ row }">
          <FilePreview :file="row" class="size-9 cursor-pointer" @click="detailId = row.id" />
        </template>
        <template #reference_count="{ row }">
          <ElButton link type="primary" @click="detailId = row.id">{{
            row.reference_count
          }}</ElButton>
        </template>
        <template #status="{ row }">
          <div class="flex-c gap-1.5">
            <ElTag :type="states[row.status as OriginalFile['status']].type">{{
              states[row.status as OriginalFile['status']].label
            }}</ElTag>
            <ElTooltip v-if="row.retained_at" :content="t('已保留')"
              ><SvgIcon icon="ri:bookmark-fill" class="text-theme"
            /></ElTooltip>
          </div>
        </template>
        <template #operation="{ row }">
          <div class="flex gap-2">
            <ActionButton type="success" :tool-tip="t('详情')" @click="detailId = row.id" />
            <ActionButton
              v-if="can('update') && (row.retained_at || canRetain(row))"
              type="primary"
              :icon="row.retained_at ? 'ri:bookmark-fill' : 'ri:bookmark-line'"
              :tool-tip="row.retained_at ? t('取消保留') : t('保留')"
              @click="retain([row], !row.retained_at)"
            />
            <ActionButton
              v-if="can('destroy') && row.can_delete"
              type="error"
              @click="remove([row])"
            />
          </div>
        </template>
      </DataTable>
    </ElCard>
    <FileDetails v-model="detailId" />
  </div>
</template>
<script setup lang="ts">
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { diskLabel, fileSize, type OriginalFile } from '@/api/attachments'
  import { useList } from '@/composables/useList'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { $t as t } from '@/locales'
  import type { PageData } from '@/types/common/response'
  import { dayRange } from '@/utils/dateRange'
  import { dateLabel } from '@/utils/format'
  import { request } from '@/utils/http'
  import FileDetails from './attachment/modules/file-details.vue'
  import FilePreview from './attachment/modules/file-preview.vue'

  interface Resources extends PageData<OriginalFile> {
    stats: { count: number; size: number; saved: number; pending: number }
    disks: string[]
    scopes: Record<string, string>
  }
  const { hasAuth } = useAuth()
  const can = (action: string) => hasAuth('admin.files.' + action)
  const isRetained = (file: OriginalFile) => !!file.retained_at
  const canRetain = (file: OriginalFile) =>
    !file.retained_at && file.can_delete
  const detailId = ref<number>()
  const selected = ref<OriginalFile[]>([])
  const tab = ref('all')
  const stats = ref({ count: 0, size: 0, saved: 0, pending: 0 })
  const disks = ref<string[]>([])
  const scopes = ref<Record<string, string>>({})
  const form = ref<Record<string, string | undefined>>({})
  const range = ref<[Date, Date] | null>()
  const states = computed(
    () =>
      ({
        personal: { label: t('个人上传'), type: 'info' },
        used: { label: t('使用中'), type: 'success' },
        library: { label: t('图库持有'), type: 'primary' },
        pending: { label: t('待审核'), type: 'warning' },
        unlinked: { label: t('无引用'), type: 'info' },
        unknown: { label: t('关联异常'), type: 'danger' }
      }) as const
  )
  const totals = computed(() => [
    {
      label: t('原始文件'),
      value: stats.value.count,
      icon: 'ri:folder-3-line',
      color: 'bg-theme/10 text-theme'
    },
    {
      label: t('实际占用'),
      value: fileSize(stats.value.size),
      icon: 'ri:hard-drive-2-line',
      color: 'bg-primary/10 text-primary'
    },
    {
      label: t('去重节省'),
      value: fileSize(stats.value.saved),
      icon: 'ri:stack-line',
      color: 'bg-success/10 text-success'
    },
    {
      label: t('待审核'),
      value: stats.value.pending,
      icon: 'ri:time-line',
      color: 'bg-warning/10 text-warning'
    }
  ])
  const { rows, pagination, loading, load, search, resize } = useList<OriginalFile>(
    async ({ state, ...params }, signal) => {
      const status = tab.value === 'pending' ? 'pending' : state
      const retained = tab.value === 'retained' ? 1 : undefined
      const data = await request<Resources>('/files', {
        params: { ...params, status, retained },
        signal
      })
      stats.value = data.stats
      disks.value = data.disks
      scopes.value = data.scopes
      return data
    }
  )
  watch(tab, () => {
    form.value.state = undefined
    apply()
  })
  function apply() {
    return search({ ...form.value, ...dayRange(range.value) })
  }
  function reset() {
    form.value = {}
    range.value = null
    apply()
  }
  const busy = ref(false),
    scanning = ref(false)
  async function scan() {
    scanning.value = true
    try {
      const { pending } = await request<{ pending: number }>('/files/scan', {
        method: 'POST',
        timeout: 120000
      })
      ElMessage.success(t('扫描完成，{count} 项待审核', { count: pending }))
      await load()
    } finally {
      scanning.value = false
    }
  }
  async function retain(items: OriginalFile[], retained: boolean) {
    busy.value = true
    try {
      await request('/files', {
        method: 'PATCH',
        data: { ids: items.map((item) => item.id), retained }
      })
      ElMessage.success(retained ? t('已保留') : t('已取消保留'))
      await load()
    } finally {
      busy.value = false
    }
  }
  async function remove(items: OriginalFile[]) {
    const ids = items.map((item) => item.id)
    const ok = await ElMessageBox.confirm(
      t('将永久删除 {count} 个原件、缩略图及相关记录，无法恢复。确定删除吗？', {
        count: ids.length
      }),
      t('确认删除'),
      {
        type: 'warning',
        confirmButtonText: t('永久删除'),
        confirmButtonClass: 'el-button--danger',
        cancelButtonText: t('取消')
      }
    ).catch(() => false)
    if (!ok) return
    busy.value = true
    try {
      const { skipped, deleted } = await request<{ skipped: number; deleted: number }>('/files', {
        method: 'DELETE',
        params: { ids: ids.join(',') },
        timeout: 120000
      })
      if (skipped)
        ElMessage.warning(t('已删除 {deleted} 项，跳过 {skipped} 项', { deleted, skipped }))
      else ElMessage.success(t('删除成功'))
    } finally {
      busy.value = false
      await load()
    }
  }
  const { columns, columnChecks } = useTableColumns<OriginalFile>(() => [
    {
      type: 'selection',
      width: 46,
      visible: can('update') || can('destroy'),
      selectable: (row: OriginalFile) =>
        (can('update') && (isRetained(row) || canRetain(row))) || (can('destroy') && row.can_delete)
    },
    { prop: 'preview', label: t('预览'), width: 66, useSlot: true },
    { prop: 'id', label: 'ID', width: 76 },
    { prop: 'mime', label: t('文件类型'), minWidth: 114, showOverflowTooltip: true },
    { prop: 'library_count', label: t('图库持有'), width: 88 },
    { prop: 'reference_count', label: t('业务引用'), width: 88, useSlot: true },
    { prop: 'status', label: t('状态'), width: 118, useSlot: true },
    { prop: 'size', label: t('文件大小'), width: 102, formatter: (row) => fileSize(row.size) },
    { prop: 'disk', label: t('存储方式'), width: 92, formatter: (row) => diskLabel(row.disk) },
    {
      prop: 'created_at',
      label: t('创建时间'),
      width: 188,
      formatter: (row) => dateLabel(row.created_at)
    },
    { prop: 'operation', label: t('操作'), fixed: 'right', width: 148, useSlot: true }
  ])
</script>

<style scoped>
  @container (width < 980px) {
    .single-row :deep(.search-fields .el-form-item:first-child) {
      flex-basis: 86px;
    }
    .single-row :deep(.search-fields .el-form-item.range-filter) {
      flex-basis: 180px !important;
    }
    .single-row :deep(.search-fields .el-form-item:has(.el-select) .el-form-item__content) {
      width: 85px !important;
    }
    .single-row :deep(.el-select__wrapper) {
      font-size: 13px;
      gap: 4px;
      padding-inline: 6px;
    }
    .single-row :deep(.el-range-input) {
      font-size: 12px;
    }
    .single-row :deep(.el-range__icon) {
      display: none;
    }
    .single-row :deep(.el-input__wrapper) {
      font-size: 13px;
      padding-inline: 6px;
    }
  }
</style>
