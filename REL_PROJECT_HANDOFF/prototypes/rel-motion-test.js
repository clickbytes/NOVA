const assert=require('node:assert/strict');const R=require('./rel-motion-core.js');let n=0,max=0;
function near(a,b){assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);n++;max=Math.max(max,Math.abs(a-b));}
for(const x0 of [-5,0,9])for(const v0 of [-4,0,3])for(const acceleration of [-3,0,2])for(const duration of [1,5,10])for(const steps of [1,5,20,100])for(const model of ['uniform','euler','corrected']){
 const s=R.simulate({x0,v0,acceleration,duration,steps,model}),last=s.rows.at(-1),a=model==='uniform'?0:acceleration;
 near(last.time,duration);near(last.velocity,v0+a*duration);
 near(last.position,x0+v0*duration+a*duration**2/2-(model==='euler'?a*duration**2/(2*steps):0));
 if(model!=='euler')for(const row of s.rows)near(row.position,row.expected);
}
const swap=R.execute({a:1,b:2},[['a',R.ref('b')],['b',R.ref('a')]]);assert.deepEqual(swap.state,{a:2,b:1});n++;
assert.throws(()=>R.execute({a:1},[['a',R.ref('missing')]]));n++;
assert.throws(()=>R.execute({a:1},[['a',1],['a',2]]));n++;
console.log(`Passed ${n} assertions; max absolute numeric deviation ${max}`);
for(const model of ['uniform','euler','corrected'])for(const steps of [5,10,50,500]){const r=R.simulate({steps,model});console.log(model,steps,JSON.stringify(r.rows.at(-1)),JSON.stringify(r.counts));}
