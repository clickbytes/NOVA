const assert = require('node:assert/strict');
const R = require('./rel-motion-core.js');

const swapRules = fields => fields.map(([target, source]) => [target, R.ref(source)]);
const registerSwap = [['left', 'right'], ['right', 'left']];
const velocitySwap = [['velocityA', 'velocityB'], ['velocityB', 'velocityA']];
let checks = 0;

for (const assignments of [registerSwap, velocitySwap]) {
  for (const ordered of [assignments, assignments.slice().reverse()]) {
    const initial = assignments === registerSwap
      ? { left: 1, right: 0 }
      : { velocityA: 1, velocityB: 0 };
    const expected = assignments === registerSwap
      ? { left: 0, right: 1 }
      : { velocityA: 0, velocityB: 1 };
    const result = R.execute(initial, swapRules(ordered));
    assert.deepEqual(result.state, expected);
    assert.deepEqual(initial, assignments === registerSwap ? { left: 1, right: 0 } : { velocityA: 1, velocityB: 0 });
    checks += 2;
  }
}

assert.throws(() => R.execute({ left: 1, right: 0 }, [
  ['left', R.ref('right')], ['left', R.ref('left')]
]));
checks++;
console.log(`PASS ${checks} assertions: simultaneous swap is independent of rule order and preserves source state`);
