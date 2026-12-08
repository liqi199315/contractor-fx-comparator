# NOW.md

## 当前阶段（2026-11-28）

- **项目路径**：`/Users/dake/Projects/aiapp/30_products/contractor-fx-comparator/`（已迁入 `30_products/` 正式产品仓）
- **线上与本地差异（2026-11-28 实测）**：线上 `https://contractorfx.com/release.json` 当前为 `974e5468db6c`（`builtAt: 2026-11-17T09:41:58.706Z`，20 条路由，`measurementId: G-BMWC0P9PW2`）；`origin/main` 已合并 PR #6（`30dbd05`，`payout_calc_result` 参数收口），本轮在 `30dbd05` 之上新增诚实官方出站 CTA、会话去重 `outbound_intent` 埋点与 `/privacy/` 文档漂移修复（待 dake 审查后推送 GitHub、部署 Cloudflare 并补推 20 条路由 IndexNow）。Zone `102de3b1af4b76feef4793ac430604f9`（`contractorfx.com`）状态 `active`。Email Routing 为 `enabled: true`、`status: ready`：`hello@contractorfx.com` 与 `privacy@contractorfx.com` 转发到 `liqi199315@gmail.com`，MX、SPF、DKIM 已锁定，并有 `_dmarc` TXT。
- **出站意图与联盟预留（2026-11-28 本地核验）**：新增 `src/lib/provider-outbound.ts`（配置结构预留 `affiliate: boolean` 与 `affiliateUrl: string | null`，获批前全部 `false`/`null`、无跟踪参数、仅 `rel="noopener noreferrer"`，支持路由级覆盖与获批后 1 步切换 `rel="sponsored noopener"` + 近邻 FTC 披露 + `affiliate_click`）及 `src/lib/outbound-intent.ts`（`sessionStorage` + 内存回退会话去重，发送 `outbound_intent`，仅含 `provider`、`page_path`、`first_in_session`、`link_type`，绝不上传金额/CSV/个人数据）。在 `FxComparatorWorkbench.astro` 结果区与服务商官方入口条落地 CTA，并同步对齐 `src/pages/privacy.astro` 与真实事件口径。
- **GA4 注入事故与修复（2026-11-15）**：2026-11-15 第一次部署漏了 `PUBLIC_GA4_MEASUREMENT_ID`，线上页面落成 `G-PENDING000` 占位符；现已由共享清单脚本强制校验每个构建 HTML 必须含 `G-BMWC0P9PW2`。今后构建与部署必须显式带 `PUBLIC_SITE_URL=https://contractorfx.com PUBLIC_GA4_MEASUREMENT_ID=G-BMWC0P9PW2`。
- **90 天试验窗口**：`2026-11-12` 至 `2027-02-10`（详见 `PLAN_90DAY.md`）
- **主关键词**：`wise vs payoneer calculator`
- **当前流量与转化基线**：统计通道已接通。`ga4-report.mjs`、`gsc-report.mjs`、`bing-report.mjs` 与 `analytics-registry.test.mjs` 均退出码 `0`。点击与事件的具体数字不写进本文，以当次报告为准。
- **GA4**：属性 ID `564010676`，数据流 ID `16325680671`，Measurement ID `G-BMWC0P9PW2`；`payout_calc_export` 已设为关键事件，保留期 14 个月，站内搜索和表单增强衡量已关闭。部署本轮改动后，可在 GA4 将 `outbound_intent` 同步纳入漏斗观测。
- **GSC**：`sc-domain:contractorfx.com` DNS 验证成功，服务账号和 `liqi199315@gmail.com` 均为所有者；`https://contractorfx.com/sitemap-index.xml` 已提交。
- **Bing Webmaster Tools**：`IsVerified: true`（Cloudflare 未代理的 `verify.bing.com` CNAME）。站点地图 `https://contractorfx.com/sitemap-index.xml` 已通过 `SubmitFeed` 提交。
- **共享统计登记**：`../../40_shared/analytics-sites.yaml` 键名 `contractorfx`，`ga4_property_id: "564010676"`，Measurement ID `G-BMWC0P9PW2`，`sc-domain:contractorfx.com`，站点 `https://contractorfx.com/`。
- **IndexNow**：2026-11-15 已提交当时 14 条 URL；2026-12-08 已补推全量 20 条路由（HTTP 200）。
- **代码仓库**：公开仓库 `https://github.com/liqi199315/contractor-fx-comparator`（`gh repo view`：`visibility=PUBLIC`、`isPrivate=false`，2026-11-15 核实）。`package.json` 的 `"private": true` 只表示 npm 不发布，不是仓库可见性。

