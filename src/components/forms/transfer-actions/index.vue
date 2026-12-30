<template>
  <ElSpace v-if="allowImport || allowExport" wrap>
    <ElButton v-if="allowImport" v-ripple :icon="Upload" @click="visible = true">
      {{ t('导入') }}
    </ElButton>
    <ElDropdown v-if="allowExport" trigger="click" @command="exportData" :disabled="busy">
      <ElButton v-ripple :loading="busy"
        ><template #icon><SvgIcon icon="ri:file-download-line" /></template>{{ t('导出')
        }}<SvgIcon icon="ri:arrow-down-s-line" class="ml-1"
      /></ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem command="xlsx">{{ t('导出筛选结果') }} · XLSX</ElDropdownItem>
          <ElDropdownItem command="csv">{{ t('导出筛选结果') }} · CSV</ElDropdownItem>
          <ElDropdownItem command="history" divided>{{ t('导出数据') }}</ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>
  </ElSpace>
  <ElDialog
    v-model="visible"
    :title="t(sheet ? '导入预览' : '导入')"
    :width="sheet ? 'min(780px,94vw)' : 'min(600px,94vw)'"
    append-to-body
    :close-on-click-modal="false"
    :show-close="!importing"
    :close-on-press-escape="!importing"
    destroy-on-close
    @close="previewing?.abort()"
    @closed="sheet = undefined"
  >
    <div v-if="!sheet" class="import-container">
      <ElUpload
        v-loading="!!previewing"
        class="upload-area"
        drag
        accept=".xlsx,.csv"
        :show-file-list="false"
        :disabled="!!previewing"
        :http-request="preview"
      >
        <ElIcon class="el-icon--upload"><UploadFilled /></ElIcon>
        <div class="el-upload__text">
          {{ t('将文件拖到此处，或') }} <em>{{ t('点击上传') }}</em>
        </div>
        <template #tip>
          <div class="el-upload__tip">{{ t('请上传 XLSX 或 CSV 格式文件') }}</div>
        </template>
      </ElUpload>
      <div class="template-download">
        <ElLink underline="never" @click="openHistory">
          <SvgIcon class="mr-1" icon="ri:history-line" />{{ t('导入记录') }}
        </ElLink>
        <ElSpace wrap>
          <ElLink
            v-for="format in ['xlsx', 'csv']"
            :key="format"
            type="primary"
            underline="never"
            @click="downloadTemplate(format)"
          >
            <ElIcon class="el-icon--left"><Download /></ElIcon>
            {{ t('下载导入模板') }} · {{ format.toUpperCase() }}
          </ElLink>
        </ElSpace>
      </div>
    </div>
    <template v-else>
      <div class="flex-cb mb-3 gap-3">
        <span class="truncate">{{ sheet.file.name }}</span>
        <span class="shrink-0 text-g-500">{{ t('预览前 10 行') }}</span>
      </div>
      <ElTable :data="sheet.rows" border max-height="360">
        <ElTableColumn
          v-for="(col, index) in sheet.columns"
          :key="index"
          :prop="String(index)"
          :label="col"
          min-width="110"
          show-overflow-tooltip
        />
      </ElTable>
    </template>
    <template v-if="sheet" #footer>
      <ElButton :disabled="importing" @click="sheet = undefined">{{ t('选择文件') }}</ElButton>
      <ElButton :disabled="importing" @click="visible = false">{{ t('取消') }}</ElButton>
      <ElButton
        type="primary"
        :disabled="!sheet.rows?.length"
        :loading="importing"
        @click="confirm"
        >{{ t('确认导入') }}</ElButton
      >
    </template>
  </ElDialog>
  <ElDrawer
    v-model="history"
    size="min(1080px,100%)"
    append-to-body
    destroy-on-close
    :title="t('导入记录')"
  >
    <TransferList :resource="resource" @changed="emit('changed')" />
  </ElDrawer>
</template>
<script setup lang="ts">
  import { Download, Upload, UploadFilled } from '@element-plus/icons-vue'
  import { ElLink, ElMessage, ElUpload, type UploadRequestOptions } from 'element-plus'
  import { request, requestFile } from '@/utils/http'
  import { $t as t } from '@/locales'
  import type { Query } from '@/api/resource'

  const props = withDefaults(
    defineProps<{
      resource: string
      title: string
      filters: Query
      allowImport: boolean
      allowExport?: boolean
    }>(),
    { allowExport: true }
  )
  const emit = defineEmits<{ changed: [] }>()
  const router = useRouter()
  interface Preview {
    columns: string[]
    rows: string[][]
  }
  const sheet = shallowRef<Preview & { file: File }>()
  const previewing = shallowRef<AbortController>()
  const visible = ref(false),
    history = ref(false),
    importing = ref(false),
    busy = ref(false)
  const base = '/' + props.resource
  function openHistory() {
    visible.value = false
    history.value = true
  }
  function downloadTemplate(format: string) {
    return requestFile(base + '/import-template', props.title + t('导入模板') + '.' + format, {
      params: { format }
    })
  }
  async function preview({ file }: UploadRequestOptions) {
    const data = new FormData()
    data.append('file', file)
    const controller = new AbortController()
    previewing.value = controller
    try {
      const result = await request<Preview>(base + '/imports', {
        method: 'POST',
        data,
        timeout: 120000,
        signal: controller.signal
      })
      sheet.value = { file, ...result }
    } catch (error) {
      if (!controller.signal.aborted) throw error
    } finally {
      previewing.value = undefined
    }
  }
  async function confirm() {
    if (!sheet.value || importing.value) return
    const data = new FormData()
    data.append('file', sheet.value.file)
    data.append('confirm', '1')
    importing.value = true
    try {
      const result = await request<{ id?: number; count?: number }>(base + '/imports', {
        method: 'POST',
        data,
        timeout: 120000
      })
      if (result.id) {
        ElMessage.success(t('已转入后台处理'))
        openHistory()
      } else {
        visible.value = false
        ElMessage.success(t('成功导入 {count} 条记录', { count: result.count }))
        emit('changed')
      }
    } finally {
      importing.value = false
    }
  }
  async function exportData(format: string) {
    if (format === 'history') return router.push('/exports')
    busy.value = true
    try {
      const { keyword, name, code, status } = props.filters
      const task = await requestFile(base + '/exports', props.title + '.' + format, {
        method: 'POST',
        data: { keyword, name, code, status, format }
      })
      if (task) {
        ElMessage.success(t('已转入后台处理'))
        await router.push('/exports')
      }
    } finally {
      busy.value = false
    }
  }
</script>

<style scoped lang="scss">
  .import-container {
    position: relative;
    padding: 10px 0;

    .upload-area :deep(.el-upload-dragger) {
      width: 100%;
    }

    .template-download {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      margin-top: 10px;
    }
  }
</style>
