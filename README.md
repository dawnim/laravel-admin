# Laravel Admin

基于 SaiAdmin 6.x 的 Vue 3 管理后台，配合 [Laravel Go Server](https://github.com/dawnim/laravel-go-server) 使用。业务页面按菜单路径注册。

[接入示例](https://github.com/dawnim/laravel-simple/blob/main/admin/src/main.ts) · [业务页面](https://github.com/dawnim/laravel-simple/tree/main/admin/src/views/bbs) · [下载](https://github.com/dawnim/laravel-admin/releases)

## 内置页面

- **系统管理**　管理账号、部门、岗位和角色。按菜单分配按钮权限，按角色设置数据范围。
- **附件管理**　按分类、存储方式或文件名查找附件，查看上传人、预览图片、复制地址。
- **消息与通知**　接入 Reverb 后，实时接收聊天消息、系统通知和导出进度。
- **运行监控**　查看服务负载、队列积压和任务执行记录，管理缓存与数据库备份。
- **代码生成**　选择数据表，调整字段，预览代码后下载 ZIP 或直接写入项目。

## 接入 Vue 项目

在已有的 Vue 3 + Vite 项目中安装 GitHub Release 构建包。需要 Node.js 22.12 或更高版本。

```sh
npm install vue@^3.5 \
  https://github.com/dawnim/laravel-admin/releases/download/v0.1.4/dawnim-laravel-admin-0.1.4.tgz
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

`pages` 的键与[服务端菜单路径](https://github.com/dawnim/laravel-simple/blob/main/routes/community.go)一致。同一路径下，优先加载项目里的页面。

## 写一个管理页

[版块管理](https://github.com/dawnim/laravel-simple/blob/main/admin/src/views/bbs/boards.vue)用 `CrudPage` 定义列表和表单，图标字段通过插槽换成 `IconPicker`。[社区管理页](https://github.com/dawnim/laravel-simple/blob/main/admin/src/views/bbs/Moderation.vue)则组合表格、筛选栏和操作按钮，支持置顶、移版和禁言。

| 入口 | 用途 |
| --- | --- |
| `@dawnim/laravel-admin` | 后台页面、表格、表单、图片上传和文件选择 |
| `@dawnim/laravel-admin/editor` | Markdown 编辑器和正文渲染 |
| `@dawnim/laravel-admin/media` | 文件上传、头像和 1～9 张图片排版 |

编辑器和组图组件可在前台单独使用，通过 `locale` 切换中文和英文。参考青屿社区的[发帖框](https://github.com/dawnim/laravel-simple/blob/main/resources/js/Composer.vue)和[帖子列表](https://github.com/dawnim/laravel-simple/blob/main/resources/js/Post.vue)。
