const graphemes = new Intl.Segmenter('zh', { granularity: 'grapheme' })

export function avatarInitial(name: string) {
  return graphemes.segment(name.trim()).containing(0)?.segment || 'U'
}

export function avatarStyle(userId: number) {
  const hue = (userId * 67 + 98) % 360
  return {
    backgroundColor: `hsl(${hue} 50% 89%)`,
    color: `hsl(${hue} 40% 32%)`
  }
}
