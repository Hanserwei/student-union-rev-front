# Student Union 前端

C 端提供移动优先的公开浏览体验。控制台提供分城审核工作台与基础运营管理。

| 目录 | 用途 |
| --- | --- |
| `apps/web` | 公开车库、搜索、档案与报告、专区、公告、娱乐和 FAQ |
| `apps/console` | 档案与报告审核、地区站点、标签字典、车库档案、专区及全站报告置顶 |
| `packages/api-client` | OpenAPI 类型生成、分端客户端、CSRF 与 RFC 9457 错误处理 |
| `packages/ui` | Tailwind v4 语义 Token 和基于 Base UI 的共享组件 |
| `packages/domain` | UTC 与本地时间、状态标签、安全 CommonMark 渲染 |
| `specs/openapi-v1.json` | 由后端导出的 OpenAPI 3.1 契约快照 |
| `e2e` | Chromium 通过开发代理访问真实后端的验收测试 |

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

两个 Vite 开发服务均代理 `/api` 到 `http://localhost:8080`。C 端首页是车库。默认城市由后端按 Host 解析，手动选择会保存在当前浏览器。隐藏路由 `/debug/connectivity` 可核对当前城市的请求标识。控制台从 `/login` 登录。审核员和管理员可进入 `/review/listings` 与 `/review/reports`，工作城市在审核区内选择。管理员可进入 `/admin/*` 运营页面，通过页面参数指定城市。部署时为两个 SPA 分别配置 HTML history 回退和同源 `/api` 反向代理。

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
pnpm exec playwright install chromium
pnpm api:gen
pnpm api:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

`pnpm test` 运行传输、领域、组件和路由测试，使用 MSW 拦截测试请求。启动带种子数据的后端后，运行 `pnpm test:e2e` 验证桌面、390px 与 375px 手机视口下的公开浏览、外观持久化与控制台双审核流程。控制台 E2E 使用隔离的接口夹具验证角色、CSRF、审核决策及城市头边界。Playwright 自动启动两个开发服务，或在本机复用已运行的实例。两个 SPA 的生产构建分别位于 `apps/web/dist` 和 `apps/console/dist`。
