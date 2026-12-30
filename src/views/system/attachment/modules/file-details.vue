<template>
  <ElDrawer
    :model-value="!!id"
    :title="t('资源详情')"
    size="min(540px, 100%)"
    @close="id = undefined"
  >
    <ElSkeleton v-if="!file" animated />
    <template v-else>
      <div class="flex-c gap-4 mb-4">
        <FilePreview :file="file" large class="size-24 shrink-0 bg-g-100" />
        <div class="min-w-0">
          <b class="block truncate">#{{ file.id }} · {{ file.mime }}</b>
          <p class="text-sm mt-1">
            {{ fileSize(file.size) }}
            <span v-if="file.width"> · {{ file.width }} × {{ file.height }}</span>
            · {{ diskLabel(file.disk) }}
          </p>
          <p class="text-xs text-g-600 mt-2">{{ dateLabel(file.created_at) }}</p>
        </div>
      </div>
      <ElTabs v-model="tab">
        <ElTabPane :label="t('业务引用') + ' (' + references.length + ')'" name="references" />
        <ElTabPane :label="t('持有记录') + ' (' + holders.length + ')'" name="holders" />
        <ElTabPane :label="t('存储信息')" name="storage" />
      </ElTabs>
      <ElDescriptions
        v-if="tab === 'storage'"
        :column="1"
        label-width="108px"
        class="break-all"
        border
      >
        <ElDescriptionsItem label="SHA256">{{ file.sha256 }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('文件路径')">{{ file.path }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('缩略图')">{{ file.thumbnail || '—' }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('公开地址')">{{ file.share_count }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('保留时间')">{{
          dateLabel(file.retained_at)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem :label="t('失去关联时间')">{{
          dateLabel(file.unreferenced_at)
        }}</ElDescriptionsItem>
      </ElDescriptions>
      <ElTable v-else :data="tab === 'references' ? references : holders" row-key="id">
        <ElTableColumn :label="t('使用场景')" width="112" show-overflow-tooltip>
          <template #default="{ row }">{{ t(row.scope_title || row.scope) }}</template>
        </ElTableColumn>
        <ElTableColumn
          :label="tab === 'references' ? t('关联内容') : t('上传用户')"
          min-width="160"
        >
          <template #default="{ row }">
            <div class="flex-c gap-2">
              <span class="truncate" :title="row.title || row.name">{{
                tab === 'references'
                  ? row.title || row.name
                  : row.uploader_name || '#' + row.user_id
              }}</span>
              <ElTag v-if="row.shared" size="small" type="success">{{ t('已公开') }}</ElTag>
            </div>
            <p class="text-xs text-g-600 break-all" v-if="row.resource_table">
              {{ row.resource_table }} #{{ row.resource_id }}
            </p>
            <p class="text-xs text-g-600 break-all" v-else-if="tab === 'holders'">
              {{ row.owner_type === 'admin' ? t('管理员') : t('用户') }} · {{ row.name }}
            </p>
          </template>
        </ElTableColumn>
        <ElTableColumn v-if="tab === 'references'" :label="t('操作')" width="70">
          <template #default="{ row }">
            <RouterLink v-if="row.link" :to="row.link" class="text-theme" @click="id = undefined">{{
              t('查看')
            }}</RouterLink>
            <span v-else>—</span>
          </template>
        </ElTableColumn>
      </ElTable>
    </template>
  </ElDrawer>
</template>
<script setup lang="ts">
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { diskLabel, fileSize, type Attachment, type OriginalFile } from '@/api/attachments'
  import { $t as t } from '@/locales'
  import FilePreview from './file-preview.vue'

  interface Details extends OriginalFile {
    path: string
    thumbnail: string
    attachments: Attachment[]
  }
  const id = defineModel<number>()
  const tab = ref('references')
  const file = shallowRef<Details>()
  const references = computed(
    () =>
      file.value?.attachments.filter((a) => a.scope !== 'library' && a.scope !== 'personal') ?? []
  )
  const holders = computed(
    () =>
      file.value?.attachments.filter((a) => a.scope === 'library' || a.scope === 'personal') ?? []
  )

  watch(id, async (number) => {
    file.value = undefined
    if (!number) return
    const data = await request<Details>('/files/' + number)
    if (number !== id.value) return
    file.value = data
    tab.value = references.value.length
      ? 'references'
      : holders.value.length
        ? 'holders'
        : 'storage'
  })
  onDeactivated(() => (id.value = undefined))
</script>
