// Site-wide search. The index is built only from records already rendered by
// the database, wiki, tools and reference modules; nothing is inferred here.

import { CATALOG, CORE_LEVELS, CORE_TRANSITIONS, QUANTUM_DEFECTS, REFERENCES, RYDBERG_SERIES_TRANSITIONS } from '../data/catalog.js';
import { DECAY } from '../data/decay.js';
import { PROPERTIES } from '../data/properties.js';
import { rydbergLevelRows } from '../data/rydberg-series.js';

const GROUP_DEFINITIONS = Object.freeze([
  Object.freeze({id:'database', label:'数据库记录', limit:8}),
  Object.freeze({id:'wiki', label:'Wiki 专题', limit:6}),
  Object.freeze({id:'tools', label:'计算工具', limit:5}),
  Object.freeze({id:'reference', label:'方法与文献', limit:6}),
  Object.freeze({id:'about', label:'关于项目', limit:4}),
]);

const groupMeta = new Map(GROUP_DEFINITIONS.map(group => [group.id, group]));
const levelById = new Map(CATALOG.levels.records.map(level => [level.id, level]));
const fraction = value => value === 0.5 ? '1/2' : value === 1.5 ? '3/2' : String(value);
const number = (value, digits = 6) => Number.isFinite(value) ? String(Number(value.toPrecision(digits))) : '—';
const measurement = quantity => {
  if (!Number.isFinite(quantity?.value)) return null;
  const value = `${quantity.approximate === true ? '≈ ' : ''}${number(quantity.value)}`;
  const uncertainty = Number.isFinite(quantity.uncertainty) ? ` ± ${number(quantity.uncertainty, 3)}` : '';
  return `${value}${uncertainty}${quantity.unit ? ` ${quantity.unit}` : ''}`;
};

function entry(group, page, title, meta, href, {keywords = '', tab = null, rowId = null} = {}) {
  return Object.freeze({group, page, title, meta, href, keywords, tab, rowId});
}

