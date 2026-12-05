const REL_EXAMPLES = (()=>{
function make(vals,entities,defs,limits,facts){return ['VALUES '+vals.join(' '),...entities.map(x=>'ENTITY '+x),'',...Object.entries(defs).map(([name,fn])=>'DEFINE '+name+' = '+vals.flatMap(a=>vals.filter(b=>fn(a,b)).map(b=>a+':'+b)).join(' ')),'',...limits.map(([a,...v])=>'ALLOW '+a+' '+v.join(' ')),...facts.map(f=>f.join(' '))].join('\n');}
const jobs=['A','B','C','D','E','F'], order=[['A','before','B'],['B','before','C'],['C','before','F'],['D','before','E'],['E','before','F']], conflicts=[['A','different','D'],['B','different','E'],['C','different','E']];
let schedule=(n,more=false)=>make(Array.from({length:n},(_,i)=>String(i+1)),jobs,{before:(a,b)=>+a<+b,different:(a,b)=>a!==b},[],[...order,...conflicts,...(more?[['F','before','A']]:[])]);
let colors=(n)=>make(['red','blue',...(n===3?['green']:[])],['A','B','C','D','E','F'],{different:(a,b)=>a!==b},[],[['A','different','B'],['B','different','C'],['C','different','A'],['C','different','D'],['D','different','E'],['E','different','F'],['F','different','D'],['B','different','E']]);
let parity=()=>make(['0','1'],['A','B','C'],{opposite:(a,b)=>a!==b},[],[['A','opposite','B'],['B','opposite','C'],['C','opposite','A']]);
return {schedule,colors,parity};})();
if(typeof module!=='undefined')module.exports=REL_EXAMPLES;
