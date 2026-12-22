import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cascade, d1Example, d1Rate, hyperfineWeight } from '../../src/wiki/d1.js';

test('D1 worked example uses the audited Porsev dipoles and reproduces the rounded branches', () => {
  const file = new URL('../../data/literature/decay-audit-2026-11-04/branching-fractions.json', import.meta.url);
  const {records} = JSON.parse(readFileSync(file, 'utf8'));
  const {lines, predicted, total} = d1Example();
  assert.equal(Math.round(1e9 / predicted), 372);
  assert.equal(Math.round(1e9 / total), 332);
  for (const {rate, branch, dipole, uncertainty, wavelength} of lines) {
    const {matrixElement} = records.find(row =>
      row.upperLevelId === 'yb171-6s5d-3d1' && row.lowerLevelId === branch.lowerLevelId);
    assert.equal(dipole, matrixElement.value);
    assert.equal(uncertainty, matrixElement.uncertainty);
    assert.equal(Number((rate / predicted).toFixed(branch.value < .01 ? 4 : 3)), branch.value);
    assert.equal(d1Rate(wavelength, 2 * dipole), 4 * rate);
  }
});

test('hyperfine weights normalize within each fine-structure branch', () => {
  for (const Fi of [.5, 1.5]) {
    for (const J of [0, 1, 2]) {
      const sum = [.5, 1.5, 2.5].reduce((s, Ff) => s + hyperfineWeight(Fi, J, Ff), 0);
      assert.ok(Math.abs(sum - 1) < 1e-12);
    }
  }
  assert.equal(hyperfineWeight(.5, 2, 2.5), 0);
  assert.ok(Math.abs(hyperfineWeight(1.5, 2, 2.5) - .9) < 1e-12);
});

test('cascade builds from zero, peaks when inflow equals outflow, then decays', () => {
  const {lifetime: {value: d}, pLifetime: p} = d1Example();
  const t = Math.log(p/d) / (1/d - 1/p);
  assert.equal(cascade(0, d, p), 0);
  assert.ok(Math.abs(cascade(t, d, p) / p - Math.exp(-t/d) / d) < 1e-15);
  assert.ok(cascade(t, d, p) > cascade(t/2, d, p));
  assert.ok(cascade(t, d, p) > cascade(2*t, d, p));
  assert.equal(cascade(d, d, d), Math.exp(-1));
});
