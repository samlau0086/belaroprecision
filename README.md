# Belaro Precision — Astro 企业网站

## 1. 项目简介与当前状态

面向工业 OEM 客户的响应式 B2B 网站，使用 Astro 和原生 CSS，包含企业展示页面和 RFQ（询价）表单。开发文档使用简体中文，网站业务页面提供英文与简体中文静态版本；Blog 使用 WPML 已发布的英中文章。

网站采用静态输出；构建时生成 `/zh-cn/` 下的中文业务页面。页面以英文原文作为 `src/data/site-zh-cn.generated.json` 的映射键，中文文案集中维护在该词典中；页面模板中的英文原文或现有语义键无需逐页维护第二套中文 JSON。中文页面开发模式通过词典映射显示，静态构建后也会对页面可见文案和常用属性执行同一映射。内部业务链接按当前语言增加 `/zh-cn/` 前缀。脚本、样式、代码及表单提交值保持稳定英文值；Blog 正文仍只使用 WPML 已发布的中文译文，不以本地页面词典替代。构建时还通过 GraphQL 从独立 WordPress 服务生成 Blog 文章列表和详情页，浏览器读取公开评论和投票，并通过同一端点提交询价与评论。当前仓库不包含完整 WordPress 站点、数据库或后台管理系统，仅包含配套 MU 插件；Blog 投票插件会在 WordPress 数据库中创建独立评论投票表。制造、报价、检验和交付流程属于页面介绍内容，不代表本仓库实现了相应业务系统，也不构成对企业实际能力的验证。

### 全站中文与语言切换（2026-12-06）

21 个业务与政策页的路由映射维护在 `src/lib/site-paths.mjs`，英文路径不变，中文使用 `/zh-cn/` 前缀，例如 `/zh-cn/about/`。`src/pages/zh-cn/index.astro` 与 `src/pages/zh-cn/[...path].astro` 复用对应英文页面模板，页面根据当前路径选择语言包。页头下拉菜单按当前页面在对应中英文版本之间切换，英文入口始终返回无语言前缀的英文地址，中文入口始终使用 `/zh-cn/`；下拉图标与文字在同一 flex 行内垂直居中。

中文页的品牌首页、导航、页脚和正文业务链接保留中文前缀，并保留查询参数及锚点；不改写图片、CSS、字体、附件、外链或未知路由。语言菜单中的 English 入口始终指向英文版。页面的 `lang`、Canonical、hreflang 与 Open Graph locale 对应当前语言。表单选项的显示文案可翻译，但提交值保持原文；脚本及代码不做字符串替换。Blog 只本地化公共导航等界面，正文与其语言关联仍由 WPML 管理，不盲目生成文章的中文链接。第三方客服界面和脚本动态生成的提示不属于静态文案转换，需在各自组件中维护。

中文文案统一在 `src/data/site-zh-cn.generated.json` 维护，键为完整英文原文，值为对应中文；已有模板的英文内容可由构建流程自动映射，新增页面不需要增加一组逐页中文文件。新增文案时按页面运行结果补齐英文原文映射，并注意句子变动会影响对应词条匹配；数字、材料型号、法定名称和表单提交值需单独审核，不能将自动翻译结果直接视为企业事实确认。`src/locales/en/` 是当前模板的英文基准文案数据，不再要求维护对应的中文目录。执行 `node --test tests/site-i18n.test.mjs` 验证开发模式、21 个中文业务路由、桌面/手机切换、静态构建、SEO、资源地址、博客正文保护及表单值；构建测试使用隔离的本地 GraphQL 模拟，不代表真实 WordPress 联调或生产部署。

含 `<em>`、`<strong>` 等内联格式的标题/段落可用整句词典键，格式边界以 `[[em_0]]...[[/em_0]]` 保存；需要换行时使用 `[[br]]`。About 页的复合标题使用 `createPageI18n().formatted()` 一次匹配整句，再由模板输出普通文本、`<br>` 与 `<em>`，开发模式无需等待构建。

`formatted()` 同时处理带单个 `[[br]]` 和不带换行的单个 `em_0` 强调标题；英文标题保留词间空格，中文保留词典中的强调位置。执行 `node --test tests/formatted-i18n.test.mjs` 检查这两种结构的中英文解析，防止格式标记作为可见文字输出。

本说明于 **2026 年 11 月 4 日**根据工作区代码和配置核查。原文中的历史联调记录保留于后文，并单独标注其验证边界。**2026 年 11 月 25 日**完成 Blog 静态 slug 详情页、构建期正文清理、列表骨架屏与评论投票降级处理，相关验证记录见第 10 节。

## 2. 技术栈与依赖

| 项目 | 实际配置与用途 |
| --- | --- |
| 前端框架 | Astro；`package.json` 声明 `^5.7.0`，锁文件及本地安装为 `5.18.2` |
| 语言与模块 | Astro 模板、TypeScript、JavaScript ESM；WordPress 配套代码使用 PHP |
| 构建工具 | Astro CLI，底层 Vite `6.4.5`（锁文件版本） |
| 包管理器 | npm，存在 `package-lock.json`，锁文件格式为 3 |
| 样式 | 原生全局 CSS、组件局部样式、CSS 自定义属性；未使用 UI 框架 |
| 国旗与电话区号 | `flag-icons`：声明 `^7.6.0`、锁定 `7.6.0`；`libphonenumber-js`：声明 `^1.13.15`、锁定 `1.13.15` |
| 构建期 HTML 处理 | `linkedom` 用于 Blog 正文白名单清理和 Agent Markdown 正文提取，`turndown` 将 HTML 转为 Markdown；仅在构建和测试阶段使用 |
| TypeScript 配置 | 继承 `astro/tsconfigs/strict`，定义 `@/*` 到 `src/*` 的别名；TypeScript `5.9.3` 为间接依赖 |
| 外部后台 | WordPress、Gravity Forms、WPGraphQL、WPGraphQL for Gravity Forms；附件还需要 WPGraphQL Upload |
| 测试 | Node.js 内置 `node:test`、`node:assert/strict`；浏览器测试使用 Playwright 和 Chromium |

项目没有独立的 Node.js 后端框架、SSR 适配器、ORM、数据库连接配置或站内用户认证。WordPress 用作表单和 Blog 内容后台；除 Blog 文章、分类与评论外，展示内容直接写在 Astro 文件中。RFQ 和 Blog 均使用公开匿名 GraphQL 请求，不携带 WordPress 登录凭证。评论投票表由 WordPress MU 插件通过 `dbDelta` 按版本创建，不由 Astro 直接连接。

## 3. 目录结构

```text
.
├── AGENTS.md                 # 项目开发规范
├── README.md                 # 项目说明与核查记录
├── package.json              # 依赖与 dev/build/build:pages/preview 脚本
├── package-lock.json         # npm 依赖锁文件
├── astro.config.mjs          # 站点地址及静态输出配置
├── tsconfig.json             # TypeScript 严格配置及路径别名
├── src/
│   ├── config.ts             # 站点公开信息、GraphQL 地址、表单字段映射
│   ├── layouts/BaseLayout.astro # 页面外壳、SEO、字体、移动导航脚本
│   ├── pages/                # 首页及服务、零件、行业、质量、企业和询价页面
│   ├── components/           # 页头、页脚、轮播、零件示意图及表单字段等
│   ├── assets/images/        # 交由 Astro 构建优化的 WebP 摄影原图
│   ├── data/                 # Machined Parts 分类、评审内容与 images.ts 图片映射
│   ├── locales/              # en/ 与 zh-cn/ 页面级 JSON 语言包及 common.json
│   ├── lib/page-i18n.ts      # 语言识别、语言包读取、插值与内部链接本地化
│   ├── lib/                  # 国家数据、GraphQL 请求构造与结果解析
│   └── styles/global.css     # 全局样式和响应式规则
├── tests/                    # 表单单元测试及浏览器测试
├── wordpress/mu-plugins/     # 上传兼容与 Turnstile 校验插件
├── .astro/                   # Astro 生成目录，Git 忽略
├── dist/                     # 静态构建产物，Git 忽略
└── node_modules/             # 本地依赖，Git 忽略
```

已新增 `.github/workflows/deploy.yml`、`Dockerfile`、`compose.yaml`、`deploy/`、`.env.example` 和 [VPS 部署指南](docs/DEPLOYMENT.md)，用于 GitHub Actions 通过 SSH 私钥部署 Docker 静态站点。当前没有 CHANGELOG.md 或嵌套 AGENTS.md。

## 4. 已有页面与功能边界

公共内容容器 `.container` 在 701px 及以上使用 `width: min(1400px, calc(100% - 48px))`，居中且保留两侧各 24px 边距；700px 及以下沿用 `min(100% - 36px, 560px)`。这里的 1400px 为宽度上限，不是强制最小宽度。Blog 英中列表、分类归档、详情正文与评论区也采用 1400px 内容上限，外层最大 1448px（含左右各 24px 内边距）；标题区与全宽 Hero 的内部容器同步对齐。Blog 移动端边距保持不变；ACF 显式选择的 `wide` 仍为最大 1440px，`full_width` 仍铺满页面。源码样式回归检查：`node --test --test-name-pattern '公共|源码' tests/content-width.test.mjs`；成功构建后执行完整检查：`node --test tests/content-width.test.mjs`。

网站品牌名称统一使用 **Belaro Precision**，不得简称为 Belaro；全大写场景使用 **BELARO PRECISION**。该约定适用于页面正文、导航链接、栏目标题、SEO 描述、无障碍文案及装饰水印；页头和页脚可保留上下两行组成的完整品牌标志。域名、邮箱、资源路径、接口名称和已有浏览器存储键保持原值，不属于品牌展示简称。WordPress 文章内容由后台维护，发布时也应遵循此命名约定。构建后执行 `node --test tests/brand-name.test.mjs`，检查源码和所有 HTML 页面的品牌展示。

页眉和页脚品牌图标统一使用 `public/belaroprecision-logo.webp`，桌面端以 80×56px、700px 及以下以 64×48px 显示；使用 `object-fit: cover` 等比放大并裁去原图上下留白，保留完整图案和右侧 BELARO / PRECISION 文字。页脚图标使用白底承托，以保持深色背景下的辨识度。

