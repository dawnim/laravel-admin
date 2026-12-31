# 青屿Admin · 前端扩展

基于 SaiAdmin 6.x 的 Vue 3 管理后台，配合 [Laravel Go Server](https://github.com/dawnim/laravel-go-server) 使用。业务页面按菜单路径注册。

[青屿文档](https://docs.tealisle.com/) · [GitHub Pages](https://dawnim.github.io/laravel-simple/) · [接入示例](https://github.com/dawnim/laravel-simple/blob/main/admin/src/main.ts) · [业务页面](https://github.com/dawnim/laravel-simple/tree/main/admin/src/views/bbs) · [下载](https://github.com/dawnim/laravel-admin/releases)

## 内置页面

- **系统管理**　管理账号、部门、岗位和角色。按角色分配菜单、按钮、字段权限和数据范围。
- **附件管理**　按分类、存储方式或文件名查找附件，查看上传人，复制或撤销公开链接。
- **原始资源**　按原件查看占用空间和引用位置，批量保留或删除未使用的文件。
- **消息与通知**　通过 Reverb 接收聊天消息、系统通知和导出进度。为不同 Telegram 群选择推送内容。
- **运行监控**　查看服务负载、队列积压和任务记录，按 IP 和地区核对登录与操作日志。
- **接口文档**　按后台、前台和业务模块浏览接口，查看所需权限，按分类导出 OpenAPI 文档。
- **代码生成**　选择数据表，调整字段，预览代码后下载 ZIP 或直接写入项目。

## 接入 Vue 项目

在已有的 Vue 3 + Vite 项目根目录执行。需要 Node.js 22.12+、curl 和 jq。命令从 [GitHub Releases](https://github.com/dawnim/laravel-admin/releases/latest) 获取最新正式版，项目锁文件记录本次安装的版本。

```sh
pkg=$(curl -fsSL https://api.github.com/repos/dawnim/laravel-admin/releases/latest |
  jq -er '.assets[].browser_download_url | select(endswith(".tgz"))') &&
npm install 'vue@^3.5' "$pkg"
```

在入口文件挂载后台。下面的例子把「版块管理」菜单指向项目里的 `boards.vue`。只用内置页面时可省略 `pages`。

```ts
import { createAdmin } from '@dawnim/laravel-admin'
import '@dawnim/laravel-admin/style.css'

createAdmin({
  baseURL: '/admin',
  pages: {
    '/bbs/boards': () => import('./views/bbs/boards.vue')
  }
}).mount('#app')
```

`pages` 的键与[服务端菜单路径](https://github.com/dawnim/laravel-simple/blob/main/routes/admin.go)一致。同一路径下，优先加载项目里的页面。

## 开发管理页面

[版块管理](https://github.com/dawnim/laravel-simple/blob/main/admin/src/views/bbs/boards.vue)用 `CrudPage` 定义列表和表单，图标字段通过插槽换成 `IconPicker`。[社区管理页](https://github.com/dawnim/laravel-simple/blob/main/admin/src/views/bbs/Moderation.vue)则组合表格、筛选栏和操作按钮，支持置顶、移版和禁言。

| 入口 | 用途 |
| --- | --- |
| `@dawnim/laravel-admin` | 后台页面、表格、表单、图片上传和文件选择 |
| `@dawnim/laravel-admin/editor` | Markdown 编辑、渲染与表情、图库弹层 |
| `@dawnim/laravel-admin/media` | 文件上传、头像和 1～9 张图片排版 |
| `@dawnim/laravel-admin/diagram` | Mermaid 图表缩放、全屏预览和 PNG 导出 |

## 在网站和 App 中复用组件

编辑器和媒体组件可独立引入。青屿社区的网站、PWA 和 [Capacitor 应用](https://docs.tealisle.com/guide/mobile.html)共用 Vue 页面。上传、图库与 Markdown 的接入方式见[附件与编辑器](https://docs.tealisle.com/guide/media.html)，动态和回复共用底部工具栏，聊天保留顶部工具栏。电脑端弹层避开输入框，手机上表情和图库接替软键盘，切换时保留光标位置。

实现见[发帖框](https://github.com/dawnim/laravel-simple/blob/main/resources/js/components/Composer.vue)和[帖子列表](https://github.com/dawnim/laravel-simple/blob/main/resources/js/components/Post.vue)。
