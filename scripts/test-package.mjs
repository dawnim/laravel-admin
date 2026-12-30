import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const cwd = mkdtempSync(resolve(tmpdir(), 'laravel-admin-'))
const run = (bin, args) => execFileSync(bin, args, { cwd, stdio: 'inherit' })
const archive = resolve(process.argv[2])
try {
  writeFileSync(resolve(cwd, 'package.json'), JSON.stringify({ private: true, type: 'module' }))
  writeFileSync(
    resolve(cwd, 'index.html'),
    '<div id="app"></div><script type="module" src="/main.ts"></script>'
  )
  writeFileSync(
    resolve(cwd, 'main.ts'),
    `
    import {createAdmin,CrudPage,DataTable,ActionButton,MarkdownEditor,RichTextEditor,type Field} from '@dawnim/laravel-admin'
    import '@dawnim/laravel-admin/style.css'
    import {renderMarkdown,createEmojiPicker} from '@dawnim/laravel-admin/editor'
    import {ImageGallery,imageAddress,sharedAttachmentPath,uploadFiles} from '@dawnim/laravel-admin/media'
    import '@dawnim/laravel-admin/media.css'
    import '@dawnim/laravel-admin/editor.css'
    import {renderDiagram} from '@dawnim/laravel-admin/diagram'
    import '@dawnim/laravel-admin/diagram.css'
    const fields:Field[]=[{prop:'name',label:'名称'}]
    console.log(fields,renderDiagram,ImageGallery,imageAddress,sharedAttachmentPath,uploadFiles,createEmojiPicker,CrudPage,DataTable,ActionButton,MarkdownEditor,RichTextEditor,renderMarkdown('# 标题'))
    createAdmin({baseURL:'/admin'}).mount('#app')
  `
  )
  run('npm', ['install', '--no-fund', '--no-audit', '--prefer-offline', archive, 'vue@^3.5.0'])
  run(resolve('node_modules/.bin/tsc'), [
    '--skipLibCheck',
    '--module',
    'esnext',
    '--target',
    'es2022',
    '--moduleResolution',
    'bundler',
    '--strict',
    '--noEmit',
    'main.ts'
  ])
  run(resolve('node_modules/.bin/vite'), ['build', '--logLevel', 'error'])
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
