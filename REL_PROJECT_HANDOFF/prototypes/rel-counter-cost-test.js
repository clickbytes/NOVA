const assert = require('node:assert/strict');
const C = require('./rel-counter-compiler.js');
const R = require('./rel-motion-core-bigint.js');

let cases = 0;
function checkAt(pc, instruction, c1, expectedExtraOperations, expectedExtraReads) {
  const program = Array.from({ length: 5 }, () => ({ op: 'halt' }));
  program[pc] = instruction;
  const rules = C.compile(program, R, true);
  const result = R.execute({ pc, c1, c2: 2n }, rules);
  assert.equal(result.operations, 6 * (pc + 1) + expectedExtraOperations);
  assert.equal(result.reads, 3 * (pc + 1) + expectedExtraReads);
  assert.equal(result.writes, 3);
  cases++;
}

for (let pc = 0; pc < 5; pc++) {
  checkAt(pc, { op: 'inc', counter: 'c1', next: 0 }, 3n, 1, 2);
  checkAt(pc, { op: 'inc', counter: 'c2', next: 0 }, 3n, 1, 2);
  checkAt(pc, { op: 'decjz', counter: 'c1', zero: 0, nonzero: 0 }, 0n, 4, 4);
  checkAt(pc, { op: 'decjz', counter: 'c1', zero: 0, nonzero: 0 }, 3n, 5, 4);
  checkAt(pc, { op: 'halt' }, 3n, 0, 3);
}

console.log(`PASS ${cases} counter-compiler cost cases`);
