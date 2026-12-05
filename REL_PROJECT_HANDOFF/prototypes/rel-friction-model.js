/* REL 021b: dry friction and bounded step acceptance, experimental 1D model. */
(function(root){'use strict';
function validate(s,p,h){if(![s.position,s.velocity,s.time,p.mass,p.externalForce,p.muS,p.muK,p.normal,h].every(Number.isFinite)||p.mass<=0||h<=0||p.muS<p.muK||p.muK<0||p.normal<0)throw Error('INVALID');}
function dryStep(s,p,h){validate(s,p,h);const eps=1e-12,limit=p.muS*p.normal,fk=p.muK*p.normal;
 if(Math.abs(s.velocity)<=eps){if(Math.abs(p.externalForce)<=limit)return {...s,velocity:0,time:s.time+h,mode:'static',event:false};}
 const sign=Math.abs(s.velocity)<=eps?Math.sign(p.externalForce):Math.sign(s.velocity),a=(p.externalForce-sign*fk)/p.mass;
 if(Math.abs(a)<=eps)return {...s,time:s.time+h,mode:'kinetic',event:false};
 let dt=h,event=false,mode='kinetic';if(s.velocity*a<0&&Math.abs(s.velocity/a)<h){dt=-s.velocity/a;event=true;mode='stopped';}
 return {position:s.position+s.velocity*dt+.5*a*dt*dt,velocity:event?0:s.velocity+a*h,time:s.time+h,mode,event};
}
function preserve(step,initial,{tolerance=1e-4,maxDepth=12,minStep=1e-8}={}){let attempts=0,rejected=0,accepted=0,evals=0;
 function run(s,h,d){attempts++;let w,a,b;try{w=step(s,h);evals++;a=step(s,h/2);evals++;b=step(a,h/2);evals++;}catch{return {status:'INVALID',state:s};}
 const regime=w.mode===b.mode&&w.event===b.event&&a.mode===b.mode;
 const err=Math.max(Math.abs(w.position-b.position),Math.abs(w.velocity-b.velocity));
 if(regime&&err<=tolerance){accepted+=3;return {status:'ACCEPTED',state:b};}
 rejected++;if(d>=maxDepth||h/2<minStep)return {status:'LIMIT',state:s};
 const l=run(s,h/2,d+1);if(l.status!=='ACCEPTED')return l;return run(l.state,h/2,d+1);
 }
 const r=run(initial,initial.interval,0);return {...r,cost:{attempts,evals,accepted,rejected}};
}
function simulate(p){const {duration=5,steps=20,mass=1,externalForce=0,muS=.5,muK=.3,normal=1,x0=0,v0=0}=p;if(!Number.isInteger(steps)||steps<1||steps>10000||!Number.isFinite(duration)||duration<=0)throw Error('INVALID');
 const h=duration/steps;let state={position:x0,velocity:v0,time:0,interval:h},rows=[{...state,mode:'initial'}],cost={attempts:0,evals:0,accepted:0,rejected:0};
 for(let i=0;i<steps;i++){const o=preserve((s,dt)=>dryStep(s,{mass,externalForce,muS,muK,normal},dt),state,{tolerance:p.tolerance??1e-4,maxDepth:p.maxDepth??12,minStep:p.minStep??1e-8});if(o.status!=='ACCEPTED')return {status:o.status,rows,cost};state={...o.state,interval:h};for(const k in cost)cost[k]+=o.cost[k];rows.push({...state});}return {status:'ACCEPTED',rows,cost};}
function reference(p,t){const {mass,externalForce:F,muS,muK,normal:N,x0=0,v0=0}=p,threshold=muS*N,k=muK*N;if(v0===0&&Math.abs(F)<=threshold)return {position:x0,velocity:0,mode:'static'};const sign=v0===0?Math.sign(F):Math.sign(v0),a=(F-sign*k)/mass;if(v0*a<0&&-v0/a<=t){const ts=-v0/a;return {position:x0+v0*ts+.5*a*ts*ts,velocity:0,mode:'stopped'};}return {position:x0+v0*t+.5*a*t*t,velocity:v0+a*t,mode:'kinetic'};}
const api={dryStep,preserve,simulate,reference};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RELFriction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
