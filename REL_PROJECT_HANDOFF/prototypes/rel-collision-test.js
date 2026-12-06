const assert=require('node:assert/strict'),R=require('./rel-collision-model.js');let n=0;function ck(x){assert.ok(x);n++}function near(x,y){assert.ok(Math.abs(x-y)<1e-10*Math.max(1,Math.abs(y)),`${x} != ${y}`);n++}
let a={x:0,v:2,m:1,radius:.5},b={x:4,v:0,m:1,radius:.5};let o=R.advance(a,b,{e:1},2);ck(o.events.length===1);near(o.events[0].time,1.5);near(o.a.v,0);near(o.b.v,2);near(R.momentum(o.a,o.b),2);near(R.energy(o.a,o.b),2);
a={x:0,v:3,m:2,radius:.5};b={x:3,v:0,m:1,radius:.5};o=R.advance(a,b,{e:0},1);near(R.momentum(o.a,o.b),6);near(o.a.v,2);near(o.b.v,2);ck(R.energy(o.a,o.b)<=R.energy(a,b));
a={x:0,v:-1,m:1,radius:.5};b={x:2,v:1,m:1,radius:.5};o=R.advance(a,b,{e:1},1);ck(!o.events.length&&o.cost.impulses===0);
assert.throws(()=>R.advance({x:0,v:1,m:1,radius:1},{x:1,v:0,m:1,radius:1},{e:1},1));n++;
o=R.advance({x:0,v:1,m:1,radius:.5},{x:1,v:0,m:1,radius:.5},{e:1},1);ck(o.events.length===1);near(o.events[0].time,0);near(o.a.v,0);near(o.b.v,1);
o=R.advance({x:0,v:0,m:1,radius:.5},{x:1,v:1,m:1,radius:.5},{e:1},1);ck(o.events.length===0);near(o.a.x,0);near(o.b.x,2);
assert.throws(()=>R.advance({x:0,v:1,m:1,radius:.75},{x:1,v:0,m:1,radius:.75},{e:1},1),{message:'INITIAL_OVERLAP'});n++;
assert.throws(()=>R.advance({x:0,v:1,m:1,radius:-.1},{x:1,v:0,m:1,radius:.1},{e:1},1),{message:'INVALID'});n++;
console.log(`PASS ${n} assertions; event checks and impulse counts verified`);
