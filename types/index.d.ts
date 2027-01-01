import type { App, Component, DefineComponent, Ref, ShallowRef, ComputedRef } from 'vue'
import type { AxiosRequestConfig } from 'axios'
import type { Emitter } from 'mitt'

export type Page = () => Promise<{ default: Component } | Component>
export interface Options {
  baseURL?: string
  title?: string
  subtitle?: string
  logo?: string
  pages?: Record<string, Page>
  messages?: Record<string, Record<string, unknown>>
  header?: { before?: Component; after?: Component; right?: Component }
  reverb?: { key: string; host?: string; port?: number; scheme?: 'https' | 'http' }
}
export interface Query {
  page?: number
  per_page?: number
  keyword?: string
  status?: number
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  [key: string]: unknown
}
export interface PageData<T> {
  items: T[]
  page: number
  per_page: number
  total: number
}
export interface Field {
  prop: string
  label: string
  type?:
    | 'text'
    | 'number'
    | 'boolean'
    | 'textarea'
    | 'markdown'
    | 'richtext'
    | 'date'
    | 'datetime'
    | 'image'
    | 'file'
  attachmentId?: string
  avatar?: boolean
  showUrl?: boolean
  accept?: string
  minWidth?: number
  readonly?: boolean
  list?: boolean
  required?: boolean
  options?: { label: string; value: string | number }[]
}
export interface Attachment {
  id: number
  file_id?: number
  reference_count?: number
  sha256?: string
  owner_type?: 'admin' | 'user'
  scope?: string
  shared?: boolean
  user_id?: number
  uploader_name?: string
  name: string
  mime: string
  disk: string
  url: string
  category_id: number
  size: number
  created_at: number
  reused?: boolean
}
export function createAdmin(config?: Options): App<Element>
export function useAuth(): {
  allowField: (key: string, action: string) => boolean
  hasAuth: (key: string) => boolean
}
export function dateLabel(seconds?: number, timeZone?: string): string
export function request<T>(url: string, config?: AxiosRequestConfig): Promise<T>
export function createResourceApi<T extends { id: number }, Input = Partial<T>>(
  base: string
): {
  list(params?: Query, signal?: AbortSignal): Promise<PageData<T>>
  get(id: number): Promise<T>
  create(data: Input): Promise<T>
  update(id: number, data: Partial<Input>): Promise<T>
  replace(id: number, data: Input): Promise<T>
  remove(id: number): Promise<void>
  removeMany(ids: number[]): Promise<void>
}
export function upload(
  file: File,
  onProgress?: (percent: number) => void,
  categoryId?: number
): Promise<Attachment>
export function uploadFiles(
  files: File[],
  onProgress?: (percent: number) => void,
  categoryId?: number,
  options?: { scope?: 'personal'; onFile?: (item: Attachment, file: File) => void }
): Promise<Attachment[]>
export function download(file: Pick<Attachment, 'id' | 'name'>): Promise<void>
export type RealtimeEvent =
  | 'message.created'
  | 'message.read'
  | 'notification.created'
  | 'notification.read'
  | 'export.updated'
  | 'realtime.resync'
export const realtime: Emitter<Record<RealtimeEvent, Record<string, unknown>>>
export const DataTable: DefineComponent
export const TableHeader: DefineComponent
export const ActionButton: DefineComponent
export const SearchBar: DefineComponent
export const SvgIcon: DefineComponent<{ icon: string }>
export const CrudPage: DefineComponent<{
  resource: string
  title: string
  fields: Field[]
  permission?: string
}> & {
  new (): {
    $slots: Record<string, (scope: { form: Record<string, any> }) => unknown> & {
      toolbar?(scope: {
        reload: (page?: number) => Promise<void>
        filters: Query
        can: (name: string) => boolean
      }): unknown
    }
  }
}

export function validPassword(value: string): boolean
export function requestBlob(url: string, signal?: AbortSignal): Promise<Blob>
export function requestFile(
  url: string,
  name: string,
  config?: AxiosRequestConfig
): Promise<void | { id: number; url: string }>
export const FileUpload: DefineComponent<{
  multiple?: boolean
  categoryId?: number
  accept?: string
  title?: string
  type?: 'default' | 'primary'
  onSuccess?: (files: Attachment[]) => void
}>
interface AttachmentInputProps {
  modelValue?: string
  attachmentId?: number | null
  disabled?: boolean
  'onUpdate:modelValue'?: (value: string) => void
  'onUpdate:attachmentId'?: (id: number | null | undefined) => void
}
export const ImageInput: DefineComponent<
  AttachmentInputProps & {
    avatar?: boolean
    personal?: boolean
    showUrl?: boolean
  }
