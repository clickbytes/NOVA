from collections import defaultdict, deque
from dataclasses import dataclass
from functools import lru_cache
from itertools import permutations

@dataclass(frozen=True)
class Edge:
    src: int
    dst: int
    guard: tuple = ()  # (bit, required value)
    write: tuple = ()  # (bit, new value)

def explicit(edges, start, initial=0):
    out=defaultdict(list)
    for e in edges: out[e.src].append(e)
    seen={(start,initial)}; q=deque(seen); checks=0
    while q:
        v,b=q.popleft()
        for e in out[v]:
            checks+=1
            if not all(((b>>i)&1)==x for i,x in e.guard): continue
            c=b
            for i,x in e.write: c=(c&~(1<<i))|(x<<i)
            if (e.dst,c) not in seen: seen.add((e.dst,c)); q.append((e.dst,c))
    return seen,checks

class BDD:
    def __init__(self,n):
        self.n=n; self.nodes=[(n,0,0),(n,1,1)]; self.unique={}; self.calls=0
    def mk(self,i,l,h):
        if l==h:return l
        k=(i,l,h)
        if k not in self.unique: self.unique[k]=len(self.nodes);self.nodes.append(k)
        return self.unique[k]
    def literal(self,i,x): return self.mk(i,0,1) if x else self.mk(i,1,0)
    @lru_cache(None)
    def apply(self,op,a,b):
        self.calls+=1
        if a<2 and b<2:return int((a and b) if op=='and' else (a or b))
        if a==b:return a
        if op=='and':
            if not a or not b:return 0
            if a==1:return b
            if b==1:return a
        else:
            if a==1 or b==1:return 1
            if not a:return b
            if not b:return a
        i=min(self.nodes[a][0],self.nodes[b][0])
        al,ah=self.nodes[a][1:] if self.nodes[a][0]==i else (a,a)
        bl,bh=self.nodes[b][1:] if self.nodes[b][0]==i else (b,b)
        return self.mk(i,self.apply(op,al,bl),self.apply(op,ah,bh))
    @lru_cache(None)
    def exists(self,a,i):
        if a<2 or self.nodes[a][0]>i:return a
        j,l,h=self.nodes[a]
        if j==i:return self.apply('or',l,h)
        return self.mk(j,self.exists(l,i),self.exists(h,i))
    def assign(self,a,i,x):return self.apply('and',self.exists(a,i),self.literal(i,x))
    def exact(self,b):
        a=1
        for i in reversed(range(self.n)):a=self.mk(i,0,a) if (b>>i)&1 else self.mk(i,a,0)
        return a
    @lru_cache(None)
    def count(self,a,level=0):
        if a<2:return a*(1<<(self.n-level))
        i,l,h=self.nodes[a];return (1<<(i-level))*(self.count(l,i+1)+self.count(h,i+1))
    def live(self,roots):
        s=set();q=list(roots)
        while q:
            a=q.pop()
            if a<2 or a in s:continue
            s.add(a);q.extend(self.nodes[a][1:])
        return len(s)
    def accepts(self,a,b):
        while a>=2:
            i,l,h=self.nodes[a];a=h if (b>>i)&1 else l
        return bool(a)

def symbolic(edges,start,n,initial=0):
    m=BDD(n); out=defaultdict(list)
    for e in edges:out[e.src].append(e)
    roots=defaultdict(int,{start:m.exact(initial)});q=deque([start]);pending={start};checks=0
    while q:
        v=q.popleft();pending.remove(v)
        for e in out[v]:
            checks+=1;a=roots[v]
            for i,x in e.guard:a=m.apply('and',a,m.literal(i,x))
            for i,x in e.write:a=m.assign(a,i,x)
            new=m.apply('or',roots[e.dst],a)
            if new!=roots[e.dst]:
                roots[e.dst]=new
                if e.dst not in pending:q.append(e.dst);pending.add(e.dst)
    return m,roots,checks

def verify(edges,n,start=0,initial=0):
    states,c=explicit(edges,start,initial); m,r,d=symbolic(edges,start,n,initial)
    assert sum(m.count(x) for x in r.values())==len(states)
    assert all(m.accepts(r[v],b) for v,b in states)
    return states,c,m,r,d

def chain(n):return [Edge(i,i+1,write=((i,x),)) for i in range(n) for x in (0,1)]

def equality(n, interleaved):
    m=BDD(2*n);r=1
    for i in range(n):
        a,b=(2*i,2*i+1) if interleaved else (i,n+i)
        eq=m.apply('or',*[m.apply('and',m.literal(a,x),m.literal(b,x)) for x in (0,1)])
        r=m.apply('and',r,eq)
    assert m.count(r)==1<<n
    return m.live([r]),len(m.nodes)-2,m.calls

def signed_diamonds(n):
    # Each stage has two parallel alternatives, with +1 and -1 weights.
    paths=1; signed=1; support=True
    for _ in range(n):
        paths=paths+paths; signed=signed-signed; support=support or support
    return paths,signed,support

def hamilton_edges(n,links):
    return [Edge(a,b,((b,0),),((b,1),)) for a,b in links]

