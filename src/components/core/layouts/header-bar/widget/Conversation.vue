<template>
  <div class="h-full flex flex-col gap-3">
    <div
      ref="stream"
      class="flex-1 overflow-y-auto border-t-d px-4 py-7.5 [&::-webkit-scrollbar]:!w-1 min-h-0 max-sm:px-1"
    >
      <div v-if="hasMore" class="text-center">
        <ElButton link type="primary" @click="load(true)">{{ t('查看更早消息') }}</ElButton>
      </div>
      <ElEmpty v-if="!rows.length" :description="t('暂无消息')" />
      <div
        v-for="item in messages"
        :key="item.id"
        :class="[
          'mb-7.5 flex w-full items-start gap-2',
          item.isMe ? 'flex-row-reverse' : 'flex-row'
        ]"
      >
        <Avatar
          :size="32"
          :user-id="item.sender_id"
          :src="item.sender.avatar"
          :alt="item.sender.name"
          :image-loader="imageURL"
        />
        <div
          :class="[
            'flex min-w-0 max-w-[70%] flex-col gap-1',
            item.isMe ? 'items-end' : 'items-start'
          ]"
        >
          <div
            :class="[
              'mb-1 flex items-center gap-2 text-xs w-full',
              item.isMe ? 'flex-row-reverse' : 'flex-row'
            ]"
          >
            <span class="truncate font-medium">{{ item.sender.name }}</span>
            <span class="text-g-600 whitespace-nowrap">{{
              dateLabel(item.created_at).slice(5, 16)
            }}</span>
          </div>
          <template v-if="item.attachment">
            <div v-if="isImage(item.attachment.mime)" class="photo">
              <ElImage
                v-if="images[item.attachment.id]"
                :src="images[item.attachment.id]"
                :alt="t('图片')"
                :preview-src-list="gallery"
                :initial-index="gallery.indexOf(images[item.attachment.id])"
                :show-progress="gallery.length > 1"
                preview-teleported
                @load="onImageLoad"
                @error="images[item.attachment.id] = ''"
              />
              <button
                v-else-if="images[item.attachment.id] === ''"
                type="button"
                class="p-3 text-sm cursor-pointer text-g-700"
                @click="download(item.attachment)"
              >
                {{ t('图片加载失败') }} · {{ t('下载') }}
              </button>
              <ElSkeletonItem v-else variant="image" class="!w-36 !h-28" />
              <button
                v-if="images[item.attachment.id]"
                class="photo-download"
                type="button"
                :title="t('下载')"
                @click="download(item.attachment)"
              >
                <SvgIcon icon="ri:download-line" />
              </button>
            </div>
            <button
              v-else
              type="button"
              class="file-card"
              @click="download(item.attachment)"
              :title="t('下载')"
            >
              <SvgIcon icon="ri:file-text-line" class="text-2xl text-theme shrink-0" />
              <span class="min-w-0 grow">
                <span class="block truncate">{{ item.attachment.name }}</span>
                <span class="text-xs text-g-500">{{ fileSize(item.attachment.size) }}</span>
              </span>
              <SvgIcon icon="ri:download-line" class="shrink-0 text-g-600 text-lg" />
            </button>
          </template>
          <div
            v-if="item.body"
            class="chat-markdown max-w-full break-words"
            v-html="item.html"
            :class="[
              'rounded-md px-3.5 py-2.5 text-sm leading-[1.4] text-g-900',
              item.isMe ? 'message-right bg-theme/15' : 'message-left bg-g-300/50'
            ]"
          />
          <span v-if="item.isMe" class="text-xs text-g-500">{{
            item.read_at ? t('已读') : t('未读')
          }}</span>
        </div>
      </div>
    </div>
    <div class="composer" @paste="paste">
      <div v-if="file" class="draft">
        <ElImage
          v-if="preview"
          class="size-12 rounded-md shrink-0"
          :src="preview"
          fit="cover"
          :preview-src-list="[preview]"
          preview-teleported
          :alt="t('图片')"
        />
        <SvgIcon v-else icon="ri:file-text-line" class="text-2xl text-theme shrink-0" />
        <div class="grow min-w-0">
          <div class="truncate"
            >{{ preview ? t('图片') : file.name }} · {{ fileSize(file.size) }}</div
          >
          <div class="text-xs text-g-600">{{ t('发送后将加入共享附件库') }}</div>
        </div>
        <IconButton
          icon="ri:close-line"
          :title="t('移除附件')"
          :disabled="sending"
          @click="file = undefined"
        />
      </div>
      <ElInput
        ref="composer"
        type="textarea"
        v-model="body"
        :autosize="{ minRows: 2, maxRows: 5 }"
        :maxlength="2000"
        :readonly="sending"
        :placeholder="t('输入消息，Enter 发送')"
        resize="none"
        @keydown.enter.exact="enter"
      />
      <div class="flex-c gap-1">
        <EmojiPicker @select="insertEmoji" />
        <input ref="picture" class="hidden" type="file" :accept="imageAccept" @change="attach" />
        <input ref="input" class="hidden" type="file" @change="attach" />
        <IconButton
          icon="ri:image-line"
          :title="t('上传图片')"
          :disabled="sending"
          @click="picture?.click()"
        />
        <IconButton
          icon="ri:attachment-2"
          :title="t('上传文件')"
          :disabled="sending"
          @click="input?.click()"
        />
        <span class="grow" />
        <ElButton type="primary" :disabled="!body.trim() && !file" :loading="sending" @click="send">
          <SvgIcon v-if="!sending" icon="ri:send-plane-fill" class="mr-1" />{{ t('发送') }}
        </ElButton>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
  import { apiOrigin } from '@/config/options'
  import { imageAddress, isImage, imageAccept } from '@/utils/attachment'
  import { useImageLibrary } from '@/composables/useImageLibrary'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { realtime } from '@/realtime'
  import { $t as t } from '@/locales'
  import EmojiPicker from '@/components/forms/emoji-picker/index.vue'
  import mittBus from '@/utils/sys/mittBus'
  import { renderChatMarkdown } from '@/editor/markdown'
  import '@/editor/markdown.css'
  import {
    uploadPersonal,
    download,
    fileSize,
    importAttachment,
    type Attachment
  } from '@/api/attachments'
  import type { Contact, Message } from '@/api/messages'
  import { useDebounceFn, useObjectUrl } from '@vueuse/core'
  import { useUserStore } from '@/store/modules/user'

  const user = useUserStore()
  const props = defineProps<{ peer: Contact }>()
  const emit = defineEmits<{ read: [] }>()
  const rows = ref<Message[]>([]),
    hasMore = ref(false)
  const messages = computed(() =>
    rows.value.map((item) => {
      const isMe = item.sender_id !== props.peer.peer_id
      return {
        ...item,
        isMe,
        sender: isMe ? user.info : props.peer,
        html: item.body && renderChatMarkdown(item.body)
      }
    })
  )
  const stream = ref<HTMLElement>(),
    input = ref<HTMLInputElement>(),
    picture = ref<HTMLInputElement>()
  const body = ref(''),
    sending = ref(false)
  const file = shallowRef<File | Attachment>()
  const local = useObjectUrl(() =>
    file.value instanceof File && isImage(file.value.type) ? file.value : undefined
  )
  const preview = computed(() =>
    file.value && !(file.value instanceof File) ? images.value[file.value.id] : local.value
  )
  const composer = useTemplateRef<import('element-plus').InputInstance>('composer')
  async function insertEmoji(icon: string) {
    if (sending.value) return
    const input = composer.value!.textarea!
    const start = input.selectionStart
    const text = body.value.slice(0, start) + icon + body.value.slice(input.selectionEnd)
    if (text.length > input.maxLength) return
    body.value = text
    await nextTick()
    input.focus()
    input.setSelectionRange(start + icon.length, start + icon.length)
  }
  const { imageURL } = useImageLibrary()
  const images = ref<Record<number, string>>({})
  const gallery = computed(() =>
    rows.value.flatMap(({ attachment }) =>
      attachment && images.value[attachment.id] ? [images.value[attachment.id]] : []
    )
  )
  function onImageLoad(event: Event) {
    const box = stream.value!
    const height = (event.target as HTMLImageElement).clientHeight
    if (box.scrollHeight - box.scrollTop - box.clientHeight < height + 48)
      box.scrollTop = box.scrollHeight
  }
  const peer_id = props.peer.peer_id
  function history(before_id?: number, per_page = 30) {
    return request<{ items: Message[]; has_more: boolean }>('/messages', {
      params: { peer_id, before_id, per_page }
    })
  }
  async function load(older = false) {
    const tail = rows.value.at(-1)?.id
    const page = await history(older ? rows.value[0]?.id : undefined)
    // 重连时可能已积压多页。向前取到与当前会话交叠的位置，再统一合并。
    while (!older && tail && page.has_more && page.items[0].id > tail) {
      const previous = await history(page.items[0].id, 100)
      page.items.unshift(...previous.items)
      page.has_more = previous.has_more
    }
    const { items, has_more } = page
    const box = stream.value
    if (!box) return
    for (const { attachment } of items) {
      if (attachment && isImage(attachment.mime))
        imageURL(attachment.id).then(
          (url) => (images.value[attachment.id] = url),
          () => (images.value[attachment.id] = '')
        )
    }
    const height = box.scrollHeight
    const atBottom = height - box.scrollTop - box.clientHeight < 48
    if (older) {
      rows.value.unshift(...items)
      hasMore.value = has_more
    } else {
      const first = items[0]?.id
      const previous = first ? rows.value.filter((row) => row.id < first) : []
      if (!previous.length) hasMore.value = has_more
      rows.value = previous.concat(items)
    }
    await nextTick()
    if (older) {
      box.scrollTop += box.scrollHeight - height
      return
    }
    if (!tail || atBottom || items.at(-1)?.sender_id !== peer_id) box.scrollTop = box.scrollHeight
    const incoming = items.findLast((row) => row.sender_id === peer_id && !row.read_at)
    if (incoming && !document.hidden) {
      await request('/conversations/' + peer_id + '/read', {
        method: 'PATCH',
        data: { through_id: incoming.id }
      })
      emit('read')
    }
  }
  function attach(event: Event) {
    const picker = event.target as HTMLInputElement
    if (picker.files?.length) file.value = picker.files[0]
    picker.value = ''
    composer.value?.focus()
  }
  async function paste(event: ClipboardEvent) {
    if (sending.value) return
    const pasted = event.clipboardData?.files[0]
    const url = event.clipboardData?.getData('text/plain').trim()
    if (pasted) {
      event.preventDefault()
      file.value = pasted
    } else if (url && imageAddress(url, apiOrigin())) {
      event.preventDefault()
      sending.value = true
      try {
        const item = await importAttachment(url, 'personal')
        images.value[item.id] = await imageURL(item.id)
        file.value = item
      } finally {
        sending.value = false
      }
    }
  }
  function enter(event: Event) {
    if (!(event instanceof KeyboardEvent) || event.isComposing) return
    event.preventDefault()
    return send()
  }
  const requestId = ref(crypto.randomUUID())
  watch([body, file], () => {
    requestId.value = crypto.randomUUID()
  })
  async function send() {
    if (sending.value || (!body.value.trim() && !file.value)) return
    sending.value = true
    try {
      const attachment = file.value instanceof File ? await uploadPersonal(file.value) : file.value
      await request('/messages', {
        method: 'POST',
        data: {
          receiver_id: peer_id,
          body: body.value.trim(),
          request_id: requestId.value,
          attachment_id: attachment?.id || 0
        }
      })
      if (attachment) mittBus.emit('attachmentAdded')
      body.value = ''
      file.value = undefined
      await load()
      emit('read')
      composer.value?.focus()
    } finally {
      sending.value = false
    }
  }
  const refresh = useDebounceFn(() => load(), 120)
  const events = ['message.created', 'message.read', 'realtime.resync'] as const
  onMounted(() => {
    events.forEach((event) => realtime.on(event, refresh))
    return load()
  })
  onBeforeUnmount(() => events.forEach((event) => realtime.off(event, refresh)))
