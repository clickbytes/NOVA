const assert=require('node:assert/strict'),M=require('./rel-counter-machine.js');let n=0;function ck(x){assert.ok(x);n++}
// transfer C1 into C2; zero branch; loop; explicit nontermination vs observer limit.
const transfer=[{op:'decjz',counter:'c1',zero:2,nonzero:1},{op:'inc',counter:'c2',next:0},{op:'halt'}];let r=M.run(transfer,{c1:3,c2:2});ck(r.status==='HALT'&&r.state.c1===0&&r.state.c2===5);
r=M.run([{op:'decjz',counter:'c1',zero:1,nonzero:1},{op:'halt'}],{c1:0});ck(r.status==='HALT'&&r.state.steps===1);
const loop=[{op:'inc',counter:'c1',next:0}];r=M.run(loop,{maxSteps:17});ck(r.status==='LIMIT'&&r.state.c1===17);
// Independent direct interpreter oracle for bounded generated deterministic programs.
function oracle(p,s,b){let q={...s};for(let k=0;k<b;k++){let i=p[q.pc];if(i.op==='halt')return {status:'HALT',state:q};if(i.op==='inc'){q[i.counter]++;q.pc=i.next;}else if(q[i.counter]===0)q.pc=i.zero;else{q[i.counter]--;q.pc=i.nonzero;}q.steps++;}return {status:p[q.pc].op==='halt'?'HALT':'LIMIT',state:q};}
for(let seed=0;seed<100;seed++){let p=[{op:'inc',counter:seed%2?'c1':'c2',next:1},{op:'decjz',counter:seed%2?'c2':'c1',zero:2,nonzero:0},{op:'halt'}],s={c1:seed%4,c2:(seed>>1)%4,maxSteps:seed%20};let a=M.run(p,s),b=oracle(p,{...s,pc:0,steps:0},s.maxSteps);ck(a.status===b.status&&a.state.c1===b.state.c1&&a.state.c2===b.state.c2&&a.state.pc===b.state.pc);}
assert.throws(()=>M.run([{op:'jump',next:0}]));n++;
console.log(`PASS ${n} assertions; bounded programs agree with independent oracle`);
