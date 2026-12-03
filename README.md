# OFD 预览插件（@local/ofd-preview）

点击会话中**生成或上传**的 `.ofd` 文档，直接在右侧面板渲染预览——无需打开外部程序。

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。

## 功能

- 打开任意 `.ofd` 文件时，文档预览系统把 `.ofd` 扩展名交给本插件，在右侧面板用 ofd-lzy 渲染。
- 自建工具栏（隐藏 ofd-lzy 原生工具栏），功能与原生一致：切换左右栏、查找、首页/上一页/下一页/末页、缩放（自适应宽度/页面 + 25%~600%）、适宽/适页/适合高度、选择/手型工具、左转/右转、文档属性。**打印功能已隐藏**（不提供打印按钮，也不调用 `api.print`）。
- 移动端：双指缩放文档、单指拖拽平移；轻点不拦截，保留文字选中与印章点击。
- 工具栏按预览面板宽度分级显示：窄（<480px）只留翻页+缩放核心按钮，中（480–719px）再加查找/适宽适页/左右栏切换，宽（≥720px）显示全部按钮；左右栏切换在窄屏以浮层显示。
- 完全离线自包含：Vue 2、Element UI、ofd-lzy、字体全部内联进一个 client chunk，不依赖 CDN，不需要后端服务。

## 安装

已发布 NPM 包，可通过 DSH CLI 一键安装（会出现在 DSH 插件中心）：

```
dsh plugin --profile web add dsh-plugin-ofd-preview
```

也可直接通过 GitHub 源码安装：

```
dsh plugin --profile web add github:Yusuf-dz/dsh-plugin-ofd-preview
```

本地开发时，可在 DSH → **Plugins → Add plugin** 中选择本目录 `dsh-plugin-ofd-preview`；该包是 bundle（`dsh.bundle.patch` 指向 `cordis.patch.yml`），添加后会自动展开 `@local/ofd-preview` 单条目。安装后无需重启，在会话里上传/生成一个 `.ofd` 文件，点击文件卡片即可在右侧面板预览。

> 本插件只注册 `.ofd` 渲染器，不改变其它类型文件的预览行为。若某 `.ofd` 仍以文本/下载方式打开，请确认插件已激活（Plugins 列表中为启用状态）。

## 开发 / 重新构建

`client.ofd-runtime.js` 是生成物，由 `tools/build-runtime.mjs` 把 `viewer/` 下的运行时与 `src/host.template.html` 内联得到。**修改视图或替换依赖后必须重新生成**：

```
node tools/build-runtime.mjs
```

输入：
- `src/host.template.html`：宿主页模板（自建工具栏 UI、runCmd 命令分发、手势桥接、postMessage 协议、ofd-element 挂载）。
- `viewer/vue.min.js`（Vue 2.7.16）、`viewer/element-ui.js`（2.15.14）、`viewer/element-ui.css`、`viewer/element-icons.{woff,ttf}`、`viewer/ofd-lzy.umd.min.js` + `viewer/ofd-lzy.css`（ofd-lzy 1.0.10）。

构建脚本会把 `element-ui.css` 里的字体引用替换为 data URL，并把全部 JS/CSS 内联进 HTML 字符串，包成 package-local chunk（`client.ofd-runtime.js`），由 `client.js` 用 `require.async('./client.ofd-runtime.js')` 懒加载。工具栏文案通过 `__L_*__` 占位符在运行时由 `client.js` 的 `labelsOf(t)` 按当前语言注入（zh/en）。

## 协议与隔离

- client body 通过 `blob:` URL + `<iframe sandbox="allow-scripts allow-modals">` 承载宿主文档，Vue/ElementUI/ofd-lzy 的全局副作用被隔离在 iframe 内。
- 父页 → iframe：`{type:'ofd-lzy:load', buffer:ArrayBuffer}` 传 OFD 字节。
- iframe → 父页：`{type:'ofd-lzy:ready'}`、`{type:'ofd-lzy:state', page, pageCount, zoom, tool, rotation}`（状态由自建工具栏内部直接读取 api，不再需要父页命令通道）。
- 工具栏按钮在宿主页内通过 `data-a`/`data-v` 属性委托给 `runCmd()`，直接调用 ofd-lzy 组件 api（`api.firstPage/nextPage/setZoom/fitWidth/fitPage/fitHeight/setTool/rotateLeft/rotateRight/openSearch/showProperty/toggleLeftPanel/toggleRightPanel`）。

## 已知限制

- ofd-lzy 采用 BUSL-1.1 许可证，个人/内部使用不受限，商业分发前请自行确认授权。
- 当前只注册 `.ofd` 后缀；`.ofd` 文件由文档预览系统按二进制读取（受 Host `maxFileBytes` 上限约束）。
- 打印功能按需求隐藏；如需打印请通过文档预览系统自带的打印入口或原 OFD 文件。

## 文件清单

- `package.json` / `cordis.patch.yml`：bundle 元数据与插件插入点。
- `index.js`：Host 半区（空实现）。
- `client.js`：Client 半区——注册 documentPreview renderer + body slot + 工具栏文案。
- `client.ofd-runtime.js`：生成的大 chunk（内联运行时）。
- `src/host.template.html`、`tools/build-runtime.mjs`、`viewer/`：运行时源码与构建输入。
- `locale/{zh,en}.json`：插件元数据；`icon.jpg`：图标。