## 已就绪资产清单

- **计算与比较类型契约（`src/lib/types.ts`）**：定义 `BillingCurrency`、`PayoutCurrency`、`FundingMethod`、`FeeBearer`、`ProviderId`（wise / payoneer / deel / remote / swift-wire）、`PayoutScenarioInput`、`ProviderQuote`、`ComparisonSummary`、`BatchCsvRowResult`、`BatchAuditResult`、`FxRoutePreset` 等强类型结构。
- **透明费率计算与 CSV 审计引擎（`src/lib/fx-engine.ts`、`src/lib/sample-csv.ts`）**：建模 Wise Business、Payoneer、Deel、Remote、传统 SWIFT 电汇的月度席位费、入金通道费、固定提现费与汇率点差损耗，支持单笔及 12 个月多承包商折算、零上传团队 CSV 批量审计与 CFO 级 Markdown/CSV 备忘录导出。
- **20 个静态内容路由（17 个工具页 + 3 个联盟合规信任页）**：
  1. `/`（Wise vs Payoneer 综合国际结算计算器，默认 3,500 USD -> INR）
  2. `/wise-vs-payoneer-fee-calculator/`（Wise vs Payoneer 细分手续费对比，默认 2,000 USD -> PHP）
  3. `/deel-vs-remote-contractor-calculator/`（Deel vs Remote 承包商成本对比，默认 4,500 USD -> BRL，5 人团队）
  4. `/deel-vs-wise-contractor-payouts/`（Deel vs Wise 团队薪酬支出对比，默认 5,000 USD -> EUR，8 人团队）
  5. `/deel-withdrawal-fee-calculator/`（Deel 提现与汇率损耗计算器，默认 3,000 USD -> MXN 电汇）
  6. `/batch-contractor-payout-csv-audit/`（团队批量薪酬 CSV 隐形磨损审计，默认 6 人跨国团队）
  7. `/fx-markup-calculator/`（汇率加点公式页，默认 1,000 USD -> EUR。公式 spread = (mid rate - actual rate) / mid rate）
  8. `/payoneer-fees-calculator-india/`（印度收款人 USD -> INR。Payoneer India 公开带宽 1% 至 4%，核验日 2026-11-13）
  9. `/wise-vs-payoneer-philippines/`（菲律宾 VA 收款人页，默认 1,200 USD -> PHP）
  10. `/fiverr-payoneer-withdrawal-fee/`（Fiverr 提到 Payoneer Account 的公开手续费 $3.00。本地币银行转账两篇帮助文章不一致，因此不自动填数）
  11. `/upwork-withdrawal-fee-payoneer/`（Upwork 到 Payoneer 的美元手续费公开帮助页未给出。Direct to Local Bank 使用已公布的 $0.99）
  12. `/us-contractor-w8ben-tax-withholding-calculator/`（美国海外承包商 W-8BEN 预提税自查与非居民合规计算器，默认 4,000 USD -> INR）
  13. `/usd-to-brl-pix-contractor-payout-guide/`（巴西远程开发者 PIX 即时结算、IOF 税与外汇点差测算，默认 4,500 USD -> BRL）
  14. `/usd-to-mxn-spei-freelancer-payouts/`（墨西哥近岸外包 SPEI 即时清算、RESICO 税制合规与 Deel 提现费对比，默认 3,000 USD -> MXN）
  15. `/paypal-contractor-fx-fee-calculator/`（PayPal 隐性汇率加点与商业收款费率拆解，默认 2,500 USD -> EUR）
  16. `/usd-to-cad-contractor-payout-calculator/`（美加跨境本地 EFT 直存对比银行电汇接收费与汇率加点，默认 5,000 USD -> CAD）
  17. `/contractor-payout-fail-rate-reconciliation-guide/`（SWIFT 国际电汇中转行扣费 OUR/BEN/SHA 与退汇对账排错指南，默认 3,500 USD -> EUR）
  18. `/about/`（编辑政策与费率建模方法论：公开费率来源、中间价点差公式、季度复核机制、非官方关联声明与 hello@contractorfx.com 联系方式）
  19. `/privacy/`（零上传隐私保证：明确账单与团队 CSV 永不离开浏览器、匿名化 GA4 事件策略、GDPR 与 CCPA/CPRA 披露）
  20. `/terms/`（使用条款与免责声明：非财务/税务/法律建议声明、实时通道与 KYC 分层费率差异说明、FTC 16 CFR Part 255 联盟披露规范）
