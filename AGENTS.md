# AGENTS.md — Student Union 前端工程与编码规范

本文件是 `student-union-frontend` 仓库的工程协作与编码规范基线。所有 AI Agent 与开发者在编写、重构或审查前端代码前，**必须先阅读本文件、[DESIGN.md](./DESIGN.md)（移动端优先视觉与交互设计规范）与 OpenAPI 3.1 契约快照（`specs/openapi-v1.json`）**，并严格遵守其中的架构边界、技术栈红线、设计风格、文件拆分、注释、安全与测试规范。

> **核心原则**：代码是写给未来的人类维护者读的，其次才是给编译器和 AI 读的。**严禁**堆砌几百行的“上帝组件”或绕过 OpenAPI 契约手写接口类型，也**严禁**引入已过时的旧前端工具链或复述字面的废话注释。

---

## 一、技术栈与现代化硬性红线

### 1. 基础运行与工具链基线
- **运行时与包管理**：Node.js **26 LTS**、**pnpm v12**（启用 Workspace 与 `catalog:` 统一依赖版本）、**Turborepo**（增量缓存与任务编排）。
- **核心框架与语言**：**React 19.3+**（全面启用 **React Compiler 1.0**）、**TypeScript 7.0**（原生 Go 编译器内核）。
- **构建与检查**：**Vite 8**（统一 **Rolldown 1.0 + Oxc** 打包内核，通过 `@rolldown/plugin-babel` 挂载 `reactCompilerPreset()`）、**Biome v2**（单二进制统一 Linter / Formatter / Import 排序）。
- **设计系统与组件底座**：
  - **C 端（`apps/web`）**：**Tailwind CSS v4**（纯 CSS-first `@theme` 配置，OKLCH 语义化 CSS 变量）、**Base UI (`@base-ui/react`)** + **shadcn/ui（Base UI 预设）** + **`@student-union/ui`**、**Lucide React**、**Sonner**；视觉采用 **Warm Native（Airbnb / iOS 质感）** 风格基线（暖中性画布 + 暖珊瑚莓红主色、亮暗双精修、无框画廊卡片、iOS Inset Grouped 分组、悬浮毛玻璃胶囊底栏，详见 [DESIGN.md](./DESIGN.md)）。
  - **B 端（`apps/console`）**：**Ant Design v6 (`antd`)** + **`@ant-design/icons`** + **`@ant-design/cssinjs`**（搭配 `<StyleProvider layer>` 与 **Tailwind CSS v4** 布局辅助），通过 **`@ant-design/cli`**（`antd design.md` / `antd info` / `antd doctor` / `antd lint`）校验组件与主题规范。
- **路由、状态与数据层**：**TanStack Router v1**、**TanStack Query v5**、**TanStack Form v1**、**Zustand v5**、**Zod v4**（Standard Schema）；数据表格在 B 端统一采用 **Ant Design `Table`**（TanStack Table v9 / TanStack Virtual v3 仅用于非 Ant Design 场景或按需虚拟化）。
- **契约与通信**：**`openapi-typescript` + `openapi-fetch` + `openapi-react-query`**（底层基于原生 `fetch`）。
- **专项能力**：**Motion（`motion/react`）**（C 端原生微动效，须在根部包裹 `<MotionConfig reducedMotion="user">`，动效曲线与过渡参数统一收敛为模块级常量）、**Recharts v3**（C 端图表，经 shadcn/ui Charts 封装）、**Ant Design Charts（`@ant-design/plots`）**（B 端统计图表，按需加载）、**Yet Another React Lightbox**（图集/视频预览）、**react-markdown + remark-gfm + rehype-sanitize**（CommonMark 安全渲染）、**CodeMirror 6**（B 端 CommonMark 编辑）、**`@marsidev/react-turnstile`**（注册人机验证）、**date-fns v4 + `@date-fns/tz`**（UTC 与本地时区处理）。
- **测试体系**：**Vitest 5**（含 Browser Mode）、**Testing Library**、**MSW v3**、**Playwright (v1.65+)**。

