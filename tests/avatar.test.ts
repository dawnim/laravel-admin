import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avatarInitial, avatarStyle } from '../src/media/avatar'

test('首字保留昵称大小写和完整的组合表情', () => {
  assert.equal(avatarInitial('  林也'), '林')
  assert.equal(avatarInitial('alex'), 'a')
  assert.equal(avatarInitial('👩‍💻程序员'), '👩‍💻')
  assert.equal(avatarInitial('  '), 'U')
})

test('头像沿用论坛配色，相邻账号分配不同的色相', () => {
  assert.deepEqual(avatarStyle(1), {
    backgroundColor: 'hsl(165 50% 89%)',
    color: 'hsl(165 40% 32%)'
  })
  assert.equal(new Set(Array.from({ length: 360 }, (_, i) => avatarStyle(i + 1).color)).size, 360)
})
