<template>
  <ImageInput
    class="profile-avatar relative mx-auto mt-30"
    avatar
    personal
    :show-url="false"
    :model-value="user.info.avatar"
    v-model:attachment-id="uploadedId"
    @update:model-value="save($event, uploadedId)"
  >
    <template #trigger="{ upload, preview, busy }">
      <div class="image-item" v-loading="busy || saving">
        <Avatar
          :user-id="user.info.id"
          :src="preview"
          :size="80"
          :alt="name || user.info.username"
          preview
        />
        <div class="item-actions">
          <button type="button" :title="t('上传头像')" :aria-label="t('上传头像')" @click="upload">
            <ElIcon><Upload /></ElIcon>
          </button>
          <button type="button" :title="t('头像地址')" :aria-label="t('头像地址')" @click="edit">
            <ElIcon><Link /></ElIcon>
          </button>
          <button
            v-if="user.info.avatar"
            type="button"
            :title="t('移除')"
            :aria-label="t('移除')"
            @click="save('')"
          >
            <ElIcon><Delete /></ElIcon>
          </button>
        </div>
      </div>
    </template>
  </ImageInput>
  <EditDialog
    v-model="visible"
    :title="t('头像地址')"
    :saving="saving"
    @submit="save(address, attachmentId)"
  >
    <ImageInput v-model="address" v-model:attachment-id="attachmentId" avatar personal />
  </EditDialog>
</template>
<script setup lang="ts">
  import { Delete, Link, Upload } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import { useUserStore } from '@/store/modules/user'
  import { profile } from '@/api/auth'
  import { request } from '@/utils/http'
  import { $t as t } from '@/locales'
  defineProps<{ name?: string }>()
  const user = useUserStore()
  const emit = defineEmits<{ saved: [] }>()
  const visible = ref(false),
    saving = ref(false)
  const address = ref('')
  const attachmentId = ref<number | null>(),
    uploadedId = ref<number | null>()

  function edit() {
    address.value = user.info.avatar || ''
    attachmentId.value = undefined
    visible.value = true
  }

  async function save(avatar: string, id?: number | null) {
    if (saving.value) return
    saving.value = true
    try {
      await request('/profile', { method: 'PUT', data: id ? { avatar_id: id } : { avatar } })
      user.info = await profile()
      visible.value = false
      emit('saved')
      ElMessage.success(t('修改头像成功'))
    } finally {
      saving.value = false
    }
  }
</script>
<style scoped>
  .profile-avatar {
    width: 80px;
    height: 80px;
  }
  .image-item {
    position: relative;
    overflow: hidden;
    border-radius: 50%;
    background: var(--el-fill-color-blank);
    box-shadow: 0 0 0 1px var(--el-border-color);
  }
  .item-actions {
    position: absolute;
    inset: auto 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding-bottom: 6px;
    color: white;
    font-size: 16px;
    opacity: 0;
    background: var(--el-overlay-color-lighter);
    transition: opacity var(--el-transition-duration);
  }
  .item-actions button {
    display: grid;
    place-items: center;
    width: 22px;
    height: 26px;
    cursor: pointer;
  }
  .image-item:hover .item-actions,
  .image-item:focus-within .item-actions {
    opacity: 1;
  }
  @media (hover: none) {
    .item-actions {
      opacity: 1;
    }
  }
</style>
