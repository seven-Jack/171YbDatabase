// The calculators are singletons owned by main.js. This panel makes the
// preserved state visible on the tools page and provides explicit return paths.

import { buildSelectionContext } from './selection-context.js';
import { escapeHTML as esc } from './source-panel.js';

const statusLabels = Object.freeze({
  ready:'可计算', unsupported:'当前模型不适用', 'missing-data':'数据缺失',
  forbidden:'选择定则禁止', 'no-channel':'无可用通道',
});

export function initToolsContext({calculator, host = globalThis.document?.getElementById('toolsContext')} = {}) {
  if (!host || typeof calculator?.onChange !== 'function') return Object.freeze({destroy(){}});
  let lastText = '';

  function render(state) {
    const model = buildSelectionContext(state);
    host.dataset.status = model.transition ? model.status : 'empty';
    if (!model.transition) {
      host.innerHTML = `<div class="tools-context-card" data-tools-context="empty">
        <p class="tools-context-eyebrow">跨页计算状态</p>
        <h2>尚未选择跃迁</h2>
        <p>计算器在原子图谱、偏振通道与 Rabi 工具之间是同一个实例；选中的跃迁、mF 通道和光场参数会原样保留。</p>
        <ol class="tools-context-steps">
          <li><a href="#secLevel">在原子图谱选择一条跃迁</a></li>
          <li><a href="#secCalc">检查偏振与 mF 通道</a></li>
          <li><a href="#secRabi">读取或求解 Rabi 频率</a></li>
        </ol>
      </div>`;
      return;
    }
    const status = statusLabels[model.status] || model.status;
    const text = `${model.transitionText} · ${model.mode} · ${model.channelText}`;
    host.innerHTML = `<div class="tools-context-card" data-tools-context="active">
      <div class="tools-context-heading">
        <div>
          <p class="tools-context-eyebrow">当前计算对象 · 已跨页保留</p>
          <h2>${esc(model.transitionText)}</h2>
        </div>
        <span class="tools-context-status" data-status="${esc(model.status)}">${esc(status)}</span>
      </div>
      <p class="tools-context-channel">${esc(model.channelText)}</p>
      <dl class="docs-facts tools-context-facts">
        <div><dt>采用状态</dt><dd>${esc(model.adoption.label)}${model.adoption.scope ? ` · ${esc(model.adoption.scope)}` : ''}</dd></div>
        <div><dt>通道模式</dt><dd>${esc(model.mode)}</dd></div>
        <div><dt>波长</dt><dd>${esc(model.wavelength || '未记录')}</dd></div>
        ${model.hiddenByFilter ? '<div><dt>显示筛选</dt><dd>当前图表的 F 筛选隐藏了正在使用的通道；计算本身未改变。</dd></div>' : ''}
      </dl>
      <div class="tools-context-actions">
        <a href="#secLevel">← 返回原子图谱</a>
        <a href="#secCalc">调整偏振与 mF 通道</a>
        <a href="#secRabi">查看 Rabi 结果</a>
      </div>
    </div>`;
    // A polite announcement is useful when the panel is off-screen during a change.
    if (text !== lastText) {
      lastText = text;
      host.setAttribute('aria-label', `当前计算对象：${text}`);
    }
  }

  const unsubscribe = calculator.onChange(render);
  render(calculator.getState?.() ?? {});
  return Object.freeze({destroy(){ unsubscribe?.(); }});
}
