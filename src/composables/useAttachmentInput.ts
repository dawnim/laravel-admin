import type { Ref } from 'vue'
import { ElMessage } from 'element-plus'
import { importAttachment } from '@/api/attachments'
import { apiOrigin } from '@/config/options'
import {
  attachmentIdFromUrl,
  imageAddress,
  isImage,
  sharedAttachmentPath
} from '@/utils/attachment'
import { $t as t } from '@/locales'

// 同一表单可能有多个附件字段，解析完成前不能提交旧值。
const pendingKey = Symbol('pendingAttachments')
export function providePendingAttachments() {
  const count = ref(0)
  provide(pendingKey, count)
  return computed(() => count.value > 0)
}

export function useAttachmentTask() {
  const count = inject(pendingKey, ref(0))
  return <T>(task: Promise<T>) => {
    count.value++
    return task.finally(() => count.value--)
  }
}

export function useAttachmentInput(
  value: Ref<string>,
  attachmentId: Ref<number | null | undefined>,
  options?: { personal?: boolean; avatar?: boolean }
) {
  const track = useAttachmentTask()
  const draft = ref<string>()
  const address = computed(() => draft.value ?? value.value)
  const resolving = ref(false)
  onBeforeUnmount(() => (draft.value = undefined))

  function paste(event: ClipboardEvent) {
    const url = event.clipboardData?.getData('text/plain').trim()
    if (!url || !/^(https?:\/\/|\/media\/)/i.test(url)) return
    event.preventDefault()
    return change(url)
  }

  async function change(input: string, id = attachmentIdFromUrl(input.trim())) {
    let url = input.trim()
    const origin = apiOrigin()
    if (
      !id &&
      (options
        ? /^https?:\/\//i.test(url) || url.startsWith('/media/')
        : imageAddress(url, origin) || sharedAttachmentPath(url, origin))
    ) {
      draft.value = url
      resolving.value = true
      try {
        const item = await track(
          importAttachment(url, options?.personal || options?.avatar ? 'personal' : 'library')
        )
        if (!draft.value) return
        if (options && (!isImage(item.mime) || item.size > 2 * 1024 ** 2))
          return ElMessage.warning(t('请选择 2 MiB 以内的常规图片'))
        id = item.id
        url = item.url
      } finally {
        resolving.value = false
        draft.value = undefined
      }
    }
    draft.value = undefined
    attachmentId.value = id
    value.value = url
  }
  return { address, draft, resolving, change, paste }
}
