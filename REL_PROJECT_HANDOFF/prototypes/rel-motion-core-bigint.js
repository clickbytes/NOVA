/* REL motion experiment: generic simultaneous relational rewrite executor.
   No domain names or physics formulas in the executor. */
(function(root){
'use strict';
const ref=name=>({ref:name});
const op=(name,...args)=>({op:name,args});
const operations=Object.freeze({add:(a,b)=>a+b,multiply:(a,b)=>a*b,divide:(a,b)=>a/b,equal:(a,b)=>a===b});
function execute(state,rules){
  let reads=0,operationsCount=0; const snapshot={...state},next={...state}; const targets=new Set();
  function evaluate(e){if(typeof e==='boolean')return e;if(typeof e==='number'&&Number.isFinite(e))return e;if(typeof e==='bigint')return e;
    if(e&&Object.hasOwn(e,'ref')){if(!Object.hasOwn(snapshot,e.ref))throw Error('Unknown relation: '+e.ref);reads++;return snapshot[e.ref];}
    if(!e||!Array.isArray(e.args))throw Error('Invalid expression');
    if(e.op==='choose'&&e.args.length===3){const condition=evaluate(e.args[0]);if(typeof condition!=='boolean')throw Error('Condition must be boolean');operationsCount++;return evaluate(e.args[condition?1:2]);}
    if(!Object.hasOwn(operations,e.op)||!Array.isArray(e.args)||e.args.length!==2)throw Error('Invalid expression');
    const values=e.args.map(evaluate);operationsCount++;const result=operations[e.op](...values);if(typeof result==='number'&&!Number.isFinite(result))throw Error('Non-finite result');return result;
  }
  for(const [key,expr] of rules){if(!Object.hasOwn(snapshot,key)||targets.has(key))throw Error('Invalid target: '+key);targets.add(key);next[key]=evaluate(expr);}
  return {state:next,reads,operations:operationsCount,writes:rules.length};
}
const add=(a,b)=>op('add',a,b),mul=(a,b)=>op('multiply',a,b),div=(a,b)=>op('divide',a,b),eq=(a,b)=>op('equal',a,b),choose=(c,y,n)=>op('choose',c,y,n);
const x=ref('position'),v=ref('velocity'),a=ref('acceleration'),t=ref('time'),h=ref('interval');
const definitions={uniform:[['time',add(t,h)],['position',add(x,mul(v,h))]],euler:[['time',add(t,h)],['position',add(x,mul(v,h))],['velocity',add(v,mul(a,h))]],corrected:[['time',add(t,h)],['position',add(x,mul(add(v,div(mul(a,h),2)),h))],['velocity',add(v,mul(a,h))]]};
function simulate({x0=0,v0=2,acceleration=2,duration=5,steps=5,model='corrected'}){
  if(!Number.isInteger(steps)||steps<1||steps>10000||!Number.isFinite(duration)||duration<=0||![x0,v0,acceleration].every(Number.isFinite)||!Object.hasOwn(definitions,model))throw Error('Invalid parameters');
  let state={position:x0,velocity:v0,acceleration:model==='uniform'?0:acceleration,time:0,interval:duration/steps};let rows=[{...state,expected:x0,error:0}],counts={reads:0,operations:0,writes:0};
  for(let i=0;i<steps;i++){const r=execute(state,definitions[model]);state=r.state;for(const k of Object.keys(counts))counts[k]+=r[k];const expected=x0+v0*state.time+0.5*state.acceleration*state.time**2;rows.push({...state,expected,error:state.position-expected});}
  return {rows,counts};
}
const api={ref,op,execute,definitions,simulate,add,mul,div,eq,choose};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RELMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
