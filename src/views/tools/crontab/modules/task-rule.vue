<template>
  <el-space wrap>
    <el-select v-model="styleId" class="!w-[120px]" :aria-label="t('执行周期')" @change="setRule">
      <el-option :value="1" :label="t('每天')" />
      <el-option :value="2" :label="t('每小时')" />
      <el-option :value="3" :label="t('N小时')" />
      <el-option :value="4" :label="t('N分钟')" />
      <el-option :value="5" :label="t('每分钟')" />
      <el-option :value="6" :label="t('每周')" />
      <el-option :value="7" :label="t('每月')" />
      <el-option :value="8" :label="t('每年')" />
      <el-option :value="0" :label="t('自定义')" />
    </el-select>
    <div v-if="styleId === 8" class="flex-c gap-1">
      <el-input-number
        value-on-clear="min"
        v-model="fields.month"
        :aria-label="t('月')"
        @change="setRule"
        :precision="0"
        :min="1"
        :max="12"
        controls-position="right"
        :style="{ width: '88px' }"
      />
      <span>{{ t('月') }}</span>
    </div>
    <div v-if="styleId > 6" class="flex-c gap-1">
      <el-input-number
        value-on-clear="min"
        v-model="fields.day"
        :aria-label="t('日')"
        @change="setRule"
        :precision="0"
        :min="1"
        :max="31"
        controls-position="right"
        :style="{ width: '88px' }"
      />
      <span>{{ t('日') }}</span>
    </div>
    <el-select
      v-if="styleId === 6"
      v-model="fields.week"
      :aria-label="t('星期')"
      @change="setRule"
      :style="{ width: '100px' }"
    >
      <el-option :value="1" :label="t('周一')" />
      <el-option :value="2" :label="t('周二')" />
      <el-option :value="3" :label="t('周三')" />
      <el-option :value="4" :label="t('周四')" />
      <el-option :value="5" :label="t('周五')" />
      <el-option :value="6" :label="t('周六')" />
      <el-option :value="0" :label="t('周日')" />
    </el-select>
    <div v-if="[1, 3, 6, 7, 8].includes(styleId)" class="flex-c gap-1">
      <el-input-number
        value-on-clear="min"
        v-model="fields.hour"
        :aria-label="t('时')"
        @change="setRule"
        :precision="0"
        :min="styleId === 3 ? 1 : 0"
        :max="23"
        controls-position="right"
        :style="{ width: '88px' }"
      />
      <span>{{ t('时') }}</span>
    </div>
    <div v-if="styleId !== 5 && styleId !== 0" class="flex-c gap-1">
      <el-input-number
        value-on-clear="min"
        v-model="fields.minute"
        :aria-label="t('分')"
        @change="setRule"
        :precision="0"
        :min="styleId === 4 ? 1 : 0"
        :max="59"
        controls-position="right"
        :style="{ width: '88px' }"
      />
      <span>{{ t('分') }}</span>
    </div>
    <el-input v-if="styleId === 0" v-model.trim="rule" placeholder="* * * * *" aria-label="Cron" />
  </el-space>
  <div class="text-xs mt-1 text-g-500 w-full">{{
    styleId ? rule : t('支持输入五段 Cron 表达式')
  }}</div>
</template>
<script setup lang="ts">
  import { $t as t } from '@/locales'

  const rule = defineModel<string>({ required: true })
  // Laravel Go 的在线任务使用五段 Cron，复杂表达式按原文编辑。
  const patterns = [
    '',
    'n n * * *',
    'n * * * *',
    'n */n * * *',
    '*/n * * * *',
    '* * * * *',
    'n n * * n',
    'n n n * *',
    'n n n n *'
  ]
  const styleId = ref(Math.max(0, patterns.indexOf(rule.value.replace(/\d+/g, 'n'))))
  const [minute, hour, day, month, week] = rule.value
    .split(' ')
    .map((part) => Number(part.replace('*/', '')))
  const fields = reactive({
    minute: minute || 0,
    hour: hour || 0,
    day: day || 1,
    month: month || 1,
    week: Number.isFinite(week) ? week : 1
  })
  function setRule() {
    if (!styleId.value) return
    if (styleId.value === 3 && !fields.hour) fields.hour = 1
    if (styleId.value === 4 && !fields.minute) fields.minute = 1
    const values = [fields.minute, fields.hour, fields.day, fields.month, fields.week]
    rule.value = patterns[styleId.value]
      .split(' ')
      .map((part, i) => part.replace('n', String(values[i])))
      .join(' ')
  }
</script>
