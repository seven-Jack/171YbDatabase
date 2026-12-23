import { getLevelRecord, getSourceRecord, getTransitionRecord } from '../data/catalog.js';
import { getRecordAdoption } from './record-adoption.js';
import { buildSelectionContext } from './selection-context.js';
import { buildSourceView, escapeHTML } from './source-panel.js';
import { diagramSourceNumber, renderDiagramSourceMarks } from './diagram-references.js';
import { formatLifetime } from './format.js';

const parityLabel = value => ({ even: '偶宇称', odd: '奇宇称' }[value] || '宇称待补充');
const levelPosition = { lower: '初态', upper: '末态' };
const UNIT_TEXT = { 'e*a0': 'ea₀', 's^-1': 's⁻¹', 'cm^-1': 'cm⁻¹', dimensionless: '' };
const plainNumber = value => Number.isFinite(value) ? String(Number(value.toPrecision(10))) : '缺失';

function levelView(id, position) {
  const level = id ? getLevelRecord(id) : null;
  const attributes = level?.attributes || {};
  const energy = level?.quantities?.energy_cm;
  return {
    id,
    position,
    term: attributes.term || '能级记录缺失',
    config: attributes.config || '',
    J: Number.isFinite(attributes.J) ? String(attributes.J) : '待补充',
    parity: parityLabel(attributes.parity),
    role: attributes.role || '',
    energyText: energy
      ? `${plainNumber(energy.value)} ${UNIT_TEXT[energy.unit] ?? energy.unit}`
      : '能量缺失',
    energyUncertainty: energy && energy.uncertainty != null ? plainNumber(energy.uncertainty) : null,
    energySourceId: energy?.sourceId || null,
    missing: !level,
  };
}

function renderLevelRow(level) {
  const uncertainty = level.energyUncertainty === null ? '' : ` ± ${level.energyUncertainty}`;
  const source = level.energySourceId ? renderDiagramSourceMarks([level.energySourceId]) : '';
  const body = level.missing
    ? '<span class="atlas-kv-value" data-missing="true">能级记录缺失</span>'
    : `<span class="atlas-kv-value">${escapeHTML(level.config || '组态待补充')} · J = ${escapeHTML(level.J)} · ${escapeHTML(level.parity)}</span>
      <span class="atlas-kv-meta">能量 ${escapeHTML(level.energyText)}${escapeHTML(uncertainty)}${source}</span>`;
  return `<tr data-level-position="${level.position}"${level.missing ? ' data-missing="true"' : ''}>
    <th scope="row"><span class="atlas-kv-caption">${levelPosition[level.position]}</span>${escapeHTML(level.term)}${level.role ? `<span class="atlas-kv-role">${escapeHTML(level.role)}</span>` : ''}</th>
    <td>${body}</td>
  </tr>`;
}

function uncertaintyText(field) {
  if (!field || !field.uncertainty || field.uncertainty === '总不确定度未建立') return '不确定度未建立';
  const [numberText, ...rest] = String(field.uncertainty).trim().split(/\s+/);
  const unit = UNIT_TEXT[rest.join(' ')] ?? rest.join(' ');
  if (field.key === 'lifetime_ns' && Number.isFinite(Number(numberText))) return `± ${formatLifetime(numberText)}`;
  return `± ${numberText}${unit ? ` ${unit}` : ''}`;
}