/** Build the searchable projection of all public records. */
export function buildSearchIndex() {
  const entries = [];
  const database = (title, meta, href, options) => entries.push(entry('database', 'properties', title, meta, href, options));

  for (const level of CORE_LEVELS) {
    entries.push(entry('database', 'levels', `${level.term} · ${level.config}`,
      `E = ${number(level.energy_cm, 10)} cm⁻¹ · ${level.role || '核心能级'}`,
      '#secLevel', {keywords:`能级 ${level.term} ${level.config} ${level.parity} J=${level.J} ${level.role || ''}`}));
  }
  for (const transition of CORE_TRANSITIONS) {
    database(`${transition.id} · ${transition.lower} → ${transition.upper}`,
      `${number(transition.wavelength_vac_nm, 10)} nm · ${transition.multipole} · ${transition.classification}`,
      '#secData', {keywords:`跃迁 ${transition.id} ${transition.label} ${transition.use} ${transition.wavelength_vac_nm} nm 核心跃迁`, tab:'core', rowId:transition.id});
  }
  for (const state of rydbergLevelRows) {
    database(`里德堡态 n = ${state.n} · F′ = ${fraction(state.Fp)}`,
      `ν = ${number(state.nu, 10)} · E/hc = ${number(state.energy_cm, 10)} cm⁻¹`,
      '#secData', {keywords:`里德堡态 ${state.n}S ${state.n}s F′ ${fraction(state.Fp)} ${state.nu} ${state.id}`, tab:'states', rowId:state.id});
  }
  for (const transition of RYDBERG_SERIES_TRANSITIONS) {
    database(`${transition.id} · ${transition.upper}`,
      `${number(transition.wavelength_vac_nm, 10)} nm · ${transition.branchLabel || transition.label}`,
      '#secData', {keywords:`里德堡跃迁 ${transition.id} ${transition.label} ${transition.n} ${fraction(transition.Fp)} ${transition.branchLabel || ''}`, tab:'rydberg', rowId:transition.id});
  }
  QUANTUM_DEFECTS.forEach((defect, index) => {
    database(`量子缺陷 · ${defect.series}`,
      `δ₀ = ${defect.delta0} · ${defect.range} · ${defect.reviewStatus}`,
      '#secData', {keywords:`量子缺陷 ${defect.series} ${defect.term} ${defect.source}`, tab:'defects', rowId:`defect-${index}`});
  });
  for (const record of DECAY.records) {
    const level = levelById.get(record.levelId);
    if (!level) continue;
    database(`寿命与衰变 · ${level.attributes.term}`,
      `${level.attributes.config} · ${record.summary}`,
      `#lifetime-${record.levelId}`, {keywords:`寿命 衰变 分支比 ${level.attributes.term} ${level.attributes.config} ${record.summary}`});
  }
  for (const record of PROPERTIES.staticPolarizabilities) {
    database(`静态极化率 · ${record.stateLabel}`,
      `α₀ = ${measurement(record.alpha0) || record.alpha0?.missingReason || '—'} · ${record.reviewStatus}`,
      `#property-${record.id}`, {keywords:`极化率 alpha ${record.stateLabel} ${record.stateId} ${record.evidenceKind}`});
  }
  for (const record of PROPERTIES.magicWavelengths) {
    database(`魔幻波长 · ${record.transitionLabel}`,
      `${measurement(record.wavelength) || '—'} · ${record.state} · ${record.polarizationAngle.label}`,
      `#property-${record.id}`, {keywords:`魔幻 magic 波长 ${record.transitionLabel} ${record.specialType} ${record.state}`});
  }
  for (const anchor of PROPERTIES.interactionAnchors) {
    database('里德堡 C₆ 文献锚点',
      `${anchor.pairState} · C₆/h ${measurement(anchor.c6OverH)}`,
      '#pageInteraction', {keywords:`C6 C₆ 相互作用 范德瓦尔斯 ${anchor.pairState} ${anchor.c6OverH.value} ${anchor.sourceLocator}`});
  }

  const wiki = (title, meta, href, keywords) => entries.push(entry('wiki', 'wiki', title, meta, href, {keywords}));
  wiki('原子寿命与分支比', '物理图像、概率与速率方程、量子力学基础、¹⁷¹Yb 计算与实验。', '#wikiLifetime',
    '寿命 分支比 自发辐射 Einstein A 速率方程 跃迁概率 指数衰减');
  wiki('旋磁比与 Zeeman 劈裂', '电子与核自旋旋磁比、超精细 Zeeman 效应与 ¹⁷¹Yb 数值。', '#wikiGyromagnetic',
    '旋磁比 gyromagnetic ratio Zeeman 塞曼 劈裂 g 因子 磁矩 核自旋');
  wiki('物理图像', '寿命与分支比的物理图像（文章内目录）。', '#wikiDerive', '物理图像 寿命 分支比 图像');
  wiki('概率与速率方程', '自发辐射概率与速率方程（文章内目录）。', '#wikiTheory', '概率 速率方程 自发辐射 Einstein A');
  wiki('量子力学基础', '跃迁概率的量子力学基础（文章内目录）。', '#wikiQuantum', '量子力学 跃迁 矩阵元 费米黄金规则');
  wiki('¹⁷¹Yb 计算与实验', '寿命与分支比的 ¹⁷¹Yb 计算和实验对照（文章内目录）。', '#wikiApplication', '171Yb 实验 计算 寿命 分支比');

  const tool = (title, meta, href, keywords) => entries.push(entry('tools', 'tools', title, meta, href, {keywords}));
  tool('偏振与 mF 通道', '选择 F、mF 与偏振，查看选择定则、CG 矩阵和当前通道。', '#secCalc',
    '偏振 mF 超精细 通道 CG Clebsch Gordan 矩阵 选择定则 π σ');
  tool('Rabi 计算', '由矩阵元、功率与束腰求解 Rabi 频率，并绘制功率曲线与二维参数图。', '#secRabi',
    'Rabi 拉比 频率 功率 束腰 计算 求解 热图 曲线');
  tool('里德堡 nS 选择', '按主量子数 n 或有效主量子数 ν 定位 R017 零场分支；末态 F′ 在 mF 分量模块切换。', '#rydbergSelection',
    '里德堡 nS 选择 n nu 末态 F′ R017 零场');

  const method = (title, meta, href, keywords) => entries.push(entry('reference', 'reference', title, meta, href, {keywords}));
  method('方法与约定', '态名称、选择定则、超精细常数和里德堡建模约定。', '#secReference',
    '方法 约定 选择定则 超精细常数 E1 M1 M2 E2');
  method('适用范围与不确定度', '数据覆盖范围、证据等级和使用边界。', '#pageScope',
    '适用范围 不确定度 证据 边界 数据来源');
  method('来源与参考文献', `${REFERENCES.length} 项参考文献与数据来源。`, '#secBibliography',
    '来源 参考文献 文献 引用 bibliography reference');
  for (const reference of REFERENCES) {
    method(`[${reference.num}] ${reference.title}`,
      `${reference.detail}${reference.doi ? ` · ${reference.doi}` : ''}`,
      `#diagram-source-${reference.id}`,
      `文献 ${reference.num} ${reference.title} ${reference.detail} ${reference.doi}`);
  }

  const about = (title, meta, href, keywords) => entries.push(entry('about', 'about', title, meta, href, {keywords}));
  about('项目简介', '数据库的目标、内容边界与团队信息。', '#aboutIntro', '关于 项目 简介 数据库 边界');
  about('使用指南', '从原子图谱到数据检索、计算工具与 Wiki 的推荐路径。', '#aboutGuide', '使用 指南 导航 入门 路径');
  about('数据覆盖', '能级、跃迁、里德堡、物性、工具与 Wiki 的实际覆盖。', '#aboutCoverage', '数据 覆盖 范围 统计 数量');
  about('版本与更新', '软件、数据、公式版本与公开更新记录。', '#updateDiary', '版本 更新 记录 changelog 软件 数据');

  return Object.freeze(entries);
}

