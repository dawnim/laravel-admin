<template>
  <div class="art-full-height">
    <ListFilter
      :placeholder="t('请输入关键词')"
      :hide-status="!fields.some(isStatus) || !allowField('status', 'filter')"
      @search="search"
    />
    <ElCard class="art-table-card" shadow="never">
      <TableHeader v-model:columns="columnChecks" :loading="loading" @refresh="load()">
        <template #left
          ><ElSpace wrap>
            <ElButton v-if="can('store')" v-ripple @click="edit()"
              ><template #icon><SvgIcon icon="ri:add-fill" /></template>{{ t('新增') }}</ElButton
            >
            <slot name="toolbar" :reload="load" :filters="filters" :can="can"
          /></ElSpace>
        </template>
      </TableHeader>
      <DataTable
        row-key="id"
        :loading="loading"
        :data="rows"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="resize"
        @pagination:current-change="load"
      >
        <template #status="{ row }">
          <StatusSwitch
            v-if="can('update') && writable.some(isStatus)"
            :model-value="row.status"
            :save="(value: number) => setStatus(row.id, value)"
          /><StatusTag v-else :status="row.status" />
        </template>
        <template #operation="{ row }"
          ><div class="flex gap-2">
            <ActionButton v-if="can('update')" type="secondary" @click="edit(row.id)" />
            <ActionButton v-if="can('destroy')" type="error" @click="remove(row.id)" /> </div
        ></template>
      </DataTable>
    </ElCard>
    <EditDialog
      v-model="visible"
      :width="$slots.content || wide ? 'min(1040px,94vw)' : undefined"
      :title="(id ? t('编辑') : t('新增')) + t(title)"
      :saving="saving"
      :reading="reading"
      @submit="submit()"
    >
      <ElForm ref="formRef" :model="form" label-width="120px">
        <ElFormItem
          v-for="field in writable"
          :key="field.prop"
          :label="t(field.label)"
          :prop="field.prop"
          :rules="
            field.required
              ? { required: true, message: t('请填写{field}', { field: t(field.label) }) }
              : undefined
          "
        >
          <slot :name="field.prop" :form="form">
            <StatusSwitch
              v-if="isStatus(field)"
              v-model="form[field.prop]"
              :label="t(field.label)"
            />
            <ElRadioGroup
              v-else-if="field.options && field.options.length <= 6"
              v-model="form[field.prop]"
            >
              <ElRadio v-for="option in field.options" :key="option.value" :value="option.value">{{
                t(option.label)
              }}</ElRadio>
            </ElRadioGroup>
            <ElSelect v-else-if="field.options" v-model="form[field.prop]" filterable>
              <ElOption
                v-for="option in field.options"
                :key="option.value"
                :value="option.value"
                :label="t(option.label)"
              />
            </ElSelect>
            <ElDatePicker
              v-else-if="isDate(field)"
              :type="field.type === 'date' ? 'date' : 'datetime'"
              :model-value="form[field.prop] ? new Date(form[field.prop] * 1000) : null"
              :placeholder="t(field.type === 'date' ? '请选择日期' : '请选择日期时间')"
              class="!w-full"
              @update:model-value="
                (date: Date | null) =>
                  (form[field.prop] = date ? Math.floor(date.getTime() / 1000) : null)
              "
            />
            <ImageInput
              v-else-if="field.type === 'image'"
              v-model="form[field.prop]"
              :avatar="field.avatar"
              :show-url="field.showUrl"
              :attachment-id="field.attachmentId ? form[field.attachmentId] : undefined"
              @update:attachment-id="setAttachment(field, $event)"
            />
            <FileInput
              v-else-if="field.type === 'file'"
              v-model="form[field.prop]"
              :accept="field.accept"
              :attachment-id="field.attachmentId ? form[field.attachmentId] : undefined"
              @update:attachment-id="setAttachment(field, $event)"
            />
            <MarkdownEditor
              v-else-if="field.type === 'markdown'"
              v-model="form[field.prop]"
              height="360px"
            />
            <RichTextEditor
              v-else-if="field.type === 'richtext'"
              v-model="form[field.prop]"
              height="320px"
            />
            <ElInputNumber
              controls-position="right"
              v-else-if="field.type === 'number'"
              v-model="form[field.prop]"
            />
            <ElSwitch v-else-if="field.type === 'boolean'" v-model="form[field.prop]" />
            <ElInput
              v-else
              v-model="form[field.prop]"
              clearable
              :placeholder="t('请填写{field}', { field: t(field.label) })"
              :type="field.type === 'textarea' ? 'textarea' : 'text'"
            />
          </slot>
        </ElFormItem>
      </ElForm>
    </EditDialog>
  </div>