### 2. 严格禁止项（历史债务黑名单）
- ❌ 禁止引入 **Webpack / Create React App / Umi / Dva**。
- ❌ 禁止引入 **Axios**（统一使用原生 `fetch` + `openapi-fetch` 中间件）。
- ❌ 禁止引入 **ESLint / Prettier** 拼接配置体系（统一使用 Biome v2）。
- ❌ 禁止引入第三方运行时 CSS-in-JS（**styled-components / Emotion**）以及 **Less / Sass**（C 端统一使用 Tailwind CSS v4 与原生 CSS 变量；B 端仅允许 Ant Design v6 官方配套的 `@ant-design/cssinjs` 并通过 `<StyleProvider layer>` 与 Tailwind v4 协同）。
- ❌ 禁止引入 **Redux / Redux Toolkit / MobX**（服务端状态一律走 TanStack Query，客户端极简状态走 Zustand）。
- ❌ 禁止引入 **React Hook Form**（在 React Compiler 下存在 `watch()` 等兼容摩擦，统一使用 TanStack Form + Zod v4）。
- ❌ 禁止引入 **Moment.js** 或任何缺乏显式时区模型的日期库。
- ❌ 禁止在常规组件代码中手写 **`useMemo`、`useCallback`、`React.memo`、`forwardRef`**（React 19 原生支持 `ref` prop，React Compiler 1.0 自动执行细粒度记忆化；仅在对接非受控第三方库且经性能剖析证实必需时，附带 `Why` 注释方可例外）。
- ❌ 禁止手写或复制粘贴后端 API 的请求/响应 TypeScript 接口（一切接口类型必须由 OpenAPI 3.1 契约自动生成）。
- ❌ 禁止使用 `any`、`@ts-ignore`、`@ts-nocheck`、非空断言 `!` 掩盖类型缺陷，禁止使用 TypeScript `enum`、参数属性与 `namespace`（遵循 `erasableSyntaxOnly: true`，统一使用 `as const` 对象与联合类型）。

### 3. TypeScript 严格模式强制约定
所有 `tsconfig.json` 必须继承根 `tsconfig.base.json`，并强制开启：
- `"strict": true`
- `"noUncheckedIndexedAccess": true`
- `"exactOptionalPropertyTypes": true`
- `"verbatimModuleSyntax": true`
- `"erasableSyntaxOnly": true`
- `"noImplicitOverride": true`

---

## 二、Monorepo 包边界与依赖铁律

### 1. Workspace 拓扑与依赖白名单

```text
frontend/
├── apps/
│   ├── web/            # C 端应用（游客与会员，移动优先 + 桌面响应式，对应 54 个公开/会员接口）
│   └── console/        # B 端工作台（审核端 14 接口 + 管理端 106 接口，Ant Design v6 桌面高密度）
├── packages/
│   ├── api-client/     # OpenAPI 3.1 生成类型、隔离客户端实例、CSRF 与 RFC 9457 中间件
│   ├── ui/             # C 端专用 Tailwind v4 Warm Native Tokens 与 shadcn/ui (Base UI) 无业务语义原子组件
│   └── domain/         # UTC 时间、CommonMark 净化渲染、业务枚举与纯领域格式化函数
└── specs/
    └── openapi-v1.json # 后端导出的 OpenAPI 3.1.0 契约快照（单一事实来源）
```

| 包 | 职责 | 允许依赖的内部包 | 严格禁止 |
| --- | --- | --- | --- |
| `packages/domain` | 纯领域格式化、UTC 时间、业务常量、CommonMark 渲染 | 无 | 禁止依赖路由、TanStack Query、`api-client` 或具体应用 |
| `packages/api-client` | 契约类型生成、Fetch 客户端、CSRF/城市/错误中间件 | 无 | 禁止依赖 React UI 组件、路由或具体业务页面 |
| `packages/ui` | C 端通用无业务语义原子组件与 Warm Native 设计 Token | 无 | 禁止引入业务接口、业务文案、认证态或城市上下文 |
| `apps/web` | C 端页面、路由与会员交互 | `api-client`、`ui`、`domain` | 禁止引用 `apps/console` 任何代码或调用 `/api/v1/admin/**`、`/api/v1/review/**` |
| `apps/console` | 审核工作台与管理后台（Ant Design v6） | `api-client`、`domain` | 禁止引用 `apps/web` 或 `packages/ui` 任何代码；管理端请求禁止注入 `X-City-Code` |

