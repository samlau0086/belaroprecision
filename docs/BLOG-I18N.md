# Blog 英文与简体中文前端

## 1. 范围与路由

保留 WPML 默认原文代码 `en-us`，目标代码 `zh-cn`，HTML 语言分别为 `en-US`、`zh-CN`。全站业务页面另由 `/zh-cn/` 路由提供中文静态版本，详细实现见 README。本指南以下的 WPML 内容读取、文章缺译保护、评论与后台发布说明仍仅针对 Blog；页面文案字典不用于 Blog 正文，也不替代 WPML 已发布的中文文章。第三方 LiveChat 控件的界面语言由其服务配置决定。

| 页面 | 英文 | 简体中文 |
| --- | --- | --- |
| 列表 | `/blog/` | `/zh-cn/blog/` |
| 分类 | `/category/<slug>/` | `/zh-cn/category/<slug>/` |
| 详情 | `/post/<slug>/` | `/zh-cn/post/<slug>/` |

英文旧 URL 不变。支持中文及 WordPress 百分号编码 slug，路径生成时统一解码校验再编码。分类只列出当前语言已发布文章实际使用的分类，没有文章的分类不生成归档。

### Pages 中文 slug 404 修复

2026-11-29 修复 Pages Worker 路由编码不一致：构建提供的路径是百分号编码 URL，而请求路径查找前已解码为中文，原先因此匹配不到已生成的文章及分类。现在注册路由及重定向别名时同样只解码一次；读取静态 HTML、目录补斜杠的 `Location`、Markdown Source 和 Canonical 保留原有编码 URL，不修改后台数据或语言关联。不递归解码请求，错误编码返回 400，未知路径及内部文件仍返回 404。

专项回归无需真实后台或预先构建：

```powershell
node --test --test-name-pattern='Pages 内容|Pages 旧|Pages 中文|Pages Worker|Pages 构建' tests/cloudflare-pages.test.mjs
```

测试覆盖「三轴与五轴加工对比」文章、中文分类、原始中文及大小写百分号编码、带/不带斜杠和 `index.html` 别名、查询参数、GET/HEAD、HTML/Markdown，并以隔离临时产物验证生成的 `_worker.js` 能读取中文静态文件。测试先在旧实现复现 404，再验证修复。

上线须重新构建并发布完整 Pages 产物：配置现有 `PUBLIC_GRAPHQL_URL` 后执行 `npm run build:pages`，输出目录为 `dist-pages`；使用 Git 集成时让包含本修复的新提交触发完整部署。仅刷新浏览器、清缓存或上传 HTML 而不更新 `_worker.js` 均不足以修复。部署后检查中文列表链接及语言互切，再直接打开 `/zh-cn/post/三轴与五轴加工对比/`，确认普通 GET 和 HEAD 返回 200，并检查 HTML Canonical；未知路径仍应 404。中文分类仅验收后台实际已有的公开分类。

2026-11-29 中文路径修复验证记录（晚于下文历史记录）：

- 上述 Pages 专项回归 8 项通过；`node --test tests/blog.test.mjs tests/blog-i18n.test.mjs tests/deployment.test.mjs` 共 25 项通过；`git -c core.safecrlf=false diff --check` 通过。
- 首次 Pages 构建因未设置 `PUBLIC_GRAPHQL_URL` 失败；仅在当前命令进程设置已确认的公开后台地址后，`npm run build:pages` 成功，生成 32 个页面及 `_worker.js`。读取真实 `dist-pages` 产物验证「三轴与五轴加工对比」的 HTML、Markdown GET/HEAD 均返回 200，Canonical 正确。中文分类路径使用隔离测试数据验证，真实分类仍使用后台现有 slug。
- 完整 `node --test tests/cloudflare-pages.test.mjs` 为 8 项通过、1 项失败、1 项跳过：失败项依赖 VPS `dist/_agent-markdown/agent-markdown.conf`，该产物缺失；补跑 `npm run build` 因访问 WordPress 连接超时失败。失败后的 `dist` 不完整，不可部署；成功的 `dist-pages` 不受影响。
- 未设置 `PAGES_BASE_URL`，Cloudflare 本地运行时 HTTP 测试跳过；上述真实产物验证由 Node 加载生成的 Worker 并读取本地静态文件完成，不等同于 Cloudflare 线上验收。项目无独立类型检查或 ESLint 脚本，未执行这两项。
- 本轮未提交、推送、部署或修改 WordPress；需发布包含新 `_worker.js` 的完整 Pages 产物后再验收线上。下文第 5 节的早期构建限制保留作历史记录，本次 Pages 构建结果以此处为准。

