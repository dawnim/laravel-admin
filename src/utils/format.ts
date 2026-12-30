export function dateLabel(seconds?: number, timeZone?: string) {
  if (!seconds) return '—'
  const date = new Date(seconds * 1000)
  return date.toLocaleString('sv-SE', { hour12: false, timeZone })
}