| 路由 | 当前实现 |
| --- | --- |
| `/` | 首页，按首屏定位、采购需求匹配、核心服务、代表性零件、能力概览、质量检验、目标应用、合作流程、FAQ 与询价入口组织 |
| `/machined-parts/` | 六类按图加工零件展示、应用方向、工艺归类、图纸评审要点、询价准备资料和 FAQ；三项需求评审均配图，Quantity & delivery 复用 Production 的分隔托盘批量零件图；零件图片为代表性视觉参考，不代表客户案例或库存产品 |
| `/services/` | CNC 铣削、车削及小批量生产介绍；锚点为 `milling`、`turning`、`production` |
| `/services/cnc-machining/` | CNC 综合加工服务与 Google Ads 落地页：首屏报价入口、无固定 MOQ 与附条件的 24 小时回复目标、工艺与零件示例、质量评审、四步合作流程、FAQ 和页内 RFQ |
| `/services/production/` | OEM 与小批量生产专页，包含需求对齐、生产流程、重复订单、检验要求和项目讨论入口 |
| `/services/cnc-milling/` | 独立 CNC Milling 服务页，包含 3-Axis CNC Machining、3+2 CNC Milling、Simultaneous 5-Axis CNC Machining、典型零件、图纸评审、材料与表面要求、合作流程、FAQ 和页内 RFQ；页头、正文及页脚询价入口均锚定本页 `#rfq-form`，默认预选 CNC Milling，可手动更改 |
| `/services/cnc-turning/` | 独立 CNC Turning 服务页，包含典型零件、图纸评审、材料与表面要求、合作流程、FAQ 和车削询价入口；5 张用户交付图位于 `src/assets/images/pages/cnc-turning/`，Hero 使用现有图作等比裁切背景，正文完整等比展示。共享磨削轴颈图已接入；Quantity & repeat orders 复用螺纹接头小批量包装图，四项评审均配图，详见 [图片需求与接入记录](docs/image-requirements/cnc-turning.md) |
| `/materials/aluminum-cnc-machining/` | 铝合金 CNC 加工页，包含加工能力、牌号、典型零件、加工工艺、公差与质检、表面处理、订单生产、FAQ 和页内图纸 RFQ；桌面与移动端 Materials 下拉菜单及页脚提供入口 |
| `/materials/stainless-steel-cnc-machining/` | 不锈钢 CNC 加工页，包含加工能力、303/304/316/316L/17-4 PH 询价牌号、典型零件、加工工艺、公差与质检、表面处理、订单生产、FAQ 和页内图纸 RFQ |
| `/materials/brass-cnc-machining/` | 黄铜独立页，重点说明 C360 含铅要求、螺纹与密封接口、毛刺、镀层与最终尺寸 |
| `/materials/carbon-alloy-steel-cnc-machining/` | 碳钢与合金钢独立页，重点说明 1018/1045/4140、材料状态、热处理顺序、硬度与防锈 |
| `/materials/titanium-cnc-machining/` | 钛材独立页，重点说明 Grade 2/5、追溯、薄壁与刀具可达性、表面验收和资质边界 |
| `/materials/engineering-plastics-cnc-machining/` | 工程塑料独立页，重点说明使用环境、具体牌号与填充、尺寸稳定性、功能配合和清洁包装；已接入 16 张 AI 示意图，Hero 背景、正文等比；导向件图已补齐，详见[接入记录](docs/image-requirements/engineering-plastics-cnc-machining.md#实际接入记录) |
| `/services/secondary-processes/` | 配套工艺专页，说明通过东莞及深圳供应商网络协调磨削、热处理、表面处理及其他二次工艺的方式、询价资料和能力边界 |
| `/industries/` | 自动化、工业机械、液压/气动、实验室与测试设备四个目标领域的应用说明、应用场景示意图、零件分类链接、图纸评审重点、加工与配套工艺入口、RFQ 清单及 FAQ；不代表已有客户关系或行业认证 |
| `/quality/` | 图纸与材料确认、公差可行性、检测方法与环节、文件范围、首件/抽检/全检约定、偏差处理、包装标识七项质量说明；设备与文件能力按项目核实，没有在线检验管理功能 |
| `/about/` | 法定英文名称、沙井所在地、业务身份、自有加工与外协范围、车间/设备/团队资料说明、OEM 订单配合、外协管理约定、邮箱与 WhatsApp、质量评审与 FAQ |
| `/contact/` | 询价字段、国家搜索、电话区号、材料自定义输入、单附件上传、Turnstile 与 GraphQL 提交 |
| `/blog/` | 构建时生成全部已发布英文文章的列表及分类链接；中文入口 `/zh-cn/blog/` |
| `/category/<slug>/` | 构建时生成分类归档，展示该分类全部已发布文章 |
| `/post/<slug>/` | 构建时按 WordPress slug 生成可索引的文章标题、摘要、Canonical 与安全清理后的正文；浏览器读取最多 100 条公开评论及独立投票汇总，支持层级回复和 up/down vote |
| `/blog/article/<slug>/`、`/blog/article/?slug=...` | 旧文章链接兼容入口，分别通过服务器重定向或浏览器替换至新路径 |
| `/privacy-policy/` | 询价数据、技术文件、第三方服务、跨境处理、保留与权利请求说明 |
| `/cookie-policy/` | 浏览器存储、字体/图片请求、安全服务及当前未启用广告与统计标签的说明 |
| `/terms-of-use/` | 网站使用、按图评审、询价与订单边界、图纸权属及定制件商业条款说明 |

公共组件包含桌面/移动导航、页脚、年份更新和章节标题。页头的 Capabilities 支持桌面端悬停/键盘聚焦下拉，并在移动菜单中展示 CNC Milling、3-Axis CNC Machining、3+2 CNC Milling、5-Axis CNC Machining、CNC Turning、Secondary Processes 和 OEM & Low-Volume Production 子链接；页头、移动菜单、页脚和首页均提供 Machined Parts 入口。轮播支持约 7 秒自动切换、前后按钮、分页、暂停、方向键和触摸滑动；悬停、内部焦点、页面隐藏或离开视口时暂停计时，减少动态效果的 CSS 会关闭过渡。禁用 JavaScript 时显示首张轮播；询价提交需要 JavaScript。

首页按九个业务模块组织：首屏定位、采购需求匹配、核心加工服务、代表性零件、加工能力概览、质量与检验、目标应用、合作流程、FAQ 与询价入口。能力概览将 3 轴 CNC 铣削、3+2 定位铣削、联动五轴 CNC 铣削和 CNC 车削作为已确认工艺；材料、尺寸、公差与批量须按图纸和项目要求评审，不在首页展示未经确认的固定范围。Machined Parts 页面使用按类别整理的代表性图片和细节图，作为视觉参考，不宣称为客户案例或库存产品。

全站页头在 PC 和移动端均持续吸顶，并为锚点定位及询价、政策侧栏预留导航高度；移动菜单超出可视高度时可独立滚动。公共布局通过 `BackToTop.astro` 提供右下角返回顶部图标按钮：向下滚动达到一个视窗高度后显示，回到首屏时隐藏，点击平滑返回页顶；触摸和鼠标点击不强制转移焦点，键盘或辅助技术激活则在返回顶部完成后将焦点移至品牌链接。系统开启减少动态效果时立即返回。按钮适配手机安全区域，无 JavaScript 时保持隐藏。可执行 `node --test tests/site-navigation.test.mjs` 验证吸顶、菜单、锚点和返回顶部交互。

返回顶部按钮的悬停变色仅在支持 hover 的精细指针设备上启用，触屏保持橙色边框并通过单次轻触返回顶部，避免第一次轻触仅激活悬停状态。导航回归测试使用独立触屏上下文和 `tap()`，覆盖默认平滑滚动、减少动态效果及重复返回顶部；运行前先执行 `npm run build`。真实手机浏览器仍需在部署后验收。

针对 iPhone Safari 单次点击后未返回顶部的兼容情况，按钮不再在滚动前强制聚焦品牌链接；平滑滚动发起 1.2 秒后若仍未到顶，会回退为立即返回，即使按钮在进入首屏后已隐藏也继续检查。用户再次触摸、按键、滚轮操作或离开页面时会取消待执行的回退，避免干扰后续操作。专项回归执行 `node --test tests/back-to-top.test.mjs`，覆盖单次触摸、平滑滚动无效及中途停滞、键盘焦点与用户取消；在已安装 Playwright WebKit 的环境中，PowerShell 执行 `$env:BACK_TO_TOP_BROWSER='webkit'; node --test tests/back-to-top.test.mjs; Remove-Item Env:BACK_TO_TOP_BROWSER` 可运行 WebKit 对照。这些模拟测试不代替 iPhone 12 Safari 真机验收；项目锁文件仍未声明 Playwright，未新增依赖或配置项。

2026 年 11 月 26 日返回顶部修复验证：Chromium 下执行 `node --test tests/back-to-top.test.mjs tests/site-navigation.test.mjs`，两项通过；WebKit 下执行返回顶部专项测试，一项通过。正常 `npm run build` 因 WordPress GraphQL 连接超时未完成；仅对子进程临时使用本地模拟 GraphQL（空文章与分类）后构建通过，生成 25 页。该模拟产物仅用于本地测试，不作为发布产物，也不代表真实后台联调通过；未进行 iPhone 12 Safari 真机验收或生产部署。

移动菜单在 1100px 及以下打开时，页头下方显示深色半透明遮罩，菜单保持在遮罩上方；页面背景暂停滚动及键盘、鼠标交互，菜单自身仍可滚动。点击遮罩、再次点击菜单按钮、按 Escape 或选择菜单链接均会关闭；遮罩和 Escape 关闭后焦点回到菜单按钮。切回桌面布局或通过浏览器历史恢复页面时自动清理展开状态，关闭菜单后保留页面滚动位置。无 JavaScript 时遮罩保持隐藏，无新增依赖或环境变量。

2026 年 11 月 11 日遮罩验证：`npm run build` 通过，生成 14 页；`node --test tests/site-navigation.test.mjs tests/site-typography.test.mjs` 两项通过，覆盖 320–1440px 的八种宽度、滚动后展开时页头及菜单的位置、遮罩点击、Escape、背景滚动与交互恢复、菜单独立滚动、同页锚点和桌面断点切换。补充首屏菜单位置断言后单独重跑导航测试通过；390px 首屏及滚动后遮罩截图已复核。全站最小字号仍为 16px，无横向溢出。构建和浏览器测试在沙箱外执行，测试阻断外部网络；未进行真实手机设备验收或生产部署，未执行项目尚未配置的独立类型检查与 ESLint。

2026 年 11 月 10 日验证：`npm run build` 通过，生成 14 个页面；`node --test tests/site-navigation.test.mjs` 通过，覆盖 320、390、700、701、1024、1100、1101、1440px，以及按钮键盘操作、视窗高度变化、平滑滚动、减少动态效果、菜单滚动、锚点、侧栏与无 JavaScript 行为。首页和 Machined Parts 两项既有浏览器测试通过，390px 与 1440px 滚动截图已复核。构建与首次测试受沙箱 `spawn EPERM` 阻止，获准在沙箱外重试；测试阻断外部网络，未部署。项目没有独立类型检查与 ESLint 脚本，本次未执行这两项。
首页采购区域下方展示两项对外优势：完整的图纸询价以 24 小时内报价回复为目标，并支持无最低起订量（No MOQ）。这些内容是报价与订单沟通承诺，具体回复仍取决于资料完整度与项目评审。

首页四步 RFQ 流程为“提交图纸、技术评审与报价、确认生产、检验交付”，使用橙色顶部边框和白色卡片，卡片间以箭头连接。宽度大于 900px 时横向排列、箭头向右；900px 及以下纵向排列、箭头向下。流程使用有序列表，装饰箭头对辅助技术隐藏，无需 JavaScript。

首页“代表性零件”、CNC Milling“典型零件”和 CNC Turning“典型零件”卡片直接复用 `public/images/machined-parts/` 中六类零件的主图，并通过 `src/data/machined-parts.ts` 的 `image` 字段保持类别与图片映射一致。

Quality 页面按七项采购问题提供主题锚点、评审要点和询价入口，已移除未经确认的固定公差范围和虚构的报告样本展示。检测方法示例不代表实际设备资产；设备、校准状态、文件可用性与检验覆盖率须在报价和订单阶段确认。当前缺少经企业核实的设备清单和报告样本，页面不承诺默认提供全部文件、正式 FAI/PPAP 或认证，后续取得确认资料后再补充。

2026 年 11 月 23 日 Quality 配图补齐：用户 `webp/` 的 3 张新增图原样复制至 `src/assets/images/pages/quality/`，分别接入测量可达性、检验覆盖和偏差隔离评审区域。加上已复用图纸评审图及 6 张保留图，10 个规划图位均已展示；四个单图主题采用桌面图文双列、手机上下排列，新增图等比完整显示并懒加载，报告原图入口保持不变。来源和实际能力仍须核实，详见 [Quality 图片接入记录](docs/image-requirements/quality.md#5-实际接入记录)。

本轮 `npm run build` 及 Quality、跨页复用、来源标签共 3 项测试通过；320–1440px 布局检查和 390px/1440px 新增图位截图复核完成。未新增依赖或环境变量，未部署。

About 页面区分自有 CNC 加工能力和通过东莞、深圳供应商协调的二次工艺，并列出外协范围确认、图纸及批次交接、回件检查和偏差处理等需按订单确认的控制要求。联系方式复用 `src/config.ts`，不在 About 显示中文法定名称。页面已接入用户提供的车间场景图片作为加工与检验语境展示；设备型号清单和团队资料仍未公开，具体设备、人员及图片来源真实性仍须在供应商评审时核实。邮箱收件、WhatsApp 账号和现场地址未通过此次代码测试作外部核验。

RFQ 必填项包括姓名、邮箱、公司、国家/地区和联系同意；同意框默认勾选，客户可取消，取消后需重新勾选才能提交。电话和图纸上传保留在外层；加工工艺、材料、预计数量、公差 / 关键要求、所需文件和项目详情放在默认收起的「Add details (optional)」区域，全部可选。文件需求可多选 FAI report、CMM / dimensional report、EN 10204 3.1 material cert，可用性和范围须在报价时确认。文件需求通过 `checkboxValues` 独立提交至字段 15，项目详情字段 13 仅保留用户备注；折叠状态不会清空输入，后台字段错误（含文件复选框组）会自动展开对应区域并聚焦。部署前须同步确认 Gravity Forms 字段 7（工艺）、9（数量）和 15（文件需求）均非必填，本次未更改真实后台配置。旁边提供 Privacy Policy 与 Terms of Use 链接，明确询价不订阅营销邮件。表单不收集 Target delivery date，预计交期由 Belaro 评审后提供。国家搜索含国旗，材料可选或自填；电话区号随国家选择更新，也可独立修改。

已实现页面 Title、Meta Description、Canonical、英文 `lang` 和图片 Alt。全站页脚提供隐私、Cookie 与使用条款入口。构建时根据 Astro 生成的页面自动生成 `/sitemap.xml`；`/robots.txt` 允许公开页面抓取并列出 sitemap，明确允许 OAI-SearchBot、Claude-SearchBot 和 PerplexityBot。通配规则和上述搜索爬虫规则均声明 `search=yes, ai-input=yes, ai-train=yes`，允许搜索、AI 回答及模型训练使用内容；默认通配抓取规则允许其他爬虫。Content Signals 是使用偏好声明，仍需核实线上 Cloudflare 配置是否覆盖该声明。容器 Nginx 为页面响应提供指向 sitemap 的 Link 头。已实现行业化自定义 404 页面；当前未实现 Open Graph、Twitter Card、结构化数据、分析统计、广告转化、自动报价、订单管理或站内登录。

Agent 可发现性上线验收：发布后通过正式域名检查 `/robots.txt`、`/sitemap.xml`、首页 Link 响应头和 `Accept: text/markdown` 内容协商；若 Cloudflare 的 robots 管理或缓存覆盖源站，需要在控制台检查现有规则并清除相关 URL 缓存。本仓库已在 Astro 构建阶段生成 Markdown，并由生产 Nginx 按 `Accept` 返回，无需 Cloudflare Markdown for Agents；实现和验证方式见 [docs/AGENT-MARKDOWN.md](docs/AGENT-MARKDOWN.md)。DNS-AID 需真实 Agent 服务及 DNS/DNSSEC 配置；OAuth、API catalog、MCP、WebMCP 等仅在实际提供对应服务时发布，不以虚构元数据刷分。检测分数取决于第三方规则和线上配置，不能保证达到特定分数。

About 内容展示优化：应用方向改为分类标签，公司身份改为双栏信息卡，自有加工与外协范围采用深浅底色卡片，外协管理采用编号流程（桌面四列、平板两列、手机单列），联系方式采用引导区与信息卡双栏。新增 `src/styles/about.css`，样式限定在 `.about-page` 下，无新增依赖或交互脚本。

2026 年 11 月 28 日 About 图片调整：移除制造范围双栏卡片下方的装夹图片及其容器和专用样式，保留两张范围卡片、其他图片与原图文件；页面当前展示 10 张图片。

About 车间图库的五轴图片按用户要求恢复为 `src/assets/images/about-simultaneous-5-axis-cnc.webp`，保持与相邻设备图一致的原始比例；CNC Milling 服务页继续使用 `milling-five-axis-contoured-mount.webp`。

恢复的五轴图片必须随代码一起提交到 Git，避免再次出现远端构建缺失资源。执行 `node --test tests/image-assets.test.mjs` 可检查共享映射中的 WebP 文件是否存在且已被 Git 跟踪，避免本地未跟踪图片掩盖远端构建缺失资源。

2026 年 11 月 22 日 About 配图接入：用户 `About/` 目录中的两张新图复制到 `src/assets/images/pages/about/`；Hero 改为全幅等比裁切背景，企业概况移到其下方。正文新增装夹图及三张跨页复用图，原有五张车间、设备和协作图保留，正文统一按原始比例完整展示。Astro Image 提供响应式资源，Hero 优先加载、正文懒加载。规划的 11 个图位已接入 10 个，配套工艺共享壳体图仍未交付；来源与许可待企业确认，不能按 `verified` 文件名推定已核验实拍。位置和来源记录见 [About 图片需求](docs/image-requirements/about.md)。

本次验证：`npm run build` 通过，生成 21 页；`node --test tests/about.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs` 三项通过。About 覆盖 320–2558px 的 11 种宽度、10 张图片解码与比例、背景铺满、概况区样式、链接、SEO、FAQ 和无脚本显示，390px 与 1440px 全页截图已复核；指定 `ABOUT_BASE_URL=http://127.0.0.1:4323` 的本地开发服务专项测试也通过。没有新增依赖或环境变量，未部署、未提交真实询盘；项目未配置独立类型检查及 ESLint 脚本，本次未执行。

### Aluminum CNC Machining 材料页

2026 年 11 月 22 日表面处理调整：Surface Finishing 分为 As-Machined、Bead Blasting、Clear Anodizing、Hard Anodizing、Powder Coating 五项，描述包含外观、用途及需按订单确认的条件。配图需求和原文件映射见 [aluminum-cnc-machining.md](docs/image-requirements/aluminum-cnc-machining.md)。用户提供的五张 AI 工件图片已从 `Aluminum/Webp/` 重命名并移动至 `src/assets/images/aluminum-finishes/`，页面显式导入，通过 Astro Image 生成响应式 WebP 并懒加载；图片缺失会使构建报错，避免静默漏图。

配图为安装支架、传感器壳体、法兰转接件、导向滑座及设备护盖，不使用材料样块。Alt 按实际工件描述，不作为实物或工艺验证。2026 年 11 月 22 日按要求移除页面图注和 Alt 中的 AI 来源标注，保留按订单确认实际纹理、颜色及工艺条件的说明；图片来源记录仍保留在内部文档中。蓝色护盖原名含 Anodized，与 Powder Coating 不一致，故使用中性 `blue-coated-aluminum-equipment-cover.webp` 命名；当前仅示意蓝色覆盖外观，不能证明喷粉工艺，后续可替换为更明确的哑光喷粉图。

页面回归测试覆盖五项标题顺序、图片文件名映射、Alt、响应式图片属性、320–1920px 十种宽度、图片解码、SEO、菜单、FAQ 和询价定位，并输出 390px 与 1440px 截图；使用 `npm run build` 和 `node --test tests/aluminum-cnc-machining.test.mjs` 验证。未部署。

`/materials/aluminum-cnc-machining/` 按九个章节组织英文内容，使用现有本地图片、Astro Image 优化、共享导航及 `RfqForm.astro`，报价按钮指向页内 `#rfq-form`。Materials 导航分组现提供 Aluminum、Stainless Steel、Brass、Carbon & Alloy Steel、Titanium 与 Engineering Plastics 六个子项，分组链接仍直接进入铝合金页；未新增空的材料总览页。新路由由既有构建流程自动纳入 sitemap 与 Agent Markdown。

6061、6082、7075 沿用现有询价选项，仅作为待评审牌号，不宣称实时库存或保证可采购。材料状态、加工适用性、公差、检验文件与交期按项目确认；Anodizing、bead blasting、polishing 作为外协评审请求，不承诺默认供应或自有设备。代表性零件图片不证明具体材质或客户案例。上传字段、20 MB 单文件限制和后台映射沿用现有询价流程，没有新增依赖、环境变量或后台配置。浏览器回归命令为 `node --test tests/aluminum-cnc-machining.test.mjs`，须先执行 `npm run build`；浏览器运行环境仍遵循第 10 节现有说明。

2026 年 11 月 21 日本地验证：`npm run build` 通过，生成 16 页。执行 `node --test tests/aluminum-cnc-machining.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs tests/rfq-submission.test.mjs tests/cnc-milling.test.mjs tests/agent-discovery.test.mjs tests/agent-markdown.test.mjs`，14 项通过、0 项失败，1 项真实 Nginx HTTP 测试因未配置测试二进制而跳过。覆盖新页 320–1920px 的十种宽度、图片解码、桌面键盘菜单、移动菜单重置、九章节、FAQ、页内 RFQ 定位、正文链接与锚点、SEO 和无脚本回退；模拟后台覆盖新页启用/停用 Turnstile 的附件、异常和防重复提交。现有本地开发服务中新路由返回 HTTP 200，390px 与 1440px 截图已复核。未配置独立类型检查或 ESLint 脚本，未执行这两项；未部署或提交真实询盘。

### Stainless Steel CNC Machining 材料页

`/materials/stainless-steel-cnc-machining/` 沿用材料页九章节结构与共享 RFQ，页面内容针对不锈钢铣削、车削、典型零件、质量控制、生产订单和表面处理进行说明。303、304、316、316L、17-4 PH 沿用现有询价表单选项，仅代表可提交技术评审，不代表实时库存、牌号可互换或保证适合具体应用；17-4 PH 的材料状态、热处理和硬度要求须由图纸指定并在报价阶段确认。

Passivation、bead blasting、polishing 作为供应商网络协调的项目评审请求，不宣称无条件供应或自有处理设备。代表性零件图片仅展示几何类型，不证明具体材质、客户案例或库存。页面没有新增依赖、环境变量或后台字段；浏览器回归命令为 `node --test tests/stainless-steel-cnc-machining.test.mjs`，并由 `tests/rfq-submission.test.mjs` 覆盖启用及停用 Turnstile 时的模拟提交流程。

2026 年 11 月 21 日本地验证：`npm run build` 通过，生成 17 页。执行 `node --test tests/stainless-steel-cnc-machining.test.mjs tests/site-typography.test.mjs tests/site-navigation.test.mjs tests/rfq-submission.test.mjs`，11 项全部通过；另一次相关回归中的 Agent Markdown、sitemap、铝合金页和 CNC Milling 页测试通过，真实 Nginx HTTP 测试因未配置测试二进制而跳过。新页覆盖 320–1920px 十种宽度、正文链接与锚点、桌面和移动 Materials 双入口、图片解码、SEO、FAQ、无脚本回退及页内 RFQ 定位；390px 与 1440px 截图已人工复核。未配置独立 TypeScript 检查或 ESLint 脚本，未执行这两项；未部署或提交真实询盘。

### 黄铜、钢材、钛材与工程塑料材料页

工程塑料页面已按要求移除 Hero 中的 AI 来源说明和正文 AI 图注；图片 Alt 使用客观画面描述，碳钢页面 Hero Alt 同步移除 AI 前缀。内部需求文档继续保留图片来源及授权待核实记录，不将示意图片描述为经验证的企业实拍。

四种材料分别生成独立静态页面。`src/data/material-pages.ts` 定义类型化英文内容与六个材料导航入口，`src/components/MaterialPage.astro` 复用页面布局、章节导航、FAQ 和现有 RFQ，`src/pages/materials/[material]/index.astro` 通过 `getStaticPaths()` 生成四条独立路由。原铝合金与不锈钢页面保持独立，不做无关重构。

四页统一采用 Hero 与 01–09 章节：加工能力、材料牌号、典型零件、CNC 加工工艺、公差与质量控制、表面处理、生产与订单、FAQ、图纸 RFQ。章节顺序一致，内容按材料区分：黄铜强调含铅、螺纹密封与镀层后尺寸；钢材在加工工艺中说明热处理顺序，在质检中说明硬度；钛材强调追溯、薄壁与资质边界；塑料在加工能力中评审使用环境，在质检中说明调湿、尺寸稳定性与功能配合，表面处理不套用金属镀层要求。所有材料、外协、检测与证书要求须按项目确认，不宣称库存、固定精度、交期或特殊行业资质。图片沿用现有设备与检测语境图，不作为具体材料实物或客户案例的证据。

2026 年 11 月 21 日统一结构调整验证：`npm run build` 通过，生成 21 页；执行 `node --test tests/material-pages.test.mjs tests/rfq-submission.test.mjs tests/aluminum-cnc-machining.test.mjs tests/stainless-steel-cnc-machining.test.mjs tests/site-typography.test.mjs`，20 项全部通过。新增四页九章节顺序、标题与 01–09 编号断言，覆盖 320–1920px 响应式、材料菜单、FAQ、SEO、内链和页内询价；复核四种材料的桌面或手机截图，并验证共享 RFQ 的模拟提交。未部署、未提交真实询盘；没有新增依赖、环境变量或后台配置。

未新增依赖、后台字段或环境变量。运行 `npm run build` 后，可执行 `node --test tests/material-pages.test.mjs tests/rfq-submission.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs`，覆盖四页内容差异、SEO、内链、响应式、材料菜单、FAQ、询价定位与模拟后台提交。浏览器和后台验证边界仍遵循第 10 节，不替代生产收件或实际制造能力核验。

2026 年 11 月 21 日本地验证：`npm run build` 通过，生成 21 页；执行 `node --test tests/material-pages.test.mjs tests/rfq-submission.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs tests/aluminum-cnc-machining.test.mjs tests/stainless-steel-cnc-machining.test.mjs tests/agent-discovery.test.mjs tests/agent-markdown.test.mjs`，25 项通过、0 项失败，1 项真实 Nginx 测试因未配置二进制而跳过。四个新页覆盖 320–1920px 十种宽度、图片解码、独立内容、内链与锚点、SEO、六项材料菜单、FAQ、无脚本回退与页内 RFQ；模拟提交覆盖启用及停用 Turnstile、附件、异常和防重复。已复核桌面与手机截图，四条本地开发路由均返回 HTTP 200，`git diff --check` 通过。项目未配置独立类型检查或 ESLint 脚本，因此未执行；未部署、提交真实询盘或核验制造资质。

### 六个材料页 AI 配图需求

不锈钢页正文图片按原始宽高比展示，使用自适应高度，不固定为 4:3；Hero 使用 `object-fit: cover` 等比缩放、居中裁切并铺满全宽背景，不留空白。原始资源不做裁剪或拉伸。

2026 年 11 月 22 日补齐全页配图规划，按页面 slug 分别保存，供后续 AI 生图、审核及接入使用：

| 材料页 | 图片需求文档 | 图位数 |
| --- | --- | --- |
| Aluminum | [aluminum-cnc-machining.md](docs/image-requirements/aluminum-cnc-machining.md) | 18（全部已接入） |
| Stainless Steel | [stainless-steel-cnc-machining.md](docs/image-requirements/stainless-steel-cnc-machining.md) | 16（全部已接入） |
| Brass | [brass-cnc-machining.md](docs/image-requirements/brass-cnc-machining.md) | 14 |
| Carbon & Alloy Steel | [carbon-alloy-steel-cnc-machining.md](docs/image-requirements/carbon-alloy-steel-cnc-machining.md) | 15（全部已接入） |
| Titanium | [titanium-cnc-machining.md](docs/image-requirements/titanium-cnc-machining.md) | 13（全部已接入） |
| Engineering Plastics | [engineering-plastics-cnc-machining.md](docs/image-requirements/engineering-plastics-cnc-machining.md) | 16 |

共 92 个图位，其中铝材 18 张、不锈钢 16 张、黄铜 14 张及碳钢/合金钢 15 张已接入，工程塑料 16 张及钛材 13 张已接入。2026 年 11 月 22 日将用户提供的 Brass WebP 复制到 `src/assets/images/materials/brass/`，并新增 `src/pages/materials/brass-cnc-machining/index.astro`，用于黄铜 Hero、能力、三类典型零件、四种加工工艺、质检、三类表面处理和生产包装；Hero 作为背景图，正文使用 Astro 响应式图片并保持自然比例。图片仅作外观与工艺语境示意，不证明牌号、含铅量、无铅合规、气密性、实际设备或镀层能力。

2026 年 11 月 23 日将用户提供的 Carbon & Alloy Steel 15 张 WebP 复制到 `src/assets/images/materials/carbon-alloy-steel/`（保留原始 `webp/`），新增独立材料页。15 张图分别用于 Hero、加工能力、三类零件、五类工艺、CMM/硬度检验、表面外观概念、运输保护与生产托盘；Hero 等比覆盖为背景，正文使用 Astro 响应式图像并自然高度展示。配图仅为 AI 几何与工艺语境示意，不证明材料牌号、热处理、硬度、表面处理、尺寸验收或设备能力。

同日将 `Stainless Steel/` 的 16 张 WebP 移至 `src/assets/images/materials/stainless-steel/`，保留英文文件名及原始内容，分别用于不锈钢 Hero、能力、四类零件、五类加工工艺、质检、三种表面处理和生产包装。页面使用 Astro 响应式图片，工艺图采用图文列表，表面处理采用三列图文布局，手机端堆叠。CNC Turning 对应卡盘与车刀；质检 Alt 按实际顶尖支承和指示表描述，包装 Alt 按独立包裹的工件描述。钝化配图仅展示清洁接头，不将外观作为钝化证明。实际画面偏差与替换目标记录在对应需求文档。

不锈钢图片接入验证：`npm run build` 通过，生成 21 页；`node --test tests/stainless-steel-cnc-machining.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs tests/aluminum-cnc-machining.test.mjs`，4 项全部通过。覆盖 16 图的章节与顺序、响应式属性、加载策略、解码、320–1920px 十种宽度、图片容器、内链、SEO、菜单、FAQ 和询价定位。已复核 390px 与 1440px 截图，本地开发页面返回 HTTP 200，`git diff --check` 通过；未配置独立类型检查或 ESLint 命令，未执行这两项。未部署、未提交真实询盘。

2026 年 11 月 24 日将 Titanium WebP 接入 `src/assets/images/materials/titanium/`，由 `src/data/titanium-images.ts` 提供 13 个图位映射；Hero 作为背景图按比例覆盖，正文图片按比例完整展示，另保留一张同图位备用原图。文档覆盖 Hero、加工能力、典型零件、各 CNC 工艺、质检、相关表面处理和生产包装，提供具体工件提示词、英文 SEO 文件名、Alt、比例与验收要求。铝材文档记录交付映射与实际画面偏差，原提示词保留用于后续替换。材料牌号不通过外观区分，FAQ 与 RFQ 默认不增加装饰图。

本次图片接入验证：`npm run build` 通过，生成 21 页；`node --test tests/aluminum-cnc-machining.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs` 三项全部通过，覆盖 18 张图片映射、响应式属性、解码、320–1920px 十种宽度、菜单、SEO、FAQ 及询价定位。新增图注字号已按全站标准修正为 16px。已复核 390px 与 1440px 截图，本地开发路由返回 HTTP 200；未部署、未提交真实询盘。项目无独立类型检查或 ESLint 脚本，本次未执行这两项。

内容按材料差异编写：黄铜强调螺纹与密封边，钢材增加热处理工序与硬度检验语境，钛材强调可达性、支承和资质边界，塑料区分夹持、调湿与光学验收。所有生成图仅作视觉参考，来源在内部文档中记录，页面不再展示 AI 来源说明；不能证明实际产能、设备资产、牌号、精度、认证或处理性能。候选镀层及指定表面处理须按订单确认后才能采用相应描述。

### 非材料页配图需求

2026 年 11 月 24 日 Machined Parts 的 Quantity & delivery 配图复核：保留已接入的 Production 分隔托盘批量零件图，补充跨页复用回归断言。三项需求评审的桌面图框统一为 4:3，图片仍按原始比例完整显示，避免不同原图比例导致标题错位；700px 及以下恢复自然高度。`npm run build` 通过，生成 23 页；`node --test tests/machined-parts.test.mjs tests/cross-page-image-reuse.test.mjs tests/image-labels.test.mjs` 共 4 项通过，零件页覆盖 320–1440px 十种宽度，390px 与 1440px 评审区截图已复核。未新增依赖或环境变量，未部署。

2026 年 11 月 23 日跨页复用补齐：核对全部 35 个规划复用图位，在首页、Services、Milling、Turning、About、Industries、Machined Parts、Production、Quality 共 9 页初次补齐或替换 19 处。Production 新图交付后又补齐 Services 与 Industries 的生产批次图，当前 34 个复用图位已落地，Contact 可选图按需求避免重复。复用原始资源和 Astro 图片组件，正文按比例完整展示。位置与例外见 [跨页复用核对记录](docs/image-requirements/cross-page-reuse.md)。下方历史接入记录保留当时口径，当前状态以该核对记录为准。

再次复查全部 21 份页面图片需求后，8 张新增主资产对应的 19 个必需跨页复用图位均已接入，没有新的页面漏项；其余 15 处复用原有素材。核对记录补充了主资产与目标页面清单，`tests/cross-page-image-reuse.test.mjs` 增加关联数量、全部共享源文件唯一性及全部 34 个实际图位的桌面/手机加载与防拉伸检查；综合加工页手机端按需求隐藏 RFQ 辅助图的规则保留。

2026 年 11 月 23 日 Secondary Processes 页按需求接入全部 7 个图位：保留综合 Hero，新增磨削、热处理、表面处理、保护区域和回件检查 5 张图，并在工艺交接说明中复用批次包装图。新增资产原样复制到 `src/assets/images/pages/secondary-processes/`，保留用户交付目录，统一通过 `src/data/images.ts` 和 `ProcessImage.astro` 输出响应式图片；正文自然高度、等比完整展示、懒加载，不增加 AI 来源标注。当时本页无 RFQ 表单；2026 年 11 月 24 日已新增共享页内 RFQ，询价入口改为本页表单。画面差异和来源边界详见 [Secondary Processes 接入记录](docs/image-requirements/secondary-processes.md#5-实际接入记录)。未新增依赖或环境变量。

2026 年 11 月 22 日按当前页面源码、图片映射和零件图库整理全部 15 个非材料页面的图片需求，见[非材料页图片需求总索引](docs/image-requirements/README.md)。每页按末级 slug 单独保存，首页使用 `home.md`。三个政策页也有独立审查文档，结论为不新增装饰图片。

规划共 133 个图位，其中 31 项新增、3 项替换，其余为保留或跨页复用；唯一待制作任务共 34 项。逐项记录图位、优先级、英文文件名、制作提示词、Alt 草案、比例、现有来源或建议交付路径，并提供图文组织、真实性和验收要求。About 的企业现场图片需实拍核验，不用 AI 图片虚构企业资产。本轮仅完成需求文档，未生成或接入图片、未改页面；六个材料页已有需求保持不变。

2026 年 11 月 22 日首页配图接入：用户提供的 `Home/home-drawing-led-component-review.webp` 已原样移动至 `src/assets/images/pages/home/`，接入采购评审标题与四项要点之间。复用现有质检图、自动化夹具图、机械轴装配图和包装图，分别放入质量区、两张应用卡片及四步流程下方。本轮新增首页展示 5 张图片，使用 Astro Image 响应式 WebP 与正文懒加载，按原始比例完整显示；没有新增依赖或环境变量，也未修改其他页面。首页规划的 19 个图位中 15 个已接入，能力概览的三轴、3+2、五轴和车削共 4 张跨页新图尚未交付，暂保留文字，不使用占位图。实际交付、来源边界与映射见 [home.md](docs/image-requirements/home.md)。

本次验证：`npm run build` 完成 21 页构建；`node --test tests/homepage.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs` 的 3 项浏览器回归通过。首页覆盖 320–1920px 共 10 种宽度，检查图片解码、响应式资源、原始比例和横向溢出，并人工核验 390px 与 1440px 截图；本地首页 HTTP 200。测试服务器补齐 HTML/WebP 响应类型，截图前逐屏加载可见图片。未单独执行 TypeScript/ESLint 检查（当前未配置对应命令），未部署至生产环境。

2026 年 11 月 22 日首页图片拉伸修复：针对截图中的正文图片变形，将新增的 5 张图片改由页面原生容器约束，通过容器内的图片选择器统一设置 `width: 100%`、`height: auto` 和 `object-fit: contain`，不依赖 Image 组件转发页面作用域属性；包装图容器最大宽度为 640px。未修改原始图片，也未改变原有 Hero 和服务卡片的等比裁切方式。截图表现与局部图片样式未生效一致，但本地重新加载未复现原状态，尚不能确认具体触发原因。

修复验证：`npm run build` 通过，生成 21 页；开发环境执行首页浏览器回归通过，生产构建执行 `node --test tests/homepage.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs` 三项通过。首页覆盖 320–2558px 共 11 种宽度，并主动移除这 5 张输出图片的页面作用域属性后验证原始比例、完整显示与包装图宽度上限；390px 和 1440px 截图已复核。可通过 `HOMEPAGE_BASE_URL` 对指定本地开发地址运行同一首页测试。未执行未配置的独立类型检查与 ESLint，未部署。

2026 年 11 月 22 日 Services 配图接入与显示修复：将用户交付的 `Services/services-cnc-part-families-hero.webp.webp` 去除重复扩展名，原样移动至 `src/assets/images/pages/services/services-cnc-part-families-hero.webp`。Hero 改为文字背后的绝对定位背景层，通过 `object-fit: cover` 等比铺满，响应式裁切而不拉伸；桌面和手机分别设置 560px、620px 最小高度及相应遮罩。实际画面为两件安装支架、阶梯轴与法兰轴套，Alt 按画面填写。原有铣削、车削图保留，二次工艺和生产支持分别复用 `secondary-processes.webp`、`production-oem.webp`；四张正文图均按原始比例完整显示，5 个图位均已展示。原规划的磨削轴细节图与独立分隔批次图仍未交付，现有素材不视为这两张新图的交付。详见 [Services 图片需求与交付记录](docs/image-requirements/services.md)。

Services 样式仅通过 `.services-page` 限定，不依赖页面作用域属性，避免局部标记缺失时背景退化为普通大图；用户截图的原始触发原因尚未确认。继续使用 Astro Image 响应式 WebP、Hero 优先加载和正文懒加载，未新增依赖或环境变量，未修改其他页面。

Services 配图修复验证：`npm run build` 完成 21 页构建；`node --test tests/services-images.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs` 三项通过。Services 图片测试覆盖 320–2558px 共 10 种宽度、5 个图位映射、响应式资源、解码、正文原始比例、Hero 背景铺满及文字叠层范围、受控首屏高度、无横向溢出和服务链接；主动移除整个本页 DOM 的作用域属性后仍通过。390px 与 1440px 截图已复核。另使用 `SERVICES_BASE_URL=http://127.0.0.1:4322` 对本地开发服务运行相同图片测试通过。未执行当前未配置的独立类型检查与 ESLint，未部署。

### CNC Machining 广告落地页

2026 年 11 月 22 日配图补全：按 [CNC Machining 图片需求](docs/image-requirements/cnc-machining.md) 接入质量测量图、四步流程后的包装图及桌面 RFQ 导语评审图，保留三张工艺图和六张零件图，共 13 个图位。RFQ 辅助图在 700px 及以下隐藏，不推迟手机表单入口。专用 Hero 新图尚未交付，暂复用用户已交付的 Services 成品组合图作为文字背后的等比裁切背景，不将其记录为专用图交付完成。正文照片完整按原始比例显示，零件图通过 `contain` 保留完整主体；图片样式由本页原生容器限定，不依赖 Image 转发作用域属性。复用现有资源，不复制图片，不新增依赖、环境变量或修改共享表单。

配图验证：`npm run build` 通过，生成 21 页；`node --test tests/cnc-machining.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs` 三项全部通过。CNC 页面覆盖 320–2558px 共 11 种宽度、13 个图位、图片解码、响应式资源、原始比例、背景铺满、询价定位和无脚本回退；主动移除图片的页面作用域属性后仍通过。390px 与 1440px 截图已复核。原 4322 开发服务未输出本轮新增图片样式，其专项回归失败；新启动 4323 服务后，设置 `CNC_MACHINING_BASE_URL=http://127.0.0.1:4323` 重跑同一测试通过。项目未配置独立类型检查或 ESLint 命令，未执行这两项；未部署、未提交真实询盘。

`/services/cnc-machining/` 面向综合 CNC 加工询价，页头、首屏及中段主要报价按钮均指向本页 `#rfq-form`，无需跳转 Contact。页面使用现有本地图片、公开公司信息及代表性零件，不添加未经核实的认证、客户评价、固定公差或交期承诺。页头桌面/移动菜单、页脚和 Capabilities 总览提供该页面入口。

`src/components/RfqForm.astro` 由新页面与 Contact 共同使用，包含原有字段、折叠选填信息、单附件（最大 20 MB）、Turnstile、异常处理及防重复提交逻辑。所有必填项和后台字段映射保持不变，没有新增依赖、环境变量或后台字段。广告归因继续遵守现有广告偏好，仅在获准后保存并提交 `gclid` / `gbraid` / `wbraid`；`generate_lead` 仅在后台确认保存条目后发送，不将 CTA 点击、表单展开、提交按钮点击或验证失败计为询价成功。

Google Ads 的 Final URL 可在正式部署并验收后设置为 `https://belaroprecision.com/services/cnc-machining/`。广告文案应与综合加工服务匹配；仅投放铣削或车削时仍可使用对应详情页。网站代码不会自动创建或修改广告系列、预算、GTM 标签或 Google Ads 转化操作，也不保证广告审核或转化率。投放前需在正式域名验收 GraphQL、附件、Turnstile、广告偏好与后台收件，并通过 GTM / GA4 / Google Ads 核对成功事件及去重；不要同时把按钮点击或另一套相同成功事件设为主要转化。

新页面浏览器回归：`node --test tests/cnc-machining.test.mjs`；共享询价流程：`node --test tests/rfq-submission.test.mjs tests/ad-attribution-browser.test.mjs`。这些测试使用模拟后台，不替代生产收件、真实转化入账和广告效果验证。

2026 年 11 月 20 日本地验证：`npm run build` 通过，生成 15 页。执行 `node --test tests/cnc-machining.test.mjs tests/rfq-submission.test.mjs tests/ad-attribution-browser.test.mjs tests/customer-service-knowledge.test.mjs tests/gravity-forms.test.mjs tests/ad-attribution.test.mjs tests/agent-discovery.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs tests/agent-markdown.test.mjs`，34 项通过、1 项真实 Nginx HTTP 测试因未配置二进制而跳过；另执行 `node --test tests/cnc-milling.test.mjs`，1 项通过。新页面覆盖 320–1920px 的 10 种宽度、图片比例、页内报价定位、SEO、归因同意及撤回、FAQ 和无脚本回退；390px 与 1440px 全页截图已人工复核。本地开发路由返回 HTTP 200，`git diff --check` 通过。项目未配置独立类型检查或 ESLint 脚本，本次未执行这两项。

额外执行的 `node --test tests/astro-audit.test.mjs` 未通过：现有首页、工艺详情与 Machined Parts 的公开零件图片，以及新页面复用的六张零件图片，未采用该测试要求的 Astro 优化 URL、`srcset` 和 `sizes`。本次保留既有公开图片路径与加载方式，没有为通过审计而调整全站素材架构；新页面工艺照片和首屏照片已使用 Astro Image。该审计中的图片解码、响应式及可访问性断言通过。尚未部署、提交真实询盘或更改 Google Ads / GTM 配置。

### 右下角浮动联系入口

公共布局通过 `WhatsAppFloat.astro` 在返回顶部按钮下方提供绿色 WhatsApp 图标，复用 `src/config.ts` 的 `site.whatsappUrl`，在新标签页打开。WhatsApp 始终显示，不依赖 JavaScript；返回顶部保留滚动一屏后显示的行为。启用 LiveChat 时，从上到下为返回顶部、WhatsApp、LiveChat，前两者间距为 16px，并为底部客服入口预留 104px 偏移；客服脚本加载失败时仍保留该位置。停用 LiveChat 时两个站内图标下移，手机端适配安全区域。移动菜单展开时 WhatsApp 与其他背景内容一同暂停交互，无新增依赖或环境变量。

可执行 `npm run build` 后运行 `node --test tests/livechat.test.mjs tests/site-navigation.test.mjs` 验证全站入口、链接配置、响应式间距和导航交互；客服位置使用模拟入口验证，不替代真实外部客服服务验收。

### 业务页面页内 RFQ

2026 年 11 月 24 日，`/machined-parts/`、`/industries/`、`/quality/`、`/services/`、`/services/cnc-turning/`、`/services/secondary-processes/` 和 `/services/production/` 新增页内 RFQ。这七页通过 `src/components/RfqSection.astro` 复用已有 `RfqForm.astro` 和双栏响应式布局；六个 Materials 页面保留已有表单，不重复添加。

上述页面的页头、页脚和通用报价按钮定位本页 `#rfq-form`；CNC Turning 默认选择 CNC Turning，客户仍可手动修改。Machined Parts 分类链接及 Services 铣削、车削专用报价链接保留 Contact 参数预填流程。材料页的 Contact Belaro 仍可打开联系方式页面。表单字段、单附件 20 MB 限制、Turnstile、GraphQL、联系信息恢复及成功转化逻辑保持不变，无新增依赖、环境变量或后台字段。

构建后可执行 `node --test tests/rfq-pages.test.mjs tests/rfq-submission.test.mjs`，分别验证全部 13 个目标页面的唯一表单、页内入口、响应式布局，以及模拟后台下的提交、附件、人机验证和异常处理。浏览器测试仍依赖本机已有的 Playwright / Chromium，当前未纳入项目锁文件；不替代正式域名和真实后台验收。

本次本地验证：`npm run build` 通过，生成 23 页；13 个目标页面在 320、390、700、701、1024、1440px 下的布局与页内定位检查通过，30 项模拟提交测试通过。执行 `node --test tests/rfq-pages.test.mjs tests/quality.test.mjs tests/secondary-processes.test.mjs tests/cnc-turning-images.test.mjs tests/gravity-forms.test.mjs`，15 项全部通过；零件、行业、服务、生产、材料页、站点导航和联系信息恢复相关回归通过。额外的 `tests/site-typography.test.mjs` 仍因碳钢材料页既有的 13px `grade-label` 与 15px `scope-note` 未通过，已核对修改前源码，本次未调整无关字号。项目没有独立类型检查或 ESLint 脚本，因此未执行；未部署或提交真实询盘。

## 5. 环境要求、安装与启动

本次实测环境为 Node.js `22.23.4`、npm `10.9.9`。保留原项目的 Node.js 22.23.4 或更新的 Node 22 版本建议；项目未声明 `engines`、`packageManager` 或固定 Node 版本文件。锁定 Astro 的包声明为 Node.js `18.20.8 || ^20.3.0 || >=22.0.0`、npm `>=9.6.5`，这是依赖兼容声明，不代表所有版本都经过本项目验证。

按锁文件安装（本次检查没有执行安装）：

```bash
npm ci
```

原有本地开发方式仍有效：

```bash
npm install
npm run dev
```

构建与预览：

```bash
npm run build
npm run preview
```

`package.json` 定义以下脚本：

| 命令 | 实际脚本 | 用途 |
| --- | --- | --- |
| `npm run dev` | `astro dev` | 本地开发与文件监听 |
| `npm run build` | `astro build` | 生成 `dist/` |
| `npm run build:pages` | `astro build --config astro.pages.config.mjs` | 生成 Pages 专用 `dist-pages/` |
| `npm run preview` | `astro preview` | 本地预览构建产物 |
| `npm run blog:translate -- help` | `node scripts/blog-translation.mjs` | 本地 Agent 翻译包导出、校验和中文草稿保存 |

默认端口为 4321；以终端实际输出为准。可用 `npm run dev -- --host 127.0.0.1 --port 4432` 或 `npm run preview -- --host 127.0.0.1 --port 4433` 指定地址。预览前应先构建。没有 `start`、`test`、`lint` 或 `typecheck` npm 脚本。

## 6. 发布前检查

1. **配置生产 RFQ 地址。** 原文记录本地 Gravity Forms 曾联调成功；生产环境需修改 `src/config.ts` 的 `gravityForms`，安装下述后台兼容插件，并从正式域名验证条目保存、附件及通知。历史成功不代表当前 Turnstile 配置已验证。
2. **确认联系邮箱。** 核实 `src/config.ts` 中的 `sales@belaroprecision.com` 是否有人接收处理。
3. **核实图片授权与真实性。** 原有 Unsplash 摄影占位图和 Machined Parts 概念图已替换为本地 WebP 素材。上线前仍须核实素材授权、生成来源及可公开范围，不得仅凭图片暗示图示设备归企业所有或图示零件来自真实客户。Machined Parts 图片仍应标注为代表性视觉参考，取得已授权的真实样件照片和说明后再逐类替换。
4. **核实能力描述。** ±0.01–0.02 mm 仅为附条件的典型值；上线前确认实际工艺、车削、材料、批量和检验文件能力。材料下拉选项不代表已验证的可加工范围。
5. **补齐企业信息。** 用户已确认法定名称为深圳市极客码头科技有限公司（Shenzhen GEEKMATE Technology Co., Ltd.），公司地址为 `Shajing, Bao'an District, Shenzhen, Guangdong, China`，并提供 WhatsApp 联系号码 `+86 186 8218 8709`。完整街道地址、普通联系电话、营业时间、交付条款和认证仍须确认后再发布；当前 `site.phone` 仍为空。
6. **核定法律页面与实际处理流程。** 隐私政策、Cookie 说明和使用条款已实现；上线前须确认完整地址、监控邮箱、实际服务商与数据位置、CAD 文件保留/删除和供应商访问规则，并按适用地区审核文字。页面没有虚构固定保留年限或自动删除机制，不替代 NDA、商业合同或法律审核，也不保证 Google Ads 审核通过。
7. **按需配置统计与广告。** 当前没有 GA4 或 Google Ads 集成；后续应在确认适用的同意要求后实施，并仅在后台确认收件后记录成功转化。
8. **完善 SEO。** 已有各页标题、描述和构建生成的 sitemap；案例、材料专题和行业落地页须有足够真实内容后再添加。

### Google Search Console、GA4、GTM 与 Google Ads 接入操作

**当前状态：RFQ 的 `generate_lead` 网站端事件已实现；是否已在生产启用取决于 GitHub 中是否配置 `PUBLIC_GTM_ID` 并重新部署。** `PUBLIC_GTM_ID` 为空时不会加载 Google GTM；仅在 WordPress GraphQL 确认保存成功且返回 `entry.id` 后，页面才推送 `{ event: 'generate_lead', lead_source: 'rfq_form', livechat_event_id: '', livechat_channel_id: '' }`。事件不含询价内容；聊天事件 ID 和聊天频道 ID 对 RFQ 不适用，明确置空以防 GTM 从前一条 live chat dataLayer 事件读到陈旧值。GTM 中的 GA4 事件标签、GA4 关键事件、广告标签及统计同意控制仍需分别配置和验收；Cookie Policy 仍说明当前未加载这些标签。以下为账户配置和验收步骤，不表示 Google 账号配置、标签发布或广告转化已生效。Site Kit 不是必需组件：官网由 Astro 输出，单在独立 WordPress 后台安装插件不会给 Astro 页面加标签。应由 GTM 管理 Astro 官网页面的 Google 标签，并避免重复安装同一个 Google tag。

#### 阶段一：Search Console

1. 使用企业 Google 账号登录 Google Search Console，添加 `belaroprecision.com` 的 **Domain property**（不带协议和路径）。
2. 按 Search Console 显示的 TXT 记录，在管理 `belaroprecision.com` DNS 的服务商添加验证记录。等待 DNS 生效后回到 Search Console 点击验证；不要删除验证 TXT 记录。若无法管理 DNS，可改用 URL-prefix property，并按控制台提供的 HTML 文件或 Meta tag 方式验证，但 Domain property 更适合覆盖主域名及其子域名。
3. 验证成功后，在 Search Console 的站点地图页面提交 `https://belaroprecision.com/sitemap.xml`。该 sitemap 由 `npm run build` 根据 Astro 页面生成，部署后可通过浏览器打开该地址检查 XML 是否正常。
4. 使用 URL Inspection 检查首页及重要服务页是否可抓取；提交 sitemap 不保证 Google 一定收录。发布新页面后，先确认页面可公开访问、Canonical 正确且未被 robots 或 `noindex` 阻止，再在 Search Console 查看索引状态。

#### 阶段二：GTM 与 GA4

1. 在 Google Tag Manager 创建 Web container，记录 `GTM-XXXXXXX` 容器 ID；在 Google Analytics 创建 GA4 property 和 Web data stream，记录 `G-XXXXXXXXXX` Measurement ID。企业账号应由企业持有，并按职责授予最小所需权限。
2. 在 GitHub `production` Environment 或仓库 Variables 设置 `PUBLIC_GTM_ID` 为 `GTM-...`，然后按部署流程重新构建发布。代码会在 Astro 公共页面加载该容器；本地可写入 `.env` 后运行 `npm run build` 检查。ID 属公开标识，不得把服务端密钥放进静态站点。只通过 GTM 配置 GA4 Google tag，不再额外在 Astro、WordPress Site Kit 或其他插件重复插入 GA4。启用前先完成下文同意管理与隐私政策工作；若尚未准备好，保持变量为空。
3. 先在 GTM 建立 GA4 Google tag，触发条件设为所有页面，并使用 GTM Preview / Tag Assistant 检查页面只触发一次、生产域名正确、没有调试配置残留后再发布容器版本。GTM Preview 不是生产标签已发布的证明。
4. **在 GTM 把网站事件转发给 GA4（一次性配置）：** 网站代码已负责产生事件，不要在 GTM 用按钮点击、表单提交或 URL 页面浏览来猜测询价成功。GTM 中打开对应 Web container，按下列步骤建立一个自定义事件触发器和一个 GA4 事件标签：
   - 选择 **Triggers（触发器）→ New（新建）→ Trigger Configuration（触发器配置）→ Custom Event（自定义事件）**。触发器名称可设为 `CE - generate_lead`；**Event name（事件名称）必须精确填写 `generate_lead`**，大小写一致；选择 **All Custom Events（所有自定义事件）**，不要勾选正则匹配。保存。
   - 选择 **Tags（代码）→ New（新建）→ Tag Configuration（代码配置）→ Google Analytics: GA4 Event（Google Analytics：GA4 事件）**。若界面提供 Google tag/GA4 配置代码选择器，选用已经验证过、ID 为 `G-...` 的该网站 Google tag；若界面要求直接填 Measurement ID，则填 GA4 Web data stream 的 `G-...` ID。**Event Name（事件名称）填 `generate_lead`**。将截图中的事件参数按以下对应配置：`lead_source` → `{{LC Lead Source}}`（该变量应从 dataLayer 的 `lead_source` 读取；RFQ 值为 `rfq_form`）；`livechat_event_id` → `{{LC Event ID}}`（RFQ 时为空）；`livechat_channel_id` → `{{LC Channel ID}}`（RFQ 时为空）。如果相应 GTM 变量不是 Data Layer Variable，请核对变量定义中的 Data Layer Variable Name 分别为 `lead_source`、`livechat_event_id`、`livechat_channel_id`。这些参数可供 live chat 事件与 RFQ 共用同一 GA4 事件标签，但 chat 专属参数在 RFQ 事件必须为空；不要给 RFQ 伪造聊天事件/频道 ID，也不要附加个人信息、表单内容、附件、GraphQL 返回值。触发器选择上一步的 `CE - generate_lead`，保存。GTM 的事件标签根据 dataLayer 的 `event` 值匹配。
   - 用 GTM **Preview** 连接网站并提交一份明显标记为测试的 RFQ。在 Tag Assistant 的事件时间线上选择 `generate_lead`，确认该 GA4 事件标签在该事件上恰好触发一次；同时确认它没有在 `gtm.js`、页面浏览、点击或表单开始时触发。再用一次验证失败的提交确认不会出现该事件。测试 RFQ 会真实写入 WordPress/Gravity Forms，请在后台标注并按内部流程清理测试条目；不可上传真实客户图纸或资料。
   - Preview 正常后，检查 GTM **Submit（提交）→ Publish and Create Version（发布并创建版本）** 的变更清单，给版本写清用途后发布。Preview 只验证工作区草稿，不等于普通访客已经使用该版本。发布后从正式域名重新验收。
5. **在 GA4 验证并标记关键事件：** 打开正确的 GA4 Property，在 **Reports（报告）→ Realtime（实时）** 或 **Admin（管理）→ Data display（数据展示）→ DebugView** 检查测试设备是否收到 `generate_lead`。DebugView 在启用调试模式的设备上显示事件；如果没有事件，依次检查生产页面是否加载正确的 GTM 容器、容器版本是否已发布、事件是否在 Tag Assistant 中触发、GA4 标签 Measurement ID 是否对应正确 Property，以及同意设置是否允许该标签触发。只在确认事件对应一次成功保存的 RFQ 后，前往 **Admin → Data display → Key events（关键事件）** 添加或启用 `generate_lead`；不要把 `form_start`、点击提交按钮或任意 `page_view` 标成询价转化。界面名称可能随 Google 更新变化，以账号当前界面为准。
6. 验收通过后记录 GTM 容器版本、部署版本和测试时间。GA4 报告处理可能有延迟；先以 Tag Assistant 的触发结果及 DebugView/Realtime 收件作为技术验收，不要因标准报告尚未更新而重复安装标签或重复创建事件。

**Tag Assistant 显示“Google Tag: GTM-... not found”时：** 先确认正式页面源码包含 `gtm.js?id=GTM-...`，浏览器 Network 中该请求返回 `200`，并且 `window.dataLayer` 中出现 `gtm.js`、`gtm.dom`、`gtm.load`。本项目使用标准静态 GTM script 和 body 开头的 `noscript` iframe；如果刚修改了 GitHub Variable 或代码，必须等待新的 GitHub Actions 部署完成，再关闭旧的 Tag Assistant 连接，从 GTM 当前工作区重新点击 **Preview** 打开新会话。检查时暂时关闭广告拦截器、隐私扩展和浏览器严格跟踪保护，允许第三方 Cookie/弹窗，并确认 Preview 打开的域名与实际测试域名完全一致（包括 `www`、协议和路径）。若 Network 中 `gtm.js` 被阻止、返回非 `200`，或页面仍是旧部署，Tag Assistant 可能只能显示源码中找到的 ID，却无法识别已运行的容器。

#### 阶段三：同意管理与隐私政策

在正式发布任何分析或广告标签前，先按目标访客地区和实际数据处理方式确定同意策略。若需同意管理，应实现真实可操作的设置界面，支持拒绝非必要标签、同意、撤回/修改，并将状态传给 Consent Mode；不能只在页面展示 Cookie 弹窗，也不能把 RFQ 联系同意复用为分析或广告同意。按照所选工具及地区规则配置 GTM Consent settings，验证选择前、拒绝后、同意后和撤回后的标签行为；不得把 Consent Mode 当作同意管理平台本身。

同步更新 `src/pages/privacy-policy/` 与 `src/pages/cookie-policy/`，准确披露 GA4、GTM、未来 Google Ads、用途、可能的数据处理/接收方和选择方式。只写已经实际启用的服务；检查浏览器网络请求与 Cookie/存储确认文案真实，不要承诺尚未实现的控制或数据保留期限。生产部署后从正式域名重新验收，再更新本节中的“当前状态”。

#### 阶段四：Google Ads 与线索归因

1. 创建并配置 Google Ads 账户、账单、目标地区及广告前，确认 GA4 `generate_lead` 已稳定且重复率合理。在 Google Ads 与 GA4 中将各自账号关联；在 Ads 的转化设置中导入 GA4 的 `generate_lead` Key event，或在需要 Ads 原生测量时由 GTM 安装 Google Ads conversion tag。二选一作为同一转化的主要计数来源，避免同时把 GA4 导入转化和 Ads 原生标签都设为 Primary 而重复计数。关联/导入后用 Ads 转化诊断和测试点击流程检查状态；报告可能有处理延迟。
2. 为评估广告来源，Google Ads 可启用 auto-tagging。网站现已支持全站读取 `gclid`、`gbraid`、`wbraid`，在访客允许归因存储后跨页面保存，并随 RFQ 写入 Gravity Forms，详细规则见下文“广告点击标识”。本次不采集 UTM 参数。不要把图纸或个人资料放进 URL、UTM 或分析事件。
3. 初期可以优化已确认提交的 RFQ；若之后要按“合格线索、报价、成交”优化，需由业务后台/CRM 保存广告点击 ID 和线索阶段，再按 Google Ads 支持的线下转化或增强型转化流程回传。当前项目没有 CRM、线索阶段回传或离线转化集成，这部分不是配置 GA4 事件就会自动获得。
4. 上线验证至少覆盖：自然访问、带 UTM 访问、带测试点击 ID 的访问、成功提交、验证/网络失败、重复提交、同意前后标签行为、Ads 转化诊断，以及 Gravity Forms 中归因字段是否与对应合成线索匹配。不得以真实客户图纸或个人资料做测试。

**账户配置与代码变更边界：** Search Console DNS、GTM/GA4/Ads 账号、容器发布、Ads 关联和转化设置都需要在 Google 控制台及 DNS 服务商中由有权限的人员操作；本仓库不能代为完成。GTM 页面加载开关、RFQ `generate_lead` dataLayer 事件和广告归因字段捕获/提交已在代码中实现。新增同意选择仅控制本站的点击标识存储和 RFQ 提交，不控制 GTM 标签、Consent Mode 或客服；统计/广告标签的同意管理与离线转化仍需独立实施和验收。Google 控制台菜单名称可能变化，操作时以对应官方帮助页面和账号界面为准。

官方操作参考（实施时复核页面要求）：[Search Console 添加网站与验证](https://support.google.com/webmasters/answer/34592)、[提交站点地图](https://support.google.com/webmasters/answer/7451001)、[GTM 安装容器](https://support.google.com/tagmanager/answer/14847097)、[GA4 与 Google Ads 关联](https://support.google.com/analytics/answer/9379420)、[将 GA4 Key events 导入 Google Ads](https://support.google.com/google-ads/answer/2375435)、[Consent Mode 概览](https://support.google.com/analytics/answer/10000067)。

## 7. 环境变量、配置与外部服务

### 7.1 配置位置

| 配置项 | 位置 | 用途及要求 |
| --- | --- | --- |
| `PUBLIC_GRAPHQL_URL` | 静态站点构建环境或根目录 `.env` | 公开 WordPress GraphQL 地址，供 RFQ 与 Blog 使用；未配置时默认 `https://wp.belaroprecision.com/graphql`，各部署环境仍应显式设置并确认可访问 |
| `PUBLIC_TURNSTILE_SITE_KEY` | 静态站点构建环境或根目录 `.env` | Turnstile 公开 Site Key，会写入产物；为空或仅空白时不启用人机验证，表单仍可提交 |
| `PUBLIC_GTM_ID` | 静态站点构建环境或根目录 `.env` | 可选 GTM Web 容器 ID（`GTM-...`）；默认空白不加载 GTM；设置前完成同意管理及隐私政策更新 |
| `PUBLIC_LIVECHAT_ENABLED` | GitHub Variables、Pages 构建变量或根目录 `.env` | 仅支持 `true` / `false`；留空默认启用，停用必须填 `false` |
| `PUBLIC_LIVECHAT_SCRIPT_URL` | 同上 | 客服 HTTPS 脚本地址，默认 `https://wsdesk.geekmt.com/livechat/embed.js`，禁止包含凭证或片段 |
| `PUBLIC_LIVECHAT_CHANNEL_ID` | 同上 | 公开 UUID 频道标识，默认 `3c60547b-7bb7-48c3-8f4a-813af839ff13` |
| `BELARO_TURNSTILE_SECRET_KEY` | WordPress `wp-config.php` 中的 PHP 常量 | 未配置或仅空白时停用后台验证；配置后强制校验 Token，仅后台使用，不得放入前端源码或静态站点构建环境 |
| `BELARO_TURNSTILE_HOSTNAME` | WordPress `wp-config.php` 中的 PHP 常量 | 校验访问者域名，必须与验证返回的 hostname 精确一致，不含协议或路径 |
| `RFQ_SCREENSHOT_PATH` | 浏览器测试进程环境 | 可选的 RFQ 截图路径；测试还会生成带 `-dropdown.png` 后缀的下拉截图 |

仓库提供 `.env.example`，可复制为本地 `.env` 并填写公开构建变量。GitHub 自动部署的必填配置在构建前校验；静态站点没有 Node.js 生产启动过程。示例：

```dotenv
PUBLIC_GRAPHQL_URL=https://cms.example.com/graphql
PUBLIC_TURNSTILE_SITE_KEY=
PUBLIC_GTM_ID=
```

`.gitignore` 已忽略 `.env`、`.env.*`（保留 `.env.example`）和常见 `.pem`/`.key` 私钥文件；`.dockerignore` 排除本地依赖、构建产物、Git、环境文件和私钥。真实 SSH 私钥仅保存在 GitHub Secrets，不得写入源码或公开构建变量。

在 `src/config.ts` 中配置 `gravityForms`：

- `graphqlUrl`：优先使用 `PUBLIC_GRAPHQL_URL`，未配置或空白时使用 `https://wp.belaroprecision.com/graphql`；修改后必须重新构建。
- `formId`：当前为 `1`，切换后台表单时应同步复核所有字段映射。
- `fields`：配置数据库字段 `id` 和 `type`；支持 `text`、`name`、`email`、`file`、`consent`、`checkbox`、`checkboxes`。单项 Checkbox 使用 `inputId` 和 `choiceValue`；多项 Checkbox 使用 `choices` 数组，逐项配置 `inputId` 和 `value`。Consent 使用 `type: 'consent'`。
- `uploadsEnabled`：当前为 `true`；部署时须先安装 WPGraphQL Upload，并确认存在 `fileUploadValues` 输入。
- `turnstileSiteKey`：来自 `PUBLIC_TURNSTILE_SITE_KEY`，只能使用公开 Site Key。

Blog 在构建期按 WPML `en-us` / `zh-cn` 分别分页读取全部已发布文章，英中列表与分类隔离，不再截取前 12 篇。英文 `/blog/`、`/post/<slug>/`、`/category/<slug>/` 保持不变；中文使用 `/zh-cn/blog/`、`/zh-cn/post/<slug>/`、`/zh-cn/category/<slug>/`。列表、分类和正文均生成静态 HTML，语言切换按 WPML 关联 ID 指向实际生成的公开版本，缺译禁用，不回退英文。设置各语言 Canonical、hreflang、HTML lang 和 Open Graph locale，接入 Sitemap 与 Agent Markdown；空语言列表 noindex 且不加入 Sitemap。新增、修改、删除文章、分类或发布状态后必须重建发布；请求失败或返回语言/状态不符会停止构建。详细操作、范围和验收见 [Blog 多语言前端指南](docs/BLOG-I18N.md)。上述 WPML 内容流程仅针对 Blog；全站业务页面与公共导航的中文支持见第 1 节。

中文文章的系统占位 slug（如 `translation-51-zh-cn`）在构建时按 WPML 关联 ID 使用对应已发布英文文章的可读 slug；人工设置的中文或自定义 slug 保持不变。旧技术地址在 Nginx 与 Pages 返回 301，保留查询参数，不加入 Sitemap 或 Markdown；WordPress 后台 slug 和 CTE 译文不改动。更新后需重新构建并部署，详见 [Blog 多语言前端指南](docs/BLOG-I18N.md#技术型-slug-的前端修复)。

文章详情的面包屑按分类名称字母顺序选择首个分类并链接到其归档；首个分类为 Uncategorized 或无有效分类时，直接返回 Blog。

文章详情在标题/日期区下方、特色图片及正文（含全宽 Hero）上方显示可折叠目录，使用浅灰面板、描边按钮和编号链接。构建时从实际渲染的正文及 ACF 模块中按顺序提取非空 H2/H3，H3 缩进，自动生成唯一锚点；没有标题时不显示目录，不收录文章总标题或评论区。目录默认收起并显示最多前三项预览，预览从上到下逐渐淡出，不再以超过三项作为渐变条件；预览链接获得焦点时恢复清晰。点击 `Table of contents`（中文为“文章目录”）展开全部，完整目录不使用渐变，再次点击恢复预览。采用原生 `details/summary`，禁用 JavaScript 时仍可操作，锚点跳转沿用全站固定页头偏移。旧文章浏览器回退渲染复用相同提取规则。无需后台新字段、依赖或环境变量，文章修改后仍需重新构建发布。回归命令：`node --test tests/blog-toc.test.mjs tests/blog-acf.test.mjs`。

渐变预览底部另设居中展开/收起按钮，不受渐变遮罩影响；英文显示 `Show full table of contents` / `Collapse table of contents`，中文显示“展开全部目录”/“收起目录”。底部按钮与顶部原生入口共用展开状态，支持键盘操作并同步 `aria-expanded`；长目录从底部收起后保持按钮可见。底部按钮需要 JavaScript，禁用脚本时隐藏，顶部原生入口仍可使用。

原目录向上滚出固定页头下沿后，正文阅读期间在屏幕左侧显示固定目录；滚回原目录或离开正文区域时隐藏。1960px 及以上宽屏默认展开在正文左侧留白，较窄屏幕默认显示可展开的小标签，避免常驻目录遮挡正文；窄屏点击章节后自动收起，也可按 Escape 收起。面板避让页头，长目录内部滚动，复用相同的 H2/H3 锚点和浏览器回退更新规则。浮动入口需要 JavaScript，无脚本时仅保留原位置目录，不新增依赖或后台配置。

Blog 正文及 ACF 富文本中的列表项可用 `[ ] 内容` 表示未勾选、`[x] 内容` 或 `[X] 内容` 表示已勾选，也支持 `☐`、`☑`、`☒` 前缀。标记与内容之间需有空白；构建期和旧文章浏览器回退渲染均自动转换为统一方框，隐藏对应列表项的圆点或编号，普通列表项保持原样。Agent Markdown 导出仍保留 `[ ]` / `[x]` 状态。状态仅用于静态展示，不支持点击、保存或修改 WordPress 内容；编辑后仍需重新构建部署。回归命令：`node --test tests/blog-checklist.test.mjs tests/blog.test.mjs tests/blog-acf.test.mjs`。

文章详情在构建时读取 ACF PRO 的 `articleContent.contentBlocks`，通过 Astro 模块按顺序呈现富文本、标题、图片、图文组合、提示/引用、参数表和行动引导。字段组须启用 WPGraphQL for ACF 并公开 `articleContent`，Flexible Content 布局及字段名必须与 `src/lib/blog.mjs` 的查询匹配；参数表的参数值 GraphQL 字段为 `value`。后台字段变更需同步修改查询。没有内容模块的旧文章使用 WordPress `content`；有模块的文章不会拼接旧正文，未知布局构建时输出警告且不会自动显示。富文本仍执行 HTML 白名单清理，模块链接和图片地址限制为安全协议。静态文章正文以最近一次构建为准，浏览器读取评论时不会覆盖它；发布、更新或删除文章后仍需重新构建部署。

#### Post ACF 通用宽度设置

富文本（`RichText`）、标题（`Heading`）、图文组合（`MediaText`）、提示/引用（`Callout`）、参数表（`SpecTable`）和行动引导（`CallToAction`）均支持模块级宽度设置。宽度直接作用于原有模块，不改变标题层级、图文顺序、表格语义和链接行为；标题与内容一起展开，图文组合在移动端仍为单列。

在上述每个现有 Layout 中添加 Select 子字段，标签为“展示宽度”，ACF 字段名和 GraphQL 字段名均为 `width`，开启 GraphQL 显示，默认值 `content`，返回格式 Value，关闭多选。Choices：

```text
content : 正文宽度
wide : 宽幅
full_width : 全宽
```

`content` 与正文对齐；`wide` 居中展开，最大 1440px，窄屏保留 24px 左右边距；`full_width` 贴合文章页面左右边缘。字段为空、未设置或值无效时使用正文宽度；兼容单值和数组返回。全宽采用已有文章页面容器的可用宽度，避免将滚动条计入宽度。图片和固定背景继续使用各自已有的宽度字段。

**发布前先在 WordPress 配置好这 6 个 `width` 字段，并在 GraphiQL 中确认对应 Layout 类型可查询 `width`，再构建部署前端。** 本次已更新 `src/lib/blog.mjs` 的 6 个查询片段，后台 schema 缺少任意一个字段均会导致构建失败；字段存在但旧文章尚未设置值不影响构建与显示。本仓库不包含后台字段组定义，本次未修改真实 WordPress 配置，也未新增依赖或环境变量。

回归测试使用模拟 GraphQL 构建页面，验证 6 种模块的正文、宽幅与全宽布局，覆盖 320–2560px、单值/数组返回、空值/无效值回退、长文本、图文响应式排列和页面横向溢出；命令见下方固定背景模块测试说明。

#### Post ACF Hero 内容模块

新增 `Hero` 内容布局，参考 About 页的背景横幅：背景图等比覆盖、深色渐变遮罩、左对齐小标题、白色主标题、橙色强调标题、描述和两个可选按钮。`Content Width` 将整个 Hero 限制在正文宽度；`Full Width` 将背景展开至页面左右边缘，但内部文字保持站点正文对齐。移动端按钮上下排列，长文自动撑高，不裁切正文。Hero 作为文章内容模块按顺序显示，使用 H2，不替换文章原有 H1、日期、面包屑或特色图；如果需要放在正文开头，将其移到模块列表第一项。

与现有布局一致，在 **ACF → Field Groups → Blog Article Content → content_blocks** 手动新增 Layout，标签为“Hero”，名称为 `hero`，GraphQL 类型名为 `Hero`，开启 GraphQL 显示；不要新建或覆盖整个字段组。添加以下子字段并保持 GraphQL 名称一致：

| 字段标签 | ACF 字段名 | 类型与设置 | GraphQL 字段名 |
| --- | --- | --- | --- |
| 小标题 | `label` | Text，可选 | `label` |
| 主标题 | `heading` | Text，可选 | `heading` |
| 强调标题 | `text` | Text，可选；橙色显示在主标题下一行 | `text` |
| 描述 | `description` | Textarea，可选；New Lines 为 No Formatting | `description` |
| 背景图片 | `background_image` | Image，返回 Image ID | `backgroundImage` |
| 主按钮 | `link` | Link，返回 Link Array；按钮文字使用 Link Title | `link` |
| 次按钮 | `secondary_link` | Link，返回 Link Array；支持页面锚点 | `secondaryLink` |
| 区域最小高度 | `min_height` | Number；默认 560，最小 100，最大 2000，步进 1，后缀 px | `minHeight` |
| 区域宽度 | `width` | Select；默认 content，返回 Value，关闭多选；选项见下方 | `width` |

```text
content : Content Width
full_width : Full Width
```

空值和无效宽度回退为 `Content Width`；兼容 Select 单值与数组返回。无效高度回退 560px。文字为纯文本，不执行 HTML；背景仅允许 HTTP(S)，按钮允许 HTTP(S)、相对路径、锚点、mailto 和 tel；按钮缺少有效 URL 或 Link Title 时不显示，新窗口链接带 `noopener noreferrer`。无背景图片时保留深色底。背景图为装饰，不重复朗读媒体 Alt。新增文字复用已有翻译白名单 `label`、`heading`、`text`、`description` 和 Link Title，不需要修改翻译接口；实际 ACFML/CTE 字段仍需测试站验收。

**发布顺序：先配置 ACF Layout，在 GraphiQL 中确认 `ArticleContentContentBlocksHeroLayout` 及表中全部字段可查询，再构建部署前端。** 仓库没有真实后台字段组定义，本次没有写入 WordPress；后台尚未添加类型或字段时，新的 GraphQL 查询会导致构建失败。文章保存后需重新构建部署。未新增依赖、环境变量或数据库 Migration。

回归命令：`node --test tests/blog.test.mjs tests/blog-acf.test.mjs`。使用隔离模拟 GraphQL 构建，覆盖两种区域宽度、单值/数组返回、无效值回退、320–2560px 布局、背景解码及铺满、文字颜色、长文本、双按钮安全链接与无 JavaScript 渲染；模拟验证不替代真实后台联调。

2026 年 11 月 29 日 Hero 验证：上述命令 11 项通过，子进程全站字号/布局 2 项通过（37 个 HTML 页面、8 种宽度，共 296 次检查），Agent 发现及 Markdown 4 项通过、真实 Nginx 1 项跳过。`npm run build` 的前端编译通过，但真实 GraphQL 返回 `Unknown type "ArticleContentContentBlocksHeroLayout"`，生产构建失败，确认当前后台尚未注册新布局；须先完成字段配置，不能发布本轮未完成的 `dist/`。`git diff --check` 通过，仅有行尾转换提示。未执行项目未配置的独立类型检查和 ESLint，未部署。

#### Post ACF 固定背景内容模块

沿用之前为 Post 定义的 ACF PRO Flexible Content 方案，在 **ACF → Field Groups → Blog Article Content → content_blocks** 中手动新增 Layout，不创建 WordPress Widget、Gutenberg Block 或额外插件，不新建字段组。保留原字段组的 Post Type 等于 Post 显示规则和 `articleContent` GraphQL 配置。

Layout 标签为“固定背景”，名称为 `fixed_background`，GraphQL 类型名配置为 `FixedBackground`，开启 GraphQL 显示。添加以下子字段，并保持对应 GraphQL 字段名一致：

| 字段标签 | ACF 字段名 | ACF 类型 | 配置 | GraphQL 字段名 |
| --- | --- | --- | --- | --- |
| 标题 | `heading` | Text | 可选 | `heading` |
| 描述 | `description` | Textarea | 可选；New Lines 为 No Formatting | `description` |
| 背景图片 | `background_image` | Image | 必填；返回 Image ID | `backgroundImage` |
| 按钮类型 | `button_type` | Select | `link : 链接`、`document : 文档`；默认 link；返回 Value；关闭多选 | `buttonType` |
| 按钮文字 | `button_label` | Text | 可选 | `buttonLabel` |
| 按钮链接 | `link` | Link | 返回 Link Array；条件显示：button_type 等于 link | `link` |
| 按钮文档 | `document` | File | 返回 File ID；条件显示：button_type 等于 document；允许 pdf,doc,docx,xls,xlsx,ppt,pptx,txt,zip | `document` |
| 容器最小高度 | `min_height` | Number | 必填；默认 480，最小 100，最大 2000，步进 1，后缀 px | `minHeight` |
| 容器宽度 | `width` | Select | `content : 正文宽度`、`wide : 宽幅`、`full_width : 全宽`；默认 content；返回 Value；关闭多选 | `width` |

在文章的内容模块中选择“固定背景（Fixed Background）”，可配置：

| 设置 | 类型及行为 |
| --- | --- |
| 标题、描述 | 文本与多行文本；描述保留换行，不渲染 HTML |
| 背景图片 | ACF Image，GraphQL 为 `backgroundImage { node { sourceUrl altText } }` |
| 按钮类型 | 链接（`link`）或文档（`document`），后台只显示对应字段 |
| 按钮文字 | 可自定义；留空时链接使用 ACF Link 标题，文档使用 `Download document` |
| 按钮链接 | ACF Link，支持 URL 和新窗口选项；新窗口带安全 `rel` |
| 按钮文档 | ACF File，GraphQL 为 `document { node { mediaItemUrl } }`；支持 PDF、Office 文档、TXT 和 ZIP，点击打开文档地址，是否下载由文件服务器决定 |
| 容器最小高度 | 100–2000 的整数，单位 px，默认 480；内容较长时容器自动增高，前端异常值回退 480px |
| 容器宽度 | 正文宽度（`content`）、宽幅（`wide`）或全宽（`full_width`）；宽幅最大 1440px，在窄屏保留页面边距；全宽铺满页面可用宽度，不保留左右页面边距 |

图片 Layout（`image`）的“展示宽度”同样支持 `full_width : 全宽`，图片保持原始宽高比，说明文字跟随图片容器。请在现有图片 Layout 和固定背景 Layout 的 `width` Select 字段 Choices 中分别追加 `full_width : 全宽`，保留已有选项、默认值与字段名，返回格式保持 Value。前端兼容单值和数组返回；无需修改 GraphQL 查询或新增字段。全宽模块使用文章页面容器的可用宽度计算，不将桌面滚动条宽度计入，避免横向溢出。保存后台配置并选择全宽后，仍须重新构建发布前端才能更新线上页面。

该布局名称保留 `fixed_background`，显示效果为滚动视差：容器与文字正常滚动，背景以约一半速度移动，在容器内逐步露出图片的不同裁切位置，而不是图片与文字整体同步移动。背景使用绝对定位的加高伪元素，结合被动滚动监听和 `requestAnimationFrame` 更新 `transform`，不依赖 `background-attachment: fixed`；上下预留完整视差行程并由容器裁剪，桌面和触屏均生效。尺寸变化自动重算。按该模块的效果要求，即使系统报告 `prefers-reduced-motion: reduce` 也保留直接随滚动变化的视差，不添加惯性或自动播放动画；禁用 JavaScript 时显示随模块滚动的静态背景。此约定仅限该模块，网站其他组件继续保留各自的减少动态效果处理。图片居中覆盖并叠加遮罩；未设置有效图片时显示深色底色，不安全的图片、文档和链接协议会被忽略。

**发布顺序：先保存上述 ACF Layout，并在 GraphiQL 中确认 schema 出现 `ArticleContentContentBlocksFixedBackgroundLayout` 及上述字段，再构建部署前端。** 前端查询新增了该布局片段，后台尚未注册类型时构建会失败，不应先部署前端。WordPress 发布或修改模块后仍须重新构建。后台实际字段名不同或已存在同名布局时，先核对字段与 `src/lib/blog.mjs` 一致，不要直接覆盖。当前本地测试使用模拟 GraphQL，不代表已配置或验证真实 ACF 后台。

回归命令：`node --test tests/blog.test.mjs tests/blog-acf.test.mjs`。ACF 测试自动启动模拟 GraphQL 并构建临时站点，验证两类按钮、图片加载、安全协议、高度、宽幅与正文宽度、图片与背景全宽、长内容、旧文章回退，并对比桌面/触屏实际滚动前后的背景像素。全宽测试覆盖 320–2560px、单值与数组返回、无横向溢出及图片原始宽高比。减少动态效果模式下同样验证 50% 位移与裁切变化，覆盖首次加载及运行中切换偏好；禁用 JavaScript 时验证静态背景。未安装 Playwright 时仅执行静态检查并输出提示。设置 `BLOG_SCREENSHOT_DIR` 为已有绝对目录可保存响应式截图。

评论表单使用 WPGraphQL 自带的 `createComment` mutation，支持顶层评论和 `parent` 层级回复。WordPress 必须启用文章评论、允许符合站点策略的匿名评论，并配置评论审核与反垃圾措施；访客邮箱只提交到 WordPress，不在页面展示。提交成功后页面重新读取公开评论，处于待审核状态的评论不会立即显示。

评论的 up/down vote 由 `wordpress/mu-plugins/belaro-blog-graphql.php` 提供：插件注册文章级批量字段 `Post.belaroCommentVotes(visitorToken)` 与 `belaroVoteComment` mutation，并创建 `wp_belaro_comment_votes`（表前缀以实际 WordPress 配置为准）。正文、评论与投票使用独立查询；后台未安装投票插件或暂时缺少投票字段时，文章和评论仍正常显示，仅禁用投票按钮并给出状态说明。浏览器在 `localStorage` 生成随机 token，服务端仅保存加盐 HMAC，允许同一 token 对同一评论创建、切换或清除一票。该机制不等同账号身份，清理存储或更换浏览器可获得新 token；生产仍需使用 Cloudflare/WAF 限速、日志监控和反滥用策略，不能把投票结果视为强身份验证数据。

评论成功提交后，姓名和邮箱保存在浏览器 `localStorage` 的 `belaro.blog-contact` 中供后续填写，不保存正文；清除该网站浏览器数据即可移除，存储不可用时仍可提交。评论与 RFQ 共享 Turnstile 配置及服务端 Siteverify 校验，分别使用 `comment` 和 `rfq` action；启用时评论请求通过 `X-Turnstile-Token` 传递令牌，WordPress 在 `createComment` 解析前校验。上线需同时重新构建前端并更新 WordPress 的 `belaro-graphql-upload.php` MU 插件，前后端启停配置须一致；未配置 Secret 时沿用现有关闭验证行为。

部署 WordPress 时必须同时复制 `belaro-graphql-upload.php` 与 `belaro-blog-graphql.php` 到 `wp-content/mu-plugins/`，确认运行账户有建表权限，并在 GraphQL schema 中检查 `createComment`、`belaroCommentVotes` 和 `belaroVoteComment`。生产站点还需允许官网 Origin 跨域访问 JSON GraphQL POST。本轮已确认生产 GraphQL 可读取文章正文和评论，但当前 schema 缺少 `belaroCommentVotes`；在 MU 插件部署并验证前，前端会按上述规则只禁用投票。

站点域名分别存在于 `src/config.ts` 的 `site.domain` 和 `astro.config.mjs` 的 `site`，当前均为 `https://belaroprecision.com`；更换域名时应同步维护。所有这些静态配置更改后均须重新构建部署。

类目链接使用 `/category/<WordPress类目slug>/`，全部文章入口为 `/blog/`。旧 `/blog/?category=<slug>` 在启用 JavaScript 时跳转到分类页，并保留其他查询参数与锚点。旧 `/blog/article/<slug>/` 在仓库提供的 Nginx 和 Pages Worker 配置中返回 301；其他静态托管环境需自行配置同等 HTTP 重定向，生成的旧地址 HTML 提供客户端跳转兜底。旧 `/blog/article/?slug=<slug>` 需要 JavaScript 和可用的 GraphQL 才能跳转。旧链接不加入 Sitemap；发布时应同步更新服务器配置并验证重定向。

### 7.2 外部服务与 Turnstile 配置

外部服务包括 WordPress GraphQL、Cloudflare Turnstile 和 Google Fonts（DM Sans、Manrope）。只有表单后台和验证服务承担询价接收及校验；页面摄影图片由 Astro 在构建时生成至本站 `/_astro/`，字体仍由访问者浏览器从 Google Fonts 加载。当前仓库没有邮件发送代码或 SMTP 配置，通知由独立 WordPress/Gravity Forms 环境负责。

RFQ 人机验证为可选功能。未配置 `PUBLIC_TURNSTILE_SITE_KEY`（含仅空白）时，前端不加载 Turnstile 脚本、不展示验证组件、不发送验证 Header，允许普通和附件提交；姓名、邮箱等字段校验及防重复提交保持生效。需要启用时，在 Cloudflare 控制台中打开 Turnstile，创建组件，添加正式前端域名（如 `belaroprecision.com`；若使用 `www`，也需加入对应域名），选择 Managed 模式并取得 Site Key 和 Secret Key。控制台入口名称可能变化，以实际界面为准。

启用时，将 Site Key 配置为前端构建变量，将 Secret Key 和精确前端 hostname 配置为上述 WordPress 常量。停用时，清空前端 Site Key 并重新构建，同时移除或清空后台 Secret Key。服务端独立依据 Secret Key 决定是否验证，不接受客户端传参关闭验证；若后台仍配置 Secret Key，前端无 Site Key 的请求仍会被后台拒绝。复制仓库 `wordpress/mu-plugins/` 下的两个 PHP 文件到后台同名目录。上传兼容插件仅在服务端 Secret Key 非空时，对查询文本匹配到的 `mutation` 和 `submitGfForm` 请求调用 Turnstile Siteverify，核对 `success`、hostname 和 `rfq` action；启用后缺 hostname、缺失/无效/过期 Token 或验证失败时，将请求替换为 `query { __typename }`，避免执行原提交。该实现依赖查询文本匹配，不能据此认定后台所有调用路径都已完成安全审计。WordPress 需能向 Cloudflare 发起 HTTPS 请求；CORS 需允许 `X-Turnstile-Token`。上线前验证有效、缺失、无效和过期 Token 的真实行为。

移动端 RFQ 搜索下拉根据浏览器可视区域调整位置和列表高度，以适应软键盘；国家同步电话区号时不转移输入焦点。真实 iPhone Safari 的软键盘行为仍需设备验收。

## 8. RFQ 架构与后台对接

### 8.1 请求流程与字段映射

浏览器收集表单和按需启用的 Turnstile Token → `src/lib/gravity-forms.mjs` 构造请求 → WordPress MU 插件校验 → WPGraphQL for Gravity Forms 的 `submitGfForm` 保存条目 → 前端解析结果。纯文本请求使用 JSON；附件使用 GraphQL multipart 格式，依赖 WPGraphQL Upload。前端不保存 WordPress 密码或 API 私钥。

当前代码中的表单 ID 为 `1`，字段映射如下；这是仓库配置事实，后台当前实际配置仍需复核：

| 前端字段 | 后台字段 ID | 映射类型 |
| --- | --- | --- |
| `name` | 1 | `name` |
| `email` | 3 | `email` |
| `company` | 4 | `text` |
| `country` | 5 | `text` |
| `phone` | 6 | `text` |
| `process` | 7 | `text` |
| `material` | 8 | `text` |
| `quantity` | 9 | `text` |
| `tolerance` | 11 | `text` |
| `attachment` | 12 | `file` |
| `details` | 13 | `text` |
| `consent` | 14 | `consent` |
| `documents` | 15 | `checkboxes` |
| `gclid` | 16 | `text`（后台为 Hidden） |
| `gbraid` | 18 | `text`（后台为 Hidden） |
| `wbraid` | 17 | `text`（后台为 Hidden） |

#### 广告点击标识

2026 年 11 月 19 日按用户确认的后台字段 ID 接入上述三个可选隐藏字段。`src/lib/ad-attribution.mjs` 负责读取、存储与过期控制；公共布局加载 `AdAttribution.astro`，RFQ 提交前再次同步隐藏字段，普通 JSON 与附件 multipart 提交均支持。无需新增依赖或环境变量；不改变已有字段 ID 和 `generate_lead` 事件，也不把点击 ID 加入 dataLayer。

- 默认不保存、不提交点击标识。广告落地 URL 含有效参数且尚无选择时，页面底部显示英文 Advertising preferences，Allow 与 Decline 均可操作；页脚同名按钮可随时修改。RFQ 联系同意不代表归因同意，不做选择或拒绝均不影响正常询价。
- Allow 后用本站 `localStorage` 的 `belaro.ad-attribution` 保存当前 URL 中的三个标识和时间戳，最长 30 天，跨同源页面、刷新和重新打开浏览器保留。新有效广告点击整组替换旧值，普通无参数访问不清空记录或延长有效期。仅保留三个点击字段，不采集完整 URL、UTM 或表单内容。
- `belaro.ad-attribution-consent` 记录允许/拒绝及时间，最长 180 天。撤回同意立即清除浏览器归因记录、清空隐藏字段；其他已打开标签页通过 storage 事件同步，提交前再次核验。已送达后台的条目不会被自动删除。到期数据在下次访问或提交时清理，不宣称浏览器关闭期间会自动删除。
- 同名重复参数、空值、超过 1024 字符或含空白/控制字符的值会忽略，不截断或改变合法标识的大小写。无标识或拒绝时，GraphQL 不发送这三个字段；后台须保持非必填。浏览器禁止存储时不采集，询价功能继续工作。
- 同源存储不自动跨 `www`/裸域或其他域名共享，浏览器清理数据后无法恢复。未同意前跨页离开广告落地页，不保留该次标识。服务端收到的点击 ID 仍是客户端提供的归因元数据，不能用于认证、权限或证明真实广告点击。
- 此功能仅将点击标识随 RFQ 保存，不会自动向 Google Ads 回传转化；GTM/GA4/Ads 的标签、转化设置与标签同意控制仍需单独配置。上线前按实际地区及投放方案核定政策文案与同意机制。

验证命令：`node --test tests/ad-attribution.test.mjs tests/gravity-forms.test.mjs`；先执行 `npm run build`，再运行 `node --test tests/ad-attribution-browser.test.mjs tests/rfq-submission.test.mjs tests/legal-pages.test.mjs`。浏览器测试阻断外网并模拟 GraphQL，不创建真实线索。生产验收需从正式域名带合成测试参数进入首页/服务页，允许后转到 Contact 提交，检查后台条目 16/18/17 与输入一致，同时验证拒绝、撤回和自然访问均为空。

2026 年 11 月 19 日验证：`npm run build` 通过，生成 14 页；执行 `node --test tests/ad-attribution.test.mjs tests/ad-attribution-browser.test.mjs tests/gravity-forms.test.mjs tests/rfq-submission.test.mjs tests/legal-pages.test.mjs tests/site-navigation.test.mjs tests/site-typography.test.mjs`，22 项全部通过。覆盖跨页/刷新、最近点击替换、过期、重复同意、拒绝/撤回、跨标签页同步、存储受限、JSON/附件提交与原有询价回归；390px 和 1440px 同意条截图已复核，320–1440px 响应式断言通过。`git diff --check` 通过。未连接真实 WordPress 后台、未部署；项目未配置独立类型检查或 ESLint 脚本，本次未执行这两项。

用户已确认新增文件需求字段 15。当前配置的子项为 `15.1` → `FAI report`、`15.2` → `CMM / dimensional report`、`15.3` → `EN 10204 3.1 material cert`，提交时过滤未知值、去重，未勾选时发送空数组。子项输入编号和存储值必须与后台一致；若后台启用独立 choice value 或修改过选项，应同步修改 `src/config.ts` 的 `documents.choices` 和前端选项。本次本地后台连接被拒绝，尚未核实子项配置，也未创建真实询盘；自动化测试使用模拟后台。

原文记录：2026 年 11 月 4 日本地表单 1 名为 `RFQ`，采用当时的字段（另含交期字段 10）；WPGraphQL Upload `0.1.5`、WPGraphQL `2.23.1`、WPGraphQL for Gravity Forms `0.13.4` 已安装并启用。这些后台版本和启用状态本次没有重新连接核实；WordPress、PHP、Gravity Forms 和数据库的版本及运行配置待确认。

可选电话字段位于国家/地区之后。区号下拉支持搜索、国旗和区号；国家名称来自 `Intl.DisplayNames`，区号来自构建时的 libphonenumber-js 元数据。修改电话所属国家会保留已输入号码，不会反向修改 RFQ 国家字段。提交时将区号和号码合并为字段 6 的一个值；空号码保持为空，以 `+` 开头的粘贴号码不会重复添加区号。原文记载后台字段 6 使用 `phoneFormat: 'international'`，条目 7 验证了合并号码 `+86 13800138000`，条目 8 验证了空电话；后台格式和条目本次未复查。

2026 年 11 月 5 日已移除前端交期字段及提交映射；其余后台字段 ID 不变。原字段 10 不再发送，既有后台字段和历史条目保留。部署前确认后台字段 10 为非必填，避免后台校验阻止提交。

### 8.2 上传兼容与后台表单要求

图纸上传区下方显示 SVG 锁图标、保密说明「Files kept confidential, used only to quote and make your parts.」及隐私政策链接，文件输入通过 `aria-describedby` 关联该提示。隐私政策补充技术文件仅用于评估、报价及订单生产检验，不用于营销或公开展示；外协仅分享工作所需信息并遵守保密要求。此为业务处理承诺，不代表新增文件加密或访问控制功能。

原文记载本地 WordPress 已安装配套 MU 插件，本次未复查安装目录。新后台必须复制仓库中的插件文件。它通过 WPGraphQL content-type filter 兼容 WPGraphQL Upload multipart 请求，要求 `GraphQL-Require-Preflight: 1`，并将此 Header 和 Turnstile Header 加入 GraphQL CORS 允许列表。插件也注册了页面声明的 CAD 扩展 MIME 类型；未关闭 WordPress 文件内容检查或 Gravity Forms 扩展检查。文本 CAD 和 DWG 使用注册的 MIME 类型；二进制 CAD 若无法通过后台 MIME 校验，可打包 ZIP 后提交，仍需实际验证。

后台使用单页表单。姓名通过 `nameValues` 提交：首词进入 first，其余进入 last；若后台要求姓氏，单词姓名会得到校验错误，可按需要改用单行文本姓名字段并配置 `type: 'text'`。邮箱使用 `emailValues`，普通文本、段落、下拉使用 `value`。材料允许自填；工艺和数量可用文本或存储值一致的下拉字段。后台必填设置须与前端一致。

`attachment` 映射为单文件 File Upload。前端支持选择、拖放、移除附件，限制单文件 20 MiB（界面标为 20 MB），扩展名为 `pdf, step, stp, iges, igs, x_t, dwg, dxf, zip`。原文记载后台字段 12 采用同样限制，需重新确认后台、PHP 和 Web 服务器的上传/POST 限额。后台确认类型应为 Text。multipart 请求包含 `operations`、`map` 和二进制文件，由浏览器生成 Content-Type，避免丢失 boundary。

确认后台允许匿名 `submitGfForm`。前后端跨域时，WordPress 必须允许实际前端 Origin、JSON POST 和上传预检，以及校验/错误响应的 CORS；本地 HTTPS 证书需被浏览器信任。插件添加允许 Header 不等于完成 Origin 策略配置。应从真实前端域名测试，命令行成功不能证明浏览器 CORS 正常。不得暴露管理员凭证。新增 CAPTCHA 或后台必填字段时需补齐对应集成。没有 REST 回退或自动重试，避免在收件状态不明时重复创建条目。

前端只在 HTTP 成功、没有 GraphQL/字段错误且取得已保存的 `entry.id` 时显示成功。提交期间和确认成功后阻止重复提交；成功后只要修改任意表单字段即可重新提交，启用 Turnstile 时会清空旧 Token 并重置验证组件，必须完成新的验证后才能提交。字段错误显示在对应字段旁，后台 HTML 作为纯文本处理。网络故障、异常响应和未确认保存时保留输入并显示失败。字段 ID、映射类型或地址配置无效时阻止请求；配置 Site Key 后还必须取得有效 Token。启用后的 Turnstile 验证失败会阻止原表单提交，但生产通知送达、服务端文件策略和完整安全边界仍需独立验证。

原文保留的集成参考（本次未在线核对）：<https://github.com/axewp/wp-graphql-gravity-forms/blob/develop/docs/submitting-forms.md>。

### 8.3 原有本地联调记录

原文记载：2026 年 11 月 4 日，从 `http://localhost:4322` 向本地 HTTPS GraphQL 后台进行匿名浏览器提交，PDF、STEP 和无附件场景通过，包含浏览器 CORS/预检；条目 3、4、5 中项目详情和同意值符合预期，PDF/STEP 文件字节已在磁盘核对，均为标记 `LOCAL TEST` 的合成条目，条目 2 为更早的 PDF 测试。原文另记本地邮件使用 Mailpit。

以上条目、文件、邮件和当前后台状态本次未重新核实，不能用来证明当前 Turnstile 集成或生产环境可用。生产邮件投递、其他 CAD 格式和真实 Token 的完整流程仍待确认。本次自动化测试模拟后台和 Turnstile，不创建 WordPress 条目。

## 9. 开发与内容维护

全站 favicon 使用 `public/belaroprecision-logo-favicon.webp`（444×444px），在 `src/layouts/BaseLayout.astro` 统一引用，同时提供 `public/belaroprecision-favicon.ico`（16、32、48px）和 `public/belaroprecision-apple-touch-icon.png`（180px，白底）。更换源图后执行 `node scripts/generate-favicons.mjs` 同步生成 ICO 和 Apple 图标；执行 `npm run build` 后可用 `node --test tests/favicon.test.mjs` 检查全站引用、构建资源及生成图像与源图的一致性。旧版图标文件保留但不再通过页面引用。浏览器可能缓存旧图标，发布后如未更新可清除站点缓存再验证。

先阅读根目录 `AGENTS.md`，遵循现有 Astro、TypeScript 和原生 CSS 结构。页面位于 `src/pages/`；公共布局、导航和表单控件优先复用；颜色、字体和通用间距优先使用 `src/styles/global.css` 的现有变量与规则。公开联系方式、域名和字段配置位于 `src/config.ts`。后台上传及验证逻辑位于 PHP MU 插件，修改后需单独部署至 WordPress。

全站文字最小字号为 **16px**，桌面、平板和手机端一致；包括导航、页脚、标签、图片说明、表单提示与政策页面。页面及组件局部样式中的 `font-size`、`font` 简写和媒体查询也须遵守此限制；`small`、`sub`、`sup` 在全局样式中设有 16px 下限。新增样式时保留现有较大的标题字号。构建后执行 `node --test tests/site-typography.test.mjs`，检查全部静态页面的计算字号及响应式溢出。

2026 年 11 月 28 日补齐黄铜、碳钢材料页，以及 Blog 标题区、列表、评论和内容模块中的小字号，统一为 16px。字号回归增加源码直接字号检查（包括 `rem` 和 `font` 简写），并将 404 等所有构建 HTML 纳入八种屏幕宽度的浏览器检查；即使后台暂未发布文章，Blog 组件的直接字号定义仍会检查。执行 `node --test tests/blog-acf.test.mjs` 可构建临时模拟文章与分类，自动调用全站字号检查，并验证动态评论与内容模块的字号；`TYPOGRAPHY_DIST` 可指定字号测试使用的构建目录，默认仍为 `dist/`。模拟构建不作为发布产物，第三方嵌入服务内部的文字不受本站 CSS 控制。

本轮验证：上述模拟构建及 Blog 回归通过，31 个 HTML 页面在 320、390、700、701、1024、1100、1101、1440px 下共 248 次字号与横向溢出检查通过；动态评论及模块另覆盖 320–2560px，黄铜页已复核桌面和手机截图。Blog 数据层 10 项测试通过。真实后台 `npm run build` 重试仍因 WordPress GraphQL 超时失败，`dist/` 为不完整产物，不得发布；公开内容回归也因此缺少构建页面，未完成。未部署，未执行未配置的完整类型检查或 ESLint。

页面摄影和工艺图片分两类管理：既有根路径素材位于 `public/images/`，Machined Parts 分类主图和细节图位于 `public/images/machined-parts/`；需要 Astro 构建期优化的页面素材位于 `src/assets/images/`，通过 `src/data/images.ts` 显式映射并由 `ProcessImage.astro` 或 `MediaGallery.astro` 输出响应式图片。页面图片保持响应式宽度，非首屏图片默认 lazy。当前本地 WebP 素材包括首页铣削与车削主视觉、铣削与车削工艺细节、质量检验、OEM 批量生产、二次工艺、About 车间与设备团队场景、Industries 四类应用场景、Quality 检测与交付场景、RFQ 评审场景，以及六类 Machined Parts 代表性图片。上线前仍须确认授权、生成来源和公开范围；示意图片不代表客户案例、库存产品、设备资产证明或真实检测记录，实际能力仍需以图纸和项目评审为准。

Machined Blocks 卡片的细节图库使用 `machined-block-pocket.webp`（型腔与加工纹路）和 `machined-block-threaded-hole.webp`（螺纹孔与倒角），文件位于 `public/images/machined-parts/`；原始素材保留在 `webp/Machined Blocks/`。

2026 年 11 月 23 日 Machined Parts Hero 接入：将 `webp/machined-parts-component-collection-hero.webp` 复制到 `src/assets/images/pages/machined-parts/`，保留原始文件，以全幅等比裁切背景替换原线稿。Astro Image 提供响应式资源和首屏优先加载；标题、导语与按钮叠加于遮罩之上，手机端调整背景焦点。其余零件图库及跨页复用图位保持不变；来源与许可仍需确认，详见[图片需求与接入记录](docs/image-requirements/machined-parts.md)。

图片映射如下：`hero-cnc-milling.webp` 用于首页和 Capabilities 铣削展示，`hero-cnc-turning.webp` 用于车削展示，`milling-process-detail.webp`、`turning-process-detail.webp` 和 `production-oem.webp` 用于对应服务详情页，`quality-inspection.webp` 用于 Quality，`secondary-processes.webp` 用于 Secondary Processes，`about-workshop.webp` 用于 About，`contact-rfq.webp` 用于 RFQ。替换素材时应保持相同文件名，或同步修改 `src/data/images.ts` 中的导入、组件引用与 Alt 文本；不要直接编辑生成的 `dist/_astro/` 文件。

Machined Parts 卡片通过 `/contact/?part=<id>#rfq-form` 进入询价页。联系页只接受 `src/data/machined-parts.ts` 中的分类 ID，并仅在对应字段为空时预填加工工艺和项目详情；该流程没有新增后端字段，也不会把任意 URL 文本写入表单。字体通过 Google Fonts 外部加载，可根据实际需求考虑自托管。当前没有站内数据库初始化、迁移或页面内容 CMS 发布命令。

RFQ 表单会将 Full name、Business email、Company name、Country / Region、Phone / WhatsApp 的国家码和号码保存在浏览器 `localStorage` 的 `belaro.rfq-contact` 项中，并在所有复用 `RfqForm` 的页面恢复。输入变化会自动更新；项目详情、同意状态和图纸不会写入该项。浏览器禁用本地存储时，表单仍可正常填写和提交；清除该站点浏览器数据即可删除已保存的基础信息。相关披露见 [Cookie Policy](/cookie-policy/) 和 [Privacy Policy](/privacy-policy/)。

CNC Milling 页面位于 `src/pages/services/cnc-milling/index.astro`，沿用公共布局、设计变量和零件 SVG 组件；页面明确区分 3-axis、3+2 positional 与 simultaneous 5-axis 铣削配置，三类铣削零件由共享数据按 `CNC Milling` 工艺筛选。首页、Capabilities 铣削区、Machined Parts 的铣削工艺标签和页脚均已连接到独立页面，原 `/services/#milling` 锚点保留。

铣削询价入口为 `/contact/?process=milling#rfq-form`，只将空的加工工艺字段预选为 `CNC Milling`，项目详情保持空白并可自由编辑。`process` 参数仅接受固定值 `milling`；与有效 `part` 参数同时存在时，零件工艺优先。3-axis、3+2 positional 和 simultaneous 5-axis 是用户已确认的 Belaro 铣削能力，具体尺寸、材料、几何、精度和交期仍需按图纸逐项目确认。未新增后端字段、依赖或环境变量，示意图不代表客户案例。

2026 年 11 月 23 日 CNC Milling 配图接入：`webp/` 中的 7 张用户素材复制到 `src/assets/images/pages/services/` 并通过 `src/data/images.ts` 显式映射。CNC Milling Hero 改为全幅背景图；三种铣削配置、图纸评审、材料与表面要求均补充对应图片，正文图片按原始比例显示，避免拉伸；二次工艺区复用 `secondary-processes.webp`。图片来源、许可和真实性仍需上线前确认。`npm run build` 已通过，未新增依赖或环境变量。

配套工艺页面位于 `src/pages/services/secondary-processes/index.astro`。网站将磨削、热处理、表面处理和其他二次工艺描述为依托东莞及深圳制造生态与供应商网络协调的项目支持，不将其表述为全部自营能力。具体供应商、工艺标准、证书、检验方式和交期必须在报价阶段按图纸确认。公共 `SecondaryProcessSupport.astro` 区块已用于首页、Machined Parts、CNC Milling、CNC Turning 和 OEM Production 页面；Capabilities、About、Quality、页头和页脚也提供相应说明或入口。该变更未新增依赖、环境变量或 RFQ 后端字段。

Industries 页面位于 `src/pages/industries/index.astro`，保留首页引用的 `automation`、`machinery`、`fluid`、`laboratory` 四个锚点。行业与零件分类映射在页面中维护，零件名称复用共享数据，应用图通过 `ProcessImage.astro` 展示；配套工艺说明复用 `SecondaryProcessSupport.astro`。页面连接已有 RFQ 表单，不新增行业参数预填、后端字段、依赖或环境变量。液压/气动部分的压力、泄漏、清洁度与行业合规要求均需逐项目确认，未作现成测试服务承诺。

2026 年 11 月 10 日接入 `webp/待处理/` 中 14 张素材，原文件保留，发布素材复制至 `src/assets/images/` 并在 `src/data/images.ts` 映射，沿用 Astro 图片优化、响应式尺寸及懒加载：

| 页面位置 | 发布图片文件名（均为 `.webp`） |
| --- | --- |
| Industries 自动化、机械轴系、气动接口、测试设备 | `industry-automation-fixture`、`industry-machinery-shaft-assembly`、`industry-fluid-interface`、`industry-test-equipment-mounting` |
| About 车间、3 轴、联动五轴、车床、团队 | `about-workshop-overview`、`about-3-axis-cnc`、`about-simultaneous-5-axis-cnc`、`about-cnc-lathe`、`about-team-at-work` |
| Quality 检测设备、尺寸测量、包装、标识 | `quality-inspection-tools`、`quality-critical-dimension-check`、`quality-protective-packaging`、`quality-batch-identification` |

About 和 Quality 复用 `MediaGallery.astro`，桌面双列、手机单列；报告以完整原比例展示，可打开原始大图。页面已按要求移除所有 Illustrative 展示标签及相关图片 Alt 中的该表述，保留工艺说明；报告仍明确为样本，包装空白标签不代表真实批次记录。包装内容采用用户确认的单层加厚珍珠棉与硬纸箱方式；未增加设备型号、认证或检测能力承诺。

### Industries、About 与 Quality 图片接入验证（2026 年 11 月 10 日）

- `npm run build` 通过，生成 14 个静态页面和 99 个优化图片变体。
- `node --test tests/about.test.mjs tests/industries.test.mjs tests/quality.test.mjs` 的 3 项浏览器测试通过，覆盖 14 张新增图片的加载与解码、Quality 报告原比例及原图链接、关键正文和 320–1440px 响应式布局。
- Industries 全页、About 设备与团队、Quality 检测、报告、包装区域的桌面端和手机端截图已复核，未发现图片与文字交错、遮挡或横向溢出。
- 测试阻断外部网络，不验证图片的真实设备归属、报告真实性、联系方式或生产后台；本次未部署，项目未配置完整 TypeScript 类型检查和 ESLint，因此未执行这两项检查。

About 页面位于 `src/pages/about/index.astro`，以海外 OEM 按图加工需求为主线，展示 3 轴与联动五轴铣削、车削、小批量及重复订单定位，复用 `SecondaryProcessSupport.astro` 说明东莞及深圳供应商网络支持。合作流程和质量内容用于介绍评审方式；未添加未经确认的成立年份、设备数量、认证或客户案例。页面提供能力、行业、质量和 RFQ 入口，未新增依赖、后端字段或环境变量。

政策页共用 `src/layouts/LegalLayout.astro`，正文在 `src/pages/privacy-policy/`、`cookie-policy/`、`terms-of-use/` 维护；日期需随实际内容变化更新。Cookie 页按当前源码披露未接入 GA4、GTM、Google Ads 标签，未添加无实际控制作用的 Cookie 弹窗。未来接入统计、广告、托管注入脚本或新服务时，必须重新核查请求与存储、更新政策，并按投放地区实现真实的同意、撤回和标签控制机制；询价联系同意不等于广告个性化同意。本次没有新增依赖、配置变量或后端字段。

企业信息统一在 `src/config.ts` 的 `site.legalName`、`site.legalNameZh`、`site.location` 维护。Belaro Precision 保留为网站品牌，英文运营主体名称用于 About、Contact、隐私政策和使用条款，公共页脚不再展示运营主体说明；地址 `Shajing, Bao'an District, Shenzhen, Guangdong, China` 通过共享配置用于相关页面和页脚；中文法定名称仅在 Terms of Use 正文显示，不在全站页脚或其他页面展示。WhatsApp 显示号码及直达链接分别由 `site.whatsapp` 和 `site.whatsappUrl` 维护，并显示于 Contact 页面及公共页脚；该渠道不等同于 `site.phone` 普通联系电话。公司所在地与东莞及深圳供应商网络分开表述；未提供的街道地址不作补写。本次未新增环境变量、依赖或后端字段。

2026 年 11 月 16 日地址补充：东莞 CNC 加工厂地址由 `site.factoryLocation` 独立维护，英文为 `Mingsheng Machinery Factory, Building A, Yonglida Smart Industrial Park, No. 115 Xinhua South Road, Xinhe Community, Wanjiang Subdistrict, Dongguan, Guangdong, China`。Contact、About 联系区和公共页脚分别标注 `Dongguan CNC Factory` 与 `Shenzhen Office`；深圳办公室继续使用原有 `site.location`，地址内容未改变，法律页面的运营主体所在地也保持不变。来访或送货前仍需确认接待与收货联系人。未新增依赖或环境变量。

Google 官方参考（上线前核对当前要求）：[数据收集和使用政策](https://support.google.com/adspolicy/answer/6020956?hl=en)、[欧盟用户同意政策](https://www.google.com/about/company/user-consent-policy/)。应按所用产品与投放地区核对适用要求，不能将 Terms of Use、Cookie Policy 描述为所有 Google Ads 广告统一强制的独立页面。新增政策页面不代表生产 HTTPS、广告账户、追踪和适用法律已完成审核。

2026 年 11 月 6 日补充 3+2 CNC Milling：铣削页新增 `#three-plus-two` 能力卡与工艺区别 FAQ，桌面和移动导航加入对应入口；首页、Capabilities、About、Industries 和 Machined Parts 同步展示。3+2 表述为旋转轴先定位、切削时保持固定角度的定位五轴加工，与联动五轴分别介绍。具体工艺仍按图纸、装夹和刀具可达性确认；没有新增设备型号、公差或加工尺寸承诺，也没有更改 RFQ 后台工艺值。

### LiveChat 在线客服（2026 年 11 月 14 日）

全站公共布局通过 `src/components/LiveChat.astro` 异步加载客服脚本，使用 `is:inline` 保留原始外部地址和 `data-channel`，不参与 Astro 脚本打包。`src/config.ts` 读取第 7.1 节的三个 `PUBLIC_LIVECHAT_*` 构建变量，`src/lib/livechat-config.mjs` 统一处理默认值及校验，不新增依赖。变量未设置或仅含空白时保留当前已启用客服；删除变量不会停用，必须明确设置 `PUBLIC_LIVECHAT_ENABLED=false`，此时不加载脚本并忽略地址及频道校验。

后续更换同一 `script src + data-channel` 协议的客服，只需修改脚本地址及 UUID 频道变量后重新构建发布，无需改源码。本地使用 `.env`；VPS 发布使用 GitHub `production` Environment 或仓库 Variables；Cloudflare Pages 使用该项目的生产/预览构建变量，二者不会自动同步。具体操作见 [部署说明](docs/DEPLOYMENT.md#在线客服配置与更换)。静态页面不支持通过 VPS 容器或 Pages Functions 的运行时变量即时修改客服。更换完全不同的嵌入协议仍需改组件；更换服务商后必须人工复核隐私政策与 Cookie 文案中的域名和存储行为。

客服启用时返回顶部按钮距离底部 104px，为右下角收起的聊天入口留出空间；停用后恢复原位置。隐私政策和 Cookie 说明已补充客服请求、会话及待发消息本地存储披露。当前脚本在页面加载时直接执行，不提供客服同意或撤回控制；上线前须按目标地区及实际服务配置确认同意要求，如需事先同意应先停用并实现真实控制。不要将客服脚本的存储行为视为 GA4 或广告追踪，也不要承诺未验证的数据位置或保留期限。

验证命令：先运行 `npm run build`，再执行 `node --test tests/livechat.test.mjs tests/site-navigation.test.mjs tests/legal-pages.test.mjs`。自动化回归使用本地产物和模拟客服脚本，不发送真实聊天消息；生产渠道、跨域配置、客服收件和服务端保留策略仍需上线验收。

配置单元及部署链检查：`node --test tests/livechat-config.test.mjs tests/deployment.test.mjs tests/cloudflare-pages.test.mjs`（Pages 产物检查前先构建两套产物）。双平台完整构建矩阵在 PowerShell 执行 `$env:LIVECHAT_BUILD_MATRIX='1'; node --test tests/livechat-build.test.mjs`，覆盖替换、停用和空白默认值共六次构建，并逐页核对脚本和返回顶部位置类；最后恢复默认产物。默认不执行该耗时矩阵。

环境变量改造验证：上述六次构建全部通过，每次检查 14 页；执行 `node --test tests/livechat-config.test.mjs tests/deployment.test.mjs tests/cloudflare-pages.test.mjs tests/livechat.test.mjs tests/site-navigation.test.mjs tests/legal-pages.test.mjs tests/rfq-submission.test.mjs tests/gravity-forms.test.mjs tests/agent-markdown.test.mjs tests/agent-discovery.test.mjs`，37 项通过、0 项失败。未设置真实 Nginx 和 Pages 本地运行时地址，跳过相应的 2 项 HTTP 集成测试。本轮未执行 Docker 镜像构建、云端配置或部署；未新增依赖，也没有独立类型检查及 ESLint 命令。

本次本地验证：`npm run build` 通过，生成 14 页；新增客服测试 3 项、公共导航 1 项、政策页 1 项和 RFQ 提交 2 项均通过，客服桌面与手机截图已复核。`git diff --check` 通过；项目未配置独立类型检查与 ESLint，未执行这两项。未部署或发送真实客服消息。

### 客服 AI 知识库资料（2026 年 11 月 16 日）

新增[客服知识库使用说明](docs/customer-service/README.md)，包含可导入的中文业务 Markdown、50 条 QA（JSON 主数据及 Markdown）、建议系统指令、内部待确认清单和 28 道人工验收题。内容根据当前网站源码和公开配置整理，覆盖公司与双地址、加工和外协范围、材料与公差边界、询价上传、质量文件、保密和人工处理渠道；保留 No MOQ、24 小时报价目标及所有逐项目确认限制。

`agent-instructions.md` 应配置为系统指令；内部使用说明和审核清单不应导入访客业务知识库。正文及 QA 需业务负责人审核后导入，不表示已接入客服平台、已配置真实转人工/CRM/订单查询，也不代表已核验线上部署或实际业务能力。网站政策与 GTM 条件加载状态存在需线上复核的差异，客服不据此声称完全没有统计追踪。没有新增依赖、环境变量或页面行为。

修改 `docs/customer-service/qa.json` 后，运行 `node scripts/customer-service-qa.mjs` 同步生成问答 Markdown；使用 `node scripts/customer-service-qa.mjs --check` 和 `node --test tests/customer-service-knowledge.test.mjs` 检查结构、来源路径、联系方式、表单常量及文件同步。真实客服模型、多语言召回、人工转接和工具权限需另行验收，详见内部清单。

Industries 新增配图接入：用户 `webp/` 的 5 张图片复制到 `src/assets/images/pages/industries/`，保留原始文件。Hero 使用全幅等比裁切背景和文字遮罩，四个行业的接口细节图置于各自主图下方，正文完整等比显示。原有 4 张应用主图和 3 处复用图保持不变，生产页交付后补齐第 4 处生产批次共享图，目前 13 个规划图位全部接入。画面不能作为客户案例、配合精度、密封性能或行业认证证明，详见 [Industries 图片需求与接入记录](docs/image-requirements/industries.md#5-实际接入记录)。

Production 新增配图接入：用户 `webp/` 的 3 张同名图片原样复制到 `src/assets/images/pages/production/`，分别用于生产模式的分隔批次、Review feasibility 的首件核对语境及 Manage repeats 的版本比对。图纸审查图放在 Share the requirement 步骤；保留现有 Hero、质量、包装及配套工艺图，共 8 个规划图位全部展示。桌面流程图文并排、手机上下排列，正文等比完整展示及懒加载；Services 与 Industries 共享同一批次源文件。需求及来源限制见 [Production 接入记录](docs/image-requirements/production.md#5-实际接入记录)。本轮 `npm run build` 和 Production 配图、Industries、Services 配图、跨页复用、来源标签共 5 项测试通过，桌面及手机截图已复核；未新增依赖或环境变量，未部署。

Production 补图与布局调整（2026 年 11 月 24 日）：Approve the order、Part documentation、Quantity profile 复用现有图纸评审与分隔批次素材，实际展示增至 11 图，不新增图片文件。流程区采用桌面四列、中屏两列、手机单列，资料区采用桌面两列、手机单列；同排图片框对齐，原图等比完整显示。详见 [Production 补充接入记录](docs/image-requirements/production.md#5-实际接入记录)。

页头已提供中英文下拉入口，Blog 列表、分类及文章仅在实际存在对应公开译文时提供切换链接；其他业务页面尚未完成中文版本，相应选项暂不可用。下拉支持鼠标、触屏和键盘，切换不会创建或发布后台译文。

### Blog 后台 Agent 翻译（2026 年 11 月 28 日）

当前验收状态（2026 年 11 月 30 日）：本站 WPML 5.4.1 的文章 **56 / Job 17 / 中文目标 115** 已完成独立 CTE 重译生产保存和用户编辑器验收。保存返回 `needs-review`；独立回读确认 16 个字段与新译文一致、全部保持未完成，英文原文及已发布中文目标内容不变，旧内容备份已由服务端保存。未自动完成任务、更新线上中文或部署前端。日常流程、首次翻译与重译的区别、归档及验收边界统一见[当前验收记录与日常入口](docs/BLOG-TRANSLATION.md#当前验收记录与日常入口2026-年-11-月-30-日)。下方旧记录中的“本轮未部署/未写入”保留为历史背景，不代表本站当前重译状态；其他任务路径与 WPML 版本不据此宣称全部通过。

CLI 网络错误诊断（2026 年 11 月 30 日）：请求失败时区分连接/响应超时、DNS、连接拒绝或中断及常见 TLS 证书错误；仅输出本地固定分类和白名单错误代码，不回显原始异常、URL、凭证或响应内容。响应体传输失败与无效 JSON 分开报告。翻译 CLI 启动时优先使用 IPv4 解析结果，适配生产域名 IPv6 路由不可用的环境；保持单次请求、30 秒请求时限及失败后停止，不自动重试或判断写入未发生。仅更新本地 CLI，无需更新服务器插件或配置；排查步骤见[翻译指南的错误与并发处理](docs/BLOG-TRANSLATION.md#错误与并发处理)。

独立任务准备与分配能力（2026 年 11 月 30 日）：新增 `wordpress/mu-plugins/belaro-agent-cte-dispatch.php`、更新 `belaro-agent-cte.php` 与 CLI，提供 `job-dispatch <英文文章ID> [--resend-completed] [--write]`。默认只读预检；经单独授权可创建任务、将未分配空白 CTE 任务领取给固定用户名 `translator`，或复用已有任务。已完成任务重送须额外确认，仅支持英文确有更新、无更早历史的受限场景；多历史或过期活动任务仍需人工处理。独立默认关闭常量 `BELARO_CTE_DISPATCH_ENABLED`、权限 `belaro_dispatch_blog_translation`，仅适配 WPML 5.4.1；创建仍依赖旧准备开关/权限。领取与重送先备份、单次调用原生 API、回读核对；不抢占他人任务、不清空旧译文、不完成或发布。部署依赖、授权和验收步骤见[独立任务准备与分配能力](docs/BLOG-TRANSLATION.md#独立任务准备与分配能力实验性)。本轮 36 项本地翻译回归通过、无跳过，包含新增 PHP 10 组替身及默认关闭/错误版本；尚未部署或真实联调，不扩大此前重译验收范围。无新增依赖、模型 API 或 Node 环境变量。

2026 年 11 月 29 日补充：[经典编辑器 XLIFF 试点流程](docs/BLOG-TRANSLATION.md#8-经典翻译编辑器试点xliff--agent)。使用 WPML 原生任务导出 XLIFF、Agent 翻译、导入后在 Classic Translation Editor 左右对照修改。旧 JSON `export` / `save` 不支持 XLIFF，也不会同步编辑器任务；已生成文章 51 对应任务 5 的单独中文 XLIFF，其余商城任务未处理。用户已确认导入及 CTE 回填可用，这不代替逐字段发布审核；本轮前端开发未再次操作后台。迁移后的同一篇文章不再与 JSON `save` 交替写入，不自动切换全站设置或取消任务。

新增 [Agent 一键翻译工作流](docs/BLOG-TRANSLATION.md#9-agent-一键翻译已有-cte-任务实验性适配器)：以后可对 Agent 说“翻译文章 ID 123 并回填待审核译文”，由当前 Agent 自动读取已有中文 CTE 任务、翻译、校验和保存未完成任务，无需手动导出或导入 ZIP。新增 `job-config`、`job-export`、`job-validate`、`job-save --write` 命令；CLI 本身不调用模型，无新增依赖或模型密钥。分类仍使用原分类流程。

独立重新翻译入口（2026 年 11 月 30 日）：新增 `wordpress/mu-plugins/belaro-agent-cte-retranslate.php`，配合更新后的 `belaro-agent-cte.php` 与 CLI，提供 `job-retranslate-export`、`job-retranslate-validate`、`job-retranslate-save <包> --discard-existing --write`。用于用户明确要求丢弃旧中文、重新翻译的场景，不放宽原空任务接口。独立默认关闭常量 `BELARO_CTE_RETRANSLATE_ENABLED`、权限 `belaro_retranslate_blog`，仅适配 WPML 5.4.1。导出保留旧任务及目标备份，新译文从空值填写；写入前再保存不可覆盖的服务端备份，并核对最新英文包、任务及目标版本。只保存当前账号的未完成手动本地 CTE 任务，可保留已发布中文在线，不更新目标文章或自动完成任务。任务原文落后于英文时停止，要求先在 WPML 后台更新任务；已完成任务需人工重新送翻。全字段核对仅对已核实真实中文分类关联、且任务同时缺失的名称/描述对提供精确裁剪兼容，其他不一致仍保守拒绝。部署与备份管理见翻译指南第 9 节；本地替身测试不等于真实兼容验收，本轮未部署、未重新翻译文章 56。无新增依赖、Node 环境变量或模型 API。

独立的任务准备入口（2026 年 11 月 29 日）：新增 `wordpress/mu-plugins/belaro-agent-cte-prepare.php` 和 `job-prepare <英文文章ID> [--write]`。默认仅只读预检；显式写入时为没有任何译文/任务关联的英文原文创建本地中文空任务，固定分配给用户名 `translator`，动态读取用户 ID。依赖独立默认关闭的 `BELARO_CTE_PREPARE_ENABLED` PHP 常量和 `belaro_prepare_blog_translation` 权限，仅适配已核对源码的 WPML 5.4.1。不替换其他翻译员任务、不覆盖人工内容、不完成或发布；已有合规空任务返回 `existing`。为防止 WPML 创建 hook 派发 ATE，本版在 ATE 账号可用时保守拒绝新建，也拒绝已有其他语言译文/占位的场景。部署、授权、限制和真实联调步骤见翻译指南第 9 节。38 项本地回归测试通过（含 PHP 替身），真实 WPML 创建及保存仍未完成验收；未部署、未给文章 56 新建任务。无需新增 Node 环境变量、依赖或模型 API。

只读字段差异诊断（2026 年 11 月 30 日）：更新服务器同名 `belaro-agent-cte-retranslate.php` 后，可执行 `node --env-file=.env.translation scripts/blog-translation.mjs job-retranslate-diagnose 56`。独立 GET 端点仅返回任务/文章 ID、是否匹配、差异数量及字段名/差异类型，区分新增、删除、内容和格式变化，不返回正文、译文、备份或字段值。最多 200 项，异常字段名脱敏，CLI 按白名单输出。沿用原重译权限及任务检查，不写任务/锁/备份、不取消或重建任务。精确兼容项另列 `omitted_term_fields` 与 `total_omitted_term_fields`（清单上限 200）；`matches` 表示兼容处理后的全字段比较结果。仅处理文章实际关联的 `term_taxonomy_id`，要求 WPML 覆盖 API 与真实目标分类映射、语言和同组关联均核对成功，名称/描述原文精确一致且二者均未进入任务；分类元数据、任务已有字段、正文及 ACF 不跳过。兼容字段及中英文分类快照仍纳入版本和备份，导出后变化拒绝旧写入；不会改写分类。`job-config` 新增只读能力 `retranslation.term_coverage_api`，缺失 API 时保持严格比较。无新增依赖或配置，操作细节见[翻译指南](docs/BLOG-TRANSLATION.md#只读字段差异诊断)。本地测试不能代替服务器真实诊断验收。

同日补充取消历史重建：更新任务准备 MU 插件及本地 CLI 后，`job-prepare <ID>` 可识别状态为 `0`、单条历史、没有译文/进度/完成记录、没有中文目标且明确属于本地 CTE 的任务，返回 `cancelled_job_id`。状态 `0` 不是取消事件的证明；人工确认取消背景后，须另行显式授权并使用 `job-prepare <ID> --recreate-cancelled --write` 才能新建任务分配给 `translator`。旧任务不取消、不重分配，原字段回读核验；旧任务原属其他账号不影响此专用分支，但活动任务归属保护不变。仅允许与历史精确匹配的空中文占位；多条历史、ATE（含状态 `42`）、已完成/有人工内容或未知残留仍拒绝。失败可能部分创建，不自动重试。本地替身不能代替测试站真实重建与 CTE 联调；本次未部署或创建线上任务，详见第 9 节。

该功能是**默认关闭的实验性 WPML 适配器**。本站 WPML 5.4.1 已完成上述独立重译验收，不能替代普通空任务首次翻译等其他路径的真实验收。新环境需额外部署 `wordpress/mu-plugins/belaro-agent-cte.php`，先用 `job-config` 检查能力，再在测试环境 `wp-config.php` 中显式设置 `BELARO_CTE_JOBS_ENABLED` 为 `true`；测试通过后才考虑生产启用。普通 `job-export` / `job-save` 仅接收分配给接口账号、所有译文字段为空且字段完成标记为 0、状态为等待翻译或翻译中的本地 CTE 任务，不创建任务、不覆盖人工译文、不完成任务、不发布或部署；覆盖旧译文必须走独立重译并明确授权。版本与并发检查不能替代 WPML 事务，执行期间不要同时编辑同一任务；失败不自动重试。旧版接口会拒绝空白的 `In progress` 任务；需重新上传更新后的同名 MU 插件，仅更新本地脚本无效，无需删除或重建任务。

新增 [Blog 翻译部署与操作指南](docs/BLOG-TRANSLATION.md)：通过专用 MU 插件 REST 接口和本地 Node 脚本，把英文文章、分类及 ACF `content_blocks` 中的白名单文字交给 Agent 翻译，再建立 WPML 简体中文关联。无需 GraphQL 写入或新增模型 API Key。文章仅写中文草稿，分类没有草稿状态；优先翻译父分类和文章依赖分类。接口限制权限、校验版本和数字序列、不覆盖人工译文或已发布译文，并对 ACF 写入回读校验。

本地使用 `.env.translation` 中的 `WP_TRANSLATION_URL`（WordPress 站点根地址）、`WP_TRANSLATION_USER`、`WP_TRANSLATION_APP_PASSWORD`；通过 `node --env-file=.env.translation scripts/blog-translation.mjs config` 检查。变量只用于本地私密脚本，不使用 `PUBLIC_`、不注入前端或镜像；脚本不自动读取环境文件。翻译文件统一放入已忽略的 `translation-work/`。角色授权、Application Password、插件部署与 ACFML 配置详见指南，插件不会自动授予权限。

站点默认英文代码为 `en-us`；历史初版硬编码 `en` 导致配置接口返回 409，当前代码已兼容并保留实际来源代码，中文目标代码按 locale 自动识别。用户已完成后续翻译及 CTE 回填操作；后台部署和全字段验收仍以实际环境为准。前端现已实现语言路由、切换及 GraphQL 显式过滤，维护者可在审核后手动发布中文文章，再成功构建部署，详见 [前端发布步骤](docs/BLOG-I18N.md#3-后台操作与发布)。本轮不自动发布后台内容。REST 服务端不提供跨插件事务回滚，部分失败先核对后台并重新导出，不自动重试。

CTE 编辑器证据诊断：更新测试站同名 `belaro-agent-cte.php` 和本地 CLI 后，可运行 `node --env-file=.env.translation scripts/blog-translation.mjs job-editor-diagnose 54`，只读核对任务记录、有效编辑器、文章/历史策略和 ATE 标记，不输出正文或凭证、不切换编辑器。保留 ATE 拒绝和原空任务保护；仅对 WPML 5.4.1 中三处编辑器均为显式 `none`、文章策略为 CTE、历史策略为 `wpml`、ATE 账号不可用的本地手动任务增加受限兼容。未知证据继续拒绝，证据变化使旧包失效，独立重译仍要求显式 CTE。本地替身测试不代表真实验收，文章 54 原因尚待部署后诊断；未部署或写入后台，详见[编辑器证据诊断](docs/BLOG-TRANSLATION.md#只读编辑器证据诊断)。

翻译 CLI 可选显式代理：使用 Node 22.19.0 或以上的 Node 22，复用并显式固定依赖 `undici 8.12.3`。在本机私密 `.env.translation` 设置 `WP_TRANSLATION_PROXY=http://127.0.0.1:12348`（端口按实际代理设置），也可通过当前 PowerShell 的 `$env:WP_TRANSLATION_PROXY` 临时传入，再运行 `job-config` 只读检查。留空保持直连，不自动读取系统代理；只接受无凭证的 HTTP/HTTPS 代理地址，保留 TLS 校验、30 秒请求时限及写入保护，失败不重试、不回退直连。无需更新服务器插件，不影响前端请求。配置与临时变量清理方式见[翻译指南第 3 节](docs/BLOG-TRANSLATION.md#3-本地配置)。

## 10. 测试与质量检查

2026 年 11 月 29 日 Blog 多语言前端验证：`node --test tests/blog.test.mjs tests/blog-i18n.test.mjs tests/blog-acf.test.mjs` 的 17 项通过；子进程另有全站布局 2 项、Agent 发现与 Markdown 4 项通过，真实 Nginx HTTP 1 项跳过。隔离模拟构建生成 34 页，覆盖八种宽度共 272 次字号与溢出检查，以及中文列表、分类、详情、语言互切、无 JavaScript 和中文评论 ID。真实 `npm run build` 因 WordPress GraphQL 连接超时未完成；另一公开只读查询的英中已发布文章均为空，不能视为真实内容验收通过。本轮未部署或发布后台文章，完整边界及上线步骤见 [Blog 多语言前端指南](docs/BLOG-I18N.md)。

CLI 脱敏诊断（2026 年 11 月 30 日）：翻译命令遇到 HTTP 失败时，仅输出本地白名单错误码和精确匹配的固定原因；未知原因、响应正文、堆栈及附加字段不回显。无需新参数、环境变量或服务器插件更新，不改变请求次数及原有写入保护，失败后仍停止、不自动重试。诊断边界见 [翻译指南第 9 节](docs/BLOG-TRANSLATION.md#错误与并发处理)。

### Blog 翻译接口验证（2026 年 11 月 28 日）

2026 年 11 月 29 日 `en-us` 兼容修复：执行 `node --test tests/blog-translation.test.mjs tests/blog.test.mjs`，20 项通过、0 失败、0 跳过，其中 PHP 子测试实际执行 19 个函数替身场景；直接运行 `php tests/blog-translation-plugin.test.php` 及插件 `php -l` 均通过，使用临时 PHP 8.4.11。覆盖 `en` / `en-us` 分类与文章导出、草稿写入、实际来源代码关联、拒绝其他语言和语言配置变化后的版本冲突。`git diff --check` 通过，仅提示 LF/CRLF 转换。未重新部署、未执行真实写入或生产构建，本轮不涉及前端改动。

执行 `node --test tests/blog-translation.test.mjs tests/blog.test.mjs`：19 项通过、0 失败、0 跳过，其中 PHP 子测试实际运行了 17 项 WordPress/WPML/ACF 函数替身场景；使用 `PHP_BINARY` 指定本机临时 PHP 8.4.11。插件 `php -l` 语法检查通过。未运行真实后台写入、前端浏览器测试或生产构建；本次未修改前端，函数替身结果不能替代真实 WPML/ACFML 验收。项目没有独立类型检查和 ESLint 脚本。

另执行 `node --test tests/deployment.test.mjs tests/gravity-forms.test.mjs`，18 项通过；`npm run blog:translate -- help` 命令入口检查通过，`git diff --check` 通过。

### Blog 静态详情、层级评论与投票验证（2026 年 11 月 25 日）

- `node --test tests/blog.test.mjs` 的 9 项数据层测试通过，覆盖列表与详情查询、静态文章分页枚举、SEO 路径、正文白名单清理、GraphQL 异常、评论树、层级回复、投票独立查询和投票 mutation。
- `npm run build` 通过，共生成 26 个静态页面，包含 `/blog/`、兼容入口 `/blog/article/` 与真实后台文章 `/blog/article/hello-world/`；构建产物已核对标题、摘要、正式域名 Canonical 和预渲染正文。
- `node --test tests/blog-browser.test.mjs` 通过，使用模拟 GraphQL 覆盖三张骨架卡、列表样式作用域、干净文章链接、两层评论、回复 parent、up/down 图标投票、正文 HTML 清理、投票字段缺失降级，以及 390px、1440px 下无横向溢出。
- 已复核 Blog 列表和详情页的 390px、1440px 截图，未发现文字、控件或页面横向溢出。
- 使用 Local 自带 PHP 8.2.29 执行 `php -l wordpress/mu-plugins/belaro-blog-graphql.php`，语法检查通过。
- 本轮只对真实 WordPress 执行只读查询和静态构建，未向生产提交评论或投票；生产匿名评论权限、审核、数据库建表、CORS 与 WAF 限速仍需在 MU 插件部署后完成联调。

### 全站最小字号验证

- 全站局部样式中原有的 9–15px 字号统一调整为 16px，较大的字号保持原值；全局补充 `small`、`sub`、`sup` 的字号下限。
- `npm run build` 通过，生成 14 个静态页面。
- `node --test tests/site-typography.test.mjs` 通过，覆盖全部 14 页在 320、390、700、701、1024、1100、1101、1440px 下的计算字号、展开内容、移动菜单和页面横向溢出。
- `node --test tests/site-navigation.test.mjs tests/rfq-submission.test.mjs tests/hero-slider.test.mjs` 的 4 项既有浏览器回归测试全部通过；`git diff --check` 通过。
- 构建与测试首次执行受沙箱 `spawn EPERM` 限制，获准在沙箱外重试后通过。浏览器测试阻断外部网络，询价测试使用模拟后台；未部署。项目未配置独立类型检查及 ESLint 脚本，本次未执行这两项。

### Illustrative 文案移除验证（2026 年 11 月 10 日）

- About、Quality、Industries、Machined Parts 展示工艺和零件类型；示意内容需避免被理解为已验证的客户案例或设备资产。Quality 页面不再展示虚构的检测报告样本。
- `npm run build` 通过；`node --test tests/about.test.mjs tests/industries.test.mjs tests/quality.test.mjs tests/machined-parts.test.mjs` 的 4 项浏览器测试全部通过，覆盖图片加载、链接及响应式布局；未部署。

### Astro audit 与图片优化验证（2026 年 11 月 8 日）

- 页面摄影已全部使用 Astro `Image`；同时修复隐藏轮播内容及关闭的 `details` 内容参与 audit 时产生的可访问性提示。
- `npm run build` 通过，生成 14 页和 48 个优化图片变体；`node --test` 全部 24 项通过，包含轮播、RFQ、SEO 和响应式回归。
- `node --test tests/astro-audit.test.mjs` 检查构建产物的 14 页，覆盖 390px、1440px 视口、横向溢出、图片实际加载与解码、尺寸、Alt、`srcset`、`sizes` 及当前安装 Astro 的可访问性与性能规则。生产产物没有开发期 Image 标记，因此该模式使用优化资源路径和图片属性检查替代组件识别规则。
- 开发模式检查：先执行 `npm run dev -- --host 127.0.0.1 --port 4436`，再在另一个 PowerShell 终端执行 `$env:ASTRO_AUDIT_BASE_URL='http://127.0.0.1:4436'; node --test tests/astro-audit.test.mjs`，该模式包含 `Use the Image component` 规则。本次 14 页两种视口全部通过，未输出加载策略建议。测试使用构建产物发现路由，执行前须先构建。
- 加载策略规则依赖视口和字体位置，测试将相关提示单独报告，不作为失败断言；本次通过不代表任意窗口尺寸均无建议，也不等于完整无障碍合规认证。测试直接使用 Astro 附带的规则及其间接依赖 esbuild，升级 Astro 后应重新验证。
- 浏览器测试阻断外部网络，未创建真实询盘或部署；未执行项目未配置的完整类型检查及 ESLint。Playwright 的环境限制见下文。

### 3+2 铣削能力验证（2026 年 11 月 6 日）

- `npm run build` 通过，生成 14 个静态页面。
- `node --test tests/cnc-milling.test.mjs tests/homepage.test.mjs tests/about.test.mjs` 的 3 项浏览器测试通过；`node --test tests/industries.test.mjs` 通过。行业页首次检查发现旧首页入口断言失效，已按当前两项应用入口同步测试后通过。
- 覆盖新增能力卡、桌面与移动导航、锚点、FAQ、询价入口及响应式检查；铣削页 1440px 和 390px 截图已复核。
- 测试阻断外部网络，不验证真实后台；本次未部署。项目未配置完整类型检查与 ESLint，未执行这两项检查。

### 报价时效与起订量优势展示验证（2026 年 11 月 6 日）

- 首页首屏能力证明栏和采购模块下方新增 “Quotes Within 24 Hours” 与 “No MOQ” 展示，并提供直接进入 RFQ 表单的入口。
- `npm run build`、`node --test tests/homepage.test.mjs tests/hero-slider.test.mjs` 均通过；已覆盖首页响应式布局和轮播回归。
- 24 小时为完整图纸询价的目标回复时效，不代表所有项目无条件报价；No MOQ 表示不设统一最低起订量，数量仍需按项目确认。

现有测试直接使用 Node.js 执行，无 `npm test` 脚本：

```bash
# 表单映射、交期字段移除、可选人机验证、配置校验、上传、电话和响应解析，共 9 项
node --test tests/gravity-forms.test.mjs

# 浏览器测试依赖最新 dist/，执行前先构建
npm run build
node --test tests/hero-slider.test.mjs tests/rfq-submission.test.mjs

# 首页流程卡片：顺序、样式及 320–1440px 响应式布局
node --test tests/process-flow.test.mjs

# 首页九模块：顺序、能力边界、链接、FAQ、无 JavaScript 内容及响应式
node --test tests/homepage.test.mjs

# Machined Parts：内容、SEO、响应式、导航、FAQ 与六类询价预填
node --test tests/machined-parts.test.mjs

# CNC Milling：页面入口、正文链接、响应式、FAQ、SEO 与工艺预选
node --test tests/cnc-milling.test.mjs

# Secondary Processes：内容边界、站内入口、导航、SEO、FAQ 与响应式
node --test tests/secondary-processes.test.mjs

# Industries：行业锚点、正文目标与零件链接、SEO、FAQ 和响应式
node --test tests/industries.test.mjs

# About：能力边界、正文链接、SEO、FAQ 与响应式布局
node --test tests/about.test.mjs

# 政策页面、全站页脚、表单披露和同意默认值
node --test tests/legal-pages.test.mjs tests/rfq-submission.test.mjs
```

轮播浏览器测试覆盖切换、自动播放/暂停、焦点、离屏、触摸、320/390/768/1440 像素宽度及无 JavaScript 等场景。RFQ 浏览器测试在启用与停用人机验证两种模式下覆盖字段映射、附件、校验、网络/服务端异常、防重复提交、成功状态和移动端溢出检查，并检查启用后的 Token 过期与停用后的外部脚本不加载。它们不验证真实 WordPress、Cloudflare、邮件、外部图片/字体或全站无障碍合规。

**可复现性限制：** Playwright 未写入 `package.json` 或锁文件。本次浏览器测试从 `C:/Users/samla/node_modules/playwright/index.mjs` 解析依赖，现有 Chromium 可启动，因此当前机器通过不代表干净环境执行 `npm ci` 后也能运行。团队测试依赖版本、浏览器准备方式和 CI 配置待确认，本次没有新增或安装依赖。

当前没有 ESLint 配置、独立类型检查脚本或 `@astrojs/check`。`astro build` 成功不等同于完整 TypeScript 检查通过。PHP 可用时可执行 `php -l wordpress/mu-plugins/belaro-graphql-upload.php`。当前 PATH 中没有 `php`；2026 年 11 月 5 日使用 Local 自带 PHP 8.2.29 完成插件语法检查和函数替身测试。插件分支测试可运行 `php tests/turnstile-plugin.test.php <场景>`，场景包括 `disabled`、`blank`、`valid`、`missing-token`、`missing-hostname`、`invalid`、`wrong-hostname`、`wrong-action`、`network-error`；每个场景应单独启动 PHP 进程。

### 本次核查结果（2026 年 11 月 4 日）

| 检查 | 结果 |
| --- | --- |
| `npm ls --depth=0` | 通过，三个直接依赖已安装 |
| `npm run build` | 通过，输出六个静态页面 |
| `node --test tests/gravity-forms.test.mjs` | 7 项通过 |
| `node --test tests/hero-slider.test.mjs tests/rfq-submission.test.mjs` | 2 项通过，使用既有上级目录依赖 |
| `node --check src/lib/gravity-forms.mjs` | 通过 JavaScript 语法检查 |
| `npm run dev -- --host 127.0.0.1 --port 4432` | 启动成功，六个路由均返回 HTTP 200 |
| `npm run preview -- --host 127.0.0.1 --port 4433` | 启动成功，六个路由均返回 HTTP 200 |
| PHP 语法检查 | 未完成，`php` 命令不可用 |
| 完整类型检查 / ESLint | 未执行，缺少对应项目工具与脚本 |
| 安装、真实后台联调与生产部署 | 未执行；本次不安装依赖，不创建外部条目或发布站点 |

构建及 Node 测试首次在沙箱中因 `spawn EPERM` 被阻断，获准在沙箱外重试后通过，该现象未判定为业务代码错误。临时开发和预览服务已停止。

### Machined Parts 验证（2026 年 11 月 5 日）

| 检查 | 结果 |
| --- | --- |
| `npm run build` | 通过，输出七个静态页面 |
| `node --test tests/machined-parts.test.mjs tests/gravity-forms.test.mjs tests/process-flow.test.mjs tests/rfq-submission.test.mjs tests/hero-slider.test.mjs` | 11 项通过 |
| Machined Parts 响应式检查 | 通过 320、390、700、701、768、1024、1100、1101、1280、1440 像素宽度的溢出、单双列和导航检查 |
| 桌面与手机截图复核 | 已检查 1440 和 390 像素长截图，未发现明显遮挡或错位 |
| 真实后台、外部资源与生产部署 | 未执行；浏览器测试阻断外部网络，不创建 WordPress 询盘，不验证真实 Turnstile、邮件、外部图片或字体 |

### CNC Milling 验证（2026 年 11 月 5 日）

| 检查 | 结果 |
| --- | --- |
| `npm run build` | 通过，输出八个静态页面；沙箱内因 `spawn EPERM` 受阻，获准重试后通过 |
| `node --test tests/cnc-milling.test.mjs tests/machined-parts.test.mjs tests/gravity-forms.test.mjs tests/process-flow.test.mjs tests/rfq-submission.test.mjs tests/hero-slider.test.mjs` | 12 项通过 |
| 新页面验证 | SEO、正文目标链接与锚点、首页/Capabilities/零件页入口、FAQ 键盘操作及无 JavaScript 内容通过 |
| 响应式与截图 | 320、390、700、701、768、1024、1100、1101、1440 像素宽度无横向溢出，卡片列数正确；1440 与 390 像素截图已复核 |
| 工艺预选 | 铣削预选、用户可修改、未知参数忽略、与零件入口共存时零件工艺优先，均通过 |
| 验证边界 | 浏览器测试模拟外部服务，未创建真实询盘；未执行生产部署、完整类型检查或 ESLint，项目没有相应检查工具 |

### Secondary Processes 验证（2026 年 11 月 5 日）

| 检查 | 结果 |
| --- | --- |
| `npm run build` | 通过，输出 11 个静态页面；沙箱内因 `spawn EPERM` 受阻，获准重试后通过 |
| 完整测试套件（7 个测试文件） | 13 项通过，覆盖表单、轮播、首页流程、Machined Parts、CNC Milling 和 Secondary Processes |
| 新页面验证 | Title、Description、Canonical、三个核心工艺、供应商网络边界、FAQ 键盘操作和无 JavaScript 内容通过 |
| 站内入口 | 首页、Capabilities、Machined Parts、CNC Milling、CNC Turning、OEM Production、About、Quality、页头和页脚入口通过 |
| 响应式与截图 | 320、390、700、701、1024、1100、1101、1440 像素宽度无横向溢出；1440 与 390 像素长截图已复核，未发现明显遮挡或错位 |
| 验证边界 | 未连接真实配套工艺供应商、未创建真实询盘、未执行生产部署、完整类型检查或 ESLint |

### Industries 验证（2026 年 11 月 5 日）

- `npm run build` 通过，输出 11 个静态页面；沙箱内的 `spawn EPERM` 经批准在沙箱外重试后通过。
- 构建产物的 23 项行业锚点与正文链接检查通过；单一 H1、Canonical 和 Description 检查通过，`git diff --check` 通过。
- 已新增 `tests/industries.test.mjs`，覆盖行业入口、正文链接、FAQ、SEO、无 JavaScript 内容及 320–1440px 响应式布局；本次两次运行申请均因自动审批超时而未启动，不能视为测试通过。桌面和手机端截图复核待完成。
- 未创建真实询盘，未部署生产环境；完整类型检查和 ESLint 因项目缺少对应工具而未执行。

### About 验证（2026 年 11 月 5 日）

- `npm run build` 通过，输出 11 个静态页面；沙箱内的 `spawn EPERM` 经批准在沙箱外重试后通过。
- `node --test tests/about.test.mjs` 通过，覆盖能力与供应商边界、正文链接及锚点、单一 H1、Title、Description、Canonical、FAQ 键盘操作与无 JavaScript 内容。初次浏览器运行发现测试未展开 FAQ 就读取可见文本，修正为读取节点文本后通过。
- 320、390、700、701、900、1024、1100、1101、1440px 无横向溢出，首屏列数正确；1440 和 390px 截图已复核，未发现明显遮挡或错位。
- 测试阻断外部网络，不验证外部字体、真实后台或询盘提交；未部署，未执行项目尚未配置的完整类型检查与 ESLint。

### 政策页面验证（2026 年 11 月 5 日）

- `npm run build` 通过，输出 14 个静态页面；沙箱内因 `spawn EPERM` 受阻，获准在沙箱外重试后通过。
- `node --test tests/legal-pages.test.mjs tests/rfq-submission.test.mjs` 通过，2 项通过、0 项失败。覆盖三页 SEO、政策互链、全站页脚入口、无 JavaScript 隐私正文、询价同意默认未勾选及 RFQ 提交回归。
- 320、390、700、701、900、1024、1440px 无横向溢出；三页各 1440 和 390px 共六张截图已复核，未发现明显遮挡或错位。
- 浏览器测试阻断外部网络，RFQ 使用模拟后台；未验证真实后台、外部政策链接或生产 Cookie 行为，未创建真实询盘或部署。完整类型检查及 ESLint 因项目缺少对应工具与脚本而未执行。

### RFQ 交期字段移除验证（2026 年 11 月 5 日）

- 已移除 Target delivery date 输入项、准备资料提示中的交期要求及 GraphQL 提交映射；页面说明预计交期由 Belaro 评审需求后提供，隐私政策同步调整。
- `npm run build` 通过，生成 14 个静态页面；`node --test tests/gravity-forms.test.mjs` 的 8 项测试通过；`node --test tests/rfq-submission.test.mjs tests/legal-pages.test.mjs` 的 2 项浏览器测试通过，包含 RFQ 移动端溢出检查。
- 测试覆盖移除字段后其他后台 ID 保持不变、忽略旧交期值、附件映射、同意校验、提交异常及成功流程。构建和测试首次因沙箱 `spawn EPERM` 受阻，获准在沙箱外重试后通过。
- 浏览器测试使用模拟后台并阻断外部网络；未修改真实后台字段或历史条目，未部署。上线前须确认后台字段 10 为非必填；完整类型检查和 ESLint 因项目未配置对应工具与脚本而未执行。

### 首页九模块重组验证（2026 年 11 月 5 日）

- 首页已按首屏定位、采购需求匹配、核心服务、代表性零件、能力概览、质量检验、目标应用、合作流程、FAQ 与询价入口的顺序重组。
- `npm run build` 通过，生成 14 个静态页面；`node --test tests/homepage.test.mjs tests/process-flow.test.mjs tests/hero-slider.test.mjs` 的 3 项测试通过。
- 自动化测试覆盖九模块顺序、单一 H1、核心站内链接、FAQ 无 JavaScript 内容、轮播回归、流程卡片及 320–1440px 横向溢出；1440px 和 390px 长截图已复核。
- 测试阻断外部网络，因此截图不验证外部字体；Machined Parts 代表性图片、材料、尺寸、公差和批量固定范围仍须取得企业确认后补充。本次未部署，也未执行项目尚未配置的完整类型检查和 ESLint。

### 可选 Turnstile 验证（2026 年 11 月 5 日）

- `npm run build` 通过，生成 14 个静态页面；`node --test tests/gravity-forms.test.mjs` 的 9 项测试通过；`node --test tests/rfq-submission.test.mjs tests/legal-pages.test.mjs` 的 3 项浏览器测试通过。构建和 Node 测试首次因沙箱 `spawn EPERM` 受阻，获准在沙箱外执行后通过。
- PHP 插件语法检查及上述 9 个场景测试均通过，验证未配置密钥时放行，以及启用后的 Token、hostname、action 与外部服务异常处理。函数替身测试不代表真实 WordPress/Cloudflare 联调。
- 已更新仓库内 MU 插件，未部署至真实 WordPress，也未发布静态站点。现有后台需同步更新插件；未配置 Site Key 仅表示前端不要求人机验证，不代表 GraphQL 地址、CORS、后台字段及通知投递已验证。

## 11. 构建与部署

供应商网络文案更新验证（2026 年 11 月 5 日）：网站正文、FAQ、配套工艺页 SEO 和公共配套工艺区块已统一涵盖东莞及深圳供应商网络，公司所在地继续为深圳。`npm run build` 通过，生成 14 页；`node --test tests/about.test.mjs tests/secondary-processes.test.mjs tests/industries.test.mjs` 的 3 项测试通过，包含桌面和手机宽度的横向溢出检查。构建与测试首次因沙箱 `spawn EPERM` 受阻，获准重试后通过。测试阻断外部网络，本次未部署。

企业信息更新验证（2026 年 11 月 5 日）：`npm run build` 通过，生成 14 个静态页面；`node --test tests/about.test.mjs tests/legal-pages.test.mjs tests/secondary-processes.test.mjs tests/industries.test.mjs` 的 4 项测试通过。构建与浏览器测试首次受沙箱 `spawn EPERM` 阻断，获准在沙箱外重试后通过。构建产物中 About、Contact、隐私政策和使用条款的中英文公司名称及深圳所在地已核对，未发现将公司所在地写为东莞的旧表述；东莞供应商网络说明保留。浏览器测试使用本地静态产物并阻断外部网络，未部署、未进行真实后台联调；未执行项目尚未配置的完整类型检查和 ESLint。

`astro.config.mjs` 配置 `output: 'static'`。执行 `npm run build` 后，将 `dist/` 发布到静态托管服务或 Web 服务器，不需要运行 Node.js 生产后端。`npm run preview` 用于本地核查构建产物。

### GitHub Actions → SSH → VPS Docker

已提供 `.github/workflows/deploy.yml`：推送 `main` 或手动运行后，构建 Node.js 22 / Nginx 多阶段镜像，执行表单单元测试与容器 HTTP 检查，通过 SSH 用户名及私钥传输镜像，再由 VPS 的 Docker Compose 更新容器。无需镜像仓库登录；使用 OpenSSH `accept-new` 首次信任 SSH 主机密钥、串行部署、容器健康检查和失败后的上一成功版本恢复。GitHub 临时 Runner 每次都会重新建立首次信任，不能预先核验服务器身份，存在首次连接被中间人攻击的风险。

在 GitHub 的 `production` Environment 或仓库配置 Secrets：`VPS_HOST`、`VPS_USER`、`VPS_SSH_KEY`；配置必填 Variable `PUBLIC_GRAPHQL_URL`。不需要 `VPS_KNOWN_HOSTS`。SSH 端口默认 `22`，容器默认映射至 VPS 的 `127.0.0.1:8080`，可通过 Variables 调整端口、监听地址、镜像架构和公开 Turnstile Site Key。完整配置表、公钥安装、VPS 前提、首次验收与回滚步骤见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)。

Nginx 容器支持目录路由、未知路径 404、HTML/Markdown 内容协商和哈希资源缓存。页面响应使用 `Cache-Control: no-store` 与 `Vary: Accept`，哈希资源继续长期缓存。域名解析、HTTPS 证书和外层反向代理仍需在 VPS 配置；上线前检查 Canonical、后台 CORS、Turnstile、sitemap、robots.txt 及 Cloudflare 页面缓存绕过规则。WordPress 及插件独立安装维护，前端发布不会更新后台或 MU 插件。单容器重建可能短暂中断服务。

GitHub Runner 的临时测试容器固定使用 `127.0.0.1:18080`，与 VPS 的 `HTTP_PORT` 独立；例如设置 `HTTP_PORT=28080` 只影响 VPS 映射端口，现有反向代理的上游端口也应同步调整。工作流先对临时容器 `/healthz` 执行有限次数重试，覆盖启动期间的连接重置或拒绝，并设置连接和单次请求超时；健康检查通过后才验证页面及打包上传。修复后须推送新提交到 `main` 触发部署，重新运行旧记录不会使用更新后的工作流。

2026 年 11 月 11 日本地检查：`npm run build` 通过，生成 14 页；`node --test tests/deployment.test.mjs tests/gravity-forms.test.mjs` 的 14 项测试通过，覆盖部署参数校验、全部工作流步骤及部署脚本的 Bash 语法和表单映射；`node --test tests/rfq-submission.test.mjs` 的 2 项浏览器回归通过。Compose 配置、工作流 YAML 和公开 GraphQL 构建变量替换检查通过，检查后已恢复默认本地产物。部署测试解析现有 Astro 间接依赖 `js-yaml`，没有新增依赖；浏览器测试仍依赖本机既有 Playwright 环境。构建、Node 测试和 Bash 首次受沙箱权限阻止，获准在沙箱外重试通过。本机 Docker 引擎未启动，尚未执行真实镜像构建、容器运行、GitHub 工作流或 VPS 恢复验证；上线须完成部署指南中的验收步骤。

2026 年 11 月 12 日 Agent Markdown 本地检查：`npm run build` 通过，生成 14 个 HTML 页面及对应 Markdown；`node --test tests/agent-markdown.test.mjs tests/agent-discovery.test.mjs tests/deployment.test.mjs tests/gravity-forms.test.mjs` 共 21 项通过。测试使用 Nginx 1.28.0 验证 HTML/Markdown 协商、`q` 权重、HEAD、404、静态资源隔离、缓存头和 Content Signals。`npm ci --dry-run --include=optional --no-audit --no-fund` 通过。未运行 Docker 镜像、GitHub Actions、Cloudflare 线上规则或正式域名验收。

### Cloudflare Workers + Pages：保留 VPS 的低 CPU 并行部署方案

2026 年 11 月 29 日中文 slug 修复：Pages Worker 的路由键与请求路径统一只解码一次，避免中文文章及分类已写入 Sitemap 却访问 404；静态资源读取和重定向目标仍保留编码 URL。不需要修改 WordPress slug 或译文。更新代码后须重新执行 `npm run build:pages` 并发布完整 `dist-pages/`（包含新 `_worker.js`），仅清缓存不会修复旧 Worker。验证命令与边界见 [Blog 中文路径验收说明](docs/BLOG-I18N.md#pages-中文-slug-404-修复)。

仓库已增加独立 Pages 构建和轻量 Worker，**尚未创建线上 Pages 项目或切换 DNS**。保留 `.github/workflows/deploy.yml`、Docker 和 Nginx 的 VPS 发布流程，另用 Pages 的 Git 集成连接同一仓库，两条发布流程独立执行。双部署不等于自动故障切换。

#### 部署职责与 CPU 控制

使用 **Pages 静态托管 + Pages Functions 的 Advanced mode**，构建时生成单文件 `_worker.js`。Functions 运行在 Workers 平台上，无需另外创建独立 Worker 项目；这与单独使用 Workers Static Assets 是两种部署方式，不要混用它们的路由配置。

| 部分 | 推荐处理方式 |
| --- | --- |
| HTML、CSS、JavaScript、图片 | Astro 继续 `output: 'static'`，由 Pages 托管构建产物，不改为 SSR |
| 同 URL 的 HTML / Markdown 协商 | 轻量 Worker 解析 `Accept`、查表；HTML 通过 `env.ASSETS` 读取，Markdown 直接返回构建时嵌入的正文 |
| Markdown 与图片转换 | 保留构建阶段处理，不在访问时运行 `linkedom`、`turndown` 或图片优化 |
| RFQ、附件与 Turnstile 服务端校验 | 浏览器继续直连独立 WordPress 后台，不经过前端 Worker 中转 |
| 现有 VPS | 继续构建并部署 Docker 镜像，保留独立访问及恢复能力 |

Pages 不触发 Functions 的静态资源请求目前免费且不限次数；触发 Functions 的请求按 Workers 规则计量。用构建产物中的 `_routes.json` 限定调用范围，让 `/_astro/`、`/images/`、图标、`robots.txt` 和 `sitemap.xml` 等资源直接返回。页面路由及其别名需进入协商逻辑；同 URL 内容协商下，普通 HTML 页面请求也会执行 Function，不能承诺整站零 CPU。实际消耗取决于实现和流量，须部署后测量，不给出未经实测的毫秒数或费用保证。

#### 已实现的文件与行为

1. **隔离发布产物：** `astro.pages.config.mjs` 复用现有静态构建，通过 `npm run build:pages` 生成 `dist-pages/`；保留 `npm run build`、`dist/` 和 Nginx 构建契约，无新增生产依赖。`dist-pages/` 与 `.wrangler/` 不进入 Git 或 Docker 构建上下文。
2. **复用 Markdown：** 为 Pages 生成页面路径映射，保留现有显式接受 `text/markdown`、比较 `q` 权重和同权重优先 Markdown 的行为。覆盖 GET、HEAD、目录补斜杠、查询参数、`index.html` 别名及未知路径，避免重定向循环。
3. **保护内部产物：** `scripts/cloudflare-pages.mjs` 将预生成 Markdown 嵌入 Worker 后，移除 Pages 输出中的整个 `_agent-markdown/` 目录（含 Nginx 配置），VPS 产物不变。内部路径及未知路径统一返回 404，未编码与编码路径均有测试，不存在可绕过 Worker 下载的 Markdown 静态文件。
4. **响应头与缓存：** 静态响应用 `_headers` 配置；经过 Function 的响应不能依赖 `_headers`，须在代码中设置。协商页面保留正确的 `Content-Type`、`Vary: Accept`、`Cache-Control: no-store`、Content Signals 和 sitemap Link；哈希资源继续长期缓存，不用全站强制缓存覆盖协商结果。
5. **真实 404：** 在 Pages 产物根目录提供 `404.html` 并验证 HTTP 404；缺少顶层 404 时，Pages 默认可能按 SPA 回退到首页。不要把本项目配置成 SPA，也不要将未知 URL 统一返回首页 200。
6. **独立回归测试：** `tests/cloudflare-pages.test.mjs` 覆盖协商、别名、HEAD、重定向、响应头、404、内部资源保护和构建产物。先分别执行 `npm run build`、`npm run build:pages`，再执行 `node --test tests/cloudflare-pages.test.mjs`。`astro preview` 不加载 Pages Functions；本地运行时可用 `npx wrangler@4 pages dev dist-pages --port 8791` 验证，不需要登录或部署。

本地 HTTP 自动回归：保持上述 Wrangler 服务运行，在另一 PowerShell 终端执行 `$env:PAGES_BASE_URL='http://127.0.0.1:8791'; node --test tests/cloudflare-pages.test.mjs`；未设置该变量时，仅跳过本地运行时 HTTP 测试。首次执行 `npx` 需要网络并下载工具，不会新增项目依赖。Pages 控制台的运行时兼容日期建议固定为已验证的 `2026-11-13`，本地命令也可追加 `--compatibility-date=2026-11-13`。

2026 年 11 月 14 日本地验证：两种构建均生成 14 页；Pages 专项 5 项测试通过，包含 Wrangler 4.162.0 / workerd 的真实本地 HTTP 请求。既有部署、表单和 Agent 回归也已执行；未配置 Nginx 二进制时，其真实 HTTP 用例跳过。未执行线上发布、真实询价或 CPU 压测，不能据此承诺具体 CPU time。

必须发布 `dist-pages/`，不要上传 VPS 的 `dist/`，也不要使用 `astro preview` 的响应代替 Pages 验收。新增静态资源目录时应同步检查 `_routes.json` 的排除规则；目前覆盖 `/_astro/`、`/images/` 和根目录的非 HTML 静态文件。

#### Pages 控制台与构建变量

在 Cloudflare **Workers & Pages → Pages** 创建 Git 集成项目，连接当前 GitHub 仓库。入口名称以控制台实际显示为准。不需要配置独立 Workers 项目的部署命令，也不需要 Astro SSR adapter。

| 配置项 | 建议值及前提 |
| --- | --- |
| 生产分支 | `main`；与 VPS 发布同源，但互不依赖发布成功状态 |
| 根目录 | 仓库根目录 |
| 构建命令 | `npm run build:pages` |
| 输出目录 | `dist-pages` |
| Node.js | 显式选择与项目第 5 节已验证环境一致的 Node 22 版本，构建日志确认实际版本 |
| 预览部署 | 按需限制分支；不要为所有预览域名放开后台 CORS 或 Turnstile |

Pages 的生产与预览环境分别维护构建变量，不会自动继承 GitHub Actions 的 Variables：`PUBLIC_GRAPHQL_URL` 必须为正式 HTTPS 后台地址；`PUBLIC_TURNSTILE_SITE_KEY`、`PUBLIC_GTM_ID` 为可选，含义及启停要求沿用第 7 节。客服支持 `PUBLIC_LIVECHAT_ENABLED`、`PUBLIC_LIVECHAT_SCRIPT_URL`、`PUBLIC_LIVECHAT_CHANNEL_ID`，默认使用当前已启用客服，关闭需填 `false`；在 Pages 项目设置中分别维护生产与预览的构建环境变量，修改后触发使用新变量的完整构建发布。这些值写入前端产物，禁止放入 WordPress 密码、Turnstile Secret Key 或其他私密凭证。沿用 npm 和锁文件，不为此更换框架或增加 SSR 适配器。

#### 域名、验收与切换

1. 正式域名先继续指向 VPS。在 Pages 项目中绑定测试子域名（例如 `edge.belaroprecision.com`，仅为建议，尚未创建），再按平台要求设置 DNS；不要覆盖现有正式域名和 WordPress 后台记录。
2. Worker 自动为非 `belaroprecision.com` hostname 的页面响应设置 `X-Robots-Tag: noindex`；静态资源不经过该逻辑。Canonical、sitemap 和 Markdown Source 继续指向正式域名，不因验证子域名而更改生产站点地址。
3. 后台 CORS、Turnstile 组件允许域名及服务端 hostname 校验，仅增加实际使用的测试 hostname；不使用通配放行。核对 OPTIONS 预检、无附件及带附件询价，真实提交使用明确标记的测试询盘，检查后台保存与通知。
4. 对照 VPS 验证 HTML / Markdown 及不同 `q` 权重、GET / HEAD、目录重定向、查询参数、404、内部文件拒绝、图片加载、移动端布局和 SEO。检查 Functions 指标及日志，确认静态资源未调用函数，并测量页面协商的实际 CPU time。
5. 两端验收后再决定是否切换正式入口；切换前记录原 DNS、域名绑定、缓存规则和恢复步骤。保留 VPS 容器及原发布流程，出现问题时按记录恢复入口；不能只把 DNS 改回而忽略仍覆盖正式域名的 Worker 路由或绑定。现方案不提供自动探活或故障切换。

下文 Cache Rules 主要面向 **Cloudflare 代理 VPS 源站** 的现有架构，不是 Pages 的路由配置。Pages 部署须分别验证静态托管默认行为、`_headers` 和 Function 响应，不能把 VPS 的 `CF-Cache-Status` 验收结论直接套用；两种部署都不得让 HTML 与 Markdown 变体串缓存。

官方参考（2026 年 11 月 14 日核对，额度与界面以账户实际情况为准）：[Astro Pages 部署](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/)、[Functions 调用路由](https://developers.cloudflare.com/pages/functions/routing/)、[Functions 计费](https://developers.cloudflare.com/pages/functions/pricing/)、[响应头配置](https://developers.cloudflare.com/pages/configuration/headers/)、[静态路由与 404](https://developers.cloudflare.com/pages/configuration/serving-pages/)。

### Cloudflare Cache Rules：页面协商与静态资源缓存

以下为 **2026 年 11 月 12 日更新的配置建议，尚未在 Cloudflare 账户中应用或线上验收**。官网页面会按 `Accept` 返回 HTML 或 Markdown，因此页面必须绕过共享缓存；`/images/` 和 `/_astro/` 等不参与内容协商的资源仍可缓存。用户已确认独立 WordPress 后台域名为 `wp.belaroprecision.com`。

#### 配置前提

- 官网 DNS 记录必须启用 Cloudflare 代理（橙云），关闭 Development Mode。后台绕过规则也仅对经过 Cloudflare 代理的请求生效。
- 生产构建变量应设置 `PUBLIC_GRAPHQL_URL=https://wp.belaroprecision.com/graphql`，确认后台实际 GraphQL 路径后重新构建；本次没有修改环境文件或部署变量。
- 当前 `deploy/nginx.conf` 对页面返回 `Cache-Control: no-store` 和 `Vary: Accept`，对 `/_astro/` 返回 `public, max-age=31536000, immutable`。Cloudflare 页面规则不得忽略这些协商响应头并强制缓存。
- 上线新配置前必须删除或停用已有的全站 `Cache Everything` / 固定 Edge TTL 规则，并清除旧页面缓存，否则旧缓存可能覆盖源站的格式协商。

#### 四条规则及顺序

在 Cloudflare 控制台选择 `belaroprecision.com` → **Rules → Cache Rules → Create rule → Custom filter expression → Edit expression**。按下表从上到下创建。Cache Rules 会叠加，同一设置以最后匹配的规则为准：规则 1 默认绕过官网页面，规则 2 和规则 3 对明确的静态资源重新启用缓存，规则 4 最后保护后台与敏感请求。已有规则也需检查，不能在其后再放全站强制缓存。

| 顺序 / 建议名称 | 范围 | Edge TTL | Browser TTL |
| --- | --- | --- | --- |
| 1 / `官网页面绕过缓存` | 官网默认内容，包含 HTML、Markdown 和 Contact 页面 | Bypass cache | 不设置覆盖 |
| 2 / `官网普通图片` | 官网 `/images/` | 30 天（2592000 秒） | Override origin，1 天（86400 秒） |
| 3 / `Astro 哈希资源` | 官网 `/_astro/` | 1 年（31536000 秒） | Respect existing headers，沿用源站 1 年 |
| 4 / `后台与敏感请求绕过` | WordPress 整个域名及官网接口、认证请求 | Bypass cache | 不设置覆盖 |

**规则 1：官网页面绕过缓存**

```text
(http.host in {"belaroprecision.com" "www.belaroprecision.com"})
```

只设置 **Cache eligibility → Bypass cache**，不设置 Edge TTL、Browser TTL 或自定义 Cache Key。后续更具体的 `/images/` 和 `/_astro/` 规则可覆盖该设置并缓存静态资源。页面绕过缓存是为了保证 Cloudflare 每次把 `Accept` 传到源站，并分别返回正确的 HTML 或 Markdown。

**规则 2：官网普通图片**

```text
(http.host in {"belaroprecision.com" "www.belaroprecision.com"}
 and starts_with(http.request.uri.path, "/images/"))
```

设置 **Eligible for cache**；**Edge TTL → Ignore cache-control header and use this TTL → 30 days**；**Browser TTL → Override origin and use this TTL → 1 day**。这些图片使用固定文件名，浏览器缓存 1 天可减少重复下载；同名替换后，即使清理 Cloudflare，已缓存图片的浏览器仍可能显示旧图至到期。需要即时更新时，使用新文件名并更新引用。

**规则 3：Astro 哈希资源**

```text
(http.host in {"belaroprecision.com" "www.belaroprecision.com"}
 and starts_with(http.request.uri.path, "/_astro/"))
```

设置 **Eligible for cache**；**Edge TTL → Ignore cache-control header and use this TTL → 1 year**；**Browser TTL → Respect existing headers**。该目录包含构建生成的 CSS、JavaScript 和优化图片，内容变化时由构建产生新的哈希 URL，适合长期缓存。

**规则 2 和规则 3 的共同补充设置：**

- 在 **Edge TTL → Status code TTL** 中为 `300–399` 设置 **2 小时**，为 `400–599` 设置 **No cache / No store**（API 对应 `-1`）。成功响应沿用各规则的默认 Edge TTL，避免错误页被缓存数天或一年。若界面要求列出成功范围，再添加 `200–299` 并填写该规则的 Edge TTL。
- 在 **Cache Key** 中启用 **Ignore query string**，让同一静态资源的不同查询参数复用缓存。它只适用于规则 2 和规则 3；页面已经绕过缓存，不要以合并查询参数的方式缓存 Contact 等页面。
- 官方 Cache keys 可用性表列出 Ignore query string 支持所有套餐；精细选择保留/排除哪些参数是另外的权限。若当前账户界面没有该选项，先保留默认缓存键，参数 URL 会分别缓存，不能将其当成已合并。
- 不启用 **Cache by device type**，不额外加入 Cookie、User-Agent、国家或语言作为缓存键；官网使用同一份响应式 HTML。其余未列出的高级选项保持默认，不设置缓存读取超时或源站错误回退的特殊覆盖。
- 忽略查询参数后，`?v=2` 不能用于刷新图片或脚本缓存，应更换文件名。未来若参数会改变源站响应内容，必须恢复相应参数进入缓存键或为该路径绕过缓存。

前三条表达式不限制为 GET：Cloudflare 自身控制可缓存方法，且官方提示仅匹配 GET 的规则可能影响按 URL 清缓存。规则 1 负责页面默认绕过，规则 2 和规则 3 仅重新启用明确的静态资源缓存。下面的敏感请求规则为内部清缓存匹配保留 `PURGE` 方法，这不代表源站支持或允许匿名 PURGE。

**规则 4：后台与敏感请求绕过，必须最后执行**

```text
(
 http.host eq "wp.belaroprecision.com"
 or (
  http.host in {"belaroprecision.com" "www.belaroprecision.com"}
  and (
   not http.request.method in {"GET" "HEAD" "PURGE"}
   or starts_with(http.request.uri.path, "/graphql")
   or http.request.uri.path eq "/api"
   or starts_with(http.request.uri.path, "/api/")
   or starts_with(http.request.uri.path, "/wp-admin")
   or starts_with(http.request.uri.path, "/wp-json")
   or http.request.uri.path eq "/wp-login.php"
   or http.request.uri.path eq "/healthz"
   or starts_with(http.request.uri.path, "/cdn-cgi/")
   or any(http.request.headers["authorization"][*] ne "")
   or http.cookie contains "wordpress_logged_in_"
  )
 )
)
```

只设置 **Cache eligibility → Bypass cache**，不设置 Edge TTL 或 Browser TTL。WordPress 的所有页面、GraphQL、预检、上传和登录均绕过 Cloudflare 缓存；已有 WordPress 页面缓存插件或服务器缓存仍须单独排除 GraphQL、登录与上传。官网 `/contact/` 与其他页面一样需要因 HTML/Markdown 内容协商绕过缓存，与表单是否提交无关。不要增加“存在任何 Cookie 就绕过”的规则，以免静态资源因普通安全或统计 Cookie 丢失命中。

#### 进一步提高命中率

- 仅对 `/images/` 和 `/_astro/` 使用 **Cache Key 合并查询参数**与长 Edge TTL；页面不进入 Cloudflare 共享缓存。
- 在 **Caching → Tiered Cache** 中启用 **Smart Tiered Cache**（以账户实际入口为准），让边缘节点未命中时优先从上层缓存获取，减少回源。它不意味着所有首次访问都一定显示 HIT，也不替代上述规则。
- 统一访问 `https://belaroprecision.com`：在 Redirect Rules 或现有反向代理中将 HTTP 和 `www` 重定向到该规范地址，保留路径与查询参数。规则仍兼容两个官网域名，但长期分散访问会产生不同主机的缓存副本；不要重定向 `wp` 后台到官网。
- 静态官网响应应避免无意义的 `Set-Cookie` 和按用户变化的响应；保留后台认证及 CORS 所需设置。Google Fonts 和 Turnstile 使用第三方域名，不在这四条规则的加速范围内。
- 新部署前后不要反复 Purge Everything。TTL 是新鲜度上限，不是保留保证；低访问量内容仍可能提前被逐出。用 Cache Analytics 分别查看官网与后台、请求与字节命中率，后台绕过和冷请求不应被视为官网规则失效。

#### 每次发布后的操作

1. 首次切换到内容协商时，先确认新容器健康和源站响应，再停用旧的页面强制缓存规则并清除全部页面缓存。当前部署工作流**未实现自动 Cloudflare 清缓存**，必须手动执行。
2. 在 **Caching → Configuration → Purge Cache → Custom Purge → URL** 中填写完整 HTTPS URL，路径及末尾斜杠与用户实际访问一致；如仍使用 `www`，其缓存也需处理。不支持用单文件清理中的 `*` 代替整批路径。
3. 同名替换 `/images/` 文件时清理对应图片 URL；需要即时覆盖浏览器缓存时改文件名并清理引用它的 HTML。新哈希 `/_astro/` 文件通常不用清理；旧 HTML 可能仍引用旧哈希资源，部署时应保留上一版资源至旧页面缓存刷新完成，或安排一致的发布及清缓存流程。当前镜像部署未实现跨版本资源保留。
4. 默认不要清除所有哈希资源。仅在缓存策略迁移、旧变体无法定向清理或故障恢复时考虑 Purge Everything；它会清空整个 zone，增加冷请求和回源压力。
5. 正常文档请求按 URL 清理即可；若资源请求带 `Origin` 等参与默认缓存键的特殊 Header，控制台单 URL 清理可能无法覆盖该副本，需按官方说明通过 API 携带对应 Header，或使用账户支持的按主机/前缀清理。忽略查询参数本身通常不阻止单 URL 清理。

#### 验收与排查

使用 Windows 自带 `curl.exe` 连续执行两次普通 GET，避免只用 HEAD 代替实际页面请求；用自己站点实际存在的哈希文件替换最后一条的占位文件名：

```powershell
curl.exe -sS -D - -o NUL "https://belaroprecision.com/"
curl.exe -sS -D - -o NUL "https://belaroprecision.com/"
curl.exe -sS -D - -o NUL "https://belaroprecision.com/?utm_source=cache-check"
curl.exe -sS -D - -o NUL "https://belaroprecision.com/contact/?process=milling"
curl.exe -sS -D - -o NUL "https://belaroprecision.com/images/machined-parts/precision-shaft-main.webp"
curl.exe -sS -D - -o NUL "https://belaroprecision.com/_astro/替换为实际哈希文件名.css"
curl.exe -sS -D - -o NUL "https://wp.belaroprecision.com/wp-login.php"
curl.exe -sS -D - -o NUL "https://belaroprecision.com/cache-check-missing-page-20261111/"
```

- 官网页面成功响应：普通请求应为 `text/html`，带 `Accept: text/markdown` 的请求应为 `text/markdown`；两者均应保留 `Vary: Accept` 和 `Cache-Control: no-store`，Cloudflare 状态应为 `DYNAMIC` 或 `BYPASS`，不得成为共享缓存 `HIT`。`/images/` 与 `/_astro/` 资源的后续请求可以为 `HIT`。
- 后台登录及 GraphQL：不得命中共享缓存；Cache Rules 绕过时可能显示 `DYNAMIC` 或 `BYPASS`，不要只认其中一种。此处仅 GET 登录页，不执行真实登录或表单提交。
- 不存在的页面：应返回 404，重复请求不应成为长期 `HIT`。部署健康检查与浏览器中的 GraphQL OPTIONS / POST、附件上传、Turnstile 和表单预填也需逐项验收；真实提交应使用明确标记的测试询盘并核实后台保存。
- 官网持续 `DYNAMIC` / `BYPASS` 时，检查橙云、Development Mode、规则顺序、实际请求域名、认证 Header / 登录 Cookie、Workers 及其他覆盖配置；用 Rules simulator 核对匹配。浏览器 Network 中的内存/磁盘缓存和 Cloudflare 边缘命中是两层不同缓存。

官方参考（上述建议的依据，界面与套餐权限以账户实际显示为准）：

- [Cache Rules 设置](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/)与[规则顺序](https://developers.cloudflare.com/cache/how-to/cache-rules/order/)。
- [Cache keys 与套餐可用性](https://developers.cloudflare.com/cache/how-to/cache-keys/)。
- [Tiered Cache](https://developers.cloudflare.com/cache/how-to/tiered-cache/)与[TTL 和缓存保留的区别](https://developers.cloudflare.com/cache/concepts/retention-vs-freshness/)。
- [单 URL 清理及限制](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/)与[缓存响应状态](https://developers.cloudflare.com/cache/concepts/cache-responses/)。

### Cloudflare Security Rules：WordPress 后台与询价入口保护

以下为 **2026 年 11 月 12 日的配置建议，尚未应用到 Cloudflare 或完成真实后台验收**。官网为公共静态页面；`wp.belaroprecision.com` 同时承担后台管理和匿名询价接收。应保护登录与接口，同时保留客户提交表单、跨域预检和附件上传的能力。

#### 基础设置与适用边界

| 设置 | 推荐配置 |
| --- | --- |
| Cloudflare 代理 | 官网及后台 DNS 记录启用橙云；DNS only 请求不会经过这些规则 |
| WAF Managed Rules | 使用套餐提供的规则集和默认动作；付费规则集关注 WordPress 相关规则，不批量强制启用默认关闭的规则 |
| Under Attack Mode | 平时关闭，受攻击时按受影响范围临时调整，避免全域挑战干扰询价 |
| 免费 Bot Fight Mode | 当前跨域 API 场景建议先关闭；它可能挑战 API，且不能通过 WAF Skip 规则为 GraphQL 单独排除 |
| Turnstile | 按第 7.2 节成对配置前端 Site Key 和后台 Secret Key，并验证真实服务端拒绝无效 Token；配置状态以实际部署为准 |
| 缓存 | 保留前述 WordPress 整域 Bypass cache；缓存绕过不代表跳过 WAF，两个功能分别配置 |

不要对整个 `wp.belaroprecision.com`、`/graphql` 或 `OPTIONS` 添加 Managed Challenge，也不要为接口添加 Skip all。挑战页返回 HTML，不能直接替代 `fetch` 预期的 JSON；当前 RFQ 请求使用 `credentials: 'omit'`，不能假定访问过登录挑战页就能让跨域表单通过。现有服务端 Turnstile 校验不等同于已实现 Turnstile Pre-clearance。

#### 四条 Custom Rules

进入 **Security → Security rules → Create rule → Custom rules**，在表达式编辑器中逐条粘贴。旧版控制台可能位于 **Security → WAF → Custom rules**。按下面顺序排列，前三条动作为 **Block**，第四条为 **Managed Challenge**。自定义安全规则顺序执行，Block 等终止动作会停止后续规则；不要套用 Cache Rules 的“后匹配覆盖”逻辑。Free 当前支持 5 条自定义规则，这里占 4 条；已有规则也占额度，具体以账户为准。

**规则 1：阻止敏感文件探测。** 适用于两个官网主机和后台；源站仍须禁止公开环境文件、Git 目录及配置备份，不能只依赖边缘拦截。

```text
(http.host in {"belaroprecision.com" "www.belaroprecision.com" "wp.belaroprecision.com"}
 and (
  lower(http.request.uri.path) eq "/.env"
  or starts_with(lower(http.request.uri.path), "/.env.")
  or lower(http.request.uri.path) eq "/.git"
  or starts_with(lower(http.request.uri.path), "/.git/")
  or lower(http.request.uri.path) eq "/wp-config.php"
  or starts_with(lower(http.request.uri.path), "/wp-config.php.")
 ))
```

**规则 2：阻止不使用的 XML-RPC。** 仅在确认未使用依赖 XML-RPC 的 Jetpack 功能、远程发布或旧客户端后启用；后台插件依赖尚未核查。

```text
(http.host eq "wp.belaroprecision.com"
 and lower(http.request.uri.path) eq "/xmlrpc.php")
```

**规则 3：限制 GraphQL 方法。** 当前 RFQ 文本及附件请求使用 POST，跨域预检使用 OPTIONS。若后台还有通过 GET 查询 GraphQL 的客户端，先把 GET 加入允许列表再启用。该规则不验证请求体内容，也不替代后台权限和输入校验。

```text
(http.host eq "wp.belaroprecision.com"
 and lower(http.request.uri.path) in {"/graphql" "/graphql/"}
 and not http.request.method in {"POST" "OPTIONS"})
```

**规则 4：登录页 GET 挑战。** 动作为 Managed Challenge；只覆盖浏览器打开登录页的请求，登录 POST 的爆破风险另外通过限速控制。不要将挑战范围直接扩大到整个 `/wp-admin/`，以免影响后台 AJAX 操作。

```text
(http.host eq "wp.belaroprecision.com"
 and lower(http.request.uri.path) eq "/wp-login.php"
 and http.request.method eq "GET")
```

以上路径按当前 `/graphql` 和默认 WordPress 登录入口编写。若启用隐藏登录插件、子目录安装或修改接口路径，应同步调整。后台还需维护 WordPress、PHP、插件更新、管理员强密码及适用的双因素认证；边缘规则不替代这些措施。

#### Rate Limiting Rules

在 **Security rules → Create rule → Rate limiting rules** 单独创建；不占前述 Custom Rules 条数，但有各自的套餐额度。下列是建议起始值，不是已经测量出的业务上限。计数特征选客户端 IP，超限动作选 **Block**，不要对 GraphQL 超限请求返回挑战页。

| 规则 | 起始阈值 | 建议拦截时长 | 匹配范围 |
| --- | --- | --- | --- |
| 登录防爆破 | 同一 IP 10 次 / 10 秒 | 10 秒，后续结合事件调整 | `/wp-login.php` |
| 询价接口防刷 | 同一 IP 20 次 / 10 秒 | 10 秒，后续结合事件调整 | `/graphql` 和 `/graphql/` |

**Free 路径表达式：** 登录规则使用 `(http.request.uri.path eq "/wp-login.php")`；GraphQL 规则使用 `(http.request.uri.path in {"/graphql" "/graphql/"})`。Free 限速表达式不支持 Host 和 Method，因此同一 zone 内其他主机的同路径也会匹配，OPTIONS 也会计数，不要照抄 Custom Rules 的复杂条件到 Free 限速规则。

Pro 支持增加 Host 条件；Business 支持进一步增加 Method 条件。例如，在支持这些字段的套餐中，询价限速可以匹配：

```text
(http.host eq "wp.belaroprecision.com"
 and http.request.uri.path in {"/graphql" "/graphql/"}
 and http.request.method eq "POST")
```

按实际套餐选择时间窗口、动作和拦截时长，不支持的值不要视为已配置。如果账户仅允许一条限速规则，建议优先保护公开 GraphQL，登录限速由后台补齐；本仓库未实现 WordPress 登录限速。共享出口 IP 下的多个客户会共用额度，应根据真实事件调整阈值；限速计数有延迟且不是全局精确配额，不能作为防止分布式滥用的唯一措施。

#### 应用与验收

1. 先记录已有规则和顺序，逐条启用并检查 Security Events，不一次性叠加全域挑战或国家封禁。XML-RPC 条件不满足时跳过规则 2。
2. 使用浏览器验证后台登录、编辑、后台 AJAX 和媒体上传；确认登录 GET 可完成挑战，正常后台操作没有反复跳转挑战页。
3. 从正式官网验证 RFQ 无附件提交、带附件提交、Contact 参数预填及真实 OPTIONS 预检。预检需包含浏览器实际的 Origin、Access-Control-Request-Method 和请求 Header；WordPress 仍须返回正确的 CORS 响应。真实提交使用明确标记的测试询盘并核实条目、附件与通知，不用批量生产提交验证限速。
4. 确认 `/graphql` 的正常 POST / OPTIONS 不被以上自定义规则拦截或挑战。它们仍受托管 WAF、限速和后台校验，不是无条件允许。若规则 3 启用，非允许方法应命中 Block。
5. 启用 Turnstile 时验证有效、缺失、无效和过期 Token。关闭人机验证的前后端配置必须一致，不能仅隐藏前端组件。
6. 发生误拦截时记录时间、路径、HTTP 状态及 Cloudflare Ray ID，在 Security Events 查看 Service 和具体规则 ID。只针对已确认误报的规则及路径设置窄范围例外；不要整体关闭 WAF，或跳过整个后台/GraphQL 的所有检查。若是免费 Bot Fight Mode 误拦截，WAF Skip 无法解决，应单独调整该产品。

本次仅维护操作说明，未更改 Cloudflare、WordPress、源站防火墙或真实 Turnstile 配置。表达式需在账户中保存校验；套餐权限、现有规则冲突、后台插件依赖和真实上传行为仍需上线验收。

官方参考（2026 年 11 月 12 日核对）：

- [Custom Rules、执行顺序与套餐额度](https://developers.cloudflare.com/waf/custom-rules/)。
- [托管 WAF 的 Cloudflare Managed Ruleset](https://developers.cloudflare.com/waf/managed-rules/reference/cloudflare-managed-ruleset/)。
- [Rate Limiting Rules 字段权限与计数限制](https://developers.cloudflare.com/waf/rate-limiting-rules/)。
- [挑战页与 fetch 的兼容限制](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/)。
- [Bot Fight Mode 与 Skip 限制](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/)。

## 12. 常见问题与待确认事项

- **GitHub 镜像构建成功，但 Markdown HTTP 检查出现 `fetch failed`：** 如果容器日志最后出现 `/about` 的 301，检查 `Location` 是否错误指向容器内部端口。Nginx 已设置 `absolute_redirect off`，目录补斜杠使用相对地址，保留客户端协议、外部端口和查询参数；测试覆盖相对跳转和自动跟随。提交并推送修复后运行新提交的工作流，旧提交的 Re-run 不会加载新配置。

2026 年 11 月 11 日平台依赖修复验证：锁文件补齐 100 条缺失的平台及其依赖记录，原有包记录保持不变；Docker 安装显式包含可选依赖。`node --test tests/deployment.test.mjs tests/gravity-forms.test.mjs` 的 15 项测试和本地 `npm run build` 通过。实际执行 `docker build --target build --platform linux/amd64 --build-arg PUBLIC_GRAPHQL_URL=https://cms.example.com/graphql --tag belaroprecision:sharp-build-check .`，Alpine 内完成 11 项表单测试、14 页构建及 99 张图片优化，确认 Sharp/libvips 可用。完整运行镜像构建因 Docker Hub 的 Nginx 认证请求超时未完成；未验证 ARM64 实际构建、容器 HTTP 服务或 VPS 部署。

- **Docker 构建提示 MissingSharp 或缺少 Rollup 原生包：** Windows 下生成的不完整 npm 锁文件可能漏掉 Linux 平台依赖。当前锁文件已补齐 Sharp/libvips、Rollup 和 esbuild 的平台包，保留已有依赖版本；Docker 安装显式包含可选依赖。提交并推送更新后的锁文件后运行新提交的工作流，旧运行记录的 Re-run 仍使用原提交。维护锁文件时须保留跨平台记录，并执行 `node --test tests/deployment.test.mjs`；仅在 Windows 构建成功或使用 `--ignore-scripts` 安装成功，不能证明 Linux 图片优化可用。
- **页面可打开但不能提交：** 检查 GraphQL 地址、字段 ID 和后台必填规则。未配置 Site Key 时应可提交；若后台仍配置 Secret Key，需将前后端验证配置保持一致。启用时还需检查浏览器是否加载 Turnstile、后台 Secret/hostname 是否正确。
- **附件或跨域请求失败：** 核对 WPGraphQL Upload、MU 插件、允许 Origin、预检 Header、证书信任、扩展/MIME 及服务器大小限制。上传兼容插件不替代完整 CORS 配置。
- **没有成功提示：** 只有保存条目 ID 才能确认接收，网络异常可能发生在后台已保存之后，应先核实再人工重试。
- **新机器浏览器测试无法启动：** 当前锁文件没有 Playwright，需先明确项目测试依赖管理方案；不能把本机上级目录的依赖视为可复现安装的一部分。
- **后台环境待确认：** WordPress/PHP/数据库/Gravity Forms 版本、插件当前启用情况、匿名权限、文件保存及删除、邮件投递和生产安全策略。
- **发布内容待确认：** 真实企业信息、监控邮箱、加工范围、公差、批量、认证及图片授权。

以上为代码核查所得问题或待确认信息，不代表已批准或排期的开发计划。

## 13. 缺失的重要技术文档

当前 README 已补充项目概览、架构、环境、运行、字段和验证说明；已提供 `.env.example`、[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) 和 [docs/AGENT-MARKDOWN.md](docs/AGENT-MARKDOWN.md)。以下独立文档尚不存在，需在对应事实确认后补齐：

| 建议文档 | 需补充的内容 |
| --- | --- |
| `docs/API.md` | 实际后台 Schema/插件版本、字段设置、错误响应和匿名提交权限 |
| `docs/DEVELOPMENT.md` | 可复现的 Playwright/Chromium 环境、类型检查、Lint 与 CI 方案 |
| `docs/ARCHITECTURE.md` | 前后端信任边界、图纸存储/访问/保留/删除和 Turnstile 校验限制 |
| `CHANGELOG.md` | 版本变更和上线记录，区分本地测试与生产验收 |

仓库没有自有数据库模型或 Migration，当前不应编造数据库设计文档；待确认 WordPress 运维范围后再决定是否编写 `docs/DATABASE.md`。
