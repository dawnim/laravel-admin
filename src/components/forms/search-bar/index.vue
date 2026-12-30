<!-- 表格搜索组件 -->
<!-- 支持常用表单组件、自定义组件、插槽、校验、隐藏表单项 -->
<!-- 写法同 ElementPlus 官方文档组件，把属性写在 props 里面就可以了 -->
<template>
  <section
    class="art-search-bar art-card-sm"
    :class="{ 'is-expanded': isExpanded, 'single-row': singleRow }"
  >
    <ElForm
      ref="formRef"
      @submit.prevent="handleSearch"
      :model="modelValue"
      :label-position="labelPosition"
      v-bind="{ ...$attrs }"
    >
      <ElRow :gutter="singleRow ? 0 : gutter">
        <div v-if="singleRow" class="search-fields" :style="{ gap: gutter + 'px' }">
          <slot />
        </div>
        <slot v-else />
        <ElCol :xs="24" :sm="24" :md="6" :lg="6" :xl="6" class="action-column">
          <div class="action-buttons-wrapper">
            <div class="form-buttons">
              <ElButton
                v-if="showReset"
                class="reset-button"
                :aria-label="t('重置')"
                :title="t('重置')"
                @click="handleReset"
                v-ripple
              >
                <template #icon>
                  <SvgIcon icon="ri:reset-right-line" />
                </template>
                {{ t('重置') }}
              </ElButton>
              <ElButton
                v-if="showSearch"
                type="primary"
                class="search-button"
                :aria-label="t('查询')"
                :title="t('查询')"
                native-type="submit"
                v-ripple
                :disabled="disabledSearch"
              >
                <template #icon>
                  <SvgIcon icon="ri:search-line" />
                </template>
                {{ t('查询') }}
              </ElButton>
            </div>
            <div v-if="showExpand" class="filter-toggle" @click="toggleExpand">
              <span>{{ expandToggleText }}</span>
              <div class="icon-wrapper">
                <ElIcon>
                  <ArrowUpBold v-if="isExpanded" />
                  <ArrowDownBold v-else />
                </ElIcon>
              </div>
            </div>
          </div>
        </ElCol>
      </ElRow>
    </ElForm>
  </section>
</template>

<script setup lang="ts">
  import { ArrowUpBold, ArrowDownBold } from '@element-plus/icons-vue'

  import { useI18n } from 'vue-i18n'
  import { FormInstance } from 'element-plus'

  defineOptions({ name: 'SearchBar' })

  const { t } = useI18n()

  const formInstance = useTemplateRef<FormInstance>('formRef')

  // 表单配置
  interface SearchBarProps {
    /** 筛选项与操作按钮保持一行 */
    singleRow?: boolean
    /** 表单控件间隙 */
    gutter?: number
    /** 展开/收起 */
    isExpand?: boolean
    /** 默认是否展开（仅在 showExpand 为 true 且 isExpand 为 false 时生效） */
    defaultExpanded?: boolean
    /** 表单域标签的位置 */
    labelPosition?: 'left' | 'right' | 'top'
    /** 是否需要展示，收起 */
    showExpand?: boolean
    /** 按钮靠左对齐限制（表单项小于等于该值时） */
    buttonLeftLimit?: number
    /** 是否显示重置按钮 */
    showReset?: boolean
    /** 是否显示搜索按钮 */
    showSearch?: boolean
    /** 是否禁用搜索按钮 */
    disabledSearch?: boolean
  }

  const props = withDefaults(defineProps<SearchBarProps>(), {
    gutter: 12,
    isExpand: false,
    labelPosition: 'right',
    showExpand: false,
    defaultExpanded: false,
    buttonLeftLimit: 2,
    showReset: true,
    showSearch: true,
    disabledSearch: false
  })

  interface SearchBarEmits {
    (e: 'reset'): void
    (e: 'search'): void
    (e: 'expand', expanded: boolean): void
  }

  const emit = defineEmits<SearchBarEmits>()

  const modelValue = defineModel<Record<string, any>>({ default: () => ({}) })

  /**
   * 是否展开状态
   */
  const isExpanded = ref(props.defaultExpanded)

  /**
   * 展开/收起按钮文本
   */
  const expandToggleText = computed(() => {
    return isExpanded.value ? t('收起') : t('展开')
  })

  /**
   * 切换展开/收起状态
   */
  const toggleExpand = () => {
    isExpanded.value = !isExpanded.value
    emit('expand', isExpanded.value)
  }

  /**
   * 处理重置事件
   */
  const handleReset = () => {
    // 触发 reset 事件
    emit('reset')
  }

  /**
   * 处理搜索事件
   */
  const handleSearch = () => {
    if (!props.disabledSearch) emit('search')
  }

  defineExpose({
    ref: formInstance,
    reset: handleReset
  })

  // 解构 props 以便在模板中直接使用
  const { gutter, labelPosition } = toRefs(props)
