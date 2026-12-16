import { CATALOG, ESTIMATE_CONFIG } from '../data/catalog.js';
import { DECAY, getDecayRecord } from '../data/decay.js';
import { publicUpdates } from '../data/public-updates.js';
import { decayEvidenceLabel, formatDecayBranch, renderDecayDetails, renderDecaySourceMarks } from './decay-details.js';
import { escapeHTML as esc } from './source-panel.js';

const levelById = new Map(CATALOG.levels.records.map(level => [level.id, level]));

function lifetimeText(level) {
  const value = level?.attributes.lifetime;
  if (!value) return '—';
  return value === 'stable' ? '稳定' : value;
}

/** Display-only table of the adopted decay records; no values are recomputed here. */
export function renderLifetimePage(host = document) {
  const rows = host.getElementById('lifetimeRows');
  const details = host.getElementById('lifetimeDetails');
  if (!rows) return;
  rows.innerHTML = CATALOG.levels.coreLevelIds.map(id => {
    const level = levelById.get(id), record = getDecayRecord(id);
    const branches = record?.branches.length
      ? record.branches.map(branch => `<span class="docs-branch">→ ${esc(branch.label)} <strong>${esc(formatDecayBranch(branch))}</strong></span>`).join('')
      : `<span class="docs-muted">${esc(record?.summary ?? '待核查')}</span>`;
    return `<tr data-level-id="${esc(id)}">
      <th scope="row"><a href="#lifetime-${esc(id)}">${esc(level.attributes.term)}</a></th>
      <td>${esc(level.attributes.config)}</td>
      <td class="mono">${esc(lifetimeText(level))}</td>
      <td>${branches}</td>
      <td><span class="docs-badge" data-status="${esc(record?.status ?? 'pending')}">${esc(decayEvidenceLabel(record?.evidenceKind, record?.status))}</span>${renderDecaySourceMarks(record?.sourceIds)}</td>
    </tr>`;
  }).join('');
  details.innerHTML = CATALOG.levels.coreLevelIds.filter(getDecayRecord).map(id => {
    const level = levelById.get(id);
    return `<article class="docs-detail" id="lifetime-${esc(id)}" tabindex="-1">
      <h2>${esc(level.attributes.config)} ${esc(level.attributes.term)}</h2>
      ${renderDecayDetails(id)}
    </article>`;
  }).join('');
  host.getElementById('lifetimeRydbergNote').textContent =
    `里德堡态寿命：${ESTIMATE_CONFIG.lifetimeReference.note}。本站暂不给出逐态寿命。衰变数据版本 ${DECAY.decayVersion}。`;
}

export function renderInteractionPage(host = document) {
  const facts = host.getElementById('interactionFacts');
  if (!facts) return;
  const c6 = ESTIMATE_CONFIG.c6Reference;
  const entries = [
    ['历史 C₆ 锚点', `n = ${c6.n}，${c6.value_GHz_um6} GHz·µm⁶。已隔离，不作为预测值。`],
    ['隔离原因', `所引 Peper Fig. 6 的 n = 57 曲线属于对比用的 Rb，不是 ¹⁷¹Yb 态（原记录：${c6.anchorMapping}）。`],
    ['文献中的实际态', `¹⁷¹Yb 三重态关联 S 态，ν = 54.28，F = 1/2，m_F = −1/2，B = 4.88(6) G，θ = π/2（原记录：${c6.trueLiteratureState}）。`],
    ['出处', `${c6.sourceId} · ${c6.sourceLocator}`],
    ['模型范围', `仅为历史单通道示意；无逐态 MQDT 预测，无经验证的阻塞半径（原记录：${ESTIMATE_CONFIG.scope}）。`],
  ];
  facts.innerHTML = entries.map(([term, value]) => `<div><dt>${esc(term)}</dt><dd>${esc(value)}</dd></div>`).join('');
}

function writeUpdate(update) {
  const href = new URL(update.reference, 'https://github.com/seven-Jack/171YbDatabase/').href;
  return `<li><time datetime="${esc(update.publishedAt)}">${esc(update.publishedAt.slice(0, 10))}</time>
    <a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(update.area)} · ${esc(update.summary)}</a>
    ${update.detail ? `<p>${esc(update.detail)}</p>` : ''}</li>`;
}

export function renderDevelopmentPage(host = document) {
  const list = host.getElementById('developmentUpdateList');
  if (list) list.innerHTML = publicUpdates.map(writeUpdate).join('');
}

export function renderSidebarVersion(host = document, {softwareVersion, datasetVersion} = {}) {
  const target = host.getElementById('docsVersion');
  if (target) target.textContent = `v${softwareVersion} · 数据 ${datasetVersion}`;
}

export function initDocsPages(versions) {
  renderLifetimePage();
  renderInteractionPage();
  renderDevelopmentPage();
  renderSidebarVersion(document, versions);
}
