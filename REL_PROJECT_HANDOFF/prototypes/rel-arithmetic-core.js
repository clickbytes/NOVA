/* REL experiments 012–016. The previous synthesis kernel is unchanged.
   New generic composition adapters: multi-output tables, serial connection,
   repeated transformation. No named arithmetic gates in the synthesis kernel. */
(function(root){'use strict';
const R=typeof module!=='undefined'&&module.exports?require('./rel-logic-core.js'):root.RELLogic;
function compile(n, primitive, targets, library=[]){
  const s=R.synthesize(n,primitive,library), nodes=[], intern=new Map();
  function get(key,obj){if(intern.has(key))return intern.get(key);let id=nodes.length;nodes.push(obj);intern.set(key,id);return id;}
  const outputs=targets.map(t=>{R.validate(t,2**n);const e=s.best[R.signature(t)];if(!e)throw Error('Nieosiągalna sygnatura '+t);const c=R.circuit(e,library), map=new Map();for(const v of c.nodes){if(v.input!==undefined)map.set(v.id,get('i'+v.input,{input:v.input}));else {let a=map.get(v.args[0]),b=map.get(v.args[1]); // canonicalize only for symmetric primitive
  if(primitive[1]===primitive[2]&&a>b)[a,b]=[b,a];map.set(v.id,get('t'+a+','+b,{args:[a,b]}));}}return map.get(c.output);});
  const exprs=targets.map(t=>R.format(s.best[R.signature(t)]));
  const gates=nodes.filter(v=>v.args).length;
  function run(values, stats){if(values.length!==n||values.some(v=>v!==0&&v!==1))throw Error('Niepoprawne wejście');const a=[];for(const v of nodes)a.push(v.input!==undefined?values[v.input]:+primitive[2*a[v.args[0]]+a[v.args[1]]]);if(stats){stats.gates+=gates;stats.cells++;}return outputs.map(i=>a[i]);}
  for(let i=0;i<2**n;i++){const inp=Array.from({length:n},(_,j)=>(i>>(n-1-j))&1);if(run(inp).some((v,j)=>v!==+targets[j][i]))throw Error('Błąd weryfikacji obwodu');}
  return {n,targets,nodes,outputs,gates,exprs,checks:s.checks,run};
}
function discover(primitive='1110'){
 const s=R.synthesize(2,primitive), lib=s.events.map(e=>R.learn(s,e.bits,'R'+e.bits)).filter(Boolean);
 // The task supplies these behaviours. The kernel discovers circuits, not the desired behaviour itself.
 const half=compile(2,primitive,['0110','0001']);
 const fullPlain=compile(3,primitive,['01101001','00010111']);
 const fullLib=compile(3,primitive,['01101001','00010111'],lib);
 return {half,fullPlain,fullLib,full:fullPlain.gates<=fullLib.gates?fullPlain:fullLib,library:lib,primitive};
}
// Generic serial transducer: two external streams and one feedback state.
function serial(cell,left,right,initial=0,stats={gates:0,cells:0},trace=false){
 if(left.length!==right.length)throw Error('Strumienie muszą mieć tę samą długość');let feedback=initial;const output=[],steps=[];
 for(let i=0;i<left.length;i++){const before=feedback,[out,next]=cell.run([left[i],right[i],feedback],stats);output.push(out);feedback=next;if(trace)steps.push({i,a:left[i],b:right[i],before,out,next});}
 return {output,feedback,steps,stats};
}
const bits=(n,width=0)=>{n=BigInt(n);if(n<0n)throw Error('Tylko liczby naturalne');return n.toString(2).padStart(width,'0').split('').reverse().map(Number);};
const value=a=>BigInt('0b'+(a.slice().reverse().join('')||'0'));
function normalize(a){let b=a.slice();while(b.length>1&&b.at(-1)===0)b.pop();return b.length?b:[0];}
function add(cell,a,b,stats={gates:0,cells:0},trace=false){const w=Math.max(a.length,b.length), l=Array.from({length:w},(_,i)=>a[i]||0),r=Array.from({length:w},(_,i)=>b[i]||0);const t=serial(cell,l,r,0,stats,trace);return {...t,bits:normalize([...t.output,t.feedback])};}
// General repetition over an associative operation. Count is supplied as a bit stream.
function repeat(op,identity,item,count,method='binary',stats={calls:0}){let result=identity;
 const call=(a,b)=>{stats.calls++;return op(a,b);};
 if(method==='linear'){let n=value(count);if(n>100000n)throw Error('Limit demonstracji liniowej: 100000 powtórzeń');while(n-->0n)result=call(result,item);}
 else if(method==='binary'){const c=normalize(count);for(let i=c.length-1;i>=0;i--){if(i!==c.length-1)result=call(result,result);if(c[i])result=call(result,item);}}
 else throw Error('Nieznana strategia');return result;}
function calculate(cell,kind,a,b,method='binary'){
 const stats={gates:0,cells:0,calls:0,innerCalls:0}, plus=(x,y)=>add(cell,x,y,stats).bits;
 let result,trace=[];
 if(kind==='add'){let r=add(cell,a,b,stats,true);result=r.bits;trace=r.steps;}
 else if(kind==='multiply')result=repeat(plus,[0],a,b,method,stats);
 else if(kind==='power'){const times=(x,y)=>{const inner={calls:0};let r=repeat(plus,[0],x,y,'binary',inner);stats.innerCalls+=inner.calls;return r;};result=repeat(times,[1],a,b,method,stats);}
 else throw Error('Nieznana transformacja');return {bits:result,stats,trace};
}
const api={compile,discover,serial,bits,value,normalize,add,repeat,calculate};root.RELArithmetic=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
