# DESIGN.md — Student Union 视觉与移动端交互设计规范

本文件是 `student-union-frontend` 仓库的**统一 UI/UX 设计与风格约束**。所有 AI Agent 与开发者在编写任何页面、布局或共享组件前，必须与 [AGENTS.md](./AGENTS.md) 一并阅读并严格遵循本规范，确保跨阶段、跨功能模块的界面风格高度一致。

> **核心定位**：
> - **C 端（`apps/web`）**：**手机用户为主（Mobile-First）**，以 `375px–430px` 单手拇指操作作为第一设计基准，优雅向上适配平板与桌面端。
> - **B 端（`apps/console`）**：**桌面高频操作为主（企业中后台）**，遵循 `antd design.md` 设计规范，采用 Ant Design v6（`antd`）+ `@ant-design/icons` + `@ant-design/cssinjs` 并辅以 Tailwind v4 布局工具类，通过 `ConfigProvider` 亮暗算法同步主题。

---

## 一、C 端视觉基线 · Warm Native

以 Airbnb 的画廊留白和 iOS 的层级、触感为参考。暖白画布承托封面与正文，暖珊瑚莓红（Warm Coral Rose）标出当前选择和关键行动。暗色独立调校，保留暖炭灰层次与柔亮的莓红色。

1. **先看内容，再看容器**。封面、标题和价格直接排在画布上。用间距、字重和对齐组织信息，避免在每个区块外叠加白底、描边和阴影。
2. **相关项合并成组**。设置、资料和菜单采用 iOS Inset Grouped 样式。浅暖灰圆角底容纳整组，组内行透明，必要时从正文起点加细分隔线。组间用留白分开。
3. **浮层有明确高度**。轻微漫反射阴影只用于独立卡面或浮起控件。毛玻璃用于吸顶、悬浮导航和遮罩，底色本身要足以保证文字可读。避免霓虹光晕、彩虹渐变、重投影与纯黑底。
4. **手机优先**。内容随宽度自然换行或截断。图标统一使用 Lucide，按钮具备可访问名称。禁用裸 `<select>`、`alert()` 和整页加载转圈。
5. **风格归属**。色板、圆角、阴影和原子组件放在 `packages/ui`。业务层只组合 Tailwind v4 语义工具类与共享组件。`apps/web/src/styles.css` 仅保留入口、扫描范围与全局壳层尺寸，禁止堆积页面样式。

---

## 二、C 端设计令牌

### 1. 颜色与表面

以 `packages/ui/src/styles/globals.css` 为 OKLCH 色板的唯一来源。亮暗两套主题均须覆盖正文、提示、选中及状态文字。前景与对应背景的对比度至少为 **4.5:1（WCAG AA）**。禁止在组件中写入色值或任意色阶。

| 语义 Token | 亮色与暗色处理 | 使用约定 |
| --- | --- | --- |
| `--background` / `--foreground` | 微暖近白与深暖炭灰，暗色为暖曜石与柔白 | 画布与主正文 |
| `--surface-subtle` / `--muted` / `--muted-foreground` | 浅暖石膏灰或提亮的暖灰 | 分组、骨架、次要文字及输入提示 |
| `--card` / `--surface-elevated` / `--popover` | 暗色按画布、分组、独立卡面、浮层逐级提亮 | 卡面与弹层使用配套前景色，防止暗色层级粘连 |
| `--primary` / `--primary-soft` | 明亮环境用深珊瑚莓红，暗色用柔亮珊瑚和低明度莓红底 | 主行动、链接和当前选项。主按钮配 `--primary-foreground`，浅底文字配 `--primary-soft-foreground`。单屏突出一个主行动 |
| `--destructive` | 偏朱橙的警示红，与莓红拉开色相和明度 | 危险操作、校验错误和驳回，配明确文案或图标 |
| `--success` / `--warning` | 翡翠绿与暖琥珀 | 营业中、核验通过 / 休息中、待审核、竞拍延时。徽章用各自的 `-soft` 与 `-soft-foreground` |
| `--secondary` / `--accent` / `--border` / `--input` / `--ring` | 暖中性层级与清晰的焦点色 | 标签、按压、必要分隔、输入边界与键盘焦点 |
| `--glass` / `--highlight` / `--scrim` | 半透明玻璃、迎光细边与遮罩 | 浮动底栏、弹层与抽屉。媒体角标独立使用 `--media-scrim` 和配套前景色 |
| `--shadow-card` / `--shadow-float` / `--shadow-nav` | 叠加小范围接触阴影与大范围环境阴影，暗色加深投影并保留微光描边 | 分别用于独立卡面、浮层和悬浮导航，禁止逐行投影 |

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