function normalize(value) {
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/\s+/g, ' ').trim();
}

function scoreEntry(item, query, tokens) {
  const title = normalize(item.title);
  const id = normalize(item.href);
  const haystack = normalize(`${item.title} ${item.meta} ${item.keywords} ${item.href}`);
  if (!tokens.every(token => haystack.includes(token))) return 0;
  let score = 10;
  if (title === query) score += 1000;
  else if (title.startsWith(query)) score += 600;
  else if (title.includes(query)) score += 350;
  if (id.endsWith(query)) score += 260;
  for (const token of tokens) {
    if (title.includes(token)) score += 80;
    if (normalize(item.keywords).startsWith(token)) score += 40;
  }
  return score;
}

/** Pure grouped search used by the combobox and by the regression tests. */
export function searchIndex(index, rawQuery) {
  const query = normalize(rawQuery);
  if (!query) return {query:'', total:0, groups:[]};
  const tokens = query.split(' ').filter(Boolean);
  const ranked = index
    .map(item => ({item, score:scoreEntry(item, query, tokens)}))
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'zh-CN'));
  const groups = [];
  let total = 0;
  for (const definition of GROUP_DEFINITIONS) {
    const matches = ranked.filter(match => match.item.group === definition.id);
    if (!matches.length) continue;
    total += matches.length;
    groups.push({id:definition.id, label:definition.label, total:matches.length, items:matches.slice(0, definition.limit).map(match => match.item)});
  }
  return {query:rawQuery, total, groups};
}

const SUGGESTIONS = Object.freeze(['T1', '65S', '魔幻', '寿命', 'Rabi']);

