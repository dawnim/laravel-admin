<template>
  <ElBadge
    v-for="item in visibleSections"
    :key="item.key"
    :value="counts[item.key]"
    :hidden="!counts[item.key]"
    :max="99"
    :offset="[-4, 4]"
    class="inbox-badge"
  >
    <IconButton :icon="item.icon" :title="t(item.title)" @click="open(item.key)" />
  </ElBadge>
  <ElDrawer
    v-model="visible"
    :size="tab === 'messages' ? 'min(480px, 100%)' : 'min(440px, 100%)'"
    destroy-on-close
    append-to-body
    class="inbox-drawer"
    @closed="peer = undefined"
  >
    <template #header>
      <div class="flex-c gap-3">
        <IconButton
          v-if="peer"
          icon="ri:arrow-left-line"
          :title="t('返回')"
          @click="peer = undefined"
        />
        <b class="text-base text-g-900">{{
          peer?.name || t(tab === 'messages' ? '消息' : '通知')
        }}</b>
        <ElButton
          v-if="tab === 'notifications' && counts.notifications"
          link
          type="primary"
          @click="read()"
          >{{ t('全部已读') }}</ElButton
        >
      </div>
    </template>
    <Conversation v-if="peer" :key="peer.peer_id" :peer="peer" @read="refresh" />
    <template v-else-if="tab === 'messages'">
      <ElEmpty v-if="!contacts.length" :description="t('暂无其他管理员')" />
      <button
        type="button"
        v-for="item in contacts"
        :key="item.peer_id"
        class="inbox-row flex-c gap-3"
        @click="peer = item"
      >
        <Avatar :user-id="item.peer_id" :size="42" :src="item.avatar" :alt="item.name" />
        <div class="min-w-0 grow">
          <div class="flex-cb gap-3">
            <b class="truncate">{{ item.name }}</b>
            <span v-if="item.last_message" class="text-xs text-g-500 shrink-0">{{
              dateLabel(item.last_message.created_at).slice(5, 16)
            }}</span>
          </div>
          <div class="truncate mt-1 text-g-600">{{ summary(item.last_message) }}</div>
        </div>
        <ElBadge v-if="item.unread" :value="item.unread" />
      </button>
    </template>
    <template v-else>
      <ElEmpty v-if="!notices.length" :description="t('暂无通知')" />
      <button
        v-for="item in notices"
        :key="item.id"
        type="button"
        class="inbox-row"
        @click="read(item)"
      >
        <div class="flex-c gap-2">
          <i v-if="!item.read_at" class="size-2 rounded-full bg-theme shrink-0" />
          <b :class="{ 'text-g-600': item.read_at }">{{ item.title }}</b>
        </div>
        <p class="break-words whitespace-pre-wrap my-2">{{ item.body }}</p>
        <time class="text-g-500 text-xs">{{ dateLabel(item.created_at) }}</time>
      </button>
      <ElPagination
        v-if="total > 10"
        class="mt-5 justify-center"
        :current-page="page"
        :total="total"
        layout="prev,pager,next"
        @current-change="loadNotices"
      />
    </template>
  </ElDrawer>
</template>
<script setup lang="ts">
  import { isImage } from '@/utils/attachment'
  import { useDebounceFn } from '@vueuse/core'
  import { request } from '@/utils/http'
  import { dateLabel } from '@/utils/format'
  import { realtime } from '@/realtime'
  import { $t as t } from '@/locales'
  const Conversation = defineAsyncComponent(() => import('./Conversation.vue'))
  import type { PageData } from '@/types/common/response'
  import type { Contact, Message } from '@/api/messages'
  function summary(message?: Message) {
    if (message?.body) return message.body
    const file = message?.attachment
    if (!file) return t('发送消息')
    return isImage(file.mime) ? t('[图片]') : t('[文件]') + ' ' + file.name
  }
  const props = defineProps<{ notifications: boolean; messages: boolean }>()
  const sections = [
    { key: 'notifications', title: '通知', icon: 'ri:notification-2-line' },
    { key: 'messages', title: '消息', icon: 'ri:message-3-line' }
  ] as const
  const visibleSections = computed(() => sections.filter(({ key }) => props[key]))
  type Tab = (typeof sections)[number]['key']
  interface Notice {
    id: number
    title: string
    body: string
    path: string
    read_at: number
    created_at: number
  }
  const visible = ref(false),
    tab = ref<Tab>('notifications')
  const peer = ref<Contact>()
  const router = useRouter()
  const counts = ref({ messages: 0, notifications: 0 })
  const notices = ref<Notice[]>([]),
    contacts = ref<Contact[]>([])
  const page = ref(1),
    total = ref(0)
  async function loadNotices(current = page.value) {
    const response = await request<PageData<Notice>>('/notifications', {
      params: { page: current, per_page: 10 }
    })
    notices.value = response.items
    total.value = response.total
    page.value = current
  }
  async function load() {
    if (tab.value === 'notifications') await loadNotices()
    else contacts.value = (await request<{ items: Contact[] }>('/conversations')).items
  }
  function open(key: Tab) {
    tab.value = key
    page.value = 1
    visible.value = true
    return load()
  }
  async function read(item?: Notice) {
    if (!item?.read_at) {
      await request(item ? '/notifications/' + item.id + '/read' : '/notifications/read', {
        method: 'PATCH'
      })
      refresh()
    }
    if (item?.path.startsWith('/') && router.resolve(item.path).matched.length) {
      visible.value = false
      await router.push(item.path)
    }
  }
  async function sync() {
    counts.value = await request('/unread')
    if (visible.value) await load()
  }
  const refresh = useDebounceFn(sync, 180)
  const events = [
    'message.created',
    'message.read',
    'notification.created',
    'notification.read',
    'realtime.resync'
  ] as const
  onMounted(() => {
    events.forEach((event) => realtime.on(event, refresh))
    refresh()
  })
  onBeforeUnmount(() => events.forEach((event) => realtime.off(event, refresh)))
</script>
<style scoped>
  .inbox-badge {
    display: inline-flex;
    line-height: 1;
  }
  .inbox-row {
    width: 100%;
    padding: 14px 8px;
    border-bottom: 1px solid var(--el-border-color-lighter);
    text-align: left;
    cursor: pointer;
  }
  .inbox-row:hover {
    background: var(--el-fill-color-light);
  }
</style>
