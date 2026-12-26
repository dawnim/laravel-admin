import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildTree } from '../src/utils/tree'

const rows = [
  { id: 4, parent_id: 2 },
  { id: 2, parent_id: 1 },
  { id: 3, parent_id: 1 },
  { id: 1, parent_id: 0 }
]

test('先返回下级也能还原分类层级，同级沿用服务端排序', () => {
  const [root] = buildTree(rows)
  assert.deepEqual(
    root.children.map((child) => child.id),
    [2, 3]
  )
  assert.equal(root.children[0].children[0].id, 4)
  assert.deepEqual(
    buildTree([rows[0]]).map((node) => node.id),
    [4]
  )
})

test('选择上级时排除当前节点及整条下级分支，不影响列表', () => {
  const [root] = buildTree(rows, 2)
  assert.deepEqual(
    root.children.map((child) => child.id),
    [3]
  )
  assert.equal(buildTree(rows)[0].children.length, 2)
})
