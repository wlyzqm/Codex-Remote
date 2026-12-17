# Web client

`send/` 是 Codex Remote 的静态 Web 与 PWA 客户端，适配桌面、平板和手机浏览器。它由 receiver 与 `/api/*` 在同一来源下提供，不需要构建步骤或前端运行时依赖。

## 提供的功能

- 管理会话、任务、目标和工作目录
- 实时展示消息、命令、文件变更、图片与多代理状态
- 发送文字、图片和普通文件
- 处理审批、权限、用户输入与 MCP 请求
- 浏览当前项目中的文件
- 切换主题和字号；默认使用系统字体，首屏不下载完整中文字体
- 手机会话页直接显示运行状态、待处理请求和中断入口；“本轮结果”可按文件展开变更
- 支持历史分页的 Codex 先读取最近 6 轮，向前按需加载；旧版仍按原方式读取，并限制界面一次展示的项目数

## 运行方式

请通过项目根目录的 receiver 启动完整应用，具体步骤见 [项目 README](../README.md)。不要用 `file://` 直接打开 `index.html`，因为登录、API、事件流和文件访问都要求同源服务。

公网部署需要 HTTPS，并应挂载在域名根路径。访问密码不会写入浏览器存储或 Service Worker 缓存；登录后使用 receiver 设置的 HttpOnly Cookie。

## 文件

- `index.html`：页面结构与对话框
- `styles.css`：响应式界面样式
- `app.js`：认证、会话、事件流和交互
- `markdown.js`：安全 Markdown 渲染
- `manifest.webmanifest`、`icon.png`、`sw.js`：PWA 资源

## 验证

```bash
node --check send/app.js
node --check send/markdown.js
node --check send/sw.js
node --test send/app.test.js send/markdown.test.js
```

浏览器回归：运行 `node send/browser-fixture.cjs`（在项目根目录），打开 `http://127.0.0.1:18788/#thread=fixture`。该服务只使用虚构任务和认证信息；可通过 Chrome DevTools 调用 `runBrowserChecks()`；用 `runStreamingStabilityChecks()` 验证实时输出不会打断旧消息的选区、键盘焦点或阅读位置。窄屏在会话页可额外调用 `runMobileWorkbenchChecks()`；从无会话链接的列表页启动 `runMobileHistoryChecks()`。完成后停止服务并关闭测试页面。

手机端历史回归：在不超过 720px 的视口打开不带会话 hash 的 `http://127.0.0.1:18788/`，调用 `runMobileHistoryChecks()` 验证浏览器前进、返回、列表位置和子代理路径。


## 桌面界面维护

参考 [Chris 的 UI 精修说明](https://github.com/tinydesign-wq/chris-skills)，按「间距、视觉层级、图标、字体和文案」检查；作为设计参考，不是项目依赖。桌面优先多展示任务和代码：统一栅格，容器尽量不套卡片，常驻工具用低对比度，强调色留给主要操作和状态。手机仍保留触控尺寸，不继承鼠标场景下的紧凑尺寸。

分页按「轮次」请求，单个很大的轮次可能仍有较大响应。窄屏和长会话回归应验证加载前后的阅读位置、断线重试，以及旧版读取路径。

连接与设备诊断会显示已握手的 Codex app-server 版本（共享 daemon 的版本可能与磁盘上的 CLI 不同），以及当前使用分页还是旧版完整读取。切换到新的后端连接后会重新探测，不用为了清除浏览器的兼容状态而手动刷新。
