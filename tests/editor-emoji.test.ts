import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EMOJI_GROUPS, EMOJI_NAMES } from '../src/editor/emoji-data'
import { recentEmojis } from '../src/editor/emoji-picker'

test('聊天和编辑器共享八组表情，最近使用沿用原有本地记录并去重', () => {
  const items = EMOJI_GROUPS.flatMap((group) => group.emojis)
  assert.equal(EMOJI_GROUPS.length, 8)
  assert.ok(items.every((item) => EMOJI_NAMES[item]))
  const data = new Map([['admin.editor.recentEmojis', '["😄","😎"]']])
  const store = {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value)
    } as Storage
  }
  assert.deepEqual(recentEmojis(store), ['😄', '😎'])
  recentEmojis(store, '😎')
  assert.deepEqual(recentEmojis(store), ['😎', '😄'])
  for (const item of items.slice(0, 35)) recentEmojis(store, item)
  assert.deepEqual(recentEmojis(store), items.slice(3, 35).reverse())
})
