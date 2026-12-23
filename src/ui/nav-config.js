// Single source of truth for the documentation-style information architecture.
// Internal page ids keep their historical names so existing record fragments,
// saved links and the calculator state continue to resolve unchanged.

export const DOCS_PAGES = Object.freeze([
  Object.freeze({id:'levels', title:'原子图谱', href:'#pageLevels'}),
  Object.freeze({id:'properties', title:'原子数据库', href:'#pageProperties'}),
  Object.freeze({id:'tools', title:'计算工具', href:'#pageTools'}),
  Object.freeze({id:'wiki', title:'原子物理 Wiki', href:'#pageWiki'}),
  Object.freeze({id:'reference', title:'方法与文献', href:'#pageReference'}),
  Object.freeze({id:'about', title:'关于项目', href:'#pageAbout'}),
]);

// Exactly two navigation levels are rendered by the sidebar. Third-level
// structure stays inside the page as article-local tables of contents.
export const NAV_GROUPS = Object.freeze([
  Object.freeze({
    id:'levels', title:'原子图谱', href:'#pageLevels',
    items:Object.freeze([
      Object.freeze({label:'能级与跃迁', href:'#secLevel'}),
      Object.freeze({label:'超精细与 mF 分量', href:'#ryd65HyperfineData'}),
      Object.freeze({label:'零场 nS 里德堡光谱', href:'#rydbergSeriesTable'}),
      Object.freeze({label:'偏振与 mF 通道', href:'#secCalc', page:'tools'}),
      Object.freeze({label:'Rabi 计算', href:'#secRabi', page:'tools'}),
    ]),
  }),
  Object.freeze({
    id:'properties', title:'原子数据库', href:'#pageProperties',
    items:Object.freeze([
      Object.freeze({label:'基础数据', href:'#pageDatabaseBasics'}),
      Object.freeze({label:'跃迁数据', href:'#databaseTransitions'}),
      Object.freeze({label:'原子物性', href:'#pageLifetime'}),
      Object.freeze({label:'里德堡物理', href:'#pageRydbergPhysics'}),
      Object.freeze({label:'检索比较', href:'#secData'}),
    ]),
  }),
  Object.freeze({
    id:'tools', title:'计算工具', href:'#pageTools',
    items:Object.freeze([
      Object.freeze({label:'当前计算对象', href:'#toolsContext'}),
      Object.freeze({label:'偏振与 mF 通道', href:'#secCalc'}),
      Object.freeze({label:'Rabi 计算', href:'#secRabi'}),
    ]),
  }),
  Object.freeze({
    id:'wiki', title:'原子物理 Wiki', href:'#pageWiki',
    items:Object.freeze([
      Object.freeze({label:'专题索引', href:'#wikiTopics'}),
      Object.freeze({label:'原子寿命与分支比', href:'#wikiLifetime'}),
      Object.freeze({label:'旋磁比与 Zeeman 劈裂', href:'#wikiGyromagnetic'}),
    ]),
  }),
  Object.freeze({
    id:'reference', title:'方法与文献', href:'#pageReference',
    items:Object.freeze([
      Object.freeze({label:'方法与约定', href:'#secReference'}),
      Object.freeze({label:'适用范围与不确定度', href:'#pageScope'}),
      Object.freeze({label:'来源与参考文献', href:'#secBibliography'}),
    ]),
  }),
  Object.freeze({
    id:'about', title:'关于项目', href:'#pageAbout', separated:true,
    items:Object.freeze([
      Object.freeze({label:'项目简介', href:'#aboutIntro'}),
      Object.freeze({label:'使用指南', href:'#aboutGuide'}),
      Object.freeze({label:'数据覆盖', href:'#aboutCoverage'}),
      Object.freeze({label:'版本与更新', href:'#updateDiary'}),
    ]),
  }),
]);

export const PAGE_IDS = Object.freeze(DOCS_PAGES.map(page => page.id));