def witness(edges,start,n,initial,target_guard):
    # Generic symbolic breadth-first layers; target_guard maps a vertex to required bits, or None.
    m=BDD(n); layers=[{start:m.exact(initial)}];checks=0
    def choose(a):
        assert a
        b=0
        while a>=2:
            i,l,h=m.nodes[a]
            if l:a=l
            else:b|=1<<i;a=h
        return b
    def restrict(a,guard):
        for i,x in guard:a=m.apply('and',a,m.literal(i,x))
        return a
    while True:
        cur=layers[-1]; goal=None
        for v,a in sorted(cur.items()):
            g=target_guard(v)
            if g is not None and (r:=restrict(a,g)):
                goal=(v,choose(r));break
        if goal:break
        nxt=dict(cur)
        for e in edges:
            if not cur.get(e.src,0):continue
            checks+=1;a=restrict(cur[e.src],e.guard)
            for i,x in e.write:a=m.assign(a,i,x)
            nxt[e.dst]=m.apply('or',nxt.get(e.dst,0),a)
        nxt={v:r for v,r in nxt.items() if r}
        if nxt==cur:return None,checks,len(layers)
        layers.append(nxt)
    path=[goal]
    for layer in reversed(layers[:-1]):
        v,b=path[-1]
        for e in edges:
            if e.dst!=v or not layer.get(e.src,0):continue
            writes=dict(e.write)
            if any(((b>>i)&1)!=x for i,x in writes.items()):continue
            a=m.exact(b)
            for i in writes:a=m.exists(a,i)
            a=restrict(m.apply('and',a,layer[e.src]),e.guard)
            if a:
                path.append((e.src,choose(a)));break
        else:raise AssertionError('No predecessor')
    path.reverse();assert path[0]==(start,initial)
    for (v,b),(u,c) in zip(path,path[1:]):
        def valid(e):
            if e.src!=v or e.dst!=u or not all(((b>>i)&1)==x for i,x in e.guard):return False
            r=b
            for i,x in e.write:r=(r&~(1<<i))|(x<<i)
            return r==c
        assert any(valid(e) for e in edges)
    return path,checks,len(layers)

def main():
    print('M2 paths, signed, support:',signed_diamonds(50))
    # 0 start, 1 common junction, 2 target. Only branch with key can pass.
    e=[Edge(0,1),Edge(0,1,write=((0,1),)),Edge(1,2,guard=((0,1),))]
    s,c,m,r,d=verify(e,1);print('one key: junction contexts',sorted(b for v,b in s if v==1),'target contexts',sorted(b for v,b in s if v==2))
    # Two mutually exclusive keys; goal requires both, or either separately.
    e=[Edge(0,1,write=((0,1),)),Edge(0,1,write=((1,1),)),Edge(1,2,guard=((0,1),(1,1))),Edge(1,3,guard=((0,1),))]
    s,c,m,r,d=verify(e,2);print('exclusive keys: junction',sorted(b for v,b in s if v==1),'both reachable',bool(r[2]),'A reachable',bool(r[3]))
    print('independent n, explicit states, explicit checks, end count, symbolic checks, final nodes, live all, allocated, apply cache misses')
    for n in (4,8,12,16,50):
        e=chain(n)
        if n<=16:s,c,m,r,d=verify(e,n); sz=len(s)
        else:m,r,d=symbolic(e,0,n);sz=c=None
        print(n,sz,c,m.count(r[n]),d,m.live([r[n]]),m.live(r.values()),len(m.nodes)-2,m.calls)
    print('equality n, interleaved (live, allocated, calls), grouped (live, allocated, calls)')
    for n in (4,8,12,16):print(n,equality(n,True),equality(n,False))
    print('Hamilton n, graph, explicit states, explicit checks, symbolic checks, all live, allocated, full path exists')
    for n in (5,8,12):
        for kind in ('complete','star'):
            links=[(i,j) for i in range(n) for j in range(n) if i!=j and (kind=='complete' or i==0 or j==0)]
            e=hamilton_edges(n,links);s,c,m,r,d=verify(e,n,initial=1)
            target=(1<<n)-1; yes=any(b==target for v,b in s)
            if n<=8:
                brute=any(all((a,b) in links for a,b in zip((0,)+p,p)) for p in permutations(range(1,n)))
                assert brute==yes
            print(n,kind,len(s),c,d,m.live(r.values()),len(m.nodes)-2,yes)

    import random
    print('Hamilton seeded random graphs (n=10,p=.28), symbolic witness:')
    for seed in range(5):
        rng=random.Random(seed);n=10
        links=[]
        for i in range(n):
            for j in range(i+1,n):
                if rng.random()<.28:links.extend([(i,j),(j,i)])
        e=hamilton_edges(n,links);s,c,m,r,d=verify(e,n,initial=1)
        target=tuple((i,1) for i in range(n));path,checks,layers=witness(e,0,n,1,lambda v:target)
        assert bool(path)==any(b==(1<<n)-1 for _,b in s)
        print(seed,len(links)//2,len(s),m.live(r.values()),len(m.nodes)-2,[v for v,b in path] if path else None,checks,layers)
    print('Hamilton connected random graphs (n=12, tree plus p=.12 extra edges):')
    for seed in range(5):
        rng=random.Random(seed);n=12
        undirected={(rng.randrange(i),i) for i in range(1,n)}
        undirected.update((i,j) for i in range(n) for j in range(i+1,n) if rng.random()<.12)
        links=[e for a,b in sorted(undirected) for e in ((a,b),(b,a))]
        e=hamilton_edges(n,links);s,c,m,r,d=verify(e,n,initial=1)
        path,checks,layers=witness(e,0,n,1,lambda v:tuple((i,1) for i in range(n)))
        assert bool(path)==any(b==(1<<n)-1 for _,b in s)
        print(seed,len(undirected),len(s),m.live(r.values()),len(m.nodes)-2,[v for v,b in path] if path else None,checks,layers)
    for n in (12,):
        e=hamilton_edges(n,[(i,j) for i in range(n) for j in range(n) if i!=j]);path,checks,layers=witness(e,0,n,1,lambda v:tuple((i,1) for i in range(n)))
        print('complete witness',n,[v for v,b in path],checks,layers)

if __name__=='__main__':main()