### 技术型 slug 的前端修复

- 仅对严格匹配 `translation-<英文原文ID>-zh-cn` 的中文文章，且 WPML 关联 ID 确认对应英文原文已在本次公开构建中存在时，使用英文原文 slug 作为中文公开 URL。手工命名不变，未确认关联时不猜测；新路径或旧地址发生冲突时停止构建。
- 例如英文 51 的 slug 为 `3-axis-vs-32-vs-5-axis-cnc-machining`，中文公开地址由 `/zh-cn/post/translation-51-zh-cn/` 改为 `/zh-cn/post/3-axis-vs-32-vs-5-axis-cnc-machining/`。语言已由目录区分，无需在 slug 中重复添加语言代码。
- 列表、分类、切换入口、Canonical、hreflang 与 Sitemap 使用同一公开地址；评论仍按中文文章数据库 ID 读取与提交。此方案不写 WordPress，不修改后台 slug、CTE 任务或译文内容。
- 构建时生成旧地址占位 HTML（noindex、Canonical 与 meta refresh，供本地静态预览兜底），并在内部 `_agent-markdown/blog-redirects.json` 保存精确映射。Nginx 的既有生成配置与 Pages Worker 使用该映射返回真正 HTTP 301；带斜杠、无斜杠和 `/index.html` 三种旧地址均保留查询参数。旧地址不进入 Sitemap 或 Markdown。
- 必须重新构建并部署整个产物；VPS 同时需使用本次更新的 `deploy/nginx.conf`（现有 Docker 镜像流程会包含它）。本地 `astro preview` 的 meta refresh 不能代替生产 301 验收。后续若手工修改后台 slug 或修改英文原文 slug，需额外维护历史 URL 迁移规则，本规则不保存任意改名历史。

部署后检查旧地址返回 `301`、`Location` 指向新地址且保留查询参数，新地址返回 `200`，并检查语言互切、Canonical、hreflang 和 Sitemap 中不再使用技术地址。

2026-11-29 slug 修复验证记录：

- `node --test tests/blog.test.mjs tests/blog-i18n.test.mjs tests/blog-acf.test.mjs tests/deployment.test.mjs`：26 项通过。模拟构建覆盖技术旧地址、新地址、列表/分类、Canonical、语言互切和中文评论 ID；子进程排版 2 项、Agent 发现/Markdown 4 项通过，37 个非重定向 HTML 页面 × 8 种宽度共 296 次检查通过。
- `node --test --test-name-pattern='Pages 内容|Pages 旧|Pages 中文|Pages Worker|Pages 构建' tests/cloudflare-pages.test.mjs`：7 项通过，包括临时 Pages 产物生成、Worker 的 GET/HEAD 301、查询参数、HTML/Markdown 请求，以及 noindex 空列表的 HTML 访问。未运行依赖真实 `dist-pages` 的生产产物检查。
- 初次回归暴露的重定向占位页自动跳转干扰字号取样、新增测试文章后固定数量与评论 ID 模拟值失效，均已修正并重跑通过。
- 真实 `npm run build` 因访问 WordPress 的 `Connect Timeout Error` 失败；真实 Nginx HTTP 测试因未配置运行环境跳过。未部署或写入后台，不能将模拟通过视为线上验收。项目无独立类型检查或 ESLint 脚本，本轮未执行这两项。

## 2. 数据读取与缺译行为