### 2. 应用内部分层约定（按业务特性垂直切片）
`apps/web` 与 `apps/console` 均按功能域组织代码，避免按文件类型把整个应用摊平在巨型 `components/` 与 `hooks/` 抽屉目录下：

```text
src/
├── app/                # 应用壳层、Providers（QueryClient/Router/Theme）、全局错误边界
├── routes/             # TanStack Router 文件路由（薄层：只做路由参数 Zod 校验、权限守卫、Loader 与页面组装）
├── features/           # 按后端限界上下文对齐的垂直功能模块
│   ├── listings/       # 例：车库筛选、卡片、档案详情、实拍画廊
│   ├── reports/        # 例：动态报告表单、凭证上传认领、报告详情、审核工作台
│   ├── identity/       # 例：登录/注册、Turnstile、Telegram 绑定、收藏、邀请
│   ├── incentives/     # 例：积分账本、徽章进度、任务活动、日榜与七日走势
│   ├── auctions/       # 例：竞拍大厅、倒计时延时窗、出价与持仓
│   └── ...             # B 端：regions / content / audit / media-ops / system-events 等
└── lib/                # 当前应用私有的极薄工具封装（如路由守卫、应用级客户端实例）
```

单个 `features/<domain>/` 内部按需拆分为：
- `api/`：基于 `api-client` 的 `queryOptions`、`mutationOptions`、Query Key 工厂与缓存失效逻辑。
- `schemas/`：Zod v4 表单校验 Schema 与 URL Search Params Schema。
- `components/`：当前业务域专用展示与交互组件。
- `hooks/`：无 UI 的领域交互 Hook（如竞拍倒计时、凭证多图上传队列）。
- `index.ts`：对外公开导出边界，其他 feature 只允许从 `index.ts` 导入，禁止跨 feature 深层路径引用。

---

## 三、状态分层、组件拆分与代码组织规范

### 1. 状态归属铁律（禁止错放状态）
每一份状态必须落入唯一正确的层级：
1. **URL 状态（TanStack Router Search Params + Zod v4）**：分页、排序、行政区、标签组合、搜索词、Tab 切换、B 端筛选条件（如 `cityCode`、`status`、`from`/`to`）。刷新页面或分享链接必须能 100% 还原视图。
2. **服务端状态（TanStack Query v5）**：所有来自后端 API 的数据（包括 `/api/v1/me` 当前用户会话态、城市列表、档案、报告、余额、统计看板）。严禁把接口数据镜像复制到 Zustand 中手动维护。
3. **表单状态（TanStack Form v1）**：输入值、脏状态、字段级校验错误与后端 `fieldErrors` 回填。
4. **组件局部状态（`useState` / `useReducer`）**：仅限于单组件内部的瞬时交互（弹窗开关、图片缩放倍率、Hover 态）。
5. **客户端全局状态（Zustand v5）**：仅允许存放极少数跨页面纯客户端状态（开发/显式切换的当前城市覆写、主题偏好、审核台快捷键开关、侧边栏折叠）。

