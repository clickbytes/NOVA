const assert=require('node:assert/strict'),R=require('./rel-friction-model.js');let n=0;function ck(x){assert.ok(x);n++;}function near(x,y,e=1e-9){ck(Math.abs(x-y)<=e*Math.max(1,Math.abs(y)));}
const base={mass:1,externalForce:0,muS:.5,muK:.3,normal:1,x0:0};
let a=R.dryStep({position:0,velocity:0,time:0},base,1);ck(a.mode==='static'&&a.velocity===0);
a=R.dryStep({position:0,velocity:0,time:0},{...base,externalForce:.5},1);ck(a.mode==='static');
a=R.dryStep({position:0,velocity:0,time:0},{...base,externalForce:1},1);ck(a.velocity>0);
a=R.dryStep({position:0,velocity:1,time:0},base,4);ck(a.mode==='stopped'&&a.velocity===0);near(a.position,1/(2*.3));
const p={...base,v0:2,duration:3,steps:6,tolerance:1e-7},out=R.simulate(p),ref=R.reference(p,3);ck(out.status==='ACCEPTED');near(out.rows.at(-1).position,ref.position);near(out.rows.at(-1).velocity,ref.velocity);ck(out.cost.evals>=out.cost.accepted&&out.cost.rejected>=0);
const stuck=R.reference({...base,externalForce:.4},10);ck(stuck.velocity===0&&stuck.mode==='static');
const steady=R.dryStep({position:0,velocity:2,time:0},{...base,externalForce:.3,muK:.3},1);near(steady.position,2);near(steady.velocity,2);
const reversal={...base,externalForce:-1,muS:.5,muK:.3,v0:1,duration:2};
const reversed=R.dryStep({position:0,velocity:1,time:0},reversal,2),reversalRef=R.reference(reversal,2);near(reversed.position,reversalRef.position);near(reversed.velocity,reversalRef.velocity);ck(reversed.event&&reversed.mode==='kinetic');
const reversalRun=R.simulate({...reversal,steps:1,tolerance:1e-8});ck(reversalRun.status==='ACCEPTED');near(reversalRun.state.position,reversalRef.position,1e-8);near(reversalRun.state.velocity,reversalRef.velocity,1e-8);
const stopAtEnd=R.dryStep({position:0,velocity:1,time:0},base,1/(.3));ck(stopAtEnd.velocity===0&&stopAtEnd.event&&stopAtEnd.mode==='stopped');near(stopAtEnd.position,1/(2*.3));
for(const v0 of [-2,-.25,0,.25,2])for(const externalForce of [-1,-.5,-.4,0,.4,.5,1])for(const dt of [.1,1,4]){
 const input={...base,externalForce,muS:.5,muK:.3,normal:1,mass:1,v0,x0:.3},actual=R.dryStep({position:input.x0,velocity:v0,time:0},input,dt),expected=R.reference(input,dt);
 near(actual.position,expected.position,1e-9);near(actual.velocity,expected.velocity,1e-9);ck(actual.mode===expected.mode);
}
const rejected=R.preserve((s,h)=>({position:s.position+h*h,velocity:s.velocity,time:s.time+h,mode:'kinetic',event:false}),{position:0,velocity:0,time:0,interval:1},{tolerance:0,maxDepth:0,minStep:1e-8});ck(rejected.status==='LIMIT'&&rejected.state.position===0&&rejected.cost.evals===3);
assert.throws(()=>R.dryStep({position:0,velocity:0,time:0},{...base,mass:0},1));n++;
console.log(`PASS ${n} assertions; adaptive evals=${out.cost.evals}, rejected=${out.cost.rejected}`);
