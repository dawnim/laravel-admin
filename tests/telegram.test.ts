import { test } from 'node:test'
import assert from 'node:assert/strict'
import { telegramRecipients } from '../src/views/system/telegram'

test('同一机器人共用群组，测试和保存只使用去重后的接收群', () => {
  const groups = [
    { value: '-1,-2', choices: [{ id: '-1', title: '运维群' }] },
    { value: '-2', choices: [{ id: '-2', title: '旧群名' }] },
    { value: '-3', choices: [] }
  ]
  const chats = telegramRecipients(groups, [
    { id: '-2', title: '新群名' },
    { id: '-4', title: '未选择' }
  ])
  assert.deepEqual(chats.selected, [
    { id: '-1', title: '运维群' },
    { id: '-2', title: '新群名' },
    { id: '-3', title: '' }
  ])
  assert.equal(chats.names.get('-4'), '未选择')
  assert.equal(chats.names.get('-3'), '')
})

test('运维通知群可留空，业务群可独立测试或清空', () => {
  const groups = [
    { value: '', choices: [] },
    { value: '-12', choices: [{ id: '-12', title: '社区群' }] }
  ]
  assert.deepEqual(telegramRecipients(groups, []).selected, [{ id: '-12', title: '社区群' }])
  groups[1].value = ''
  assert.deepEqual(telegramRecipients(groups, []).selected, [])
})
