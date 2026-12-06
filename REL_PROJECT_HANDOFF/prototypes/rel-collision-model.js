/* REL 022: 1D two-body collision experiment. Collision law is a domain definition. */
(function(root){'use strict';
function validate(a,b,p,dt){const ar=a.radius??0,br=b.radius??0;if(![a.x,a.v,a.m,ar,b.x,b.v,b.m,br,p.e,dt].every(Number.isFinite)||a.m<=0||b.m<=0||ar<0||br<0||p.e<0||p.e>1||dt<=0||a.x>=b.x)throw Error('INVALID');}
function advance(a,b,p,dt){validate(a,b,p,dt);let A={...a},B={...b},impulses=0,events=[];
 const gap=B.x-A.x-(A.radius??0)-(B.radius??0),rel=B.v-A.v;
 if(gap<0)throw Error('INITIAL_OVERLAP');
 const t=rel<0?gap/-rel:Infinity;
 if(t>dt){A.x+=A.v*dt;B.x+=B.v*dt;return {a:A,b:B,events,cost:{checks:1,impulses:0}};}
 A.x+=A.v*t;B.x+=B.v*t;const J=-(1+p.e)*rel/(1/A.m+1/B.m);A.v-=J/A.m;B.v+=J/B.m;impulses++;events.push({time:t,impulse:J});
 const remain=dt-t;A.x+=A.v*remain;B.x+=B.v*remain;
 return {a:A,b:B,events,cost:{checks:1,impulses}};
}
function momentum(a,b){return a.m*a.v+b.m*b.v;}function energy(a,b){return .5*a.m*a.v*a.v+.5*b.m*b.v*b.v;}
const api={advance,momentum,energy};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RELCollision=api;
})(typeof globalThis!=='undefined'?globalThis:this);