- 手机页面水平边距用 `px-3.5 sm:px-6`，组内留白 12–16px，分组之间留 16–24px。
- 输入和常规按钮用 `rounded-lg`，封面用 `rounded-xl`，分组用 `rounded-2xl`。城市、搜索、导航、筛选和微标签用 `rounded-full`。
- 底部抽屉用 `rounded-t-3xl`、居中手势条和 `shadow-float`，支持滑动收起及键盘关闭。

---

## 三、C 端原生壳层与交互（`apps/web`）

### 1. 视口、安全区与触控

- `apps/web/index.html` 配置 `width=device-width, initial-scale=1, viewport-fit=cover`。根容器用 `min-h-dvh`，抽屉和弹窗最高 `90dvh`，内容独立滚动。
- 全局关闭默认点击蓝框。按钮、导航项、筛选与清除动作至少 **44×44px**（`min-h-11 min-w-11`），相邻独立动作间距至少 8px。紧凑图标用内边距或伪元素补齐热区。
- 按压提供轻微缩放或底色反馈。键盘焦点用 `--ring` 的清晰轮廓，弹层关闭后焦点返回触发器。核心信息与操作始终可见，不依赖悬停。

### 2. 一级导航与二级返回头

- **一级页**固定为车库 `/`、专区 `/collections`、发现 `/discover`、我的 `/me`。路由决定选中态，筛选或分页参数变化不重置高亮。
- **手机吸顶栏**用半透明暖底与背景模糊，自然过渡到内容，去掉实线分割。左侧紧凑定位胶囊（图钉、可截断城市名、箭头）打开城市抽屉。中间是一体化药丸搜索入口，带搜索图标与柔和提示，整条点击进入 `/search`。右侧只保留轻量主题切换。顶栏与下方吸顶筛选共用 `--header-height`（4rem 加顶部安全区）。
- **悬浮胶囊底栏**在 `md` 以下固定居中，与屏幕边缘留空。用 `rounded-full bg-glass shadow-nav`、背景模糊与 1px 内高光。四个等宽入口同时展示图标和文字，选中项以主色、字重、滑动浅底及 `aria-current` 标识。
- **底部占位**由 `--nav-height`（4rem）和 `--nav-bottom`（0.875rem 加 `env(safe-area-inset-bottom)`）共同决定。一级页 `main` 使用 `--nav-clearance`，在两者之和上再留 1rem，滚到底时末项完整露出。
- **桌面**从 `md`（768px）起隐藏底栏并释放占位。顶栏三列，两边等宽，城市在左、胶囊主导航始终居中，搜索和主题在右。列表限宽 `max-w-5xl`，阅读页限宽 `max-w-2xl`。
- **二级页**撤下手机底栏，显示清爽的返回按钮和单行截断标题，手机左右预留等宽操作位，使标题居中。优先回到历史页，直达时回到车库。沉浸详情可将返回控件浮于媒体之上，仍需避开顶部安全区。

### 3. Motion 与减少动态效果

- 应用根部使用 `<MotionConfig reducedMotion="user">`。预设统一从 `apps/web/src/lib/motion.ts` 引入，禁止在组件中重复定义弹簧参数。
- 导航高亮用 `motion/react` 的 `layoutId` 和 `snappySpring`。手机和桌面分别使用独立标识，连续点按直接转向新目标，避免整栏或页面跟着移动。
- 面板内小幅归位用 `gentleSpring`。局部内容可用 `fadeUpVariants` 从下方 6px 淡入，透明度由 `fadeTransition` 在 160ms 内完成。避免整页入场、逐项排队与明显回弹。
- 按钮按下缩至约 0.98，释放后立即复位。抽屉位移仍由 Base UI 手势驱动。CSS 动画和缩放用 `motion-safe:` 限定，减少动态效果时直接更新位置，保留颜色、文字和焦点反馈。

