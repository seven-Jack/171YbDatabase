// Presentation-only adapter for the hash-protected published energy diagram.
//
// The renderer in energy-diagram.js is covered by the literature audit and is
// left byte-for-byte intact. This module tightens the published 1000-unit
// canvas into the 820-unit atlas viewBox, moves the three level columns closer
// together, restaggers the wavelength labels, applies spectral ink and
// suppresses the legacy hover card on energy levels. The data, selection state
// and focus/click/touch interactions remain owned by their existing modules.

import { wavelengthAppearance } from './spectral-color.js';

const X_STOPS = [
  [48, 48],    // energy axis: keep it at the left edge of the plot
  [180, 158],  // ¹P series
  [500, 432],  // even-parity series
  [830, 700],  // ³P series
];
const DEFAULT_LABEL_SCALE = 9.2;
const LABEL_STATIONS = { T3: 0.38, T2: 0.5, T4: 0.62 };

function mapX(value) {
  const x = Number(value);
  if (!Number.isFinite(x)) return null;
  if (x <= X_STOPS[0][0]) return x;
  for (let i = 1; i < X_STOPS.length; i++) {
    const [from, to] = X_STOPS[i - 1];
    const [nextFrom, nextTo] = X_STOPS[i];
    if (x <= nextFrom) return to + (x - from) * (nextTo - to) / (nextFrom - from);
  }
  const [from, to] = X_STOPS[X_STOPS.length - 2];
  const [lastFrom, lastTo] = X_STOPS[X_STOPS.length - 1];
  return lastTo + (x - lastFrom) * (lastTo - to) / (lastFrom - from);
}

function remapCoordinates(node) {
  for (const attribute of ['x', 'x1', 'x2']) {
    if (!node.hasAttribute(attribute)) continue;
    const mapped = mapX(node.getAttribute(attribute));
    if (mapped !== null) node.setAttribute(attribute, String(mapped));
  }
}

function remapTranslate(node) {
  const transform = node.getAttribute('transform');
  const match = /^translate\(\s*([-\d.]+)(?:[,\s]+([-\d.]+))?\s*\)(.*)$/.exec(transform);
  if (!match) return;
  const x = mapX(match[1]);
  if (x === null) return;
  const rest = match[3] ? ' ' + match[3].trim() : '';
  node.setAttribute('transform', `translate(${x},${match[2] ?? 0})${rest}`);
}

function restationTransition(group) {
  const lines = [...group.querySelectorAll('.trans-main-line')];
  const label = group.querySelector('.wavelength-label');
  if (lines.length < 2 || !label) return;
  const first = lines[0];
  const last = lines[lines.length - 1];
  const x1 = Number(first.getAttribute('x1'));
  const y1 = Number(first.getAttribute('y1'));
  const x2 = Number(last.getAttribute('x2'));
  const y2 = Number(last.getAttribute('y2'));
  if (![x1, y1, x2, y2].every(Number.isFinite)) return;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (!length) return;
  const ux = dx / length;
  const uy = dy / length;
  const station = LABEL_STATIONS[group.dataset.id] ?? 0.5;
  const midX = x1 + dx * station;
  const midY = y1 + dy * station;
  // Match the CSS font size of the wavelength label; the protected renderer
  // sized its line break for the original, smaller type.
  const textWidth = label.textContent.trim().length * DEFAULT_LABEL_SCALE;
  const gapHalf = textWidth / 2 + 6;
  first.setAttribute('x2', String(midX - ux * gapHalf));
  first.setAttribute('y2', String(midY - uy * gapHalf));
  last.setAttribute('x1', String(midX + ux * gapHalf));
  last.setAttribute('y1', String(midY + uy * gapHalf));
  let angle = Math.atan2(dy, dx) * 180 / Math.PI;
  if (angle > 90) angle -= 180;
  else if (angle < -90) angle += 180;
  const labelGroup = label.closest('g[transform]');
  if (labelGroup) labelGroup.setAttribute('transform', `translate(${midX},${midY}) rotate(${angle})`);
}

function present(svg, presentTransition) {
  // The protected axis emitter prints both the 3.0 eV tick and the 3 eV
  // segment-boundary label at the same baseline. Keep one copy; no energy
  // value or scale geometry changes.
  const axisBaselines = new Set();
  for (const label of svg.querySelectorAll('.diagram-axis-label')) {
    const baseline = label.getAttribute('y');
    if (baseline === null) continue;
    if (axisBaselines.has(baseline)) {
      label.remove();
      continue;
    } else {
      axisBaselines.add(baseline);
    }
  }
  for (const node of svg.querySelectorAll('line, text')) {
    if (node.closest('.wavelength-label')) continue;
    remapCoordinates(node);
  }
  for (const node of svg.querySelectorAll('g[transform]')) {
    if (node.querySelector('.wavelength-label')) continue;
    remapTranslate(node);
    // A translated group's own x/y are local coordinates; map the text inside
    // relative to the group only if it carries an explicit, absolute x.
    for (const text of node.querySelectorAll('text[x]')) remapCoordinates(text);
  }
  for (const group of svg.querySelectorAll('.transition-line')) presentTransition(group);
}

function suppressLevelHover(svg) {
  // mouseenter does not bubble, but it still has a capture phase. Stopping it
  // on the SVG root leaves the renderer's focus, click and touch listeners
  // untouched while preventing its mouseenter listener from opening the card.
  for (const type of ['mouseenter', 'mouseleave']) {
    svg.addEventListener(type, event => {
      if (event.target.closest?.('.core-level-group')) event.stopPropagation();
    }, true);
  }
}

function wavelengthInk(wavelength) {
  const { color, region } = wavelengthAppearance(wavelength);
  if (region !== 'visible') return '#536070';
  // Mix the CIE-derived hue toward dark neutral ink for contrast on white.
  // Attenuate the deep red toward the visible limit, where the sRGB hue clips.
  const weight = 0.43 - Math.max(0, wavelength - 650) * 0.00075;
  const channels = color.match(/[\da-f]{2}/g).map(hex => Math.round(32 + (parseInt(hex, 16) - 32) * weight));
  return `rgb(${channels.join(' ')})`;
}

export function initAtlasDiagramPresentation(transitions) {
  const svg = document.getElementById('levelDiagram');
  if (!svg) return;
  const wavelengths = new Map(transitions.map(transition => [transition.id, transition.wavelength_vac_nm]));
  const presentTransition = group => {
    restationTransition(group);
    group.style.setProperty('--atlas-wavelength-ink', wavelengthInk(wavelengths.get(group.dataset.id)));
  };
  suppressLevelHover(svg);
  present(svg, presentTransition);
  // The Rydberg overlay is rendered on demand; present its new nodes too.
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        const texts = node.matches?.('line, text') ? [node] : [...node.querySelectorAll('line, text')];
        for (const text of texts) {
          if (!text.closest('.wavelength-label')) remapCoordinates(text);
        }
        if (node.matches?.('.transition-line')) presentTransition(node);
        for (const group of node.querySelectorAll?.('.transition-line') ?? []) presentTransition(group);
      }
    }
  }).observe(svg, { childList: true, subtree: true });
}
