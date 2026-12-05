/* REL experimental finite-domain kernel. No domain-specific operations. */
(function(root){
'use strict';
const pc=x=>{let n=0;while(x){x&=x-1;n++}return n};
function parse(text){
 let values=[], entities=[], defs={}, facts=[], limits=[];
 for(let [i,line] of text.split('\n').entries()){
  line=line.trim();if(!line||line.startsWith('#'))continue;
  let t=line.split(/\s+/), cmd=t.shift(), fail=m=>{throw Error('Linia '+(i+1)+': '+m)};
  if(cmd==='VALUES'){if(values.length)fail('Powtórzone VALUES');values=t;if(new Set(t).size!==t.length||t.length<1||t.length>8)fail('1–8 różnych wartości');}
  else if(cmd==='ENTITY'){if(t.length!==1||entities.includes(t[0]))fail('Wymagany unikalny identyfikator');entities.push(t[0]);}
  else if(cmd==='DEFINE'){let name=t.shift();if(!name||t.shift()!=='='||Object.hasOwn(defs,name))fail('DEFINE nazwa = a:b ...');defs[name]=t.map(s=>{let p=s.split(':');if(p.length!==2)fail('Para a:b');return p});}
  else if(cmd==='ALLOW'){let a=t.shift();limits.push([a,t]);}
  else {if(t.length!==2)fail('Oczekiwano: byt relacja byt');facts.push([cmd,...t]);}
 }
 if(!values.length||!entities.length||entities.length>10)throw Error('Wymagane VALUES i 1–10 bytów');
 const vi=v=>{let x=values.indexOf(v);if(x<0)throw Error('Nieznana wartość: '+v);return x}, ei=v=>{let x=entities.indexOf(v);if(x<0)throw Error('Nieznany byt: '+v);return x};
 const m=values.length,n=entities.length, all=(1<<m)-1;
 let matrices=Object.create(null);for(let [name,pairs] of Object.entries(defs)){let r=Array(m).fill(0);for(let [a,b] of pairs)r[vi(a)]|=1<<vi(b);matrices[name]=r;}
 let dom=Array(n).fill(all);for(let [a,vs] of limits){let mask=0;for(let v of vs)mask|=1<<vi(v);dom[ei(a)]&=mask;}
 let rel=Array.from({length:n},()=>Array.from({length:n},()=>Array(m).fill(all)));
 function transpose(r){let q=Array(m).fill(0);for(let a=0;a<m;a++)for(let b=0;b<m;b++)if(r[a]&(1<<b))q[b]|=1<<a;return q;}
 for(let [a,name,b] of facts){let i=ei(a),j=ei(b),r=matrices[name];if(!r)throw Error('Nieznana relacja: '+name);if(i===j){for(let v=0;v<m;v++)if(!(r[v]&(1<<v)))dom[i]&=~(1<<v);continue;}let q=transpose(r);for(let v=0;v<m;v++){rel[i][j][v]&=r[v];rel[j][i][v]&=q[v];}}
 return {values,entities,defs,matrices,facts,dom,rel,n,m,all};
}
function solve(p, compose=true, budget=2000000){
 const {n,m,entities,values}=p, metrics={checks:0,branches:0,nodes:0,removed:0,derived:0,rounds:0}, events=[];let capped=false, rootDomains=null, solution=null;
 const start=Date.now();
 function tick(){if(++metrics.checks>budget){capped=true;throw Error('LIMIT')}}
 function log(type,text,dom,extra={}){if(events.length<600)events.push({type,text,domains:dom.slice(),...extra});}
 function clone(s){return {dom:s.dom.slice(),rel:s.rel.map(row=>row.map(r=>r.slice()))};}
 function vals(mask){return values.filter((_,k)=>mask&(1<<k)).join(', ')||'∅';}
 function filter(s,i,j,k){let r=s.rel[i][j],a=s.rel[i][k],b=s.rel[k][j],out=r.slice(),removed=0;for(let x=0;x<m;x++){
  let mask=0;if(s.dom[i]&(1<<x)){for(let y=0;y<m;y++){tick();if((a[x]&s.dom[k])&(1<<y))mask|=b[y];}mask&=s.dom[j];}
  out[x]&=mask;removed+=pc(r[x]&s.dom[j])-pc(out[x]);
 }
 if(!out.some((v,x)=>v!==r[x]))return false;
 s.rel[i][j]=out;let inv=Array(m).fill(0);for(let x=0;x<m;x++)for(let y=0;y<m;y++){tick();if(out[x]&(1<<y))inv[y]|=1<<x;}s.rel[j][i]=inv;
 if(removed>0){metrics.derived++;log('derive',`${entities[i]} ↔ ${entities[j]}: kompozycja przez ${entities[k]} ogranicza relację (${removed} par mniej).`,s.dom,{i,j,k,table:out.slice()});}return true;
 }
 function propagate(s){let change=true;while(change){metrics.rounds++;change=false;
  if(s.dom.some(d=>!d)){log('conflict','Sprzeczność: pusta dziedzina.',s.dom);return false;}
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j){let old=s.dom[i],next=old;for(let x=0;x<m;x++)if(old&(1<<x)){tick();if(!(s.rel[i][j][x]&s.dom[j]))next&=~(1<<x);}
   if(next!==old){s.dom[i]=next;metrics.removed+=pc(old)-pc(next);change=true;log('restrict',`${entities[i]}: ${vals(old)} → ${vals(next)} (zgodność z ${entities[j]}).`,s.dom,{i,j});if(!next){log('conflict','Sprzeczność: brak dopuszczalnej wartości dla '+entities[i]+'.',s.dom);return false;}}
  }
  if(compose)for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=0;k<n;k++)if(k!==i&&k!==j){if(filter(s,i,j,k))change=true;}
 }return true;}
 function search(s,depth){metrics.nodes++;if(!propagate(s)){if(depth===0)rootDomains=s.dom.slice();return false;}if(depth===0)rootDomains=s.dom.slice();let i=-1;for(let j=0;j<n;j++)if(pc(s.dom[j])>1&&(i<0||pc(s.dom[j])<pc(s.dom[i])))i=j;
 if(i<0){solution=s.dom.map(d=>values[Math.log2(d)]);log('solution','Wszystkie byty mają zgodne wartości.',s.dom);return true;}
 for(let x=0;x<m;x++)if(s.dom[i]&(1<<x)){metrics.branches++;let q=clone(s);q.dom[i]=1<<x;log('branch',`Próba: ${entities[i]} = ${values[x]} (poziom ${depth+1}).`,q.dom,{i});if(search(q,depth+1))return true;log('backtrack','Cofnięcie próby: '+entities[i]+' = '+values[x],s.dom,{i});}return false;}
 let ok=false;log('start','Stan początkowy: wszystkie dopuszczalne wartości.',p.dom);try{ok=search(clone(p),0);}catch(e){if(!capped)throw e;log('limit','Osiągnięto limit kosztu.',rootDomains||p.dom);}
 const verified=!!solution&&verify(p,solution);if(ok&&!verified)throw Error('Błąd weryfikacji');
 return {status:capped?'LIMIT':ok?'SAT':'UNSAT',metrics,events,rootDomains:rootDomains||p.dom,solution,verified,ms:Date.now()-start};
}
function verify(p,s){return s.length===p.n&&s.every((v,i)=>{let x=p.values.indexOf(v);return x>=0&&(p.dom[i]&(1<<x))})&&p.facts.every(([a,r,b])=>!!(p.matrices[r][p.values.indexOf(s[p.entities.indexOf(a)])]&(1<<p.values.indexOf(s[p.entities.indexOf(b)]))));}
function patterns(p){let groups=new Map();for(let [a,r,b] of p.facts){let key=p.matrices[r].join(',');if(!groups.has(key))groups.set(key,{names:new Set(),uses:[],pairs:p.matrices[r].reduce((x,y)=>x+pc(y),0)});let g=groups.get(key);g.names.add(r);g.uses.push([a,b]);}return [...groups.values()].map(g=>({...g,names:[...g.names]})).filter(g=>g.uses.length>1);}
root.REL={parse,solve,verify,patterns};if(typeof module!=='undefined')module.exports=root.REL;
})(typeof globalThis!=='undefined'?globalThis:this);
