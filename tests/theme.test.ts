import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SystemThemeEnum } from '../src/enums/appEnum'
import { isDarkTheme, themeModes } from '../src/config/modules/theme'

const { LIGHT, DARK, AUTO } = SystemThemeEnum

test('主题按亮色、暗色、自动循环，各自使用不同图标', () => {
  assert.equal(themeModes[LIGHT].next, DARK)
  assert.equal(themeModes[DARK].next, AUTO)
  assert.equal(themeModes[AUTO].next, LIGHT)
  assert.equal(new Set(Object.values(themeModes).map((mode) => mode.icon)).size, 3)
})

test('只有自动模式跟随系统明暗变化', () => {
  for (const prefersDark of [false, true]) {
    assert.equal(isDarkTheme(AUTO, prefersDark), prefersDark)
    assert.equal(isDarkTheme(LIGHT, prefersDark), false)
    assert.equal(isDarkTheme(DARK, prefersDark), true)
  }
})
