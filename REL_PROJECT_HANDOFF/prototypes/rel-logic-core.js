/* REL finite behavioural synthesis. No named logical gates in the kernel. */
(function(root){'use strict';
function validate(bits,n){if(typeof bits!=='string'||bits.length!==n||/[^01]/.test(bits))throw Error('Oczekiwano '+n+' bitów (0 lub 1).');return bits;}
function signature(bits){return [...bits].reduce((s,b,i)=>s|(+b<<i),0);}
function text(s,n){return Array.from({length:2**n},(_,i)=>(s>>i)&1).join('');}
function apply(bits,a,b,mask){return ((bits[0]==='1'?(~a&~b):0)|(bits[1]==='1'?(~a&b):0)|(bits[2]==='1'?(a&~b):0)|(bits[3]==='1'?(a&b):0))&mask;}
function inputs(n){return Array.from({length:n},(_,j)=>signature(Array.from({length:2**n},(_,r)=>(r>>(n-j-1))&1).join('')));}
function synthesize(n,primitive,library=[]){
 if(![2,3].includes(n))throw Error('Obsługiwane są 2 lub 3 wejścia.');validate(primitive,4);
 const mask=(1<<(2**n))-1, count=mask+1, best=Array(count).fill(null), done=[], settled=new Set(), events=[];
 const ops=[{name:'T',bits:primitive},...library.map(m=>({name:m.name,bits:validate(m.bits,4)}))];let checks=0,updates=0;
 inputs(n).forEach((s,i)=>best[s]={sig:s,cost:0,input:i});
 function offer(a,b){for(const op of ops){checks++;const s=apply(op.bits,a.sig,b.sig,mask),c=1+a.cost+b.cost;if(!settled.has(s)&&(!best[s]||c<best[s].cost)){best[s]={sig:s,cost:c,op:op.name,args:[a,b]};updates++;}}}
 while(true){let v=null;for(const b of best)if(b&&!settled.has(b.sig)&&(!v||b.cost<v.cost))v=b;if(!v)break;settled.add(v.sig);done.push(v);events.push({bits:text(v.sig,n),cost:v.cost,expression:format(v)});for(const q of done){offer(v,q);if(v!==q)offer(q,v);}}
 return {n,best,events,checks,updates,reachable:done.length,primitive,library};
}
function format(e){return e.input!==undefined?'ABC'[e.input]:e.op+'('+format(e.args[0])+', '+format(e.args[1])+')';}
function evaluate(e,values,primitive,library=[]){if(e.input!==undefined)return values[e.input];const a=evaluate(e.args[0],values,primitive,library),b=evaluate(e.args[1],values,primitive,library);const op=e.op==='T'?primitive:library.find(m=>m.name===e.op)?.bits;if(!op)throw Error('Nieznana definicja: '+e.op);return +op[2*a+b];}
function learn(result,bits,name){validate(bits,4);if(result.n!==2||result.library.length)throw Error('Definicja musi pochodzić z bazowej syntezy dwuargumentowej.');const expr=result.best[signature(bits)];if(!expr||expr.cost===0||bits===result.primitive)return null;return {name,bits,expr};}
function circuit(expr,library=[]){const nodes=[],intern=new Map();let calls=0n;function visit(e,bindings=null){if(e.input!==undefined)return bindings?bindings[e.input]:get('I'+e.input,{input:e.input});const a=visit(e.args[0],bindings),b=visit(e.args[1],bindings);if(e.op==='T')return get('T:'+a+':'+b,{op:'T',args:[a,b]});const m=library.find(m=>m.name===e.op);if(!m)throw Error('Brak definicji '+e.op);return visit(m.expr,[a,b]);}function get(k,v){if(intern.has(k))return intern.get(k);let id=nodes.length;nodes.push({id,...v});intern.set(k,id);return id;}
 const output=visit(expr); // cost of fully inlined tree, including duplicated arguments
 const count=(e,w)=>{if(e.input!==undefined)return w[e.input];const a=count(e.args[0],w),b=count(e.args[1],w);return e.op==='T'?1n+a+b:count(library.find(m=>m.name===e.op).expr,[a,b]);};calls=count(expr,[0n,0n,0n]);
 // Remove dead gates created by a macro that ignores one of its arguments.
 const live=new Set();function mark(i){if(live.has(i))return;live.add(i);nodes[i].args?.forEach(mark);}mark(output);
 return {nodes:nodes.filter(v=>live.has(v.id)),output,treeCalls:calls.toString(),gates:nodes.filter(v=>live.has(v.id)&&v.op).length};}
function verifyCircuit(c,n,primitive,target){return Array.from({length:2**n},(_,r)=>{const a=[];for(const v of c.nodes)a[v.id]=v.input!==undefined?(r>>(n-1-v.input))&1:+primitive[2*a[v.args[0]]+a[v.args[1]]];return a[c.output];}).join('')===target;}
root.RELLogic={validate,signature,text,apply,inputs,synthesize,format,evaluate,learn,circuit,verifyCircuit};if(typeof module!=='undefined')module.exports=root.RELLogic;
})(typeof globalThis!=='undefined'?globalThis:this);
