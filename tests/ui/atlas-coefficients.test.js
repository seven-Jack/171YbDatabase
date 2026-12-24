import test from 'node:test';
import assert from 'node:assert/strict';
import { CORE_LEVELS, CORE_TRANSITIONS, RYDBERG_SERIES_TRANSITIONS, getRydbergPair } from '../../src/data/catalog.js';
import { computeCGChannels, formatCG } from '../../src/physics/angular.js';
import { buildAtlasCoefficientGroups } from '../../src/ui/hyperfine-diagram.js';

const keyOf = channel => [channel.F, channel.m, channel.Fp, channel.mp, channel.q].join('|');
const factorMap = channels => new Map(channels.map(channel => [keyOf(channel), formatCG(channel.angFactor)]));
const polarizations = rows => [...new Set(rows.map(row => row.q))].sort((a, b) => a - b);

function coreChannels(id) {
  const transition = CORE_TRANSITIONS.find(item => item.id === id);
  const J_lower = CORE_LEVELS.find(level => level.term === transition.lower).J;
  const J_upper = transition.upperJ ?? CORE_LEVELS.find(level => level.term === transition.upper).J;
  return computeCGChannels({
    transition, dReduced: transition.d_num, J_lower, J_upper,
    F_lower: 0.5, F_upper: transition.Fp ?? 0.5, pol: 'pi',
    convention: transition.hf_induced ? 'F-reduced' : undefined,
  });
}

// Mirrors the calculator's Rydberg pair: both saved F′ branches contribute
// their own F-reduced dipole to the selected nS transition.
function rydbergChannels(transition) {
  const base = {
    transition, dReduced: transition.d_num, J_lower: 0, J_upper: 1,
    F_lower: 0.5, F_upper: transition.Fp ?? 0.5, pol: 'pi',
  };
  const pair = getRydbergPair(transition.n);
  return pair.toReversed().flatMap(branch => computeCGChannels({ ...base, transition: branch }));
}

test('T2 ¹S₀→³P₁ coefficient groups cover both F′ branches and every π/σ⁺/σ⁻ channel', () => {
  const channels = coreChannels('T2');
  assert.equal(channels.length, 10);
  const groups = buildAtlasCoefficientGroups(channels);
  assert.deepEqual(groups.map(group => [group.F, group.Fp, group.rows.length]), [
    [0.5, 0.5, 4],
    [0.5, 1.5, 6],
  ]);
  for (const group of groups) {
    assert.ok(group.rows.every(row => row.F === group.F && row.Fp === group.Fp));
    assert.deepEqual(polarizations(group.rows), [-1, 0, 1]);
    assert.deepEqual(group.rows.map(row => row.q), [...group.rows.map(row => row.q)].sort((a, b) => [0, 1, -1].indexOf(a) - [0, 1, -1].indexOf(b)));
  }
  const upper32 = groups.find(group => group.Fp === 1.5);
  assert.deepEqual(upper32.rows.map(row => [row.q, row.m, row.mp]), [
    [0, -0.5, -0.5], [0, 0.5, 0.5],
    [1, -0.5, 0.5], [1, 0.5, 1.5],
    [-1, -0.5, -1.5], [-1, 0.5, -0.5],
  ]);
  assert.equal(formatCG(upper32.rows[1].angFactor), '√2/3');
  const lower12 = groups.find(group => group.Fp === 0.5);
  assert.equal(formatCG(lower12.rows.find(row => row.q === 0 && row.m === 0.5).angFactor), '−1/3');
});

test('coefficient groups reproduce the full CG matrix row set and signed angular factors', () => {
  for (const [id, expected] of [['T2', 10], ['T3', 4], ['T7', 28]]) {
    const channels = coreChannels(id);
    assert.equal(channels.length, expected, id);
    const grouped = buildAtlasCoefficientGroups(channels);
    const flat = grouped.flatMap(group => group.rows);
    assert.equal(flat.length, channels.length, id);
    assert.deepEqual(new Set(flat.map(keyOf)), new Set(channels.map(keyOf)), id);
    const reference = factorMap(channels);
    for (const channel of flat) {
      assert.equal(formatCG(channel.angFactor), reference.get(keyOf(channel)), id);
      assert.equal(channel.matEl, channels.find(item => keyOf(item) === keyOf(channel)).matEl, id);
    }
  }
});

test('T3 clock transition keeps all π/σ⁺/σ⁻ components for F=1/2→F′=1/2', () => {
  const groups = buildAtlasCoefficientGroups(coreChannels('T3'));
  assert.equal(groups.length, 1);
  assert.deepEqual([groups[0].F, groups[0].Fp, groups[0].rows.length], [0.5, 0.5, 4]);
  assert.deepEqual(polarizations(groups[0].rows), [-1, 0, 1]);
  const factors = groups[0].rows.map(row => formatCG(row.angFactor));
  assert.ok(factors.includes('−√6/6'));
  assert.ok(factors.includes('√3/3'));
});

test('Rydberg 65S table includes both F′ branches and all polarizations regardless of the selected branch', () => {
  const upper32 = RYDBERG_SERIES_TRANSITIONS.find(transition => transition.id === 'NS-65-F32');
  const upper12 = RYDBERG_SERIES_TRANSITIONS.find(transition => transition.id === 'NS-65-F12');
  const channels32 = rydbergChannels(upper32);
  const channels12 = rydbergChannels(upper12);
  assert.equal(channels32.length, 10);
  assert.equal(channels12.length, 10);
  const groups = buildAtlasCoefficientGroups(channels32);
  assert.deepEqual(groups.map(group => [group.F, group.Fp, group.rows.length]), [
    [0.5, 0.5, 4],
    [0.5, 1.5, 6],
  ]);
  for (const group of groups) assert.deepEqual(polarizations(group.rows), [-1, 0, 1]);
  // The selected F′ branch never removes the other branch from the full table.
  assert.deepEqual(factorMap(channels32), factorMap(channels12));
  assert.deepEqual(new Set(channels32.map(keyOf)), new Set(channels12.map(keyOf)));
});

test('multi-F lower manifolds (T7 ³P₂→³S₁) keep each F→F′ group separate and complete', () => {
  const channels = coreChannels('T7');
  const groups = buildAtlasCoefficientGroups(channels);
  assert.deepEqual(groups.map(group => [group.F, group.Fp, group.rows.length]), [
    [1.5, 0.5, 6],
    [1.5, 1.5, 10],
    [2.5, 1.5, 12],
  ]);
  for (const group of groups) assert.deepEqual(polarizations(group.rows), [-1, 0, 1]);
  // Grouping must not reorder or mutate the source channel list.
  const before = channels.map(keyOf);
  buildAtlasCoefficientGroups(channels);
  assert.deepEqual(channels.map(keyOf), before);
});
