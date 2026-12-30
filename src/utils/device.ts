export function os(agent = '') {
  if (/iPhone|iPad|iPod/.test(agent)) return 'iOS'
  if (agent.includes('Android')) return 'Android'
  if (agent.includes('Mac OS X')) return 'macOS'
  return agent.match(/Windows|CrOS|Linux/)?.[0] || '—'
}

export function browser(agent = '') {
  if (/Edg(?:A|iOS)?\//.test(agent)) return 'Edge'
  if (/OPR\//.test(agent)) return 'Opera'
  if (/Chrome|CriOS/.test(agent)) return 'Chrome'
  if (/Firefox|FxiOS/.test(agent)) return 'Firefox'
  return agent.includes('Safari') ? 'Safari' : '—'
}
