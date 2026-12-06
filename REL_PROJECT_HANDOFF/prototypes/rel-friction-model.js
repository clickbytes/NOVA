/* REL 021b: dry friction and bounded step acceptance, experimental 1D model. */
(function(root){'use strict';
function validate(s,p,h){if(![s.position,s.velocity,s.time,p.mass,p.externalForce,p.muS,p.muK,p.normal,h].every(Number.isFinite)||p.mass<=0||h<=0||p.muS<p.muK||p.muK<0||p.normal<0)throw Error('INVALID');}
function dryStep(s,p,h){validate(s,p,h);const eps=1e-12,limit=p.muS*p.normal,fk=p.muK*p.normal,F=p.externalForce;
 let x=s.position,v=Math.abs(s.velocity)<=eps?0:s.velocity,remaining=h,event=false,mode='kinetic';
 for(let phase=0;phase<3&&remaining>0;phase++){
  if(v===0){if(Math.abs(F)<=limit)return {position:x,velocity:0,time:s.time+h,mode:event?'stopped':'static',event};}
  const direction=v===0?Math.sign(F):Math.sign(v),a=(F-direction*fk)/p.mass;
  if(Math.abs(a)<=eps){if(v!==0)x+=v*remaining;return {position:x,velocity:v,time:s.time+h,mode:v===0?(event?'stopped':'static'):'kinetic',event};}
  const stopTime=v*a<0?-v/a:Infinity;
  if(stopTime>=remaining){x+=v*remaining+.5*a*remaining*remaining;v+=a*remaining;remaining=0;
   if(Math.abs(v)<=eps){v=0;event=true;mode='stopped';}else mode='kinetic';
   break;
  }
  x+=v*stopTime+.5*a*stopTime*stopTime;remaining-=stopTime;v=0;event=true;mode='stopped';
 }
 if(remaining>0)throw Error('INTERNAL_PHASE_LIMIT');
 return {position:x,velocity:v,time:s.time+h,mode,event};
}
function preserve(step,initial,{tolerance=1e-4,maxDepth=12,minStep=1e-8}={}){let attempts=0,rejected=0,accepted=0,evals=0;
 function run(s,h,d){attempts++;let w,a,b;try{evals++;w=step(s,h);evals++;a=step(s,h/2);evals++;b=step(a,h/2);}catch{return {status:'INVALID',state:s};}
 const regime=w.mode===b.mode&&w.event===b.event&&a.mode===b.mode;
 const err=Math.max(Math.abs(w.position-b.position),Math.abs(w.velocity-b.velocity));
 if(regime&&err<=tolerance){accepted+=2;return {status:'ACCEPTED',state:b};}
 rejected++;if(d>=maxDepth||h/2<minStep)return {status:'LIMIT',state:s};
 const l=run(s,h/2,d+1);if(l.status!=='ACCEPTED')return l;return run(l.state,h/2,d+1);
 }
 const r=run(initial,initial.interval,0),result=r.status==='ACCEPTED'?r:{...r,state:initial};return {...result,cost:{attempts,evals,accepted,rejected}};
}
function simulate(p){const {duration=5,steps=20,mass=1,externalForce=0,muS=.5,muK=.3,normal=1,x0=0,v0=0}=p;if(!Number.isInteger(steps)||steps<1||steps>10000||!Number.isFinite(duration)||duration<=0)throw Error('INVALID');
 const h=duration/steps;let state={position:x0,velocity:v0,time:0,interval:h},rows=[{...state,mode:'initial'}],cost={attempts:0,evals:0,accepted:0,rejected:0};
 for(let i=0;i<steps;i++){const o=preserve((s,dt)=>dryStep(s,{mass,externalForce,muS,muK,normal},dt),state,{tolerance:p.tolerance??1e-4,maxDepth:p.maxDepth??12,minStep:p.minStep??1e-8});for(const k in cost)cost[k]+=o.cost[k];if(o.status!=='ACCEPTED')return {status:o.status,rows,state:{...state},cost};state={...o.state,interval:h};rows.push({...state});}return {status:'ACCEPTED',rows,state:{...state},cost};}
function reference(p,t){const {mass,externalForce:F,muS,muK,normal:N,x0=0,v0=0}=p,threshold=muS*N,k=muK*N;
 if(v0===0){if(Math.abs(F)<=threshold)return {position:x0,velocity:0,mode:'static'};const a=(F-Math.sign(F)*k)/mass;if(Math.abs(a)<=1e-12)return {position:x0,velocity:0,mode:'static'};return {position:x0+.5*a*t*t,velocity:a*t,mode:'kinetic'};}
 const a0=(F-Math.sign(v0)*k)/mass,stopTime=v0*a0<0?-v0/a0:Infinity;
 if(stopTime>t)return {position:x0+v0*t+.5*a0*t*t,velocity:v0+a0*t,mode:'kinetic'};
 const stopX=x0+v0*stopTime+.5*a0*stopTime*stopTime,remaining=t-stopTime;
 if(remaining===0||Math.abs(F)<=threshold)return {position:stopX,velocity:0,mode:'stopped'};
 const a1=(F-Math.sign(F)*k)/mass;
 if(Math.abs(a1)<=1e-12)return {position:stopX,velocity:0,mode:'stopped'};
 return {position:stopX+.5*a1*remaining*remaining,velocity:a1*remaining,mode:'kinetic'};
}
const api={dryStep,preserve,simulate,reference};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RELFriction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