### 4. 弹层与筛选交互规范
- **移动端一律用底部抽屉（`Drawer`）承接复杂选择**（城市切换、车库高级筛选、排序选择、分享/联系确认）；仅在极简二次确认或桌面端使用居中 `Dialog`。
- **筛选条两层结构**：
  - 外层：吸顶紧凑横滑胶囊栏（排序切换、行政区快选、快捷标签 `quickTagCode`、`高级筛选` 入口带已选数量角标），横向滑动隐藏滚动条并支持顺滑惯性滚动；
  - 内层（Drawer）：按后端 `FilterPanel` 分组展示（行政区单选、营业状态单选、各标签组清晰标注“同组多选 OR / 跨组叠加 AND”的直观已选计数），底部吸底双按钮（`重置` + `应用筛选`）。

---

## 四、核心页面视觉与数据投影约定

### 1. 无框画廊卡片（`ListingCard`）

- 封面四角独立圆润，文字区直接落在画布上。整卡不加白底、外框或投影，骨架屏与正式内容保持相同比例和间距。
- **栅格布局**：手机端默认 **2 列紧凑网格（`grid-cols-2 gap-3`）**，平板 `sm:grid-cols-3 sm:gap-4`，桌面 `lg:grid-cols-4`。
- **封面规范**：固定 `aspect-[3/4]` 竖图容器（`overflow-hidden rounded-xl bg-muted`），图片 `object-cover` 懒加载（`loading="lazy"`）并带破图/空图兜底占位（绝不把非图片 URL 渲染成破损图）。
- **角标克制（最多 2 处）**：左上角半透明暗底胶囊显示编号 `displayCode`（`font-mono text-[11px]`）+ 认证小图标（`verifiedBadge`）；右上角显示营业状态小胶囊/圆点（`OPEN` 绿 / `RESTING` 琥珀 / `UNKNOWN` 灰）。
- **文字区（严格 3 层，信息密度均衡且等高）**：
  1. 花名（`stageName`，单行截断）+ 起步价（`¥800 起`，`minPriceAmount == null` 显示 `面议`）；
  2. 行政区 · 地标（`districtName` / `landmark`，单行截断 `text-xs text-muted-foreground`）；
  3. 最多展示 2–3 个轻量标签，超出折叠为 `+N`，避免撑爆卡片高度。

### 2. 档案详情页（`/listings/$displayCode`）
- **沉浸式媒体区**：手机端通栏 `aspect-[4/5]`（桌面限高居中）滑动图集，右下角浮标 `1 / N`；视频项带播放图标标识；点击任意项唤起 `Yet Another React Lightbox` 全屏手势缩放/视频播放。
- **分组资料**：
  - 顶部汇聚：编号、花名、营业状态、`verifiedBadge` 与公开认证日期 `publicVerifiedOn`。
  - 资料网格（年龄、身高 `heightCm`、体重 `weightDescription`、罩杯 `cupDescription`、行政区/地标）：**凡后端返回 `null`/空字符串的字段必须直接隐藏，不渲染空的“—”卡片浪费手机空间**。
- **沉浸顶栏与吸底操作栏**。媒体可延伸至顶部，返回、收藏按钮使用高对比圆形浮底，滚离媒体后显示毛玻璃返回头与截断标题。价格摘要与主行动并排吸底，底栏内边距叠加 `env(safe-area-inset-bottom)`，正文另留完整操作栏高度及安全区。不得与一级导航叠放。
- **报价档位与联系入口**：档位按行清晰对齐价格与说明；联系入口仅展示经审核渠道，禁用项明确置灰并标明暂不可用，可用项支持外链安全打开或一键复制并弹出 Sonner 轻提示。
- **会员实拍区**：根据 `realShotCount` 展示计数（如 `会员实拍 · 共 N 项`），未登录时明确展示会员专享锁态与引导说明，不越界发未授权下载请求。
- **公开报告区块**：展示关联档案的已核验公开报告摘要（置顶标、双项评分、凭证核验标、摘要正文），点击进入报告详情页阅读完整结构化字段与核验时间/公开署名。