- 构建时以 WPGraphQL 的 `where.language` 分别分页读取 `en-us` 和 `zh-cn` 的 `PUBLISH` 文章，包含 ACF 模块、分类及 WPML `translations.databaseId`。依赖当前已安装的 WPML GraphQL、WPGraphQL for ACF 等插件及其字段；缺字段、请求失败、分页停滞或返回错误语言/状态时停止构建，不发布混合语言或不完整产物。
- 英中列表分别显示本语言全部已发布文章，不再截取前 12 篇。当前没有前端分页，内容量显著增加后再评估分页。
- 分类、文章切换通过 WPML 关联 ID 与本次构建的公开实体匹配，不猜测相同 slug。未发布译文、未关联或译文分类没有公开文章时，另一语言显示不可用提示，不跳转到假定地址，也不以英文正文冒充中文。
- 中文没有公开文章时，直接访问中文列表会显示空状态并 `noindex`，不加入 Sitemap 或 Agent Markdown；英文列表不提供进入空中文列表的切换链接。
- 每页设置 HTML `lang`、自身 Canonical、Open Graph locale；只为存在的语言版本输出 `hreflang`，有英文版本时输出英文 `x-default`。页面会加入现有 Sitemap 和 Agent Markdown 流程。
- 静态正文在没有 JavaScript、评论接口离线时仍能阅读。评论和投票读取按当前文章 ID，而非可重复的 slug；中文评论提交到中文文章，不写到英文原文。原有评论审核、人机验证和后台权限保持不变。

## 3. 后台操作与发布

1. 在 CTE 中维护原文与译文，检查标题、摘要、正文、全部 ACF Layout、图片、URL、数字和单位。已迁移 CTE 的同一篇文章不要再与 JSON `save`、原生字段或 ATE 交替写入。
2. 检查中文文章确实关联对应英文原文，分类也有正确的 WPML 关联及中文名称。分类页面语言互切需要分类关联，不仅是文章关联。
3. 由维护者审核后手动发布目标中文文章；翻译任务完成不等于文章已发布。本轮实现不修改后台发布状态。
4. 确认公开 GraphQL 能返回英中已发布文章；空数组不等于网络错误，也不能据此认定中文内容已公开。后台看到文章但公开查询为空时，核对发布状态、可见性、语言及访问过滤，勿关闭安全策略作为排查手段。
5. 使用现有 `PUBLIC_GRAPHQL_URL` 执行 `npm run build`（或现有 Pages 流程 `npm run build:pages`），成功后检查页面，再按现有部署流程发布。无需新增环境变量，不向前端注入翻译脚本的管理员凭证。
6. 更新原文、译文、slug、分类或发布状态后，均须重新构建部署，刷新浏览器不能更新静态正文或语言切换链接。发布状态撤回后也需及时重建以移除已生成页面。

## 4. 验收

```powershell
node --test tests/blog.test.mjs tests/blog-i18n.test.mjs tests/blog-acf.test.mjs
npm run build
```

`blog-acf` 使用临时模拟 GraphQL 和独立临时产物，覆盖静态英中列表、分类、详情、WPML 关联切换、缺译、SEO、中文 slug、320/390/1440px 中文交互、中文评论目标 ID、无 JavaScript 及接口失败仍保留正文；同时运行全站八种宽度字号及溢出回归。浏览器测试需要本机现有 Playwright/Chromium，未新增项目依赖。模拟测试不写真实 WordPress，也不能代替生产联调或作为发布产物。

部署后人工检查一对真实英中文章与分类：从英文列表切中文列表、中文分类进入详情、详情英中互切、刷新及直接打开中文 URL、缺译提示、手机排版、Canonical 与 hreflang，以及经授权的真实评论/审核流程。

2026-11-29 本地验证：上述 Node 命令 17 项通过；其子进程额外执行全站字号/溢出 2 项通过，Agent 发现与 Markdown 4 项通过、真实 Nginx HTTP 1 项因未配置运行环境跳过。模拟构建生成 34 个 HTML 页面，8 种宽度共 272 次字号和溢出检查通过；中文交互覆盖 320/390/1440px。初次扩展测试因缺少真实 dist 产物失败，现改为验证隔离的模拟产物；旧 Markdown 300 字符门槛误判短中文页面，已改为检查标题后确有正文并重跑通过。项目没有独立类型检查或 ESLint 脚本，未执行这两项。

## 5. 本轮真实环境限制（2026-11-29）

本机 `npm run build` 访问真实 WordPress GraphQL 连接超时，未取得可部署的真实源产物。另一次只读公开查询中，不限定语言、`en-us` 和 `zh-cn` 的已发布文章列表均为空，没有证明真实中文页面已可生成。需要维护者确认后台公开内容及构建环境网络后，重新构建并验收。本轮未部署、未发布文章、未向真实后台提交评论。