export function initGlobalSearch({documentRef = document, view = window, navigation = null, index = buildSearchIndex()} = {}) {
  const form = documentRef.getElementById('docsSearchForm');
  const input = documentRef.getElementById('docsSearch');
  const panel = documentRef.getElementById('docsSearchResults');
  const status = documentRef.getElementById('docsSearchStatus');
  const clear = documentRef.getElementById('docsSearchClear');
  if (!form || !input || !panel) return Object.freeze({destroy(){}});

  let results = {query:'', total:0, groups:[]};
  let options = [];
  let active = -1;
  let open = false;
  let resultId = 0;

  const isEditable = element => {
    const tag = element?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || element?.isContentEditable;
  };

  function setOpen(next) {
    open = next;
    input.setAttribute('aria-expanded', String(next && options.length > 0));
    if (!next) {
      panel.hidden = true;
      input.removeAttribute('aria-activedescendant');
    } else {
      panel.hidden = false;
    }
  }

  function setActive(index) {
    if (!options.length) {
      active = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    active = (index + options.length) % options.length;
    options.forEach((option, i) => {
      const selected = i === active;
      option.setAttribute('aria-selected', String(selected));
      if (selected) {
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({block:'nearest'});
      }
    });
  }

  function clearPanel() {
    panel.replaceChildren();
    options = [];
    active = -1;
    input.removeAttribute('aria-activedescendant');
  }

  function renderSuggestions(message = '输入跃迁 ID、波长、能级、专题或工具名称。') {
    clearPanel();
    panel.setAttribute('role', 'status');
    panel.removeAttribute('aria-label');
    const wrap = documentRef.createElement('div');
    wrap.className = 'docs-search-empty';
    const text = documentRef.createElement('p');
    text.textContent = message;
    const hint = documentRef.createElement('p');
    hint.className = 'docs-search-suggestions-label';
    hint.textContent = '试试：';
    const buttons = documentRef.createElement('div');
    buttons.className = 'docs-search-suggestions';
    for (const suggestion of SUGGESTIONS) {
      const button = documentRef.createElement('button');
      button.type = 'button';
      button.textContent = suggestion;
      button.addEventListener('click', () => {
        input.value = suggestion;
        input.dispatchEvent(new Event('input', {bubbles:true}));
        input.focus({preventScroll:true});
      });
      buttons.append(button);
    }
    wrap.append(text, hint, buttons);
    panel.append(wrap);
    input.setAttribute('aria-expanded', 'false');
    panel.hidden = false;
    open = true;
  }

  function renderResults() {
    clearPanel();
    if (!results.query) {
      renderSuggestions();
      return;
    }
    if (!results.groups.length) {
      renderSuggestions(`没有找到“${results.query}”。可尝试记录 ID、波长、态名或专题关键词。`);
      return;
    }
    panel.setAttribute('role', 'listbox');
    panel.setAttribute('aria-label', `全站检索结果，共 ${results.total} 条`);
    panel.hidden = false;
    open = true;
    input.setAttribute('aria-expanded', 'true');
    for (const group of results.groups) {
      const groupNode = documentRef.createElement('div');
      groupNode.className = 'docs-search-group';
      groupNode.setAttribute('role', 'group');
      const labelId = `docsSearchGroup${++resultId}`;
      groupNode.setAttribute('aria-labelledby', labelId);
      const label = documentRef.createElement('p');
      label.className = 'docs-search-group-label';
      label.id = labelId;
      label.textContent = group.label;
      const count = documentRef.createElement('span');
      count.textContent = `${group.total}`;
      label.append(count);
      groupNode.append(label);
      for (const item of group.items) {
        const option = documentRef.createElement('a');
        option.className = 'docs-search-result';
        option.id = `docsSearchOption${++resultId}`;
        option.href = item.href;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.dataset.searchGroup = group.id;
        const title = documentRef.createElement('span');
        title.className = 'docs-search-result-title';
        title.textContent = item.title;
        const meta = documentRef.createElement('span');
        meta.className = 'docs-search-result-meta';
        meta.textContent = item.meta;
        option.append(title, meta);
        option.searchItem = item;
        option.addEventListener('mousedown', event => event.preventDefault());
        option.addEventListener('click', event => {
          event.preventDefault();
          navigate(item);
        });
        option.addEventListener('mouseenter', () => setActive(options.indexOf(option)));
        groupNode.append(option);
        options.push(option);
      }
      panel.append(groupNode);
    }
    const footer = documentRef.createElement('p');
    footer.className = 'docs-search-footer';
    footer.textContent = '↑↓ 选择 · ↵ 打开 · Esc 关闭';
    panel.append(footer);
    setActive(0);
    if (status) status.textContent = `${results.total} 条结果`;
  }

  function update() {
    const query = input.value;
    clear.hidden = !query;
    results = searchIndex(index, query);
    renderResults();
  }

  function close() {
    setOpen(false);
    panel.hidden = true;
    options.forEach(option => option.setAttribute('aria-selected', 'false'));
    active = -1;
  }

  function highlight(item) {
    if (!item.rowId || !item.tab) return;
    view.requestAnimationFrame?.(() => view.requestAnimationFrame?.(() => {
      const row = [...documentRef.querySelectorAll(`#tab-${item.tab} tbody tr[data-row-id]`)]
        .find(candidate => candidate.dataset.rowId === item.rowId);
      if (!row) return;
      row.classList.add('docs-search-hit');
      row.scrollIntoView({block:'center', behavior:'instant'});
      view.setTimeout?.(() => row.classList.remove('docs-search-hit'), 2600);
    }));
  }

  function prepareTab(tab) {
    if (!tab) return;
    const reset = documentRef.getElementById('dataSearchReset');
    if (reset && !reset.hidden) reset.click();
    const button = documentRef.getElementById(`data-tab-${tab}`);
    if (button && button.getAttribute('aria-selected') !== 'true') button.click();
  }

  function navigate(item) {
    close();
    navigation?.show?.(item.page);
    if (item.tab) prepareTab(item.tab);
    navigation?.closeDrawer?.();
    if (view.location.hash === item.href) navigation?.route?.({force:true});
    else view.location.hash = item.href;
    highlight(item);
    if (status) status.textContent = `已打开 ${item.title}`;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (active >= 0 && options[active]?.searchItem) navigate(options[active].searchItem);
  });
  input.addEventListener('input', update);
  input.addEventListener('focus', () => {
    if (!open) {
      update();
      if (results.total) setActive(0);
    }
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
      return;
    }
    if (event.key === 'Tab') { close(); return; }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter'].includes(event.key)) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (active >= 0 && options[active]) options[active].click();
      else if (results.total) {
        const first = results.groups[0]?.items[0];
        if (first) navigate(first);
      }
      return;
    }
    event.preventDefault();
    if (!open) {
      update();
      if (!options.length) return;
    }
    if (event.key === 'ArrowDown') setActive(active + 1);
    else if (event.key === 'ArrowUp') setActive(active - 1);
    else if (event.key === 'Home') setActive(0);
    else if (event.key === 'End') setActive(options.length - 1);
  });
  clear.addEventListener('click', () => {
    input.value = '';
    clear.hidden = true;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    input.focus({preventScroll:true});
  });

  const pointerDown = event => {
    if (form.contains(event.target) || panel.contains(event.target)) return;
    close();
  };
  const shortcut = event => {
    if (event.defaultPrevented || event.altKey || isEditable(event.target)) return;
    const commandK = (event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k';
    if (event.key !== '/' && !commandK) return;
    event.preventDefault();
    input.focus({preventScroll:true});
    input.select();
    update();
  };
  documentRef.addEventListener('pointerdown', pointerDown);
  documentRef.addEventListener('keydown', shortcut);

  close();
  return Object.freeze({
    open(){ input.focus({preventScroll:true}); update(); },
    close,
    search(query){ input.value = query; update(); },
    get results(){ return results; },
    destroy(){
      documentRef.removeEventListener('pointerdown', pointerDown);
      documentRef.removeEventListener('keydown', shortcut);
    },
  });
}
