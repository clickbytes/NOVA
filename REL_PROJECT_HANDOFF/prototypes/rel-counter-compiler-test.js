const assert = require('node:assert/strict');
const C = require('./rel-counter-compiler.js');

function oracle(program, initial, budget) {
  let state = { pc: 0, c1: initial.c1, c2: initial.c2 };
  let steps = 0;
  while (steps < budget && program[state.pc].op !== 'halt') {
    const instruction = program[state.pc];
    if (instruction.op === 'inc') {
      state[instruction.counter]++;
      state.pc = instruction.next;
    } else if (instruction.op === 'decjz') {
      if (state[instruction.counter] === 0) state.pc = instruction.zero;
      else {
        state[instruction.counter]--;
        state.pc = instruction.nonzero;
      }
    }
    steps++;
  }
  return { status: program[state.pc].op === 'halt' ? 'HALT' : 'LIMIT', state, steps };
}
let seed = 20261205;
function random(n) {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed % n;
}
let cases = 0;
for (let sample = 0; sample < 80; sample++) {
  const length = 2 + random(5);
  const program = [];
  for (let pc = 0; pc < length - 1; pc++) {
    if (random(3) === 0) program.push({ op: 'inc', counter: random(2) ? 'c1' : 'c2', next: random(length) });
    else program.push({ op: 'decjz', counter: random(2) ? 'c1' : 'c2', zero: random(length), nonzero: random(length) });
  }
  program.push({ op: 'halt' });
  // Move HALT to a deterministic arbitrary index while preserving valid targets.
  const haltIndex = random(length);
  [program[haltIndex], program[length - 1]] = [program[length - 1], program[haltIndex]];
  const rules = C.compile(program);
  for (let c1 = 0; c1 < 3; c1++) for (let c2 = 0; c2 < 3; c2++) for (let budget = 0; budget <= 12; budget++) {
    const initial = { c1, c2 };
    const actual = C.run(program, initial, budget);
    const expected = oracle(program, initial, budget);
    assert.deepEqual(actual, expected);
    cases++;
  }
}
assert.throws(() => C.compile([]), /INVALID_PROGRAM/);
assert.throws(() => C.compile([{ op: 'inc', counter: 'c1', next: 4 }]), /INVALID_TARGET/);
console.log(`PASS seed=20261205, ${cases} execution cases, 2 invalid-program checks`);