</script>

<style lang="scss" scoped>
  .art-search-bar {
    padding: 15px 20px 0;

    .action-column {
      flex: 1;
      max-width: 100%;

      .action-buttons-wrapper {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        margin-bottom: 12px;
      }

      .form-buttons {
        display: flex;
        gap: 8px;
      }

      .filter-toggle {
        display: flex;
        align-items: center;
        margin-left: 10px;
        line-height: 32px;
        color: var(--theme-color);
        cursor: pointer;
        transition: color 0.2s ease;

        &:hover {
          color: var(--ElColor-primary);
        }

        span {
          font-size: 14px;
          user-select: none;
        }

        .icon-wrapper {
          display: flex;
          align-items: center;
          margin-left: 4px;
          font-size: 14px;
          transition: transform 0.2s ease;
        }
      }
    }
  }

  // 响应式优化
  @media (width <= 768px) {
    .art-search-bar {
      padding: 16px 16px 0;

      .action-column {
        .action-buttons-wrapper {
          flex-direction: column;
          gap: 8px;
          align-items: stretch;

          .form-buttons {
            justify-content: center;
          }

          .filter-toggle {
            justify-content: center;
            margin-left: 0;
          }
        }
      }
    }
  }

  .art-search-bar.single-row {
    container-type: inline-size;
    padding-block: 15px;
    flex-shrink: 0;

    .el-row {
      flex-wrap: nowrap;
      align-items: center;
      gap: 12px;
    }

    .search-fields {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: thin;
      scroll-snap-type: x proximity;
    }

    .search-fields :deep(.el-form-item) {
      margin: 0;
      flex: 1 0 126px;
      max-width: 310px;
      scroll-snap-align: start;
      container: field / inline-size;

      &.range-filter {
        flex-basis: 260px;
        max-width: 360px;
      }

      &:has(.el-select) {
        flex: 0.3 0 auto;
        max-width: 212px;
        container-type: normal;

        .el-form-item__content {
          flex: auto;
          width: 102px;
        }
      }

      .el-form-item__label {
        white-space: nowrap;
        padding-right: 8px;
      }
    }

    .action-column {
      flex: none;
      width: auto;

      .action-buttons-wrapper {
        flex-direction: row;
        margin: 0;
      }

      .el-button {
        margin: 0;
      }
    }
  }

  // 输入框已有明确的提示文字，空间不足时隐藏重复标签。
  @container field (width < 188px) {
    .search-fields :deep(.el-form-item__label) {
      position: absolute;
      clip-path: inset(50%);
    }
  }

  @mixin compact-actions {
    .action-column .el-button {
      width: var(--el-component-custom-height);
      padding: 0;

      :deep(> span) {
        display: none;
      }
    }
  }

  @container (width < 660px) {
    .single-row .el-row {
      @include compact-actions;
    }
  }

  @container (width < 860px) {
    .single-row .el-row:has(.range-filter, .el-form-item:nth-child(4)) {
      @include compact-actions;
    }
  }
</style>
