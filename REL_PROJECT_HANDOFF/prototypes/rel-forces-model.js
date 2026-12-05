/* REL 019–021: physical definitions outside the unchanged rewrite core. */
(function(root){'use strict';
const R=typeof module!=='undefined'&&module.exports?require('./rel-motion-core.js'):root.RELMotion;
const {ref:r,op}=R;const add=(a,b)=>op('add',a,b),mul=(a,b)=>op('multiply',a,b),div=(a,b)=>op('divide',a,b);
const sum=xs=>xs.length?xs.reduce(add):0;
function compile(forces,method){
 if(!['euler','midpoint'].includes(method))throw Error('Nieznana metoda');
 const net=v=>sum(forces.map(f=>f.kind==='constant'?r(f.key):mul(r(f.key),v)));
 const start=[['force',net(r('velocity'))]];
 const accel=[['acceleration',div(r('force'),r('mass'))]];
 const h=r('interval'),v=r('velocity'),x=r('position');
 const advance=(rate,acc)=>[['position',add(x,mul(rate,h))],['velocity',add(v,mul(acc,h))],['time',add(r('time'),h)]];
 if(method==='euler')return [start,accel,advance(v,r('acceleration'))];
 return [start,accel,[['midVelocity',add(v,mul(r('acceleration'),div(h,2)))]],[['midForce',net(r('midVelocity'))]],[['midAcceleration',div(r('midForce'),r('mass'))]],advance(r('midVelocity'),r('midAcceleration'))];
}
function reference({x0,v0,mass,forces},t){
 const F=forces.filter(f=>f.kind==='constant').reduce((s,f)=>s+f.value,0),b=-forces.filter(f=>f.kind==='linear').reduce((s,f)=>s+f.value,0);
 const a=F/mass,k=b/mass,z=k*t;
 if(k===0)return {position:x0+v0*t+a*t*t/2,velocity:v0+a*t};
 // Stable near zero; analytic constant-force + linear drag solution.
 const phi=Math.abs(z)<1e-4?1-z/2+z*z/6-z*z*z/24:-Math.expm1(-z)/z;
 const psi=Math.abs(z)<1e-4?0.5-z/6+z*z/24-z*z*z/120:(1-phi)/z;
 return {position:x0+v0*t*phi+a*t*t*psi,velocity:v0*Math.exp(-z)+a*t*phi};
}
function simulate(p){
 const {x0=0,v0=0,mass=2,duration=5,steps=10,method='midpoint',forces=[]}=p;
 if(![x0,v0,mass,duration].every(Number.isFinite)||mass<=0||duration<=0||!Number.isInteger(steps)||steps<1||steps>10000||!Array.isArray(forces)||forces.length>32)throw Error('Niepoprawne parametry (masa i czas > 0, kroki 1–10000)');
 const fs=forces.map((f,i)=>{if(!['constant','linear'].includes(f.kind)||!Number.isFinite(f.value)||f.kind==='linear'&&f.value>0)throw Error('Niepoprawna definicja siły');return {...f,key:'f'+i};});
 let state={position:x0,velocity:v0,mass,time:0,interval:duration/steps,force:0,acceleration:0,midVelocity:0,midForce:0,midAcceleration:0};for(const f of fs)state[f.key]=f.value;
 const phases=compile(fs,method),counts={operations:0,reads:0,writes:0,phases:0};
 const params={x0,v0,mass,forces:fs},rows=[];
 const record=()=>{const expected=reference(params,state.time),force=fs.reduce((s,f)=>s+(f.kind==='constant'?f.value:f.value*state.velocity),0);rows.push({time:state.time,position:state.position,velocity:state.velocity,force,acceleration:force/mass,expectedX:expected.position,expectedV:expected.velocity,errorX:state.position-expected.position,errorV:state.velocity-expected.velocity});};
 record();for(let i=0;i<steps;i++){for(const rules of phases){const result=R.execute(state,rules);state=result.state;for(const k of ['operations','reads','writes'])counts[k]+=result[k];counts.phases++;}record();}
 return {rows,counts,phases:phases.length,stability:duration/steps*(-fs.filter(f=>f.kind==='linear').reduce((s,f)=>s+f.value,0))/mass};
}
const api={compile,simulate,reference};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RELForces=api;
})(typeof globalThis!=='undefined'?globalThis:this);
