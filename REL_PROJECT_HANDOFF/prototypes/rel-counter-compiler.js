/* Compile finite two-counter programs into nested conditional AST expressions. */
const DefaultRuntime = require('./rel-motion-core-conditional.js');
const ref = name => ({ ref: name });
function validate(program) {
  if (!Array.isArray(program) || program.length === 0) throw Error('INVALID_PROGRAM');
  for (const instruction of program) {
    if (!instruction || !['inc', 'decjz', 'halt'].includes(instruction.op)) throw Error('INVALID_INSTRUCTION');
    if (instruction.op !== 'halt' && !['c1', 'c2'].includes(instruction.counter)) throw Error('INVALID_COUNTER');
    const targets = instruction.op === 'inc' ? [instruction.next] : instruction.op === 'decjz' ? [instruction.zero, instruction.nonzero] : [];
    if (targets.some(target => !Number.isInteger(target) || target < 0 || target >= program.length)) throw Error('INVALID_TARGET');
  }
}
function compile(program, runtime = DefaultRuntime, bigIntCounters = false) {
  validate(program);
  const one = bigIntCounters ? 1n : 1;
  const zeroValue = bigIntCounters ? 0n : 0;
  const minusOne = bigIntCounters ? -1n : -1;
  let pcExpr = ref('pc');
  let c1Expr = ref('c1');
  let c2Expr = ref('c2');
  for (let pc = program.length - 1; pc >= 0; pc--) {
    const instruction = program[pc];
    const at = runtime.eq(ref('pc'), pc);
    let nextPc = ref('pc');
    let nextC1 = ref('c1');
    let nextC2 = ref('c2');
    if (instruction.op === 'inc') {
      nextPc = instruction.next;
      if (instruction.counter === 'c1') nextC1 = runtime.add(ref('c1'), one);
      else nextC2 = runtime.add(ref('c2'), one);
    } else if (instruction.op === 'decjz') {
      const isZero = runtime.eq(ref(instruction.counter), zeroValue);
      nextPc = runtime.choose(isZero, instruction.zero, instruction.nonzero);
      const decremented = runtime.choose(isZero, ref(instruction.counter), runtime.add(ref(instruction.counter), minusOne));
      if (instruction.counter === 'c1') nextC1 = decremented;
      else nextC2 = decremented;
    }
    pcExpr = runtime.choose(at, nextPc, pcExpr);
    c1Expr = runtime.choose(at, nextC1, c1Expr);
    c2Expr = runtime.choose(at, nextC2, c2Expr);
  }
  return [['pc', pcExpr], ['c1', c1Expr], ['c2', c2Expr]];
}
function run(program, initial, budget, runtime = DefaultRuntime, bigIntCounters = false) {
  const rules = compile(program, runtime, bigIntCounters);
  const validCounter = value => bigIntCounters ? typeof value === 'bigint' && value >= 0n : Number.isSafeInteger(value) && value >= 0;
  if (!Number.isSafeInteger(budget) || budget < 0 || !validCounter(initial.c1) || !validCounter(initial.c2)) throw Error('INVALID_STATE');
  let state = { pc: 0, c1: initial.c1, c2: initial.c2 };
  let steps = 0;
  while (steps < budget && program[state.pc].op !== 'halt') {
    state = runtime.execute(state, rules).state;
    steps++;
  }
  return { status: program[state.pc].op === 'halt' ? 'HALT' : 'LIMIT', state, steps };
}
module.exports = { validate, compile, run };
