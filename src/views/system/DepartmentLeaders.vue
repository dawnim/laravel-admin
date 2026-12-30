<template>
  <el-select
    v-model="selectedValue"
    ref="selectRef"
    :placeholder="t('请选择用户')"
    clearable
    value-on-clear=""
    :fit-input-width="false"
  >
    <template #header>
      <div class="px-1" @click.stop>
        <el-input
          v-model="searchKeyword"
          :placeholder="t('用户名、姓名或联系方式')"
          @keydown.enter.stop.prevent="handleSearch"
          clearable
          @input="handleSearch"
          @click.stop
        >
          <template #prefix>
            <SvgIcon icon="ri:search-line" />
          </template>
        </el-input>
      </div>
    </template>

    <!-- 使用 el-option 包装表格内容 -->
    <el-option value="" disabled style="height: auto; padding: 0">
      <div class="user-select-table" @click.stop>
        <el-table
          row-class-name="cursor-pointer"
          max-height="min(280px, 40vh)"
          :data="userList"
          @row-click="(row) => handleRowClick(row.username)"
          size="small"
          v-loading="loading"
        >
          <el-table-column prop="id" :label="t('编号')" align="center" width="80" />
          <el-table-column prop="avatar" :label="t('头像')" width="60">
            <template #default="{ row }">
              <Avatar
                :user-id="row.id"
                :src="row.avatar"
                :alt="row.name || row.username"
                :size="32"
              />
            </template>
          </el-table-column>
          <el-table-column prop="username" :label="t('用户名')" width="100" show-overflow-tooltip>
            <template #default="{ row }">
              <button
                type="button"
                class="cursor-pointer"
                @click.stop="handleRowClick(row.username)"
                >{{ row.username }}</button
              >
            </template>
          </el-table-column>
          <el-table-column prop="name" :label="t('姓名')" width="100" show-overflow-tooltip />
          <el-table-column prop="phone" :label="t('手机号')" width="110" show-overflow-tooltip />
        </el-table>

        <div class="my-2 flex justify-center">
          <el-pagination
            :current-page="pagination.current"
            :page-size="pagination.size"
            :pager-count="5"
            :total="pagination.total"
            layout="total, prev, pager, next"
            size="small"
            background
            @current-change="load"
          />
        </div>
      </div>
    </el-option>
  </el-select>
</template>

<script setup lang="ts">
  import type { ElSelect } from 'element-plus'
  import { users } from '@/api/system'
  import { useList } from '@/composables/useList'
  import { $t as t } from '@/locales'

  const selectedValue = defineModel<string>({ required: true })
  const selectRef = useTemplateRef<InstanceType<typeof ElSelect>>('selectRef')
  const searchKeyword = ref('')
  const { rows: userList, pagination, loading, search, load } = useList(users.list)
  pagination.size = 5
  const handleSearch = useDebounceFn(() => search({ keyword: searchKeyword.value.trim() }), 300)
  function handleRowClick(username: string) {
    selectedValue.value = username
    selectRef.value?.blur()
  }
</script>

<style scoped>
  .user-select-table {
    width: min(470px, 86vw);
    line-height: normal;
    font-weight: normal;
    cursor: default;
    color: var(--el-text-color-regular);
  }
</style>
