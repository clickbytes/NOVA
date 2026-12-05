const assert = require('node:assert/strict');
const R = require('./rel-motion-core-conditional.js');
const ref = R.ref;
const op = R.op;
const eq = (a, b) => R.eq(a, b);
const choose = (c, a, b) => R.choose(c, a, b);
const add = (a, b) => R.add(a, b);

// Fixed program: pc=0 tests c1, pc=1 increments c2 and loops, pc=2 halts.
const at0 = eq(ref('pc'), 0);
const at1 = eq(ref('pc'), 1);
const c1zero = eq(ref('c1'), 0);
const rules = [
  ['pc', choose(at0, choose(c1zero, 2, 1), choose(at1, 0, 2))],
  ['c1', choose(at0, choose(c1zero, ref('c1'), add(ref('c1'), -1)), ref('c1'))],
  ['c2', choose(at1, add(ref('c2'), 1), ref('c2'))]
];
function astRun(c1, c2, budget) {
  let state = { pc: 0, c1, c2 };
  let steps = 0;
  while (steps < budget && state.pc !== 2) {
    state = R.execute(state, rules).state;
    steps++;
  }
  return { status: state.pc === 2 ? 'HALT' : 'LIMIT', state, steps };
}
function oracleRun(c1, c2, budget) {
  let pc = 0;
  let steps = 0;
  while (steps < budget && pc !== 2) {
    if (pc === 0) {
      if (c1 === 0) pc = 2;
      else { c1--; pc = 1; }
    } else if (pc === 1) {
      c2++;
      pc = 0;
    }
    steps++;
  }
  return { status: pc === 2 ? 'HALT' : 'LIMIT', state: { pc, c1, c2 }, steps };
}
let checks = 0;
for (let initialC1 = 0; initialC1 <= 5; initialC1++) {
  for (let initialC2 = 0; initialC2 <= 5; initialC2++) {
    for (let budget = 0; budget <= 20; budget++) {
      assert.deepEqual(astRun(initialC1, initialC2, budget), oracleRun(initialC1, initialC2, budget));
      checks++;
    }
  }
}
console.log(`PASS ${checks} cases against independent interpreter`);
