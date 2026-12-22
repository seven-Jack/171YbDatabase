import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOHR_MAGNETON_HZ_PER_T,
  YB171_GYROMAGNETIC_EXAMPLES,
  YB171_NUCLEAR_G_BOHR,
  bohrMagnetonKHzPerGauss,
  gyromagneticExampleRows,
  gyromagneticRatio,
  hyperfineGF,
  landeGJ,
} from '../../src/wiki/gyromagnetic.js';

function close(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected}, received ${actual}`);
}

test('Landé formula reproduces the LS-coupling limits', () => {
  close(landeGJ(0, 1, 1), 2.00231930436092, 1e-14, '3S1');
  close(landeGJ(1, 1, 1), 1.50115965218046, 1e-14, '3P1');
  close(landeGJ(2, 1, 1), 0.49884034781954, 1e-14, '3D1');
});

test('171Yb hyperfine projection reproduces the compiled 3P1 coefficients', () => {
  close(bohrMagnetonKHzPerGauss(), 1399.62449171, 1e-8, 'Bohr magneton conversion');
  close(YB171_NUCLEAR_G_BOHR * bohrMagnetonKHzPerGauss(), -0.7505, 1e-12,
    'ground-state nuclear coefficient');

  const f12 = gyromagneticRatio(hyperfineGF(0.5, 1, 0.5, 1.492820)).khzPerGauss;
  const f32 = gyromagneticRatio(hyperfineGF(0.5, 1, 1.5, 1.492820)).khzPerGauss;
  close(f12, 2786.10, 0.01, '3P1 F=1/2');
  close(f32, 1392.674, 0.001, '3P1 F=3/2');
});

test('gyromagnetic conversion keeps angular and cyclic frequency distinct', () => {
  const result = gyromagneticRatio(1);
  assert.equal(result.hzPerTesla, BOHR_MAGNETON_HZ_PER_T);
  close(result.radPerSecondPerTesla / result.hzPerTesla, 2 * Math.PI, 1e-14, '2pi');
  close(result.mhzPerGauss, 1.39962449171, 1e-12, 'MHz/G');
});

test('worked rows retain source evidence and calculate every coefficient', () => {
  const rows = gyromagneticExampleRows();
  assert.equal(rows.length, YB171_GYROMAGNETIC_EXAMPLES.length);
  assert.ok(rows.every(row => Number.isFinite(row.gF) && Number.isFinite(row.calculated)));
  assert.deepEqual(rows.filter(row => row.evidence === '理论推导').map(row => row.state),
    ['³P₂', '³P₂', '³D₁', '³D₁']);
  close(rows.find(row => row.state === '¹S₀').calculated, -0.7505, 1e-12, '1S0');
});

test('invalid angular-momentum combinations fail explicitly', () => {
  assert.throws(() => landeGJ(1, 1, 0), /J 必须大于零/);
  assert.throws(() => hyperfineGF(0.5, 1, 2.5, 1.5), /不满足/);
  assert.throws(() => gyromagneticRatio(Number.NaN), /有限数值/);
});
