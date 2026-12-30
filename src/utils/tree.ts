type TreeNode<T> = T & { children: TreeNode<T>[] }

// 编辑上级时跳过当前节点，整棵下级分支也不会进入候选列表。
export function buildTree<T extends { id: number; parent_id: number }>(
  rows: T[],
  exclude?: number
) {
  const nodes = new Map(rows.map((row) => [row.id, { ...row, children: [] as TreeNode<T>[] }]))
  const roots: TreeNode<T>[] = []
  for (const node of nodes.values()) {
    if (node.id === exclude) continue
    const parent = nodes.get(node.parent_id)
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}
