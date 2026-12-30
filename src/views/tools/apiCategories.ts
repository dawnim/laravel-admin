export interface ApiCategory {
  value: string
  label: string
  count: number
  children: ApiCategory[]
}

export function apiCategories(rows: { category: string[] }[]) {
  const roots: ApiCategory[] = [{ value: '*', label: '全部接口', count: rows.length, children: [] }]
  const nodes = new Map<string, ApiCategory>()
  for (const { category } of rows) {
    let children = roots
    let value = ''
    for (const label of category) {
      value = value ? value + ' / ' + label : label
      let node = nodes.get(value)
      if (!node) {
        node = { value, label, count: 0, children: [] }
        nodes.set(value, node)
        children.push(node)
      }
      node.count++
      children = node.children
    }
  }
  return roots
}