### 2. 文件拆分与组件粒度规范
- **拒绝“上帝组件”**：单个 `.tsx` 文件超过约 200–250 行或同时承担“数据请求 + 复杂表单逻辑 + 大段渲染模板”时，必须按职责拆分为容器组件、展示子组件与自定义 Hook。
- **一文件一主组件**：禁止在一个文件中堆叠多个可独立复用的导出组件；跨文件引用的类型、Schema、辅助子组件必须拆为独立文件。
- **组件组合风格**：C 端 UI 组件优先使用 Base UI 的原生 `render` prop 与 `data-slot` 属性进行组合和样式扩展；视觉层次通过**暖中性画布留白、浅底分组（Inset Grouped）与轻盈环境阴影**建立，禁止到处堆砌 `border border-border bg-card` 制造“白框堆叠感”，严禁在业务组件中硬编码色值或散落零散弹簧参数（动效预设统一收敛在 `apps/web/src/lib/motion.ts`）。B 端遵循 `antd design.md` 与 Ant Design v6 API 规范（优先通过 `ConfigProvider` Token、语义化 `classNames`/`styles` 与 v6 属性组合，避免 v5 废弃属性，并通过 `@ant-design/cli` 校验）；两端均避免深层布尔值 prop 爆炸（如同时传 8 个 `isXxx` 标志位）。
- **路由文件保持薄层**：`routes/` 下的文件只负责 `validateSearch`、`beforeLoad` 权限/登录检查、`loader` 数据预取及渲染对应 `features/` 页面入口，严禁在路由文件中堆砌业务表单或长列表渲染逻辑。
- **克制使用隐式类型推导**：公开函数、Hook 返回值、共享工具和跨文件 props 必须有清晰的显式类型声明，确保在无 IDE 的 Code Review 中依然一目了然。

---

## 四、注释与 TSDoc 规范

1. **语言约定**：注释与 TSDoc 统一使用**简体中文**；HTTP Header、RFC 标准、库名、状态码、字段标识符保留英文，与后端仓库保持一致。
2. **强制必须编写注释的位置**：
   - **所有跨包导出（`packages/*` 公共 API、组件 Props、Hook、工具函数）**：必须编写 TSDoc，说明契约、边界条件与注意事项。
   - **所有非显而易见的架构与安全决策（Why 注释）**：
     - SPA CSRF Token 的预热与登录/登出后强制轮换逻辑。
     - `adminClient` 物理屏蔽 `X-City-Code` 请求头的原因（防 C 端残留串城）。
     - 乐观锁 `expectedVersion` 提交及 `409 CONFLICT` 冲突恢复流。
     - 私有审核凭证 `Cache-Control: no-store` 预览与 `URL.revokeObjectURL` 内存清理时机。
     - UTC 时间边界处理（如后端日榜按 UTC 自然日结算、通知与活动为左闭右开 `[startsAt, endsAt)`）。
     - 竞拍 60 秒延时窗与本地时钟漂移校正逻辑。
3. **严禁的废话注释**：禁止复述代码字面含义（如 `// 设置 loading 为 true`、`// 提交表单`、`// 渲染按钮`），只写**契约（What）**和**动机（Why）**。

---

## 五、后端契约对接、安全与合规底线

### 1. OpenAPI 3.1 单一事实来源
- 后端变更接口并更新 [openapi-v1.json](specs/openapi-v1.json) 后，必须运行 `pnpm api:gen` 重新生成类型，并提交生成产物。
- CI 必须执行 `pnpm api:check` 校验生成文件与 `specs/openapi-v1.json` 一致，防止契约漂移。

### 2. 会话、SPA CSRF 与城市隔离
- **会话机制**：后端使用 `HttpOnly`、`SameSite=Lax` 的 `SU_SESSION` Cookie，所有请求统一携带 `credentials: 'include'`；前端严禁尝试读写会话 Cookie 或在 `localStorage` 中保存会话密钥/访问令牌。
- **SPA CSRF 闭环**：
  - 写请求（`POST`、`PUT`、`PATCH`、`DELETE`，包括公开注册、登录、游客上传凭证与提交报告）必须读取非 HttpOnly 的 `XSRF-TOKEN` Cookie 并通过 `X-XSRF-TOKEN` 请求头发送。
  - 首次写请求前若缺少 `XSRF-TOKEN`，客户端中间件先发一次 `GET /api/v1/public/ping` 获取。
  - **登录、注册、Telegram 登录、登出成功后，后端会清空旧 CSRF Cookie**，客户端必须在成功回调中立即执行一次 `GET /api/v1/public/ping` 刷新新值，确保下一次写请求不会 403。