- **独立 Node ESM CLI（`bin/contractor-fx.mjs`、`src/cli.ts`）**：使用 `esbuild` 打包（`npm run build:cli` 挂载于 `npm run build`），支持单走廊费率测算（`--amount`、`--billing`、`--payout`、`--funding`、`--contractors`）、团队 CSV 批量损耗审计（`--csv`）、table/md/json 格式化输出及 `contractorfx.com` 交互引导，并在 `package.json` 注册 `bin` 字段。
- **光栅化社交卡片与双 IndexNow 密钥（`public/`）**：由 `scripts/render-social-cards.mjs` 调用 Playwright 渲染生成 1200x630 `public/og-image.png` 与 1280x640 `public/github-social-preview.png`，保留 `og-image.svg`；创建 `public/b7e3d1c84a924f508c6e23b9a1d05e42.txt` 对齐根路径探测。
- **生产级静态资产与构建后 SEO 门禁（`scripts/seo-preflight.mjs`）**：默认基准域名 `https://contractorfx.com`，全量校验 14 个内容路由与 12 个辅助产物（`404.html`、`sitemap-index.xml`、`robots.txt`、`llms.txt`、`_headers`、`og-image.svg`、`og-image.png`、`github-social-preview.png`、`site.webmanifest`、`indexnow-key.txt`、`b7e3d1c84a924f508c6e23b9a1d05e42.txt`、`release.json`）、PNG 8 字节魔数与 >5KB 大小校验、双 key 一致性、`_headers` 预览域名 `X-Robots-Tag: noindex` 拦截、唯一 `<title>` 与 `<meta name="description">`、精确 canonical、`og:image` 指向 PNG、JSON-LD 结构化数据、全站内部链接可达性，以及零占位符与零长短破折号。`release.json` 存在时，`project`、`siteUrl`、`routeCount`、`routes` 必须与 `sitemap-0.xml` 一致。
- **发布清单脚本**：`npm run build` 在 `astro build` 之后跑 `npm run release:manifest`（`40_shared/scripts/indie-release-manifest.mjs --project contractorfx --dist dist --write`），写出 `dist/release.json`。`npm run release:check` 用 `--check-live --allow-pending-deploy` 对照 `https://contractorfx.com/release.json`。
- **自动化测试闭环（Vitest + Playwright）**：50 项 Vitest 单元测试全绿（覆盖费率公式、CSV 解析、CLI 命令分支、长尾路由来源与 marketplace preset、`payout_calc_result`、以及 `provider-outbound` 配置与 `outbound_intent` 会话去重）；8 条 Playwright E2E 路径全绿（含 6 条高意图路由诚实官方 CTA、同页及跨页 `sessionStorage` 去重 `outbound_intent`、`/privacy/` 口径核对、`375x812` 全量零溢出与本地零外部请求）。
- **冷启动分发与合规申请手册（`LAUNCH_KIT.md`、`LAUNCH_CHECKLIST.md`、`PLAN_90DAY.md`）**：提供 X 25 秒视频脚本与无外链发帖模板、3 组高意图痛点布尔检索词与高价值回复话术、HN Show HN 事实备忘、Reddit 深度干货拆解、目录站提交文案、Wise/Deel 申请陈词，并关联 `_ops/research/indie-site-workflow-20261112/tools/cf-zone-bootstrap.mjs` 自动化建站脚本。
- **敏感文件拦截守卫（`.gitignore`）**：显式拦截 `.env`、`.env.*`（保留 `!.env.example`）、`.dev.vars`、`.dev.vars.*` 与 `*.pem`。

