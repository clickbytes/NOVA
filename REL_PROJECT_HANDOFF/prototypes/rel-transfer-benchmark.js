/* Frozen transfer benchmark: compare existing REL prototypes with independent oracles.
   Metrics are domain-specific and intentionally not collapsed into one score. */
const graph=require('./rel-core.js');
const constraints=require('./rel-constraints-core.js');
const logic=require('./rel-logic-core.js');
const motion=require('./rel-motion-core.js');
const forces=require('./rel-forces-model.js');
function bfs(adj,start,goal){let q=[start],seen=new Set(q),checks=0;for(let i=0;i<q.length;i++)for(const v of adj[q[i]]){checks++;if(v===goal)return {found:true,checks};if(!seen.has(v)){seen.add(v);q.push(v);}}return {found:seen.has(goal),checks};}
function constraintsCase(){const src='VALUES red blue\nENTITY A\nENTITY B\nDEFINE SAME = red:red blue:blue\nA SAME B';const p=constraints.parse(src),r=constraints.solve(p);return {result:r.status==='SAT'&&r.verified,metrics:r.metrics,oracle:constraints.verify(p,r.solution)};}
function logicCase(){const r=logic.synthesize(2,'1110'),truth=r.best[logic.signature('0001')],vectors=[[0,0],[0,1],[1,0],[1,1]],observed=truth?vectors.map(input=>logic.evaluate(truth,input,'1110')):[],expected=vectors.map(([a,b])=>a&b),ok=!!truth&&observed.every((v,i)=>v===expected[i]);return {result:ok,checks:r.checks,reachable:r.reachable,target:'AND',vectors:vectors.map((input,i)=>({input,expected:expected[i],observed:observed[i]}))};}
function motionCase(){const state={position:0,velocity:2,time:0},rule=[['position',motion.op('add',motion.ref('position'),motion.op('multiply',motion.ref('velocity'),3))],['time',3]],r=motion.execute(state,rule);return {result:r.state.position===6&&r.state.time===3&&state.position===0,operations:r.operations,reads:r.reads,writes:r.writes};}
function forcesCase(){const p={mass:2,v0:10,duration:5,steps:100,method:'midpoint',forces:[{kind:'linear',value:-1}]},r=forces.simulate(p),exact=forces.reference(p,5);return {result:Math.abs(r.rows.at(-1).velocity-exact.velocity)<.001,operations:r.counts.operations,errorV:r.rows.at(-1).errorV};}
function graphCase(){const adj=[[1],[0,2],[1,3],[2]],expected=bfs(adj,0,3),g=graph.graph(adj),o=graph.observe(g,'M1',0,3,100),status=o.run(),relFound=status==='SOLVED'&&o.visited.has(3);return {result:relFound===expected.found,oracle:expected.found,relFound,status,baselineChecks:expected.checks,relSteps:o.model.steps,relReads:o.model.reads,relWrites:o.model.writes};}
const cases=[['graph reachability',graphCase],['finite-domain constraints',constraintsCase],['Boolean synthesis',logicCase],['snapshot transformation',motionCase],['linear-drag integration',forcesCase]];
for(const [name,fn] of cases){const r=fn();console.log(JSON.stringify({name,...r}));if(!r.result)process.exitCode=1;}
