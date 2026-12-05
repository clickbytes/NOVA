/* REL core 0.1 — domain-independent finite undirected graph runtime.
   No coordinates, maze, target, distance, or path search in the model. */
(function(root){
'use strict';
function graph(adjacency){
  const n=adjacency.length;
  if(!n) throw Error('Empty graph');
  const adj=adjacency.map((row,u)=>{
    const a=Array.from(row); const seen=new Set();
    for(const v of a){if(!Number.isInteger(v)||v<0||v>=n||v===u||seen.has(v))throw Error('Invalid relation '+u+' → '+v);seen.add(v);}
    return Object.freeze(a);
  });
  const index=adj.map(a=>new Map(a.map((v,i)=>[v,i])));
  for(let u=0;u<n;u++)for(const v of adj[u])if(!index[v].has(u))throw Error('Non-reciprocal relation');
  return Object.freeze({n,edges:adj.reduce((s,a)=>s+a.length,0)/2,neighbors:u=>adj[u],degree:u=>adj[u].length,at:(u,i)=>adj[u][i],indexOf:(u,v)=>index[u].get(v)??-1});
}
function create(g,kind,start){
  if(!Number.isInteger(start)||start<0||start>=g.n)throw Error('Invalid initial state');
  if(kind!=='M0'&&kind!=='M1')throw Error('Unknown model');
  let current=start,incoming=-1,steps=0,reads=0,writes=0,rotors=kind==='M1'?new Uint32Array(g.n):null;
  function step(){
    const u=current,d=g.degree(u); reads++;
    if(!d)return null;
    let i;
    if(kind==='M0'){i=incoming===-1?0:(g.indexOf(u,incoming)+1)%d;if(incoming!==-1)reads++;}
    else {i=rotors[u];reads++;rotors[u]=(i+1)%d;writes++;}
    const v=g.at(u,i);reads++;
    if(kind==='M0')incoming=u;
    current=v;steps++;
    return {from:u,to:v,port:i};
  }
  return Object.freeze({kind,step,get current(){return current},get incoming(){return kind==='M0'?incoming:null},get steps(){return steps},get reads(){return reads},get writes(){return writes},get stateBytes(){return kind==='M1'?rotors.byteLength:0},rotorAt:u=>rotors?rotors[u]:null});
}
/* Observer is separate: goal recognition, history, budget and cycle checks.
   M1 cycle detection is deliberately omitted (requires full rotor state). */
function observe(g,kind,start,target,limit=100000,record=true){
  if(!Number.isInteger(target)||target<0||target>=g.n)throw Error('Invalid goal');
  const model=create(g,kind,start),visited=new Set([start]),seen=kind==='M0'?new Set():null,history=record?[start]:null;
  let status=start===target?'SOLVED':'READY',last=null;
  function advance(){
    if(status!=='READY'&&status!=='RUNNING')return false;
    if(model.steps>=limit){status='LIMIT';return false;}
    if(seen){const key=model.incoming+':'+model.current;if(seen.has(key)){status='CYCLE';return false;}seen.add(key);}
    last=model.step();if(!last){status='BLOCKED';return false;}
    visited.add(model.current);if(history)history.push(model.current);
    status=model.current===target?'SOLVED':'RUNNING';return true;
  }
  function run(max=limit+1){for(let i=0;i<max;i++)if(!advance())break;return status;}
  return {model,visited,history,advance,run,get last(){return last},get status(){return status}};
}
const api=Object.freeze({version:'0.1.0',graph,create,observe});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.REL=api;
})(typeof globalThis!=='undefined'?globalThis:this);
