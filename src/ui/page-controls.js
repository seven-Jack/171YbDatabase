import {publicUpdates} from '../data/public-updates.js';

function writeUpdateSummary(element, update) {
  const date = document.createElement('time');
  date.dateTime = update.publishedAt;
  date.textContent = update.publishedAt.slice(0, 10);
  element.replaceChildren(date, ` · ${update.area} · ${update.summary}`);
}

function initSiteUpdates() {
  const updates = document.getElementById('siteUpdates');
  if (!updates) return;
  const summary = updates.querySelector('summary');
  const latest = summary.querySelector('.site-updates-latest');
  writeUpdateSummary(latest, publicUpdates[0]);
  latest.prepend('更新日记 · ');
  summary.setAttribute('aria-label', latest.textContent);
  const recent = document.getElementById('recentUpdateList');
  const older = document.getElementById('olderUpdateList');

  publicUpdates.forEach((update, index) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = new URL(update.reference, 'https://github.com/seven-Jack/171YbDatabase/');
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    writeUpdateSummary(link, update);
    item.append(link);
    if (update.detail) {
      const detail = document.createElement('p');
      detail.textContent = update.detail;
      item.append(detail);
    }
    (index < 10 ? recent : older).append(item);
  });

  document.querySelectorAll('[data-public-update]').forEach(element => {
    const update = publicUpdates.find(record => record.id === element.dataset.publicUpdate);
    if (update) writeUpdateSummary(element, update);
  });
  const openLink = document.querySelector('[data-open-site-updates]');
  openLink?.addEventListener('click', () => {
    updates.open = true;
    summary.focus({preventScroll: true});
  });
  document.addEventListener('click', event => {
    if (updates.open && !updates.contains(event.target) && !openLink?.contains(event.target)) updates.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !updates.open) return;
    const focusWasInside = updates.contains(document.activeElement);
    updates.open = false;
    if (focusWasInside) summary.focus({preventScroll: true});
  });
  updates.hidden = false;
}

export function initPageControls(HYPERFINE_DATA) {
  initSiteUpdates();
  document.querySelectorAll("[data-hfs-a]").forEach(el=>{el.textContent=String(HYPERFINE_DATA[el.dataset.hfsA].A);});
  // Background changes are independent of the selected line palette and physics.
  const opticalStage = document.querySelector('.diagram-wrap[data-canvas-theme]');
  document.querySelectorAll('[data-canvas-tone]').forEach(button => {
    button.addEventListener('click', () => {
      if (!opticalStage || !['silver', 'deep'].includes(button.dataset.canvasTone)) return;
      opticalStage.dataset.canvasTheme = button.dataset.canvasTone;
      document.querySelectorAll('[data-canvas-tone]').forEach(option => {
        option.setAttribute('aria-pressed', String(option === button));
      });
      opticalStage.dispatchEvent(new CustomEvent('canvas-theme-change'));
    });
  });
// ===== Calc-note toggle (计算口径折叠) =====
(function() {
  const panel = document.getElementById('calcNotePanel');
  const header = panel && panel.querySelector('.calc-note-header');
  if (!header) return;
  function togglePanel() {
    const open = panel.classList.toggle('open');
    header.setAttribute('aria-expanded', String(open));
    const icon = header.querySelector('.calc-note-icon');
    if (icon) icon.textContent = open ? '▼' : '▶';
  }
  header.addEventListener('click', togglePanel);
  header.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      togglePanel();
    }
  });
})();



(function() {
  const dialog = document.getElementById('rabiFormulaDialog');
  const trigger = document.getElementById('rabiFormulaOpen');
  let savedOverflow = '';
  trigger.addEventListener('click', function() {
    savedOverflow = document.body.style.overflow;
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  });
  document.getElementById('rabiFormulaClose').addEventListener('click', function() { dialog.close(); });
  dialog.addEventListener('click', function(event) {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', function() {
    document.body.style.overflow = savedOverflow;
    trigger.focus({ preventScroll: true });
  });
})();
(function() {
  const hfs = HYPERFINE_DATA['65³S₁'];
  document.getElementById('ryd65HyperfineRows').innerHTML = hfs.levels.map(l => `<tr><td>³S₁${l.F === .5 ? '关联' : ''}，F=${l.F === .5 ? '1/2' : '3/2'}</td><td>${l.nu.toFixed(10)}</td><td>${l.energyGHz.toFixed(9)}</td><td>${l.shift > 0 ? '+' : '−'}${Math.abs(l.shift).toFixed(6)}</td></tr>`).join('');
  document.getElementById('ryd65HyperfineSummary').innerHTML = `两支间隔 ΔE/h = +${hfs.splitting.toFixed(6)} MHz；A<sub>hfs</sub><sup>eff</sup> = +${hfs.A.toFixed(6)} MHz；所选两支重心 ē = ${hfs.centroidGHz.toFixed(9)} GHz。`;
})();

}
