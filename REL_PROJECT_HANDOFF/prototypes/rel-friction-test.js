const assert=require('node:assert/strict'),R=require('./rel-friction-model.js');let n=0;function ck(x){assert.ok(x);n++;}function near(x,y,e=1e-9){ck(Math.abs(x-y)<=e*Math.max(1,Math.abs(y)));}
const base={mass:1,externalForce:0,muS:.5,muK:.3,normal:1,x0:0};
let a=R.dryStep({position:0,velocity:0,time:0},base,1);ck(a.mode==='static'&&a.velocity===0);
a=R.dryStep({position:0,velocity:0,time:0},{...base,externalForce:.5},1);ck(a.mode==='static');
a=R.dryStep({position:0,velocity:0,time:0},{...base,externalForce:1},1);ck(a.velocity>0);
a=R.dryStep({position:0,velocity:1,time:0},base,4);ck(a.mode==='stopped'&&a.velocity===0);near(a.position,1/(2*.3));
const p={...base,v0:2,duration:3,steps:6,tolerance:1e-7},out=R.simulate(p),ref=R.reference(p,3);ck(out.status==='ACCEPTED');near(out.rows.at(-1).position,ref.position);near(out.rows.at(-1).velocity,ref.velocity);ck(out.cost.evals>=out.cost.accepted&&out.cost.rejected>=0);
const stuck=R.reference({...base,externalForce:.4},10);ck(stuck.velocity===0&&stuck.mode==='static');
assert.throws(()=>R.dryStep({position:0,velocity:0,time:0},{...base,mass:0},1));n++;
console.log(`PASS ${n} assertions; adaptive evals=${out.cost.evals}, rejected=${out.cost.rejected}`);