## 等待站长完成的清单（`[人工]`）

1. **审核并上线本轮改动**：确认本地 commit 与独立核验证据后，执行 `git push origin main` -> `PUBLIC_SITE_URL=https://contractorfx.com PUBLIC_GA4_MEASUREMENT_ID=G-BMWC0P9PW2 npm run cf:deploy` -> `npm run release:check` 确认 `match` -> 补推全部 20 条路由到 IndexNow。
2. **P2-1（预估 30 分钟）**：凭已上线的 `/about/`、`/privacy/`、`/terms/` 与 `hello@contractorfx.com`，提交 Wise Partnerize（`https://signup.partnerize.com/signup/en/wise`）与 Deel PartnerStack（`https://www.deel.com/affiliates/`）官方伙伴申请（详见 `LAUNCH_CHECKLIST.md` 第 6 节与 `LAUNCH_KIT.md` 第 5.3/5.4 节）；获批后将真实追踪链接交回执行侧，1 步切换 `src/lib/provider-outbound.ts`。
3. **社区冷启动**：按 `LAUNCH_KIT.md` 用站长账号发布 Show HN、Reddit、X、Product Hunt。不要代发。

## 下一步第一动作

- 完成本地 commit 与全新会话独立核验后，由 dake 决定推库、部署 Cloudflare 并补推 20 条路由 IndexNow；随后提交 Wise Partnerize 与 Deel PartnerStack 申请。

## 行动记录

- `2026-12-07` `[AI]`：外盘 worktree 本地候选收窄子页目录及重复说明，首页保留完整目录，17 个计算页增加默认场景引擎实算速览；发布清单脚本加入共享路径回退。Node 24 本地 `verify:all` 通过（50 单测、9 浏览器测试、20 路由 SEO），静态搜索门禁 maxSimilarity 从 48.56% 降至 37.43%、highPairs 从 132 降至 64；`release:check` 基线提交和路由匹配，未提交改动不代表线上已更新。独立核验待完成，未提交、未推送、未部署。

- `2026-11-28` `[AI]`：在 `origin/main`（`30dbd05`）之上落地诚实官方出站 CTA 与会话去重 `outbound_intent` GA4 埋点（`src/lib/provider-outbound.ts`、`src/lib/outbound-intent.ts`、`src/components/FxComparatorWorkbench.astro`），预留 `affiliate: boolean + affiliateUrl`（支持路由级覆盖）一键切换结构；修复 `src/pages/privacy.astro` 出站埋点与非联盟链接描述漂移；并在 R1 独立核验后补齐 `billingCurrency` 与 `payoutCurrency` 联动更新至结果区与官方入口条（仅 `USD -> PHP` 展示菲律宾汇款落地页）；新增 `tests/outbound-intent.test.ts` 与 Playwright 出站 CTA（含 USD→EUR / EUR→PHP 切换）、跨页去重及 6 路由 375px 回归用例；保持全部既有 `<title>`、`data-testid` 契约、`totalFeeDragUsd` 客观排序与本地零外部请求红线。完成 `PUBLIC_SITE_URL=https://contractorfx.com PUBLIC_GA4_MEASUREMENT_ID=G-BMWC0P9PW2 npm run verify:all`（Vitest 50/50、Astro 20 内容路由 + 12 附属产物、`seo:check` ok、Playwright 8/8）与 `ui_delivery_gate.py` 资产及多视口/双 DPR DOM 证据采集（落 `/Volumes/WorkSSD/Scratch/indie-3sessions-20261128/contractorfx-verify/`）。