function fieldSource(field) {
  const url = field.url || field.artifactURL;
  if (url) {
    const label = field.url ? '原文 ↗' : '工件 ↗';
    return `<a class="atlas-kv-source" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  }
  return '<span class="atlas-kv-source" data-no-link>内部记录</span>';
}

function renderFieldRow(field) {
  const missing = field.savedValue === '缺失';
  const numbered = field.sourceId && diagramSourceNumber(field.sourceId);
  const mark = numbered ? renderDiagramSourceMarks([field.sourceId]) : '';
  const fallback = numbered ? '' : fieldSource(field);
  return `<tr data-field="${escapeHTML(field.key)}"${missing ? ' data-missing="true"' : ''}>
    <th scope="row">${escapeHTML(field.label)}</th>
    <td><span class="atlas-kv-value">${escapeHTML(field.valueText)}${mark}</span>
      <span class="atlas-kv-meta"><span class="atlas-kv-unc">${escapeHTML(uncertaintyText(field))}</span>${fallback ? ` ${fallback}` : ''}</span></td>
  </tr>`;
}

function sourceIndexHTML(levels, fields) {
  const ids = [...new Set([
    ...levels.map(level => level.energySourceId),
    ...fields.map(field => field.sourceId),
  ])].filter(id => id && diagramSourceNumber(id))
    .sort((left, right) => diagramSourceNumber(left) - diagramSourceNumber(right));
  if (!ids.length) return '';
  const entries = ids.map(id => {
    const source = getSourceRecord(id);
    const number = diagramSourceNumber(id);
    const title = source?.title || '来源记录缺失';
    const note = [source?.detail, source?.publication].filter(Boolean).join(' · ');
    return `<li><a href="#diagram-source-${escapeHTML(id)}"${note ? ` title="${escapeHTML(note)}"` : ''}>[${number}]</a><span>${escapeHTML(title)}</span></li>`;
  }).join('');
  return `<div class="atlas-source-index-head"><span class="atlas-source-index-title">来源索引</span><a class="atlas-source-index-more" href="#secBibliography">完整书目 ↗</a></div>
    <ul class="atlas-source-index-list">${entries}</ul>`;
}

export function renderAtlasSelectionHTML(state = {}) {
  const view = buildSourceView(state);
  if (!view.transition) {
    return { html: '<p class="atlas-selection-empty">选择一条跃迁，查看其现有数据、能级性质与出处。</p>', announcement: '', sources: '' };
  }
  const transition = view.transition;
  const record = getTransitionRecord(transition.id);
  const selection = buildSelectionContext(state);
  const adoptedFp = state.selectedChannel?.Fp ?? state.F_upper;
  const adoption = getRecordAdoption(transition.id, adoptedFp);
  const lowerLevel = levelView(record?.lowerLevelId, 'lower');
  const upperLevel = levelView(record?.upperLevelId, 'upper');
  const headline = `${transition.id} · ${transition.lower} → ${transition.upper}`;
  const channelText = view.channel.replace(/ · 默认选.*$/, '');
  const announcement = `${headline}；${adoption.label}；${selection.mode || ''}；${view.statusText}`;
  const missingRecord = record
    ? ''
    : '<p class="atlas-selection-note">当前目录没有该跃迁的字段记录，缺失状态保持原样。</p>';
  return {
    sources: sourceIndexHTML([lowerLevel, upperLevel], view.fields),
    html: `<header class="atlas-selection-head">
      <div class="atlas-selection-object">
        <span class="record-status" data-adoption="${escapeHTML(adoption.status)}">${escapeHTML(adoption.label)}</span>
        <strong>${escapeHTML(headline)}</strong>
        <span>${escapeHTML(transition.classification || '分类待补充')} · ${escapeHTML(transition.multipole || '多极性待补充')}</span>
      </div>
      <p class="atlas-selection-scope">${escapeHTML(adoption.scope)}${adoption.batchId ? ` · ${escapeHTML(adoption.batchId)}` : ''}</p>
    </header>
    <dl class="atlas-selection-facts">
      <div><dt>计算状态</dt><dd data-status="${escapeHTML(view.status)}">${escapeHTML(view.statusText)}</dd></div>
      <div><dt>当前通道</dt><dd>${escapeHTML(channelText)}</dd></div>
      <div><dt>矩阵元约定</dt><dd>${escapeHTML(view.convention)}</dd></div>
      <div><dt>|d<sub>eff</sub>|</dt><dd>${escapeHTML(view.dEff)}</dd></div>
    </dl>
    <table class="atlas-kv-table atlas-level-table" aria-label="跃迁两端能级">
      <tbody>${renderLevelRow(lowerLevel)}${renderLevelRow(upperLevel)}</tbody>
    </table>
    ${missingRecord}
    <table class="atlas-kv-table atlas-field-table" aria-label="跃迁数值、不确定度与来源">
      <tbody>${view.fields.map(renderFieldRow).join('')}</tbody>
    </table>
    <p class="atlas-selection-link"><a href="#selectedSource">查看完整数值与来源 <span aria-hidden="true">↗</span></a></p>`,
    announcement,
  };
}

const activePanels = new WeakMap();

export function initAtlasSelection({ calculator, host = globalThis.document?.getElementById('atlasSelectionDetails'), live = globalThis.document?.getElementById('atlasSelectionLive'), context = globalThis.document?.getElementById('atlasMfContext'), sources = globalThis.document?.getElementById('atlasSourceIndex') } = {}) {
  if (!host || !calculator?.onChange) return Object.freeze({ destroy() {} });
  if (activePanels.has(host)) return activePanels.get(host);
  let lastKey = Symbol('uninitialized');
  let lastAnnouncement = '';
  const render = state => {
    const view = buildSourceView(state);
    const transitionId = view.transition?.id || '';
    const channel = state.selectedChannel
      ? [state.selectedChannel.F, state.selectedChannel.m, state.selectedChannel.Fp, state.selectedChannel.mp, state.selectedChannel.q].join('|')
      : '';
    const key = [transitionId, channel, state.pol, state.F_lower, state.F_upper, state.dEff, view.status].join('|');
    if (key === lastKey) return;
    lastKey = key;
    const result = renderAtlasSelectionHTML(state);
    host.innerHTML = result.html;
    if (sources) {
      sources.innerHTML = result.sources;
      sources.hidden = !result.sources;
    }
    if (live && result.announcement !== lastAnnouncement) {
      live.textContent = result.announcement;
      lastAnnouncement = result.announcement;
    }
    if (context) {
      const selection = buildSelectionContext(state);
      context.textContent = view.transition
        ? `${selection.transitionText} · ${selection.channelText}`
        : '选择一条跃迁，查看其允许的超精细通道。';
    }
  };
  const unsubscribe = calculator.onChange(render);
  // The calculator publishes its initial state during construction; render once
  // defensively for stores created before this panel subscribes.
  render(calculator.getState());
  const api = Object.freeze({
    destroy() {
      unsubscribe?.();
      activePanels.delete(host);
    },
  });
  activePanels.set(host, api);
  return api;
}
