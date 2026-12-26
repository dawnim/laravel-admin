import { SystemThemeEnum } from '@/enums/appEnum'

const { LIGHT, DARK, AUTO } = SystemThemeEnum

export const themeModes = {
  [LIGHT]: { label: '亮色', icon: 'ri:sun-line', next: DARK },
  [DARK]: { label: '暗色', icon: 'ri:moon-line', next: AUTO },
  [AUTO]: { label: '自动', icon: 'ri:computer-line', next: LIGHT }
}

export function isDarkTheme(mode: SystemThemeEnum, prefersDark: boolean) {
  return mode === DARK || (mode === AUTO && prefersDark)
}
