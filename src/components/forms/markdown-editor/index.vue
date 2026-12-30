<template>
  <div ref="root" class="w-full" :style="{ height }" @paste="paste" />
</template>
<script setup lang="ts">
  import { useAttachmentTask } from '@/composables/useAttachmentInput'
  import { createMarkdownEditor, type EditorOptions, type MarkdownEditor } from '@/editor/editor'
  import { apiOrigin } from '@/config/options'
  import { imageAddress } from '@/utils/attachment'
  import { renderMarkdown, enhanceMarkdown, importMarkdownImages } from '@/editor/markdown'
  import { getCurrentInstance } from 'vue'
  import { upload } from '@/api/attachments'
  import { requestBlob } from '@/utils/http'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useImageLibrary } from '@/composables/useImageLibrary'
  import { useUserStore } from '@/store/modules/user'
  import '@/editor/markdown.css'
  import '@/editor/editor.css'

  const model = defineModel<string>({ default: '' })
  const props = withDefaults(defineProps<{ options?: Partial<EditorOptions>; height?: string }>(), {
    height: '480px'
  })
  const emit = defineEmits<{ save: [value: string] }>()
  const hasSave = Boolean(getCurrentInstance()?.vnode.props?.onSave || props.options?.onSaveDraft)
  const root = ref<HTMLElement>()
  const user = useUserStore()
  const library = useImageLibrary()
  const track = useAttachmentTask()
  const { hasAuth } = useAuth()
  const canDownload = hasAuth('admin.attachments.download')
  const toMarkdown = (image: { id: number | string }) =>
    '![](/admin/attachments/' + image.id + '/download)'
  const canUpload = hasAuth('admin.attachments.store')
  const media = new Map<number, Promise<string>>()
  function mediaURL(id: number) {
    if (!media.has(id)) {
      media.set(id, requestBlob('/attachments/' + id + '/download').then(URL.createObjectURL))
    }
    return media.get(id)!
  }
  let editor: MarkdownEditor
  async function paste(event: ClipboardEvent) {
    const input = event.target
    if (!canUpload || event.defaultPrevented || !(input instanceof HTMLTextAreaElement)) return
    const url = event.clipboardData?.getData('text/plain').trim()
    if (!url || !imageAddress(url, apiOrigin()) || input.value.endsWith('](', input.selectionStart))
      return
    event.preventDefault()
    const image = await library.remote(url)
    if (root.value) editor.insertText(toMarkdown(image))
  }
  onMounted(() => {
    editor = createMarkdownEditor(root.value!, {
      locale: user.language,
      render: (text) =>
        renderMarkdown(text, { privateAttachments: true, mentionURL: props.options?.mentionURL }),
      enhance(node, locale) {
        enhanceMarkdown(node, locale)
        for (const item of node.querySelectorAll<HTMLMediaElement | HTMLImageElement>(
          '[data-attachment]'
        )) {
          const id = Number(item.dataset.attachment)
          const url = item instanceof HTMLImageElement ? library.imageURL(id) : mediaURL(id)
          url.then(
            (src) => {
              if (item.isConnected) item.src = src
            },
            () => item.classList.add('md-image-broken')
          )
        }
      },
      maxLength: 100000,
      pasteImages: canUpload,
      imageLibrary:
        canDownload && hasAuth('admin.attachments.index')
          ? { list: library.list, toMarkdown }
          : undefined,
      imageUploader: canUpload
        ? {
            upload: library.send,
            remote: library.remote,
            toMarkdown
          }
        : undefined,
      mediaUploader: canUpload
        ? async (file) => {
            const item = await track(upload(file))
            if (root.value && !media.has(item.id))
              media.set(item.id, Promise.resolve(URL.createObjectURL(file)))
            return '/admin/attachments/' + item.id + '/download'
          }
        : undefined,
      ...props.options,
      value: model.value,
      onChange(value) {
        if (
          canUpload &&
          value !== model.value &&
          value.includes('![') &&
          /https?:\/\/|\/media\//i.test(value)
        ) {
          const importing = importMarkdownImages(value, async (url) => {
            const item = await library.remote(url)
            return '/admin/attachments/' + item.id + '/download'
          })
          if (importing) {
            importing.then(
              (text) => {
                if (root.value && editor.getValue() === value && text !== value)
                  editor.setValue(text)
              },
              () => {
                if (root.value && editor.getValue() === value) editor.setValue(model.value)
              }
            )
            return
          }
        }
        model.value = value
        props.options?.onChange?.(value)
      },
      onSaveDraft: hasSave
        ? () => {
            emit('save', model.value)
            props.options?.onSaveDraft?.()
          }
        : undefined
    })
  })
  watch(model, (value) => {
    if (editor.getValue() !== value) editor.setValue(value)
  })
  watch(
    () => user.language,
    (locale) => editor.setOptions({ locale })
  )
  onBeforeUnmount(() => {
    editor.destroy()
    for (const url of media.values()) url.then(URL.revokeObjectURL, () => {})
  })
  defineExpose({
    focus: () => editor.focus(),
    insertText: (text: string) => editor.insertText(text)
  })
</script>
