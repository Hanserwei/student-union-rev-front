# DESIGN.md — Student Union 视觉与移动端交互设计规范

本文件是 `student-union-frontend` 仓库的**统一 UI/UX 设计与风格约束**。所有 AI Agent 与开发者在编写任何页面、布局或共享组件前，必须与 [AGENTS.md](./AGENTS.md) 一并阅读并严格遵循本规范，确保跨阶段、跨功能模块的界面风格高度一致。

> **核心定位**：
> - **C 端（`apps/web`）**：**手机用户为主（Mobile-First）**，以 `375px–430px` 单手拇指操作作为第一设计基准，优雅向上适配平板与桌面端。
> - **B 端（`apps/console`）**：**桌面高频操作为主（企业中后台）**，遵循 `antd design.md` 设计规范，采用 Ant Design v6（`antd`）+ `@ant-design/icons` + `@ant-design/cssinjs` 并辅以 Tailwind v4 布局工具类，通过 `ConfigProvider` 亮暗算法同步主题。

---

## 一、品牌美学与风格红线

1. **气质关键词**：**克制、高信噪比、原生级移动体验（Editorial Utility）**。让内容本身（封面、价格、地标、标签、报告正文）成为主角，界面退居其后。
2. **严格禁止的视觉反模式**：
   - ❌ 禁止把桌面网页直接挤进手机屏（如 40px+ 巨型落地页标题、宽大留白、横向溢出滚动条）。
   - ❌ 禁止廉价营销/AI 模板审美（禁止紫粉彩虹渐变、霓虹外发光、重阴影浮夸卡片、满屏装饰性插画、用 Emoji 充当功能图标）。
   - ❌ 禁止在 `apps/*/src/styles.css` 中按页面堆砌手写语义 CSS 类（如 `.listing-card`、`.probe-details`）；除 `packages/ui` 的全局 `@theme` Token 与极少数移动端全局基线规则外，一律使用 **Tailwind CSS v4 工具类** 与 `@student-union/ui` 组件组合。
   - ❌ 禁止无样式的裸原生 `<select>` / 裸 `alert()` / 整页白屏旋转菊花加载。

---

## 二、设计令牌（Color / Typography / Surface / Safe Area）

### 1. 语义色板（基于 `packages/ui/src/styles/globals.css` OKLCH 体系）
所有颜色必须通过语义化 CSS 变量与 Tailwind 语义色使用，**严禁在业务代码中硬编码 `#hex` / `rgb()` / 任意色阶**：

| 语义 Token | 用途 | 业务映射 |
| --- | --- | --- |
| `--background` / `--card` | 页面画布 / 信息卡片分层 | 亮色为柔和浅灰底 + 纯白卡；暗色为深炭石板灰底 + 浅一级灰卡（禁用纯黑 `#000`） |
| `--foreground` / `--muted-foreground` | 主正文 / 次级元信息 | 正文与底色对比度 ≥ 4.5:1（WCAG AA） |
| `--primary` | 主行动按钮、当前选中态、关键链接 | 冷静钴蓝；单屏主 CTA 按钮不超过 1 个 |
| `--success` | 正向可用与合规核验 | `OPEN`（营业中）、`verifiedBadge`（已核验）、审核通过 |
| `--warning`（须补齐至 `globals.css`） | 柔和提醒与过渡态 | `RESTING`（休息中）、待审核、竞拍最后 60 秒延时窗、置顶/New 轻标 |
| `--destructive` | 危险动作与错误态 | 驳回、下架、取消竞拍、表单校验错误 |
| `--muted` / `--accent` / `--border` | 标签胶囊底色、按压高亮、细分隔线 | 边框克制使用 `1px solid var(--border)`，避免厚重黑线框 |

### 2. 字体与手机端字号阶梯
- **字体族**：中文优先系统无衬线栈（`--font-sans`）；档案编号（`CD-101`）、`traceId` 使用 `--font-mono`。
- **数字排版**：所有价格、积分、编号、倒计时、日期、统计数字**必须**附加 `tabular-nums`，避免滚动或倒计时跳动。
- **字号阶梯（C 端手机优先，禁止越级使用大标题）**：
  - 一级页面标题：`text-xl font-semibold tracking-tight`（20px，桌面端至多 `md:text-2xl` 24px）
  - 详情主标题 / 卡片花名：`text-base font-semibold leading-snug`（16px）
  - 正文段落：`text-[15px] leading-relaxed`（15px，阅读舒适不显局促）
  - **表单输入控件（`<input>` / `<textarea>` / `<select>`）**：移动端**严禁小于 `text-base`（16px）**，防止 iOS Safari 聚焦时强制放大页面。
  - 次级信息（地标、时间、计数）：`text-xs text-muted-foreground`（12px）
  - 紧凑微标签（Badge / Tag）：`text-[11px] leading-none whitespace-nowrap`