### 3. 内容、搜索与专区页
- **生效通知条（`/public/notices/active`）**：位于车库页顶栏下方，采用柔和浅底单行条，可点击展开详情或外链，支持当前会话轻关闭，**禁止首屏强制弹窗阻断浏览**。
- **搜索页（`/search`）**：打开即聚焦输入框（`text-base` 防 iOS 放大），250ms 防抖请求 `/public/listings/suggest` 展示编号优先候选列表（点击直达详情），本地维护轻量搜索历史胶囊（可清空），回车/提交进入完整 `/public/listings/search` 分页结果并显示 `totalElements` 命中总数。
- **专区（`/collections` 与 `/collections/$slug`）**：横向入口卡与专区列表均展示封面、标题、简介、匹配档案数 `matchingCount`；进入专区详情后复用统一的 `ListingCard` 网格与分页控件。
- **发现频道（公告 / 娱乐 / FAQ）**：
  - 顶部清爽分段切换（公告 / 娱乐 / 常见问答）；
  - 公告：置顶角标 + `isNew`（72h 内）轻徽章 + 发布时间；详情页渲染 `<CommonMark>` 正文与站内关联档案 `referencedListingCodes` 跳转卡片；
  - 娱乐：置顶精选 `featured` 横滑卡 + 后端动态 `categories` 分类胶囊 + 普通分页列表；详情页支持 `<CommonMark>` + 附带媒体画廊与外链；
  - FAQ：顶部实时关键词检索（`?q=`）+ 分类胶囊 + 可折叠问答面板 + 单条链接一键复制分享。

### 4. 我的与实体感会员卡

- 只用一张有实体感的会员卡承载身份与核心资产。以大圆角、细微高光和柔和 `shadow-card` 表现厚度。头像与名称在上，积分、权益等真实数据按主次排列。长名称截断，余额数字等宽，暗色保留清晰的卡面边缘。
- 未登录展示登录、注册引导。收藏、邀请、任务与外观偏好按用途归入 Inset Grouped 分组，统一行高、图标和文字起点。避免每个统计数字或操作都独占一张悬浮卡。

### 5. 分页与四态完备铁律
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
- **合规审核工作台**采用左右分屏。左侧安全预览私有凭证和实拍，右侧核对资料并填写决策理由。内容合法和发布授权分别使用独立的确认框，默认均未勾选。
- B 端总览使用 `@ant-design/plots` 绘制统计图表，颜色随控制台主题切换。环形图按互斥分项表示占比，提示框展示接口原值。Canvas 不可用时，以表格呈现相同的数据。
- **规范校验**：所有 B 端组件迁移与新增页面须使用 `@ant-design/cli`（`antd info <Component>`、`antd doctor`、`antd lint`）校验 v6 API 与无障碍规范。

---

## 六、设计验收自检（每个前端功能 PR 必查）

- [ ] **375×812 / 390×844 手机、768px 断点及桌面视口零横向滚动**，文字无截断重叠，卡片对齐清爽。
- [ ] **所有手机端按钮/胶囊/图标点击热区 ≥ 44×44px**，输入框字号 ≥ 16px，吸底元素含 `safe-area-inset-bottom`。
- [ ] **亮色与暗色模式均已验证**，状态与正文色对至少 4.5:1，无硬编码色值。
- [ ] 一级页末项滚动到位时与底栏留有间隔，二级页操作栏及抽屉避开手势区。启用减少动态效果后，高亮切换无平移。
- [ ] **Skeleton / 空态 / 错误态（含 5xx `traceId`）四态完备**，所有可空字段缺值时不显破损或空白占位。
- [ ] **Playwright 已在移动端视口（390×844，开启触控）下通过核心路径冒烟**。
