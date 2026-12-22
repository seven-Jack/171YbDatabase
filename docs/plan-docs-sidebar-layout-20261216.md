# 新版网页修改方案：文档式侧边栏布局（2026-12-16 草案）

> **状态（2026-12-21）：已实施，部分设计被后续方案替代。** 当前导航收敛为“图谱与计算 / 物性数据 / 数据检索 / 方法与来源”四组；极化率和相互作用已有带证据边界的公开参考记录；最终展示层改为 Apple HIG 风格。本文保留为历史决策和实施过程记录，当前行为以 `README.md` 与 `docs/architecture.md` 为准。

参考：DIRAC release-26 文档站（Sphinx + 定制 Read the Docs 主题）。
借鉴其结构：左侧固定深色侧边栏 + 顶部面包屑 + 白底正文 + 页底「上一页 / 下一页」+ 版权与更新时间页脚。
配色按用户确认采用参考站的浅色方案（见第 6 节）。

## 1. 分支与发布

- 新分支：`codex/docs-sidebar-layout`，从 `origin/main`（`1e1653a`）切出。
- 本地 `main` 目前有 6 个未提交改动（README、index.html、onboarding/research-desk 样式、两份 e2e 测试）。
  新分支默认**不带**这些改动；如需带入，请先确认是先提交到 main 还是一并带进新分支。
- `pages.yml` 只在 `main` 推送时发布，新分支不会影响线上站点。分支上通过 `npm run preview` 本地预览，
  合并前走 PR + `check.yml`。

## 2. 整体布局

```
┌──────────────┬────────────────────────────────────────────┐
│ ¹⁷¹Yb 图谱    │ 首页 › 能级                    [新手向导][更新日记] │
│ [搜索框]      ├────────────────────────────────────────────┤
│              │                                            │
│ ▸ 能级  (首页) │   正文（当前页内容）                           │
│ ▸ 寿命        │                                            │
│ ▸ 极化率      │                                            │
│ ▸ 相互作用    │                                            │
│ ▸ 发展        │                                            │
│ ▸ 索引        │   ─────────────────────────────            │
│              │   ← 上一页            下一页 →               │
│ v0.5.0 · 数据版本 │  © 作者 · 最后更新 2026-12-16            │
└──────────────┴────────────────────────────────────────────┘
```

- 侧边栏宽约 280px，`position: sticky`，独立滚动；当前页高亮，并展开其页内小节（二级目录，如首页下的「能级图 / m<sub>F</sub> 通道 / Rabi 计算器」）。
- 侧边栏顶部是站名和搜索框；搜索框复用现有 `#secData` 的检索逻辑（`data-open-search`），回车跳到「索引」页并带入关键词。
- 侧边栏底部放软件版本、数据集版本（`src/version.js`、`data/dataset.json`）。
- 窄屏（<900px）：侧边栏收进左上角汉堡按钮，打开为抽屉，点遮罩或 Esc 关闭。
- 原来顶部的 `#sectionNav` 横向导航和 meta-card 去掉，功能并入侧边栏和首页标题区。
- 「当前计算对象」浮条 `#selectionContext` 保留，改为贴在正文顶部。

## 3. 侧边栏各页内容

| 侧边栏 | 内容 | 来源（现有） | 数据现状 |
|---|---|---|---|
| **能级**（首页） | ① 能级图与跃迁主图 ② 不同 m<sub>F</sub> 的偏振分量图 / CG 表 ③ Rabi-功率计算器（曲线 + 热图） | `#secLevel`、`#secCalc`、`#secRabi`，原样上下排列 | 已有 |
| **寿命** | 低能态寿命与衰变分支表；点击能级可跳回首页能级图对应能级 | `data/decay.json`（8 条记录）+ `decay-details.js` 的悬浮内容改为整页表格 | 低能态已有；里德堡态寿命在 `estimates.json` 中被标为隔离（`excludeFromValidated`），页面只显示「未验证，不提供」 |
| **极化率** | 各能级标量/张量极化率、魔幻波长表 | 无 | **仓库内没有极化率数据**，只有文献全文里提到。首版做成带说明的占位页，列出待录入的文献来源 |
| **相互作用** | C<sub>6</sub>、阻塞半径等 | `estimates.json` 的 `c6Reference` | 现有 C<sub>6</sub> 映射被标记为无效（n57 实为 Rb）。首版只展示这条隔离说明和正确的文献态描述，不给计算值 |
| **发展** | 更新日记（完整列表）、CHANGELOG、方法与约定 | `#siteUpdates`、`CHANGELOG.md`、`#secReference` | 已有 |
| **索引** | 跃迁数据检索表、参考文献 | `#secData`、`#secBibliography` | 已有 |

