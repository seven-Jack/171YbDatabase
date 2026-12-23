import { getLevelRecord, getTransitionRecord } from '../data/catalog.js';
import { getRecordAdoption } from './record-adoption.js';
import { buildSelectionContext } from './selection-context.js';
import {
  buildSourceView,
  createDipoleFieldViews,
  escapeHTML,
  renderFieldSourceHTML,
} from './source-panel.js';

const parityLabel = value => ({ even: '偶宇称', odd: '奇宇称' }[value] || '宇称待补充');
const levelPosition = { lower: '初态', upper: '末态' };

function levelView(id, position) {
  const level = id ? getLevelRecord(id) : null;
  const attributes = level?.attributes || {};
  return {
    id,
    position,
    term: attributes.term || '能级记录缺失',
    config: attributes.config || '',
    J: Number.isFinite(attributes.J) ? String(attributes.J) : '待补充',
    parity: parityLabel(attributes.parity),
    role: attributes.role || '',
    missing: !level,
  };
}

function renderLevel(level) {
  return `<article class="atlas-level" data-level-position="${level.position}"${level.missing ? ' data-missing="true"' : ''}>
    <span class="atlas-level-caption">${levelPosition[level.position]} · ${escapeHTML(level.role || '原子态')}</span>
    <strong>${escapeHTML(level.term)}</strong>
    <span class="atlas-level-config">${escapeHTML(level.config || '组态待补充')} · J = ${escapeHTML(level.J)} · ${escapeHTML(level.parity)}</span>
    ${level.missing ? '<span class="atlas-level-missing">能级记录缺失</span>' : ''}
  </article>`;
}

function primaryFieldKeys(transitionId) {
  const dipoleKeys = createDipoleFieldViews(transitionId).map(field => field.key);
  return [...new Set([...dipoleKeys, 'd_J_from_F32', 'wavelength_vac_nm', 'lifetime_ns'])];
}

export function renderAtlasSelectionHTML(state = {}) {
  const view = buildSourceView(state);
  if (!view.transition) {
    return { html: '<p class="atlas-selection-empty">选择一条跃迁，查看其现有数据、能级性质与出处。</p>', announcement: '' };
  }
  const transition = view.transition;
  const record = getTransitionRecord(transition.id);
  const selection = buildSelectionContext(state);
  const adoptedFp = state.selectedChannel?.Fp ?? state.F_upper;
  const adoption = getRecordAdoption(transition.id, adoptedFp);
  const lowerLevel = levelView(record?.lowerLevelId, 'lower');
  const upperLevel = levelView(record?.upperLevelId, 'upper');
  const fieldKeys = primaryFieldKeys(transition.id);
  const primaryFields = view.fields.filter(field => fieldKeys.includes(field.key));
  const extraFields = view.fields.filter(field => !fieldKeys.includes(field.key));
  const headline = `${transition.id} · ${transition.lower} → ${transition.upper}`;
  const wavelength = view.fields.find(field => field.key === 'wavelength_vac_nm')?.valueText || '波长缺失';
  const announcement = `${headline}；${adoption.label}；${selection.mode || ''}；${view.statusText}`;
  const missingRecord = record
    ? ''
    : '<p class="atlas-selection-note">当前目录没有该跃迁的字段记录，缺失状态保持原样。</p>';
  const extra = extraFields.length
    ? `<details class="source-extra atlas-source-extra"><summary>其余物理量与出处（${extraFields.length} 项）</summary><div class="source-grid atlas-source-grid">${extraFields.map(renderFieldSourceHTML).join('')}</div></details>`
    : '';
  return {
    html: `<header class="atlas-selection-head">
      <div class="atlas-selection-object">
        <span class="record-status" data-adoption="${escapeHTML(adoption.status)}">${escapeHTML(adoption.label)}</span>
        <strong>${escapeHTML(headline)}</strong>
        <span>${escapeHTML(wavelength)} · ${escapeHTML(transition.classification || '分类待补充')} · ${escapeHTML(transition.multipole || '多极性待补充')}</span>
      </div>
      <p class="atlas-selection-scope">${escapeHTML(adoption.scope)}${adoption.batchId ? ` · ${escapeHTML(adoption.batchId)}` : ''}</p>
      <dl class="atlas-selection-facts">
        <div><dt>计算状态</dt><dd data-status="${escapeHTML(view.status)}">${escapeHTML(view.statusText)}</dd></div>
        <div><dt>当前通道</dt><dd>${escapeHTML(view.channel)}</dd></div>
        <div><dt>矩阵元约定</dt><dd>${escapeHTML(view.convention)}</dd></div>
        <div><dt>|d<sub>eff</sub>|</dt><dd>${escapeHTML(view.dEff)}</dd></div>
      </dl>
    </header>
    <div class="atlas-level-grid" aria-label="当前跃迁两端能级">${renderLevel(lowerLevel)}<span class="atlas-level-arrow" aria-hidden="true">→</span>${renderLevel(upperLevel)}</div>
    ${missingRecord}
    <div class="source-grid atlas-source-grid">${primaryFields.map(renderFieldSourceHTML).join('')}</div>
    ${extra}
    <p class="atlas-selection-link"><a href="#selectedSource">查看完整数值与来源 <span aria-hidden="true">↗</span></a></p>`,
    announcement,
  };
}

const activePanels = new WeakMap();

export function initAtlasSelection({ calculator, host = globalThis.document?.getElementById('atlasSelectionDetails'), live = globalThis.document?.getElementById('atlasSelectionLive'), context = globalThis.document?.getElementById('atlasMfContext') } = {}) {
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