### 3. 圆角与间距节奏
- 卡片：`rounded-xl`（12px），内边距手机端 `p-3`–`p-4`（12–16px），避免大留白吞噬手机可视面积。
- 按钮与输入框：`rounded-lg`（10px）；标签与筛选胶囊：`rounded-full`。
- 底部抽屉（Bottom Drawer）：顶部 `rounded-t-2xl`，顶部居中放置 `h-1 w-10 rounded-full bg-muted-foreground/25` 拖拽提示条。
- 手机端页面水平边距统一为 `px-3.5 sm:px-6`（14px 起步，兼顾双列卡片宽度与边缘呼吸感）。

---

## 三、C 端移动端核心交互与布局壳层规范（`apps/web`）

### 1. Viewport 与刘海/手势安全区
- `apps/web/index.html` 必须配置 `viewport-fit=cover`：
  `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />`
- 根容器高度统一使用 `min-h-dvh`，弹层最大高度使用 `max-h-[90dvh]`。
- 所有吸顶栏须尊重 `env(safe-area-inset-top)`；所有吸底导航栏、吸底操作栏与底部 `DrawerContent` **必须**叠加 `pb-[env(safe-area-inset-bottom)]`，绝不被 iPhone 底部 Home Indicator 遮挡。
- 全局移动端触控打磨：禁用默认点击蓝框（`-webkit-tap-highlight-color: transparent`），按钮与卡片交互提供轻按压反馈（`active:scale-[0.98]` 或 `active:bg-muted`），绝不依赖 `:hover` 展示核心信息或动作。

### 2. 触控热区铁律
- 所有按钮、导航项、筛选触发器、清除按钮的最小点击热区 **≥ 44×44px**（`min-h-11 min-w-11`）；视觉上更小的图标/关闭按钮必须通过 padding 或伪元素扩大热区。
- 相邻可点控件间距 ≥ `8px`（`gap-2`），防大拇指误触。

### 3. 壳层双形态（手机单手导航 ↔ 桌面居中适配）
- **一级页面（车库 `/`、专区 `/collections`、发现 `/discover`、我的 `/me`）**：
  - **吸顶顶栏（`h-13`，`bg-background/85 backdrop-blur-md border-b border-border/70`）**：
    - 左侧：**城市切换胶囊**（`MapPin` + 当前城市名 + 下拉箭头，点击弹出城市选择 Bottom Drawer）；
    - 中/右侧：**直达搜索入口**（点击进入 `/search`）+ 轻量主题切换或状态图标；顶栏总动作数 ≤ 3，保持极端清爽。
  - **移动端底部导航栏（`< md` 显示，`fixed inset-x-0 bottom-0 z-40`，`h-14` + 底部安全区）**：
    - 固定 4 个一级 Tab：`车库`、`专区`、`发现`（聚合公告/娱乐/FAQ）、`我的`（Phase F1 未接账号前展示城市/外观/帮助与登录待开放轻量入口，不越界调未安排接口）。
    - 主内容区底部必须预留 `pb-[calc(4.5rem+env(safe-area-inset-bottom))]`，确保列表最末项不被底栏遮挡。
  - **桌面端（`md:` ≥ `768px`）**：隐藏底部 Tab Bar，4 个一级导航项无缝并入顶部导航栏；主内容区居中限宽（列表页 `max-w-5xl`，详情阅读页 `max-w-2xl`）。
- **二级详情与子流程页（档案详情、专区详情、搜索页、公告/娱乐/FAQ 详情、报告详情）**：
  - 隐藏底部 Tab Bar，顶栏切换为**二级返回头**（左返回按钮 + 中截断标题 + 右侧主辅助动作如分享/收藏）；
  - 需要高频动作的详情页（如档案详情联系入口、竞拍出价）可将主 CTA 固定在**吸底安全区操作栏**。

