/* REL abstraction experiment. No arithmetic or graph-specific instructions. */
(function(root){
'use strict';
const MAX=4096, WINDOW=10;
const atom=s=>({a:s}), ref=id=>({r:id});
const key=t=>t.r===undefined?'a:'+t.a:'r:'+t.r;
const eq=(a,b)=>a!==undefined&&b!==undefined&&key(a)===key(b);
const same=(a,b)=>a.length===b.length&&a.every((t,i)=>eq(t,b[i]));
function tokenize(s){const a=s.trim()?s.trim().split(/\s+/):[]; if(a.length>MAX)throw Error('Limit: '+MAX+' tokenów.');if(!a.length)throw Error('Podaj co najmniej jeden token.');return a.map(atom)}
function matches(s,i,p){return i+p.length<=s.length&&p.every((t,j)=>eq(t,s[i+j]));}
function occurrences(s,p){let out=[];for(let i=0;i+p.length<=s.length;){if(matches(s,i,p)){out.push(i);i+=p.length}else i++}return out}
function rhs(d){return d.kind==='run'?Array.from({length:d.count},()=>d.body).flat():d.body}
function dependencies(tokens,defs,seen=new Set()){for(const t of tokens){if(t.r===undefined||seen.has(t.r))continue;const d=defs.get(t.r);if(!d)throw Error('Nieznana abstrakcja');seen.add(t.r);dependencies(d.body,defs,seen)}return seen}
function defCost(d){return 1+d.body.length+(d.kind==='run'?2:0)} // name + rhs token slots + repeat marker/count
function cost(tokens,defs){return tokens.length+[...dependencies(tokens,defs)].reduce((s,id)=>s+defCost(defs.get(id)),0)}
function expand(tokens,defs,limit=MAX){let out=[];function visit(ts,stack){for(const t of ts){if(t.r===undefined){out.push(t);if(out.length>limit)throw Error('Limit rozwinięcia');continue}if(stack.has(t.r))throw Error('Cykl definicji');const d=defs.get(t.r);if(!d)throw Error('Nieznany symbol');let next=new Set(stack);next.add(t.r);for(let i=0;i<(d.kind==='run'?d.count:1);i++)visit(d.body,next)}}visit(tokens,new Set());return out}
function replace(s,p,positions,id){let result=[],last=0;for(const i of positions){result.push(...s.slice(last,i),ref(id));last=i+p.length}result.push(...s.slice(last));return result}
function discover(s,defs,nextId){let best=null, rejected=null, checked=0;const before=cost(s,defs), seen=new Set(), active=dependencies(s,defs);
 function consider(d,p,existing=false){const k=(existing?'old:'+d.id+':'+JSON.stringify(p.map(key)):d.kind+':'+d.count+':'+JSON.stringify(d.body.map(key)));if(seen.has(k))return;seen.add(k);checked++;const positions=occurrences(s,p);if(!positions.length||(!existing&&d.kind==='seq'&&positions.length<2))return;const map=existing?defs:new Map([...defs,[d.id,d]]);const result=replace(s,p,positions,d.id);const after=cost(result,map);let c={d,p,positions,result,before,after,gain:before-after,existing};const better=(x,y)=>!y||x.gain>y.gain||(x.gain===y.gain&&(x.p.length>y.p.length||(x.p.length===y.p.length&&x.existing&&!y.existing)));if(c.gain>0){if(better(c,best))best=c}else if(better(c,rejected))rejected=c;}
 // All library definitions are immutable and may refer only to earlier IDs.
 for(const d of defs.values()){let patterns=[rhs(d)];try{const p=expand([ref(d.id)],defs);if(!same(patterns[0],p))patterns.push(p)}catch{}for(const p of patterns)if(p.length>1)consider(d,p,true)}
 // Bounded search for repeated substrings and maximal tandem repeats.
 for(let l=1;l<=Math.min(WINDOW,s.length);l++){const groups=new Map();for(let i=0;i+l<=s.length;i++){const p=s.slice(i,i+l), k=JSON.stringify(p.map(key));if(l>=2){const g=groups.get(k);if(g)g.n++;else groups.set(k,{p,n:1})}if(i>=l&&matches(s,i-l,p))continue;let count=1;while(matches(s,i+count*l,p))count++;if(count>=2)consider({id:nextId,kind:'run',body:p,count},s.slice(i,i+count*l));}if(l>=2)for(const g of groups.values())if(g.n>=2)consider({id:nextId,kind:'seq',body:g.p,count:1},g.p)}
 return {best,rejected,checked,active:active.size};
}
class Engine{constructor(text,library=[]){this.original=tokenize(text);this.tokens=this.original.slice();this.defs=new Map(library.map(d=>[d.id,d]));this.nextId=Math.max(0,...this.defs.keys())+1;this.history=[];this.checked=0;this.baseline=cost(this.tokens,this.defs);this.scan=null;}
 inspect(){return this.scan||(this.scan=discover(this.tokens,this.defs,this.nextId))}
 step(){const scan=this.inspect();this.checked+=scan.checked;const c=scan.best;if(!c)return false;const prev=this.tokens;const map=new Map(this.defs);if(!c.existing)map.set(c.d.id,c.d);if(!same(expand(c.result,map),this.original))throw Error('Naruszenie równoważności');this.defs=map;this.tokens=c.result;if(!c.existing)this.nextId++;this.history.push({...c,previous:prev,checked:scan.checked});this.scan=null;return true}
 run(max=128){let i=0;while(i<max&&this.step())i++;return i}
 verify(){return same(expand(this.tokens,this.defs),this.original)}
 active(){return dependencies(this.tokens,this.defs)}
 size(){return cost(this.tokens,this.defs)}
 library(){return [...this.defs.values()]}
 serialize(){return JSON.stringify({root:this.tokens,definitions:this.library().filter(d=>this.active().has(d.id))})}
}
root.RelAbstraction={Engine,tokenize,expand,defCost,MAX,WINDOW,key};if(typeof module!=='undefined')module.exports=root.RelAbstraction;
})(typeof globalThis!=='undefined'?globalThis:this);