- `2026-11-24` `[AI]`：按 #5 精简 `payout_calc_result` 参数组装，回归直接验证发送入口的有效结果、每页一次和仅含两个字段。以隔离构建运行 `npm run verify:all`，42 个单测、20 条内容路由的 SEO 检查和 7 个 Chromium 用例通过。未部署。
- `2026-11-17` `[AI]`：完成五站联动改造实施（遵循 28 天标题冻结期与零上传红线，不加 ads.txt，不接 AdSense，严守 totalFeeDragUsd 排序中立）。为前 6 个核心路由（`/` 至 `/batch-contractor-payout-csv-audit/`）补齐官方 feeSources、workedExample、auditCallout 与清算轨道信息；重构 `[preset].astro` 消除模板克隆感；同步在 `src/pages/index.astro` 挂载首页 `workedExample`、`auditCallout`、`feeSources`、`corridorContextNote` 与 `clearingRailInfo`；升级 `/about/` 与 `BaseLayout.astro` 补充跨国财资/薪酬编辑团队标准与语义化 `<time datetime="2026-11-17">` 更新时间；上线 6 个高价值无内耗子页面（W-8BEN 预提税、巴西 PIX、墨西哥 SPEI、PayPal 隐性汇率加点、加拿大 EFT、SWIFT 电汇对账排错），全站内容路由扩展至 20 条；更新 `scripts/seo-preflight.mjs`、`public/llms.txt`、`AGENTS.md`、`NOW.md`；跑通 `npm run verify:all`（Vitest 39/39、Playwright 7/7、SEO 预检 20 路由全绿，移动端 375px 无横向滚动）。未 push、未部署。
- `2026-11-15` `[AI]`：独立核验前的最终文档收口。本地 C01 commit 是 `bb06221`（`bb062211ab5632a79bff2d68b0d313517d3d597a`），不是 `00e73b4`。404 品牌修复已包含在 `bb06221`，不在工作区。主会话最终 `npm run verify:all` 退出码 `0`（Vitest 33/33、Playwright 7/7、14 个内容路由、12 个附属产物）。`npm run release:check` 退出码 `0`，状态 `pending_live_manifest`。线上没有 `release.json`，任何本地 commit 都未证明已上线。本轮只更新 `NOW.md`。未改代码与测试，未 push、未部署。
- `2026-11-15` `[AI]`：C01 文档收口。线上 sitemap 与本地一致，都是 14 个 URL；五个长尾页均为线上 HTTP `200`。`npm run release:check` 退出码 `0`，状态 `pending_live_manifest`（线上没有 `release.json`，线上 commit 未证明）。`gh repo view` 核实仓库为公开（`visibility=PUBLIC`）。修正 AGENTS/NOW 里“五页未部署 / 线上旧版 / 私有仓库”的过时说法；2026-11-13 记录里的“未部署”保留为当时状态。404 品牌修复（`src/pages/404.astro` 标题旧品牌 PayoutSpread 改为 ContractorFX，正文计算器数量从 6 改为 11，`canonicalPath="/404/"` 未改）已包含在 `bb06221`，不在工作区。未改主站 SEO 标题，未改 `PLAN_90DAY.md`，未 push、未部署。
- `2026-11-13` `[AI]`：新增 5 个长尾计算器路由（`/fx-markup-calculator/`、`/payoneer-fees-calculator-india/`、`/wise-vs-payoneer-philippines/`、`/fiverr-payoneer-withdrawal-fee/`、`/upwork-withdrawal-fee-payoneer/`），并加入站点地图、页头页脚与 `llms.txt`。费率只采用 2026-11-13 读到的官方帮助页或定价页。Fiverr Payoneer Account 为 $3.00（两篇帮助文章一致）；本地币银行转账 $1 与 $3 冲突，预设留空。Upwork 到 Payoneer 的美元金额公开页未给出，预设留空；Direct to Local Bank 使用已公布的 $0.99。Payoneer India 提现带宽为 1% 至 4%，notice `a_id/45313` 在未登录状态下没有渲染出印度生效日期。计算器新增 marketplace withdrawal preset，以及 `received-balance` 资金方式（已到账时不再加一笔新的客户入金费）。未部署。
- `2026-11-12` `[AI]`：核对 Email Routing（Zone `102de3b1af4b76feef4793ac430604f9`，`enabled: true`，`status: ready`，`hello@contractorfx.com` 与 `privacy@contractorfx.com` 转发至 `liqi199315@gmail.com`，MX、SPF、DKIM 锁定，`_dmarc` TXT）、Bing Webmaster Tools（`IsVerified: true`，`SubmitFeed` 已提交 `https://contractorfx.com/sitemap-index.xml`）与共享统计登记（`analytics-sites.yaml` 的 `contractorfx`）。`ga4-report.mjs`、`gsc-report.mjs`、`bing-report.mjs`、`analytics-registry.test.mjs` 退出码均为 `0`。剩余人工项为社区发布与联盟申请。
- `2026-11-12` `[AI]`：部署生产 Worker，自定义域名生效；构建、发布预检及 SEO 检查通过，六种搜索机器人线上 HTTP `200`，www HTTP `301`。完成 GA4 和 GSC 配置、提交站点地图和 IndexNow；GSC 处理结果及流量尚待核对。

