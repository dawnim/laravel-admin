<!-- 表格组件 -->
<!-- 支持：el-table 全部属性、事件、插槽，同官方文档写法 -->
<!-- 扩展功能：分页组件、渲染自定义列、loading、表格全局边框、斑马纹、表格尺寸、表头背景配置 -->
<!-- 获取 ref：默认暴露了 elTableRef 外部通过 ref.value.elTableRef 可以调用 el-table 方法 -->
<template>
  <div
    ref="wrapper"
    class="art-table"
    :class="{ 'is-empty': isEmpty }"
    :style="containerHeight"
    :aria-busy="loading"
  >
    <ElTable
      ref="elTableRef"
      :inert="loading || undefined"
      :class="{ 'is-compact': !props.size && tableSize === 'small' }"
      v-bind="{ ...$attrs, ...props, height, stripe, border, size, headerCellStyle }"
      @sort-change="handleSortChange"
    >
      <template v-for="col in columns" :key="col.prop || col.type">
        <!-- 渲染全局序号列 -->
        <ElTableColumn v-if="col.type === 'globalIndex'" v-bind="{ ...col }">
          <template #default="{ $index }">
            <span>{{ getGlobalIndex($index) }}</span>
          </template>
        </ElTableColumn>

        <!-- 渲染展开行 -->
        <ElTableColumn v-else-if="col.type === 'expand'" v-bind="cleanColumnProps(col)">
          <template #default="{ row }">
            <component :is="col.formatter ? col.formatter(row) : null" />
          </template>
        </ElTableColumn>

        <!-- 渲染图片列 -->
        <ElTableColumn v-else-if="col.displayType === 'image'" v-bind="cleanColumnProps(col)">
          <template #default="{ row }">
            <ElImage
              :src="
                col.prop ? (Array.isArray(row[col.prop]) ? row[col.prop][0] : row[col.prop]) : ''
              "
              :preview-src-list="
                col.prop ? (Array.isArray(row[col.prop]) ? row[col.prop] : [row[col.prop]]) : []
              "
              :preview-teleported="true"
              class="art-table-image rounded-md"
            />
          </template>
        </ElTableColumn>

        <!-- 渲染图片列 -->
        <ElTableColumn
          v-else-if="col.displayType === 'imageAndText'"
          v-bind="cleanColumnProps(col)"
        >
          <template #default="{ row }">
            <div class="flex-c">
              <Avatar
                v-if="col.prop === 'avatar'"
                :user-id="row.id"
                :src="row.avatar"
                :alt="row.name || row.username"
                :size="38"
                class="!rounded-md"
                preview
              />
              <ElImage
                v-else
                :src="col.prop ? row[col.prop] : ''"
                :preview-src-list="col.prop ? [row[col.prop]] : []"
                :preview-teleported="true"
                class="art-table-image shrink-0 rounded-md"
              />
              <div class="ml-2 min-w-0">
                <p v-if="col.primaryText" class="truncate" :title="row[col.primaryText]">
                  {{ row[col.primaryText] }}
                </p>
                <p v-if="col.secondaryText" class="truncate" :title="row[col.secondaryText]">
                  {{ row[col.secondaryText] }}
                </p>
              </div>
            </div>
          </template>
        </ElTableColumn>

        <!-- 渲染普通列 -->
        <ElTableColumn v-else v-bind="cleanColumnProps(col)">
          <template v-if="col.useHeaderSlot && col.prop" #header="headerScope">
            <slot
              :name="col.headerSlotName || `${col.prop}-header`"
              v-bind="{ ...headerScope, prop: col.prop, label: col.label }"
            >
              {{ col.label }}
            </slot>
          </template>
          <template v-if="col.useSlot && col.prop" #default="slotScope">
            <!-- Element Plus 用空行探测子列，只有真实数据行才渲染业务单元格。 -->
            <slot
              v-if="slotScope.$index >= 0"
              :name="col.slotName || col.prop"
              v-bind="{
                ...slotScope,
                prop: col.prop,
                value: col.prop ? slotScope.row[col.prop] : undefined
              }"
            />
          </template>
        </ElTableColumn>
      </template>

      <template v-if="$slots.default"><slot /></template>

      <template #empty>
        <ElSkeleton v-if="loading" animated aria-hidden="true">
          <template #template>
            <div
              v-for="row in Math.min(pagination?.size ?? 10, 10)"
              :key="row"
              class="skeleton-row"
            >
              <div
                v-for="(col, i) in elTableRef?.columns"
                :key="col.id"
                :class="{ 'fixed-cell': col.fixed === 'right' }"
                :style="{ width: (col.realWidth || col.width) + 'px' }"
              >
                <ElSkeletonItem
                  :style="{
                    width: col.type === 'selection' ? '14px' : [62, 78, 51][(row + i) % 3] + '%'
                  }"
                />
              </div>
            </div>
          </template>
        </ElSkeleton>
        <ElEmpty v-else :description="$t(emptyText)" :image-size="120" />
      </template>
    </ElTable>

    <div
      class="pagination custom-pagination"
      v-if="showPagination"
      :class="mergedPaginationOptions?.align"
      ref="paginationRef"
    >
      <ElPagination
        v-bind="mergedPaginationOptions"
        :total="pagination?.total"
        :disabled="loading"
        :page-size="pagination?.size"
        :current-page="pagination?.current"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
  import Avatar from '@/components/core/base/avatar/index.vue'
  import { ref, computed, nextTick } from 'vue'
  import type { TableInstance, TableColumnCtx, TableProps } from 'element-plus'
  import { storeToRefs } from 'pinia'
  import { ColumnOption } from '@/types'
  import { useTableStore } from '@/store/modules/table'
  import { useCommon } from '@/hooks/core/useCommon'
  import { useElementSize, useWindowSize } from '@vueuse/core'

  defineOptions({ name: 'DataTable' })

  const { width } = useWindowSize()

  const elTableRef = shallowRef<TableInstance | null>(null)
  const paginationRef = ref<HTMLElement>()
  const wrapper = ref<HTMLElement>()
  const tableStore = useTableStore()
  const { isBorder, isZebra, tableSize, isFullScreen, isHeaderBackground } = storeToRefs(tableStore)

  /** 分页配置接口 */
  interface PaginationConfig {
    /** 当前页码 */
    current: number
    /** 每页显示条目个数 */
    size: number
    /** 总条目数 */
    total: number
  }

  /** 分页器配置选项接口 */
  interface PaginationOptions {
    /** 每页显示个数选择器的选项列表 */
    pageSizes?: number[]
    /** 分页器的对齐方式 */
    align?: 'left' | 'center' | 'right'
    /** 分页器的布局 */
    layout?: string
    /** 是否显示分页器背景 */
    background?: boolean
    /** 只有一页时是否隐藏分页器 */
    hideOnSinglePage?: boolean
    /** 分页器的大小 */
    size?: 'small' | 'default' | 'large'
    /** 分页器的页码数量 */
    pagerCount?: number
  }

  /** DataTable 组件的 Props 接口 */
  interface DataTableProps extends TableProps<Record<string, any>> {
    /** 加载状态 */
    loading?: boolean
    /** 列渲染配置 */
    columns?: ColumnOption[]
    /** 分页状态 */
    pagination?: PaginationConfig
    /** 分页配置 */
    paginationOptions?: PaginationOptions
    /** 空数据表格高度 */
    emptyHeight?: string
    /** 空数据时显示的文本 */
    emptyText?: string
    /** 是否开启 TableHeader，解决表格高度自适应问题 */
    showTableHeader?: boolean
  }

  const props = withDefaults(defineProps<DataTableProps>(), {
    columns: () => [],
    fit: true,
    showHeader: true,
    showOverflowTooltip: true,
    stripe: undefined,
    border: undefined,
    size: undefined,
    emptyHeight: '100%',
    emptyText: '暂无数据',
    showTableHeader: true
  })

  const LAYOUT = {
    MOBILE: 'prev, pager, next, sizes, jumper, total',
    IPAD: 'prev, pager, next, jumper, total',
    DESKTOP: 'total, prev, pager, next, sizes, jumper'
  }

  const mergedPaginationOptions = computed<PaginationOptions>(() => ({
    pageSizes: [10, 20, 30, 50, 100],
    align: 'center',
    background: true,
    layout: width.value < 768 ? LAYOUT.MOBILE : width.value < 1024 ? LAYOUT.IPAD : LAYOUT.DESKTOP,
    hideOnSinglePage: false,
    size: 'default',
    pagerCount: width.value > 1200 ? 7 : 5,
    ...props.paginationOptions
  }))

  // 边框 (优先级：props > store)
  const border = computed(() => props.border ?? isBorder.value)
  // 斑马纹
  const stripe = computed(() => props.stripe ?? isZebra.value)
  // 宽松、默认沿用 Element Plus 的默认和小号，紧凑只收窄行距。
  const size = computed(() => props.size ?? (tableSize.value === 'large' ? 'default' : 'small'))
  // 数据是否为空
  const isEmpty = computed(() => props.data?.length === 0)

  // 各表格只计算同一容器内的工具栏和分页器。
  const header = computed(() =>
    props.showTableHeader
      ? wrapper.value?.parentElement?.querySelector<HTMLElement>('.art-table-header')
      : null
  )
  const { height: headerHeight } = useElementSize(header)
  const { height: paginationHeight } = useElementSize(paginationRef)
  const containerHeight = computed(() => {
    const top = props.showTableHeader ? (headerHeight.value || 44) + 12 : 0
    const bottom = paginationHeight.value
      ? paginationHeight.value + (props.showTableHeader ? 6 : 15)
      : 0
    return { height: `calc(100% - ${top + bottom}px)` }
  })

  // 表格高度逻辑
  const height = computed(() => {
    // 全屏模式下占满全屏
    if (isFullScreen.value) return '100%'
    // 空数据且非加载状态时固定高度
    if (isEmpty.value && !props.loading) return width.value < 768 ? '280px' : props.emptyHeight
    // 使用传入的高度
    if (props.height) return props.height
    // 默认占满容器高度
    return '100%'
  })

  // 表头背景颜色样式
  const headerCellStyle = computed(() => ({
    background: isHeaderBackground.value
      ? 'var(--el-fill-color-lighter)'
      : 'var(--default-box-color)',
    ...(props.headerCellStyle || {}) // 合并用户传入的样式
  }))

  // 是否显示分页器
  const showPagination = computed(() => props.pagination && !isEmpty.value)

  // 清理列属性，移除插槽相关的自定义属性，确保它们不会被 ElTableColumn 错误解释
  const cleanColumnProps = (col: ColumnOption) => {
    const columnProps = { ...col }
    if (width.value < 768 && col.fixed === 'right') columnProps.fixed = false
    // 删除自定义的插槽控制属性
    delete columnProps.useHeaderSlot
    delete columnProps.headerSlotName
    delete columnProps.useSlot
    delete columnProps.slotName
    return columnProps
  }

  // 分页大小变化
  const handleSizeChange = (val: number) => {
    emit('pagination:size-change', val)
  }

  // 分页当前页变化
  const handleCurrentChange = (val: number) => {
    emit('pagination:current-change', val)
    scrollToTop() // 页码改变后滚动到表格顶部
  }

  // 表格排序变化
  const handleSortChange = (payload: {
    column: TableColumnCtx<Record<string, any>>
    prop: string | null
    order: 'ascending' | 'descending' | null
  }) => {
    emit('sort-change', payload)
  }

  const { scrollToTop: scrollPageToTop } = useCommon()

  // 滚动表格内容到顶部，并可以联动页面滚动到顶部
  const scrollToTop = () => {
    nextTick(() => {
      elTableRef.value?.setScrollTop(0) // 滚动 ElTable 内部滚动条到顶部
      scrollPageToTop() // 调用公共 composable 滚动页面到顶部
    })
  }

  // 全局序号
  const getGlobalIndex = (index: number) => {
    if (!props.pagination) return index + 1
    const { current, size } = props.pagination
    return (current - 1) * size + index + 1
  }

  const emit = defineEmits<{
    (e: 'pagination:size-change', val: number): void
    (e: 'pagination:current-change', val: number): void
    (
      e: 'sort-change',
      payload: {
        column: TableColumnCtx<Record<string, any>>
        prop: string | null
        order: 'ascending' | 'descending' | null
      }
    ): void
  }>()

  defineExpose({
    scrollToTop,
    elTableRef
  })
</script>

<style lang="scss" scoped>
  @use './style';
</style>
