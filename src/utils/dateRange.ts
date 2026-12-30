// 本地自然日的右开区间，跨夏令时也按日历计算。
export function dayRange(range?: [Date, Date] | null) {
  if (!range) return {}
  const [start, end] = range
  const until = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1)
  return { from: start.getTime() / 1000, until: until.getTime() / 1000 }
}
