import { createApp, defineAsyncComponent, watch } from 'vue'
import { addCollection } from '@iconify/vue'
import { isCancel } from 'axios'
import App from './App.vue'
import { initStore } from './store'
import { router, initRouter } from './router'
import { setupGlobDirectives } from './directives'
import language from './locales'
import { request } from './utils/http'
import { setPageTitle } from './utils/router'
import { options, type Options, configure, applySite, type Site } from './config/options'
import './assets/styles/core/tailwind.css'
import './assets/styles/index.scss'

export { default as DataTable } from './components/core/tables/data-table/index.vue'
export { default as TableHeader } from './components/core/tables/table-header/index.vue'
export { default as ActionButton } from './components/forms/action-button/index.vue'
export { default as SvgIcon } from './components/core/base/svg-icon/index.vue'
export { default as SearchBar } from './components/forms/search-bar/index.vue'
export { default as CrudPage } from './components/forms/crud-page/index.vue'
export { default as IconPicker } from './components/forms/icon-picker/index.vue'
export { default as TreeToggle } from './components/forms/tree-toggle/index.vue'
export { default as DateRangePicker } from './components/forms/date-range-picker/index.vue'
export { default as StatusSwitch } from './components/forms/status-switch/index.vue'
export { default as StatusTag } from './components/forms/status-tag/index.vue'
export { default as ListFilter } from './components/forms/list-filter/index.vue'
export { default as EditDialog } from './components/forms/edit-dialog/index.vue'
export { useResource } from './composables/useResource'
export { useList } from './composables/useList'
export { useTableColumns, type DynamicColumnConfig } from './hooks/core/useTableColumns'
export type { ColumnOption } from './types/component'
export { useAuth } from './hooks/core/useAuth'
export { request, requestFile, requestBlob } from './utils/http'
export { dateLabel } from './utils/format'
export { validPassword } from './utils/password'
export { createResourceApi } from './api/resource'
export { realtime } from './realtime'
export type { Options }
export { default as FileUpload } from './components/forms/file-upload/index.vue'
export { default as ImageInput } from './components/forms/image-input/index.vue'
export { default as FileInput } from './components/forms/file-input/index.vue'
export { default as ImagePicker } from './components/forms/image-picker/index.vue'
export { default as TransferActions } from './components/forms/transfer-actions/index.vue'
export const MarkdownEditor = defineAsyncComponent(
  () => import('./components/forms/markdown-editor/index.vue')
)
export const RichTextEditor = defineAsyncComponent(
  () => import('./components/forms/rich-text-editor/index.vue')
)

export { type Attachment, upload, uploadFiles, download } from './api/attachments'
export type { Query } from './api/resource'
export type { PageData } from './types/common/response'

export function createAdmin(config: Options = {}) {
  configure(config)
  for (const [locale, messages] of Object.entries(config.messages || {})) {
    language.global.mergeLocaleMessage(locale, messages)
  }
  addCollection(__BUILTIN_ICONS__)
  document.title = options.title
  const app = createApp(App)
  app.config.errorHandler = (error) => {
    // 热更新后构造函数可能变化，已提示过的请求错误无需重复上报。
    if (!isCancel(error) && !(error instanceof Error && error.name === 'RequestError')) throw error
  }
  app.use(language)
  initStore(app)
  setupGlobDirectives(app)
  initRouter(app)
  watch(
    () => options.title,
    () => setPageTitle(router.currentRoute.value)
  )
  request<Site>('/site')
    .then(applySite)
    .catch(() => {})
  return app
}