### 4. 弹层与筛选交互规范
- **移动端一律用底部抽屉（`Drawer`）承接复杂选择**（城市切换、车库高级筛选、排序选择、分享/联系确认）；仅在极简二次确认或桌面端使用居中 `Dialog`。
- **筛选条两层结构**：
  - 外层：吸顶紧凑横滑胶囊栏（排序切换、行政区快选、快捷标签 `quickTagCode`、`高级筛选` 入口带已选数量角标），横向滑动隐藏滚动条并支持顺滑惯性滚动；
  - 内层（Drawer）：按后端 `FilterPanel` 分组展示（行政区单选、营业状态单选、各标签组清晰标注“同组多选 OR / 跨组叠加 AND”的直观已选计数），底部吸底双按钮（`重置` + `应用筛选`）。

---

## 四、核心页面视觉与数据投影约定

### 1. 档案卡片（`ListingCard`）
- **栅格布局**：手机端默认 **2 列紧凑网格（`grid-cols-2 gap-3`）**，平板 `sm:grid-cols-3 sm:gap-4`，桌面 `lg:grid-cols-4`。
- **封面规范**：固定 `aspect-[3/4]` 竖图容器（`overflow-hidden rounded-t-xl bg-muted`），图片 `object-cover` 懒加载（`loading="lazy"`）并带破图/空图兜底占位（绝不把非图片 URL 渲染成破损图）。
- **角标克制（最多 2 处）**：左上角半透明暗底胶囊显示编号 `displayCode`（`font-mono text-[11px]`）+ 认证小图标（`verifiedBadge`）；右上角显示营业状态小胶囊/圆点（`OPEN` 绿 / `RESTING` 琥珀 / `UNKNOWN` 灰）。
- **文字区（严格 3 层，信息密度均衡且等高）**：
  1. 花名（`stageName`，单行截断）+ 起步价（`¥800 起`，`minPriceAmount == null` 显示 `面议`）；
  2. 行政区 · 地标（`districtName` / `landmark`，单行截断 `text-xs text-muted-foreground`）；
  3. 最多展示 2–3 个轻量标签，超出折叠为 `+N`，避免撑爆卡片高度。

### 2. 档案详情页（`/listings/$displayCode`）
- **沉浸式媒体区**：手机端通栏 `aspect-[4/5]`（桌面限高居中）滑动图集，右下角浮标 `1 / N`；视频项带播放图标标识；点击任意项唤起 `Yet Another React Lightbox` 全屏手势缩放/视频播放。
- **结构化资料卡**：
  - 顶部汇聚：编号、花名、营业状态、`verifiedBadge` 与公开认证日期 `publicVerifiedOn`。
  - 资料网格（年龄、身高 `heightCm`、体重 `weightDescription`、罩杯 `cupDescription`、行政区/地标）：**凡后端返回 `null`/空字符串的字段必须直接隐藏，不渲染空的“—”卡片浪费手机空间**。
- **报价档位与联系入口**：档位按行清晰对齐价格与说明；联系入口仅展示经审核渠道，禁用项明确置灰并标明暂不可用，可用项支持外链安全打开或一键复制并弹出 Sonner 轻提示。
- **会员实拍卡（Phase F1 边界）**：根据 `realShotCount` 展示计数（如 `会员实拍 · 共 N 项`），未登录/F1 阶段明确展示会员专享锁态与引导说明，不越界发未授权下载请求。
- **公开报告区块**：展示关联档案的已核验公开报告摘要（置顶标、双项评分、凭证核验标、摘要正文），点击进入报告详情页阅读完整结构化字段与核验时间/公开署名。

### 3. 内容、搜索与专区页
- **生效通知条（`/public/notices/active`）**：位于车库页顶栏下方，采用柔和浅底细边单行条，可点击展开详情或外链，支持当前会话轻关闭，**禁止首屏强制弹窗阻断浏览**。
- **搜索页（`/search`）**：打开即聚焦输入框（`text-base` 防 iOS 放大），250ms 防抖请求 `/public/listings/suggest` 展示编号优先候选列表（点击直达详情），本地维护轻量搜索历史胶囊（可清空），回车/提交进入完整 `/public/listings/search` 分页结果并显示 `totalElements` 命中总数。
- **专区（`/collections` 与 `/collections/$slug`）**：横向入口卡与专区列表均展示封面、标题、简介、匹配档案数 `matchingCount`；进入专区详情后复用统一的 `ListingCard` 网格与分页控件。
- **发现频道（公告 / 娱乐 / FAQ）**：
  - 顶部清爽分段切换（公告 / 娱乐 / 常见问答）；
  - 公告：置顶角标 + `isNew`（72h 内）轻徽章 + 发布时间；详情页渲染 `<CommonMark>` 正文与站内关联档案 `referencedListingCodes` 跳转卡片；
  - 娱乐：置顶精选 `featured` 横滑卡 + 后端动态 `categories` 分类胶囊 + 普通分页列表；详情页支持 `<CommonMark>` + 附带媒体画廊与外链；
  - FAQ：顶部实时关键词检索（`?q=`）+ 分类胶囊 + 可折叠问答面板 + 单条链接一键复制分享。

