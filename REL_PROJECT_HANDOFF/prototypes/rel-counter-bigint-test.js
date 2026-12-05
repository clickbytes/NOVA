const assert = require('node:assert/strict');
const Runtime = require('./rel-motion-core-bigint.js');
const Compiler = require('./rel-counter-compiler.js');
const increment = [{ op: 'inc', counter: 'c1', next: 0 }];
let result = Compiler.run(increment, { c1: 9007199254740991n, c2: 0n }, 2, Runtime, true);
assert.equal(result.state.c1, 9007199254740993n);
assert.equal(result.status, 'LIMIT');
const decrement = [
  { op: 'decjz', counter: 'c1', zero: 2, nonzero: 1 },
  { op: 'decjz', counter: 'c1', zero: 2, nonzero: 1 },
  { op: 'halt' }
];
result = Compiler.run(decrement, { c1: 9007199254740993n, c2: 0n }, 2, Runtime, true);
assert.equal(result.state.c1, 9007199254740991n);
assert.equal(result.status, 'LIMIT');
assert.throws(() => Compiler.run(increment, { c1: 1, c2: 0 }, 1, Runtime, true), /INVALID_STATE/);
assert.throws(() => Runtime.execute({ x: 1n }, [['x', Runtime.add(Runtime.ref('x'), 1)] ]));
console.log('PASS 5 BigInt assertions including safe-integer boundary crossing');
