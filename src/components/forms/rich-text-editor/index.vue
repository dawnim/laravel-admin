<template>
  <div class="rich-text">
    <div class="flex-c border-b border-g-300">
      <Toolbar :editor="editor" :mode="mode" :default-config="toolbarConfig" class="grow" />
      <IconButton
        v-if="canPick"
        :title="t('图片库')"
        icon="ri:folder-image-line"
        class="mx-2 shrink-0"
        @click="gallery = true"
      />
    </div>
    <Editor
      v-model="content"
      :mode="mode"
      :default-config="editorConfig"
      :style="{ height, overflowY: 'hidden' }"
      @on-created="created"
      @custom-paste="paste"
    />
    <ImagePicker v-if="canPick" v-model="gallery" @confirm="insert" />
  </div>
</template>
<script setup lang="ts">
  import { apiOrigin } from '@/config/options'
  import { imageAddress, imageTypes } from '@/utils/attachment'
  import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
  import type { IDomEditor, IEditorConfig, IToolbarConfig } from '@wangeditor/editor'
  import '@wangeditor/editor/dist/css/style.css'
  import DOMPurify from 'dompurify'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useImageLibrary } from '@/composables/useImageLibrary'
  import type { EditorImage } from '@/editor/editor'
  import { $t as t } from '@/locales'
  const model = defineModel<string>({ default: '' })
  const props = withDefaults(
    defineProps<{
      height?: string
      mode?: 'default' | 'simple'
      placeholder?: string
      toolbarKeys?: string[]
    }>(),
    { height: '400px', mode: 'default' }
  )
  const editor = shallowRef<IDomEditor>()
  const gallery = ref(false),
    content = ref('')
  const library = useImageLibrary()
  const { hasAuth } = useAuth()
  const canPick = hasAuth('admin.attachments.index') && hasAuth('admin.attachments.download')
  const canUpload = hasAuth('admin.attachments.store')
  const toolbarConfig: Partial<IToolbarConfig> = {
    excludeKeys: ['fontFamily', 'group-video', ...(canUpload ? [] : ['uploadImage'])],
    ...(props.toolbarKeys ? { toolbarKeys: props.toolbarKeys } : {})
  }
  const importOptions = {
    async parseImageSrc(url: string) {
      if (!/^(?:https?:\/\/|\/media\/)/i.test(url)) return url
      return (await library.remote(url)).url
    }
  }
  const editorConfig: Partial<IEditorConfig> = {
    placeholder: props.placeholder || t('请输入内容'),
    MENU_CONF: {
      insertImage: importOptions,
      editImage: importOptions,
      uploadImage: {
        maxNumberOfFiles: 10,
        allowedFileTypes: imageTypes,
        async customUpload(file: File, add: (url: string, alt: string, href: string) => void) {
          if (!canUpload) return
          const [image] = await library.send([file])
          add(image.url, file.name, '')
        }
      }
    }
  }
  async function paste(
    instance: IDomEditor,
    event: ClipboardEvent,
    normal: (value: boolean) => void
  ) {
    const data = event.clipboardData
    const text = data?.getData('text/plain').trim()
    if (text && imageAddress(text, apiOrigin())) {
      normal(false)
      return insert([await library.remote(text)])
    }
    const html = data?.getData('text/html')
    if (!html || !/<img\s/i.test(html)) return normal(true)
    const template = document.createElement('template')
    template.innerHTML = sanitize(html)
    const images = template.content.querySelectorAll<HTMLImageElement>(
      'img[src^="https://"], img[src^="/media/"]'
    )
    if (!images.length) return normal(true)
    normal(false)
    await Promise.all(
      Array.from(images, async (img) => {
        img.src = (await library.remote(img.getAttribute('src')!)).url
      })
    )
    instance.dangerouslyInsertHtml(template.innerHTML)
  }
  function created(instance: IDomEditor) {
    editor.value = instance
  }
  async function insert(images: EditorImage[]) {
    const urls = await Promise.all(images.map((item) => library.imageURL(Number(item.id))))
    editor.value?.restoreSelection()
    urls.forEach((src, index) => {
      const node = {
        type: 'image',
        src,
        alt: images[index].name || '',
        href: '',
        children: [{ text: '' }]
      }
      editor.value?.insertNode(node)
    })
  }
  const sanitize = (html: string) =>
    DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true },
      FORBID_TAGS: ['style', 'iframe', 'form', 'input', 'object']
    })
  watch(
    model,
    async (html) => {
      if (library.serialize(content.value) !== html)
        content.value = await library.hydrate(sanitize(html))
    },
    { immediate: true }
  )
  watch(content, (html) => {
    model.value = sanitize(library.serialize(html))
  })
  onBeforeUnmount(() => editor.value?.destroy())
</script>
<style scoped>
  .rich-text {
    width: 100%;
    border: 1px solid var(--el-border-color);
    border-radius: var(--el-border-radius-base);
    --w-e-textarea-bg-color: var(--el-bg-color);
    --w-e-textarea-color: var(--el-text-color-primary);
    --w-e-toolbar-bg-color: var(--el-bg-color);
    --w-e-toolbar-color: var(--el-text-color-regular);
  }
</style>