</script>
<style scoped>
  .chat-markdown :deep(.inline-emoji) {
    font-size: 1.25em;
  }
  .photo {
    max-width: min(224px, 100%);
    outline: 1px solid var(--el-border-color-lighter);
    outline-offset: -1px;
    position: relative;
    border-radius: 12px;
    overflow: hidden;
    background: var(--el-fill-color-light);
  }
  .photo .el-image,
  .photo :deep(.el-image__inner) {
    display: block;
    width: auto;
    height: auto;
    max-height: 228px;
    max-width: 100%;
    object-fit: contain;
  }
  .photo-download {
    position: absolute;
    inset: auto 8px 8px auto;
    background: rgb(0 0 0 / 54%);
    color: white;
    border-radius: 50%;
    width: 30px;
    height: 30px;
    cursor: pointer;
    display: grid;
    place-items: center;
  }
  @media (hover: hover) {
    .photo:not(:hover, :focus-within) .photo-download {
      opacity: 0;
    }
  }
  .file-card,
  .draft {
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: left;
  }
  .file-card {
    cursor: pointer;
    width: 268px;
    max-width: 100%;
    padding: 9px 13px;
    font-size: 14px;
    border-radius: 6px;
    background: var(--el-fill-color-light);
  }
  .composer {
    flex-shrink: 0;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color);
    border-radius: 12px;
    padding: 8px;
  }
  .composer:focus-within {
    border-color: var(--el-color-primary);
  }
  .composer :deep(.el-textarea__inner) {
    padding: 4px 6px 10px;
    box-shadow: none;
    background: transparent;
  }
  .draft {
    padding: 6px 8px;
    margin-bottom: 5px;
    background: var(--el-fill-color-light);
    border-radius: 8px;
    font-size: 13px;
  }
</style>
