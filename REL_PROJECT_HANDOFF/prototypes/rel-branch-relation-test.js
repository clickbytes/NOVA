const assert = require('node:assert/strict');
const REL = require('./rel-constraints-core.js');

const program = `VALUES ZERO POSITIVE ZERO_BRANCH DECREMENT_BRANCH
ENTITY Input
ENTITY Output
DEFINE DECJZ = ZERO:ZERO_BRANCH POSITIVE:DECREMENT_BRANCH
ALLOW Input ZERO
Input DECJZ Output`;
const parsed = REL.parse(program);
const directTable = new Map([
  ['ZERO', 'ZERO_BRANCH'],
  ['POSITIVE', 'DECREMENT_BRANCH']
]);
let tests = 0;
for (const input of ['ZERO', 'POSITIVE']) {
  const instance = REL.parse(program.replace('ALLOW Input ZERO', `ALLOW Input ${input}`));
  const result = REL.solve(instance);
  assert.equal(result.status, 'SAT');
  assert.equal(result.verified, true);
  assert.equal(result.solution[0], input);
  assert.equal(result.solution[1], directTable.get(input));
  tests++;
}
// With both categories admitted, the CSP finds one satisfying assignment.
// This does not execute both branches as a transition relation.
const unconstrained = REL.parse(program.replace('ALLOW Input ZERO', 'ALLOW Input ZERO POSITIVE'));
const any = REL.solve(unconstrained);
assert.equal(any.status, 'SAT');
assert.equal(any.verified, true);
tests++;
console.log(`PASS ${tests} checks: relation table matches direct oracle for fixed inputs`);
console.log('LIMIT: solver returns a satisfying assignment; it does not enumerate or execute both successor branches.');