</template>
<script setup lang="ts">
  const MarkdownEditor = defineAsyncComponent(() => import('../markdown-editor/index.vue'))
  const RichTextEditor = defineAsyncComponent(() => import('../rich-text-editor/index.vue'))
  import FileInput from '../file-input/index.vue'
  import ImageInput from '../image-input/index.vue'
  import { dateLabel } from '@/utils/format'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { useList } from '@/composables/useList'
  import { useAuth } from '@/hooks/core/useAuth'
  import { useResource } from '@/composables/useResource'
  import { createResourceApi } from '@/api/resource'
  import { $t as t } from '@/locales'
  interface Field {
    prop: string
    label: string
    minWidth?: number
    readonly?: boolean
    list?: boolean
    required?: boolean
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
    options?: { label: string; value: string | number }[]
  }
  const props = defineProps<{
    resource: string
    title: string
    fields: Field[]
    permission?: string
  }>()
  const isDate = (field: Field) =>
    field.type === 'date' ||
    field.type === 'datetime' ||
    (field.type === 'number' && field.prop.endsWith('_at'))
  const isStatus = (field: Field) =>
    field.prop === 'status' &&
    field.options?.length === 2 &&
    field.options.some((item) => item.value === 1) &&
    field.options.some((item) => item.value === 2)
  const api = createResourceApi('/' + props.resource)
  const permission = props.permission || 'app.' + props.resource
  const { allowField: allowed } = useAuth()
  const allowField = (name: string, action: string) => allowed(permission + '.' + name, action)
  const writable = computed(() =>
    props.fields.filter(
      (field) =>
        allowField(field.prop, 'write') &&
        !field.readonly &&
        !['id', 'created_at', 'updated_at'].includes(field.prop)
    )
  )
  const wide = computed(() =>
    writable.value.some((field) => field.type === 'markdown' || field.type === 'richtext')
  )
  function defaults() {
    const values: Record<string, any> = {}
    for (const field of writable.value) {
      if (field.attachmentId) values[field.attachmentId] = 0
      if (field.options)
        values[field.prop] = field.prop === 'status' ? field.options[0]?.value : undefined
      else if (isDate(field)) values[field.prop] = null
      else if (field.type === 'number') values[field.prop] = 0
      else if (field.type === 'boolean') values[field.prop] = false
      else values[field.prop] = ''
    }
    return values
  }
  function setAttachment(field: Field, value?: number | null) {
    if (field.attachmentId) form.value[field.attachmentId] = value ?? 0
  }
  const { rows, filters, pagination, loading, load, search, resize } = useList(api.list)
  const { setStatus, can, form, formRef, id, visible, saving, reading, edit, submit, remove } =
    useResource(props.resource, defaults, load, permission)
  const { columns, columnChecks } = useTableColumns(() => [
    ...props.fields
      .filter((field) => field.list !== false && allowField(field.prop, 'read'))
      .map((field) => ({
        prop: field.prop,
        useSlot: isStatus(field),
        label: t(field.label),
        minWidth: field.minWidth || 140,
        showOverflowTooltip: true,
        formatter: (row: Record<string, any>) => {
          const value = row[field.prop]
          if (field.type === 'date') return dateLabel(value).slice(0, 10)
          if (
            field.type === 'datetime' ||
            (field.prop.endsWith('_at') && typeof value === 'number')
          )
            return dateLabel(value)
          const option = field.options?.find((item) => item.value === value)
          return option
            ? t(option.label)
            : field.type === 'boolean'
              ? t(value ? '是' : '否')
              : value
        }
      })),
    {
      prop: 'operation',
      label: t('操作'),
      width: 120,
      fixed: 'right',
      useSlot: true,
      visible: can('update') || can('destroy')
    }
  ])
</script>
