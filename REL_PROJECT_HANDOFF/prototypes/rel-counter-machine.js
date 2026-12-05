/* REL U1 executable experiment: a two-counter machine encoded as state + relations.
   This is a domain-level interpreter over the generic snapshot rewrite executor. */
(function(root){'use strict';
const R=typeof module!=='undefined'&&module.exports?require('./rel-motion-core.js'):root.RELMotion;
const ref=R.ref,op=R.op,add=(a,b)=>op('add',a,b);
function validate(program){if(!Array.isArray(program)||!program.length)throw Error('INVALID_PROGRAM');for(let pc=0;pc<program.length;pc++){const i=program[pc];if(i.op==='inc'){if(!Number.isInteger(i.next)||i.next<0||i.next>=program.length)throw Error('INVALID_TARGET');}else if(i.op==='decjz'){if(!['c1','c2'].includes(i.counter)||![i.zero,i.nonzero].every(x=>Number.isInteger(x)&&x>=0&&x<program.length))throw Error('INVALID_INSTRUCTION');}else if(i.op!=='halt')throw Error('INVALID_INSTRUCTION');}}
function run(program,{c1=0,c2=0,pc=0,maxSteps=100000}={}){validate(program);if(![c1,c2,pc,maxSteps].every(Number.isSafeInteger)||c1<0||c2<0||pc<0||pc>=program.length||maxSteps<0)throw Error('INVALID_STATE');let s={c1,c2,pc,steps:0};
 while(s.steps<maxSteps){const ins=program[s.pc];if(ins.op==='halt')return {status:'HALT',state:s};let rules;
 if(ins.op==='inc')rules=[[ins.counter,add(ref(ins.counter),1)],['pc',ins.next]];
 else {const v=s[ins.counter];rules=v===0?[['pc',ins.zero]]:[[ins.counter,add(ref(ins.counter),-1)],['pc',ins.nonzero]];}
 const out=R.execute(s,rules);s={...out.state,steps:s.steps+1};}
 return {status:program[s.pc].op==='halt'?'HALT':'LIMIT',state:s};
}
const api={validate,run};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RELCounterMachine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
