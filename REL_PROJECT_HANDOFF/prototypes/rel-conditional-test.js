const assert=require('node:assert/strict');
const R=require('./rel-motion-core-conditional.js');
let assertions=0;
function check(value){assert.ok(value);assertions++;}
function eq(a,b){assert.deepEqual(a,b);assertions++;}
const select=R.choose;
const zero=R.eq(R.ref('counter'),0);
const state={pc:0,counter:0};
const rules=[
 ['pc',select(zero,1,2)],
 ['counter',select(zero,R.ref('counter'),R.add(R.ref('counter'),-1))]
];
eq(R.execute(state,rules).state,{pc:1,counter:0});
eq(R.execute({...state,counter:4},rules).state,{pc:2,counter:3});
eq(R.execute({...state,counter:4},rules.slice().reverse()).state,{pc:2,counter:3});
// Lazy choice must not evaluate an invalid expression in the inactive branch.
const lazy=R.execute({flag:true,value:7},[['value',select(true,R.ref('value'),R.ref('missing'))]]);
eq(lazy.state.value,7);
assert.throws(()=>R.execute({x:1},[['x',select(1,2,3)]]),/boolean/);assertions++;
assert.throws(()=>R.execute({x:1},[['x',R.choose(R.eq(R.ref('x'),1),2,3)],['x',4]]));assertions++;
const result=R.execute({x:0},[['x',select(R.eq(R.ref('x'),0),1,2)]]);check(result.operations>=2&&result.reads===1&&result.writes===1);
console.log(`PASS ${assertions} assertions`);