### 4. 分页与四态完备铁律
- **分页交互**：移动端优先使用清晰的「上一页 / 第 X / Y 页 / 下一页」或「加载更多」触控友好分页器（按钮高度 ≥ 44px），并与 URL Search Params（`page`）严格同步，支持刷新与返回不丢位置。
- **所有异步数据区块必须完整实现四态**：
  1. **加载态**：使用与真实卡片同比例的 `Skeleton` 骨架屏，杜绝布局抖动（CLS）；
  2. **空态**：简洁单色图标 + 清晰中文原因 + 明确恢复按钮（如“清空筛选条件”或“切换其他城市”）；
  3. **错误态**：基于 `ApiProblemError` 展示安全文案 + 一键重试；5xx 错误额外展示可点击复制的 `traceId`；
  4. **正常态**：所有长文本做好 `line-clamp-*` 或 `truncate` 防撑破，图片懒加载且带加载失败兜底。

---

## 五、B 端企业中后台规范（`apps/console`）

- **设计体系与主题同步**：B 端严格遵循 `antd design.md` 企业中后台设计规范，组件层采用 **Ant Design v6 (`antd`) + `@ant-design/icons` + `@ant-design/cssinjs`**，Tailwind CSS v4 仅承担网格、间距与响应式布局辅助（在 `apps/console/src/styles.css` 顶部声明 `@layer theme, base, antd, components, utilities;` 并配合 `<StyleProvider layer>` 保障样式层优先级可控）。
- **亮暗模式与 Token 体系**：应用壳层通过 `ConfigProvider` 的 `theme` 配置统一驱动视觉——亮色模式使用 `theme.defaultAlgorithm`，暗色模式使用 `theme.darkAlgorithm`，与 `document.documentElement.dataset.theme` 及持久化外观状态保持严格同步；静态反馈统一经由 `<App>` 上下文获取，禁止绕过 Token 手写零散覆盖样式或使用 Ant Design v5 已废弃属性。
- **壳层与城市隔离**：桌面端保持左侧可折叠侧栏（`Layout.Sider` + 分组 `Menu`）+ 顶部面包屑（`Breadcrumb`）与外观/会话操作区 + 内容区高密度表格（Ant Design `Table`）/分屏工作台，窄屏自动响应式适配；严禁在管理端显示 C 端风格的全局城市头切换器（管理端城市筛选只能出现在具体列表/表单的显式 `cityCode` 控件内）。
- **合规审核工作台**：审核工作台采用左右分屏（左：私有凭证/实拍安全预览区；右：资料核对 + 三项默认未勾选的合规确认框 + 决策理由栏）。
- B 端总览使用 `@ant-design/plots` 绘制统计图表，颜色随控制台主题切换。环形图按互斥分项表示占比，提示框展示接口原值。Canvas 不可用时，以表格呈现相同的数据。
- **规范校验**：所有 B 端组件迁移与新增页面须使用 `@ant-design/cli`（`antd info <Component>`、`antd doctor`、`antd lint`）校验 v6 API 与无障碍规范。

---

## 六、设计验收自检（每个前端功能 PR 必查）

- [ ] **375×812 / 390×844 手机视口零横向滚动**，文字无截断重叠，卡片对齐清爽。
- [ ] **所有手机端按钮/胶囊/图标点击热区 ≥ 44×44px**，输入框字号 ≥ 16px，吸底元素含 `safe-area-inset-bottom`。
- [ ] **亮色与暗色模式均已验证**，状态色与文本对比度清晰，无硬编码色值。
- [ ] **Skeleton / 空态 / 错误态（含 5xx `traceId`）四态完备**，所有可空字段缺值时不显破损或空白占位。
- [ ] **Playwright 已在移动端视口（390×844，开启触控）下通过核心路径冒烟**。