- **三端城市上下文硬隔离**：
  - **C 端（`webClient`）**：生产默认依赖子域名映射；显式切换城市或本地开发联调时通过 `X-City-Code` 传递已启用城市代码。
  - **审核端（`reviewClient`）**：工作台按当前选中的授权城市发送 `X-City-Code`；遇到 `403`（无城市授权）或 `404`（对象不属于当前城市范围）分别给予明确业务提示。
  - **管理端（`adminClient`）**：**绝对禁止附带 `X-City-Code`**；所有分城筛选、创建与快捷操作必须显式通过查询参数或请求体 `cityCode` 传递。

### 3. RFC 9457 错误契约与乐观锁并发
- 所有非 2xx 错误统一解析 `application/problem+json` 中的 `code`、`detail`、`traceId`、`timestamp`、`fieldErrors`。
- **表单校验回填**：当 `fieldErrors` 非空时，自动映射到 TanStack Form 对应字段错误位，不吞掉字段级提示。
- **乐观锁冲突（409 `CONFLICT`）**：B 端所有带 `version` 的编辑、状态切换、审核决策均必须回传读取时的 `expectedVersion`；收到 409 时必须清晰提示“数据已被他人修改”，并提供对比/刷新最新版本的入口，禁止静默覆盖。
- **审计与幂等强约束**：
  - 所有要求 `reason`（1–500 非空白字符）的 B 端高危操作，必须提供明确理由输入框并在前端预检非空与长度。
  - 人工调账（`POST /api/v1/admin/incentives/accounts/{userId}/adjustments`）每次新建操作在客户端生成稳定 UUID 作为幂等键并在重试期间保持不变，防止网络抖动导致重复记账。
- **5xx 脱敏与排障**：前端展示友好错误文案并附带可一键复制的 `traceId`，便于对照后端日志与 `admin_audit_log`。

### 4. 内容安全、媒体隔离与发布审核
- **CommonMark XSS 防护**：公告、娱乐文章、FAQ 及 CMS 预览一律通过 `packages/domain` 的受控 Markdown 渲染器输出，禁止使用 `dangerouslySetInnerHTML`，强制外链仅允许 `https://` 并附加 `rel="noopener noreferrer"`。
- **私有凭证与会员实拍安全边界**：
  - 游客/会员上传审核凭证（单文件 ≤ 10MB，最多 9 张）须客户端预检类型与体积，逐张上传换取一次性认领令牌后随报告绑定；严禁在客户端日志或 URL 参数中打印认领令牌。
  - 会员实拍（图片 ≤ 10MB / 视频 ≤ 50MB）与审核私有凭证预览均走受鉴权同源路径，严禁持久化到 `localStorage` / IndexedDB / Service Worker 缓存；使用 `URL.createObjectURL` 展示受保护 Blob 时，必须在组件卸载或切换对象时主动调用 `URL.revokeObjectURL`。
- **档案、报告与发布审核**
  - 档案年龄 `profile.age` 选填，填写时为非负整数。年龄和年龄段仅用于展示，不参与审核判定。
  - 报告提交页必须依据 `GET /api/v1/public/reports/form-options` 动态渲染字段、必填项和长度限制。年龄段 `ageBracket` 为选填单行文本，建议值仅供回填，允许手填，空白时省略。
  - 审核工作台（档案核验与报告审批）必须将“内容合法确认”和“发布授权确认”设为**默认未勾选的独立人工勾选框**，严禁默认全选或一键跳过。报告审批中“私有凭证核验通过”与“获准实拍奖励”须独立判定。
- **服务端权限为唯一权威**：前端路由守卫、菜单隐藏与按钮禁用仅用于优化体验，绝不能替代服务端角色与城市授权校验；收到 `401`/`403` 时必须安全降级或跳回安全页。

---

## 六、测试分层与可读性规范

