# Student Union 前端

C 端提供移动优先的公开浏览与会员服务。控制台提供工作台总览、分城审核和运营管理。

首次上线和后续升级请使用[上线部署 SOP](docs/DEPLOYMENT.md)，其中包含生产构建、管理员与城市初始化、两个 HTTPS 入口的验收和回滚步骤。

| 目录 | 用途 |
| --- | --- |
| `apps/web` | 公开浏览与内容、会员账户、报告投稿、激励与竞拍 |
| `apps/console` | 工作台总览、审核、运营管理、内容管理、会员与激励、竞拍、系统与运维 |
| `packages/api-client` | OpenAPI 类型生成、分端客户端、CSRF 与 RFC 9457 错误处理 |
| `packages/ui` | Tailwind v4 语义 Token 和基于 Base UI 的共享组件 |
| `packages/domain` | UTC 与本地时间、状态标签、安全 CommonMark 渲染 |
| `specs/openapi-v1.json` | 由后端导出的 OpenAPI 3.1 契约快照 |
| `e2e` | Chromium 桌面与移动端验收，公开浏览连接种子后端，会员与控制台场景使用接口夹具 |

## 本地联调

使用 Node.js 26 LTS 和 pnpm 12.25.1。在相邻的 `student-union-rev` 后端按其 README 启动 PostgreSQL 17 和 Spring Boot，使用 `dev,seed` Profile，在本机 8080 端口提供接口。然后在前端根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| 应用 | 地址 | 独立启动 |
| --- | --- | --- |
| C 端 | http://localhost:5173 | `pnpm --filter @student-union/web dev` |
| 工作台 | http://localhost:5174 | `pnpm --filter @student-union/console dev` |

两个 Vite 开发服务均代理 `/api` 到 `http://localhost:8080`。C 端首页是车库。默认城市由后端按 Host 解析，手动选择会保存在当前浏览器。控制台从 `/login` 登录，管理员默认进入 `/admin/dashboard`，审核员默认进入 `/review/listings`。审核员和管理员可进入 `/review/listings` 与 `/review/reports`，工作城市在审核区内选择。管理员可进入 `/admin/*` 运营页面，通过页面参数指定城市。部署时为两个 SPA 分别配置 HTML history 回退和同源 `/api` 反向代理。

### Telegram 登录与绑定

启用 Telegram 时，在 BotFather 中用 `/setdomain` 登记 C 端域名。后端用 `app.identity.telegram.bot-token` 保存完整 Bot Token。将同一 Token 冒号前的公开数字 ID 写入 `apps/web/.env.production.local` 的 `VITE_TELEGRAM_BOT_ID`，再运行 `pnpm build`。本地开发可使用 `apps/web/.env.local`。旧环境的 `VITE_TELEGRAM_BOT_USERNAME` 需迁移为数字 ID。Vite 会将 `VITE_*` 的值公开给浏览器，完整 Token 只应注入后端。

留空会隐藏 Telegram 登录入口，账号安全页仍展示服务端的绑定状态。启用后的浏览器需要访问 `telegram.org` 和 `oauth.telegram.org`。授权从用户点击打开，内置浏览器拦截弹窗时可在系统浏览器重试。[Telegram 登录组件与域名配置](https://core.telegram.org/widgets/login-legacy)

### 会员资料

会员从「我的 → 编辑资料」修改公开昵称和头像。昵称显示在会员卡标题和署名报告中，卡片下方的 `@用户名` 用于登录，只读展示。「同步 Telegram 头像」使用最近一次绑定或 Telegram 登录时验证过的照片。自行上传支持 JPEG、PNG，最大 5 MiB，保存后用于会员页和原本展示作者头像的位置。

## 契约更新

后端导出新快照后，在前端根目录执行以下命令。

```sh
cp ../student-union-rev/docs/openapi-v1.json specs/openapi-v1.json
pnpm api:gen
pnpm api:check
```

将快照和 `packages/api-client/src/generated/` 下的类型定义、错误码字典一同纳入版本管理。CI 直接执行 `api:check`，能发现忘记更新的生成文件。全仓类型检查使用 TypeScript 7 原生编译器。`openapi-typescript` 7.13 的生成器依赖 TypeScript 5 的 JavaScript AST API，该版本仅供生成器内部使用。

## 验证

首次运行浏览器测试需安装 Chromium。Linux CI 可在安装命令加上 `--with-deps`。

```sh
pnpm exec playwright install chromium webkit
pnpm api:gen
pnpm api:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

`pnpm test` 运行传输、领域、组件和路由测试，使用 MSW 拦截测试请求。启动带种子数据的后端后，运行 `pnpm test:e2e` 验证桌面、390px 与 375px 手机视口下的公开浏览、外观持久化与控制台双审核流程。账号安全页另在移动 Chromium 和 WebKit 上验证 Telegram 授权、绑定状态和注册验证重试。控制台 E2E 使用隔离的接口夹具验证角色、CSRF、双审核与城市头边界，并从总览串联调账断线重试、竞拍持仓、媒体任务与事件筛选。Playwright 在 5175 端口启动带测试机器人 ID 的 C 端，控制台使用 5174 端口。两个 SPA 的生产构建分别位于 `apps/web/dist` 和 `apps/console/dist`。
