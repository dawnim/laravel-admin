import { build } from 'esbuild'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const destination = resolve('dist')
await mkdir(destination, { recursive: true })
const options = {
  entryPoints: ['src/editor/editor-bundle.ts'],
  bundle: true,
  minify: true
}
await Promise.all([
  build({
    ...options,
    entryPoints: ['src/editor/diagram.ts'],
    format: 'esm',
    outfile: resolve(destination, 'diagram.mjs')
  }),
  copyFile('src/editor/diagram.css', resolve(destination, 'diagram.css')),
  build({ ...options, format: 'esm', outfile: resolve(destination, 'editor.mjs') }),
  build({
    ...options,
    format: 'iife',
    globalName: 'MarkdownEditor',
    footer: { js: 'window.MarkdownEditor=MarkdownEditor;' },
    outfile: resolve(destination, 'editor.js')
  })
])
const css = await Promise.all(
  ['markdown', 'editor'].map((name) => readFile(`src/editor/${name}.css`, 'utf8'))
)
await writeFile(resolve(destination, 'editor.css'), css.join('\n'))
await copyFile('src/media/gallery.css', resolve(destination, 'media.css'))