页脚保留现有 `#pageFooter` 的来源 / 版本内容，压缩为一行版权 + 最后更新时间，详细版本面板移到「发展」页。

## 4. 实现方式

**推荐：单个 `index.html` + hash 路由。**

- 每个侧边栏项对应一个 `<section data-page="levels|lifetime|polarizability|interaction|development|index">`；
  `#/lifetime` 这类 hash 决定显示哪一页，其余页加 `hidden`。
- 首页沿用现有元素 id（`secLevel`、`secCalc`、`secRabi`、`rabiResult` 等），`main.js` 的初始化和现有 e2e 选择器基本不用改。
- 现有页内锚点（`#secRabi`、`#secData`）做兼容映射：旧链接自动切到对应页并滚到位置，保证已分享链接不失效。
- 新增文件：`src/ui/sidebar-nav.js`（路由、高亮、抽屉、上一页/下一页）、`src/ui/lifetime-page.js`、
  `src/styles/sidebar-layout.css`；极化率、相互作用页先是静态 HTML。

**未选的方案：多 HTML 页面（像 Sphinx 那样每页一个文件）。**
更接近参考站，但 `main.js` 是一次性初始化整个工作台，拆页面要拆状态（选中的跃迁、Rabi 参数要跨页保持），
改动面和回归风险都大得多。等极化率、相互作用有了真实数据和计算后再考虑。

## 5. 分阶段

1. **骨架**：侧边栏 + 面包屑 + 路由 + 响应式抽屉；首页三块原样迁入；发展、索引页搬现有内容。
2. **寿命页**：`decay.json` 整页表格、与能级图双向跳转。
3. **极化率 / 相互作用占位页**：写清数据状态和待录入来源。
4. **测试**：更新 `tests/e2e` 中依赖 `#sectionNav` 和页面滚动位置的用例；新增侧边栏路由、窄屏抽屉、旧锚点兼容的用例；`npm run check` 与 `npm run test:e2e` 通过后开 PR。

## 6. 已确认的决定（2026-12-16）

1. 本地 main 上的未提交改动带进新分支。新分支基于更新后的 `origin/main`（含 PR #28–#30），这些改动单独成一个提交。
2. 极化率、相互作用首版为说明页，不给数值。
3. 配色与参考站 DIRAC（sphinx_rtd_theme）一致，数值取自其 theme.css：页面底色 #edf0f2，正文 #fcfcfc（宽屏右侧留 5% 灰），正文字色 #404040，链接 #2980b9；侧边栏 #343131、菜单字色 #d9d9d9、悬停 #4e4a4a，当前页 #fcfcfc / #e3e3e3、当前小节 #c9c9c9；搜索头 #2980b9，搜索框白底圆角、边框 #2472a4；分隔线 #e1e4e5；按钮 #f3f6f6 / 主按钮 #2980b9；提示框 #e7f2fa，标题条 #6ab0de。

## 7. 实现说明

- 浅色主题：`scripts/generate-light-theme.py` 读取所有样式表，把含颜色的声明映射为浅色（OKLab 明度翻转），再把灰色归到 RTD 的中性色、蓝色归到 RTD 的蓝色系，生成 `src/styles/docs-theme.css`，最后加载。π/σ、强弱分类等物理语义色保留原色相。页框、侧边栏、按钮等直接写 RTD 原值，在 `src/styles/docs-layout.css`。
- 原始能级图（`original-diagram.css`、`energy-diagram.js`）和 `quantum.css` 受文献审计哈希保护（`data/literature/clock-rabi-audit-2026-10-30/protected-hashes.json`），未修改。能级图保持原深色画布。
- 路由：`src/ui/docs-navigation.js` 按 hash 所指元素所在的 `data-page` 决定显示哪一页，旧锚点无需映射表。