### 1. 四层测试金字塔
1. **契约与静态守卫（最快，CI 必过）**：
   - `pnpm api:check`（OpenAPI 契约同步检查）
   - `pnpm lint`（Biome v2 静态检查与格式校验）
   - `pnpm typecheck`（TypeScript 7 全仓严格类型检查）
   - `antd doctor` 与 `antd lint`（B 端 `apps/console` 的 Ant Design v6 规范与废弃属性检查）
2. **纯单元测试（`*.test.ts`，Vitest 5，毫秒级）**：
   - 覆盖 `packages/domain`（UTC 边界、倒计时、CommonMark XSS 净化）、`packages/api-client`（CSRF 中间件、RFC 9457 解码、城市头隔离）、Zod Schema 与复杂状态转换。
3. **组件与交互集成测试（`*.test.tsx`，Vitest 5 + Testing Library + MSW v3）**：
   - 覆盖复杂表单（动态报告表单、`fieldErrors` 回填）、Base UI 弹窗/下拉无障碍交互（优先使用 **Vitest Browser Mode** 验证真实焦点与浮层行为，避免 jsdom 失真）、乐观更新与 409 冲突提示。
   - 网络层统一通过 **MSW v3** 拦截，禁止在测试中随意 `vi.mock('fetch')` 或 mock 内部实现细节。
4. **端到端测试（`e2e/*.spec.ts`，Playwright）**：
   - 针对核心高价值链路编写稳定 E2E，覆盖登录与 CSRF 轮换、多城切换与车库筛选 URL 还原、凭证上传与报告提交、审核工作台两项合规确认与 409 冲突、竞拍出价与延时刷新。

### 2. 测试可读性准则
- **一个测试文件只测一个清晰关注点**，禁止出现几百行的杂烩测试文件。
- **一个 `it` / `test` 只验证一个行为**，描述使用清晰中文写明“在什么条件下应产生什么可观察结果”，内部使用空行清晰分隔 Arrange / Act / Assert。
- 组件测试优先按用户可见语义定位元素（`getByRole`、`getByLabelText`、`getByText`），仅在无语义控件时使用 `data-testid`，禁止耦合 CSS 类名或 DOM 层级结构。

---

## 七、任务交付前自检清单（Agent Checklist）

每次完成编码或重构任务、向用户汇报结果前，必须逐项确认：

- [ ] **全链路检查通过**：依次执行 `pnpm api:check`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`，全部零报错通过。
- [ ] **C 端视觉与原生体验达标**：遵循 Warm Native 规范（无硬编码色值、无多余白框堆叠、亮暗主题对比度达标 WCAG AA），Motion 动效均尊重 `prefers-reduced-motion`，移动端（390×844）悬浮底栏、吸底操作栏与安全区无遮挡且无横向溢出。
- [ ] **无禁用技术栈**：未引入 Axios、ESLint、Prettier、Webpack、Redux、React Hook Form、Moment.js、CSS-in-JS、TS `enum`、`any` 及冗余手写 `useMemo`/`useCallback`/`forwardRef`。
- [ ] **包与端边界干净**：`packages/*` 无反向依赖；`apps/web` 与 `apps/console` 零交叉引用；管理端未发送 `X-City-Code`。
- [ ] **契约与错误闭环完整**：无手写后端 DTO 类型；写请求完整走 SPA CSRF；表单接通 RFC 9457 `fieldErrors`；B 端版本写操作正确回传 `expectedVersion` 并处理 409。
- [ ] **安全与合规到位**　无 `dangerouslySetInnerHTML`。私有凭证和实拍未落本地持久化缓存且释放 Blob URL。内容合法、发布授权两项确认默认不勾选且不可一键绕过。
- [ ] **注释到位且克制**：跨包公共 API 有中文 TSDoc，关键安全/并发/时区/CSRF 决策有 `Why` 注释，无废话注释。
- [ ] **边界未越界**：严格遵守当前阶段交付范围，未提前偷跑未安排的页面或接口联调。