>
export const FileInput: DefineComponent<AttachmentInputProps & { accept?: string }>
export const ImagePicker: DefineComponent<{
  modelValue: boolean
  limit?: number
  initialUrls?: string | string[]
  onConfirm?: (images: import('./editor').EditorImage[]) => void
}>
export const TransferActions: DefineComponent<{
  resource: string
  title: string
  filters: Query
  allowImport: boolean
  allowExport?: boolean
  onChanged?: () => void
}>
export const MarkdownEditor: DefineComponent<{
  modelValue?: string
  options?: Partial<import('./editor').EditorOptions>
  height?: string
  onSave?: (text: string) => void
}>
export const RichTextEditor: DefineComponent<{
  modelValue?: string
  mode?: 'default' | 'simple'
  toolbarKeys?: string[]
  height?: string
  placeholder?: string
}>

export const IconPicker: DefineComponent<{
  modelValue?: string
  disabled?: boolean
  'onUpdate:modelValue'?: (value: string) => void
}>
export const TreeToggle: DefineComponent<{
  table?: { elTableRef: import('element-plus').TableInstance | null } | null
  rows: object[]
  defaultExpanded?: boolean
}>
export const DateRangePicker: DefineComponent<{
  datetime?: boolean
  modelValue?: [Date, Date] | null
  'onUpdate:modelValue'?: (value: [Date, Date] | null) => void
  onChange?: () => void
}>
export const StatusSwitch: DefineComponent<{
  modelValue?: number
  label?: string
  disabled?: boolean
  save?: (value: number) => Promise<unknown>
  'onUpdate:modelValue'?: (value: number) => void
}>
export const StatusTag: DefineComponent<{ status?: number; log?: boolean }>
export const ListFilter: DefineComponent<{
  placeholder: string
  log?: boolean
  hideStatus?: boolean
  onSearch?: (query: Query) => void
  onReset?: () => void
}>
export const EditDialog: DefineComponent<{
  title: string
  submitLabel?: string
  reading?: boolean
  saving: boolean
  modelValue: boolean
  width?: string
  onSubmit?: () => void
}>
export function useList<T>(list: (params: Query, signal: AbortSignal) => Promise<PageData<T>>): {
  rows: ShallowRef<T[]>
  filters: ShallowRef<Query>
  loading: Ref<boolean>
  pagination: { current: number; size: number; total: number }
  load(page?: number): Promise<void>
  search(params: Query): Promise<void>
  resize(size: number): Promise<void>
  sort(sort: { prop: string | null; order: string | null }): Promise<void>
}
export function useResource<T extends object>(
  name: string,
  defaults: () => T,
  refresh: () => unknown,
  permission?: string,
  method?: 'PATCH' | 'PUT'
): {
  can(action: string): boolean
  allowField(field: string, action: string): boolean
  form: Ref<T>
  formRef: ShallowRef<import('element-plus').FormInstance | undefined>
  id: Ref<number | undefined>
  visible: Ref<boolean>
  saving: Ref<boolean>
  reading: Ref<boolean>
  edit(id?: number, patch?: Partial<T>): Promise<void>
  submit(input?: T): Promise<void>
  setStatus(record: number, status: number): Promise<void>
  select(rows: { id: number }[]): void
  selected: ShallowRef<number[]>
  remove(id?: number): Promise<void>
}
export function useTableColumns<T = any>(
  factory: () => ColumnOption<T>[]
): DynamicColumnConfig<T> & {
  columns: ComputedRef<ColumnOption<T>[]>
  columnChecks: Ref<ColumnOption<T>[]>
}

export interface ColumnOption<T = any> {
  type?: 'selection' | 'expand' | 'index' | 'globalIndex'

  prop?: string

  label?: string

  width?: string | number

  minWidth?: string | number

  fixed?: boolean | 'left' | 'right'

  sortable?: boolean | 'custom'

  filters?: any[]

  filterMethod?: (value: any, row: any) => boolean

  filterPlacement?: string

  disabled?: boolean

  visible?: boolean

  formatter?: (row: T) => any

  useSlot?: boolean

  slotName?: string

  useHeaderSlot?: boolean

  headerSlotName?: string

  [key: string]: any
}

export interface DynamicColumnConfig<T = any> {
  addColumn: (column: ColumnOption<T> | ColumnOption<T>[], index?: number) => void

  removeColumn: (prop: string | string[]) => void

  toggleColumn: (prop: string | string[], visible?: boolean) => void

  updateColumn: (
    prop: string | Array<{ prop: string; updates: Partial<ColumnOption<T>> }>,
    updates?: Partial<ColumnOption<T>>
  ) => void

  reorderColumns: (fromIndex: number, toIndex: number) => void

  getColumnConfig: (prop: string) => ColumnOption<T> | undefined

  getAllColumns: () => ColumnOption<T>[]

  resetColumns: () => void
}
