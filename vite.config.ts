import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'
import { globSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { icons } from '@iconify-json/ri'
import { dependencies } from './package.json'

const source = (folder = '') => fileURLToPath(new URL('./src/' + folder, import.meta.url))
const resolver = ElementPlusResolver({ importStyle: false })
const packages = new Set(['vue', ...Object.keys(dependencies)])

// 内置图标离线可用，仅打包实际使用的部分。
function localIcons() {
  const names = new Set<string>()
  for (const file of globSync('src/**/*.{vue,ts}')) {
    for (const [, name] of readFileSync(file, 'utf8').matchAll(/ri:([a-z0-9-]+)/g)) names.add(name)
  }
  return {
    ...icons,
    icons: Object.fromEntries(
      [...names].filter((name) => icons.icons[name]).map((name) => [name, icons.icons[name]])
    ),
    aliases: undefined
  }
}

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@': source(),
      '@views': source('views'),
      '@styles': source('assets/styles'),
      '@imgs': source('assets/images'),
      '@utils': source('utils'),
      '@stores': source('store')
    }
  },
  define: { __BUILTIN_ICONS__: JSON.stringify(localIcons()) },
  plugins: [
    vue(),
    tailwindcss(),
    AutoImport({
      imports: ['vue', 'vue-router', 'pinia', '@vueuse/core'],
      dts: 'src/types/import/auto-imports.d.ts',
      resolvers: [resolver]
    }),
    Components({ dts: 'src/types/import/components.d.ts', resolvers: [resolver] })
  ],
  server: { proxy: { '/admin': 'http://127.0.0.1:8000' } },
  css: {
    preprocessorOptions: {
      scss: { additionalData: '@use "@styles/core/mixin.scss" as *;', quietDeps: true }
    }
  },
  build: {
    target: 'es2022',
    lib: {
      entry: { index: source('index.ts'), media: source('media/index.ts') },
      formats: ['es'],
      fileName: (_, name) => name + '.js',
      cssFileName: 'style'
    },
    rollupOptions: {
      external: (id) =>
        [...packages].some((pkg) => id === pkg || id.startsWith(pkg + '/')) && !id.endsWith('.css')
    }
  }
})
