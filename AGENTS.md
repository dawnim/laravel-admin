# 前端规范

- 逐页以 SaiAdmin 6.x 源码为底，复用原组件、样式和交互，只改接口及已确认的差异。业务页面由宿主注册。
- 使用 Vue 3、TypeScript、Element Plus。组件名不带品牌前缀。
- 统一搜索栏、表格卡片、工具栏、分页、弹窗和反馈。使用 SearchBar、TableHeader、DataTable、ActionButton。
- 列表筛选用 ListFilter 或 SearchBar 的 single-row 模式，条件和按钮保持一行。
- 通过公共请求访问接口，只提交可写字段。权限由服务端检查。时间用 Unix 秒，文案以中文为准。
- 筛选用可清空的下拉框，编辑二元状态用 StatusSwitch，少量单选用 Radio。图片、文件和日期范围复用 ImageInput、FileInput、DateRangePicker。
- 同一身份共用 Echo，重连后重新授权并补拉。
- 保持入口、类型和示例一致。交付前检查、测试、构建、打包，验证真实安装和页面操作。
- 只提交根目录 README.md 和 AGENTS.md 相关指引。其余文档和截图留在本地。
