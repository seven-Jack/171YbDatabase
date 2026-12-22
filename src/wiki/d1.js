import { getLevelRecord, getQuantity } from '../data/catalog.js';
import { getDecayRecord } from '../data/decay.js';
import { C, EA0, EPS0, HBAR } from '../physics/constants.js';
import { reducedFFromJJ } from '../physics/angular.js';

// Porsev et al. (1999), Table I. These are independent electronic-structure
// inputs for the worked example, not replacements for the T5 catalog dipole.
const porsev = [
  {J: 0, dipole: 2.61, uncertainty: 0.10},
  {J: 1, dipole: 2.26, uncertainty: 0.10},
  {J: 2, dipole: 0.60, uncertainty: 0.12},
];

export function d1Rate(wavelengthNm, dipoleAu) {
  const omega = 2 * Math.PI * C / (wavelengthNm * 1e-9);
  const initialJ = 1;
  return omega ** 3 * (dipoleAu * EA0) ** 2
    / (3 * Math.PI * EPS0 * HBAR * C ** 3 * (2 * initialJ + 1));
}

export function d1Example() {
  const upper = 'yb171-6s5d-3d1';
  const energy = id => getLevelRecord(id).quantities.energy_cm.value;
  const lifetime = getQuantity('T5', 'lifetime_ns');
  const total = 1e9 / lifetime.value;
  const branches = getDecayRecord(upper).branches;
  const lines = porsev.map(({J, dipole, uncertainty}) => {
    const lower = 'yb171-6s6p-3p' + J;
    const branch = branches.find(b => b.lowerLevelId === lower);
    const wavelength = 1e7 / (energy(upper) - energy(lower));
    const rate = d1Rate(wavelength, dipole);
    return {J, dipole, uncertainty, branch, wavelength, rate, inferred: branch.value * total};
  });
  const predicted = lines.reduce((sum, line) => sum + line.rate, 0);
  return {lines, predicted, lifetime, total, pLifetime: getQuantity('T2', 'lifetime_ns').value};
}

// Conditional probability within one J branch, neglecting hyperfine shifts.
// The electronic reduced dipole cancels in the ratio of the two line strengths.
export function hyperfineWeight(Fi, J, Ff) {
  const relative = reducedFFromJJ(J, 1, Ff, Fi, 1);
  return 3 * relative ** 2 / (2 * Fi + 1);
}

// P population from a unit D population, per unit branching fraction.
// Both lifetimes and the elapsed time are given in ns.
export function cascade(t, tauD, tauP) {
  const delta = 1 / tauD - 1 / tauP;
  if (delta === 0) return t / tauD * Math.exp(-t / tauD);
  return (Math.exp(-t / tauP) - Math.exp(-t / tauD)) / (delta * tauD);
}