- `2026-11-12` `[AI]`：完成 MVP 核心计算引擎、6 个工具路由、基础预检脚本与 4 条 Playwright 测试初始化。
- `2026-11-12` `[AI]`：完成正式化升级（`30_products/contractor-fx-comparator` + `https://contractorfx.com`），新增 Wise/Deel 联盟审核级信任页（`/about/`、`/privacy/`、`/terms/`），升级 `scripts/seo-preflight.mjs` 覆盖 9 路由 + 8 静态产物 + JSON-LD + `og:image`，扩充 `tests/e2e/comparator.spec.ts` 至 6 条用例，并编写 `LAUNCH_CHECKLIST.md`。
- `2026-11-12` `[AI]`：完成生产加固。使用 Playwright 离线光栅化生成 1200x630 `og-image.png` 与 1280x640 `github-social-preview.png` 并更新 `BaseLayout.astro`；在 `.gitignore` 补充 `.env*`、`.dev.vars*`、`*.pem` 密钥拦截；部署双 IndexNow key 文件；通过 `esbuild` 打包 `bin/contractor-fx.mjs` 并编写 11 项 Vitest CLI 专项测试；升级 `README.md` 与 `LAUNCH_KIT.md`；`npm run verify:all` 验收全绿。
- `2026-11-12` `[AI]`：上线后最佳实践巡检收口：`wrangler.jsonc` 关闭 `workers_dev` 与 `preview_urls` 并重部署（Version `5b36b204-e26c-4964-ab27-f34992e4d8cb`，真网验证 `contractor-fx-comparator.liqi199315.workers.dev` 已返回 HTTP `404`）；`public/_headers` 补齐完整 `Content-Security-Policy` 并清理无效域名行；通过 GA4 Admin API 注册 `format`、`billing`、`payout` 三个自定义维度与 `row_count` 自定义指标；通过 `gh repo edit` 补齐 GitHub 仓库主页、简介与 10 个 Topics，并同步 `PLAN_90DAY.md` 状态。

## 2026-12-08 首页增长改动（已上线）

- 近 28 天首页 GSC 79 次曝光、1 次点击；自然搜索首页 2 次会话均未互动，样本太小，无法据此判断故障。全站导出 2 次，自然搜索导出 0 次。
- 本次仅新增报价差异核对表和相关工具内链，冻结期内全部页面 title 保持一致；不改变本地计算或排序。
- 发布：站长授权后在 `main` 快进合并并推送（`c397697`），本地 `npm run verify:all` 通过（50 单测、9 浏览器测试、20 路由 SEO），随后带 `PUBLIC_SITE_URL` 与 `PUBLIC_GA4_MEASUREMENT_ID=G-BMWC0P9PW2` 执行 `cf:deploy`（Worker 版本 `89de713e-a570-41fe-9475-fc195b59bb91`，仅上传 `index.html` 与 `release.json`）。
- 线上核验：`npm run release:check` 报 match（20 路由、GA4 与提交 `c397697` 均一致）；线上首页含新章节，title 未变；桌面 1280 与手机 375 真实浏览器截图无横向溢出，三个内链指向正确页面。
- IndexNow：2026-12-08 经站长授权已提交全部 20 条路由（接口返回 HTTP 200，URL 清单与回执留在本地证据目录）；收录效果尚未核对，后续在 GSC/Bing 查看。
