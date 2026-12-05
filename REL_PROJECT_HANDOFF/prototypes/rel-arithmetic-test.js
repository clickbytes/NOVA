const A=require('./rel-arithmetic-core.js'), assert=require('node:assert/strict');
const d=A.discover();let rows=0,adds=0,muls=0,pows=0;
for(let i=0;i<8;i++){let a=i>>2,b=(i>>1)&1,c=i&1;for(const f of [d.fullPlain,d.fullLib]){assert.deepEqual(f.run([a,b,c]),[(a+b+c)%2,(a+b+c)>>1]);rows++;}}
for(let a=0;a<2;a++)for(let b=0;b<2;b++){assert.deepEqual(d.half.run([a,b]),[(a+b)%2,(a+b)>>1]);rows++;}
for(let w=1;w<=8;w++)for(let a=0;a<2**w;a++)for(let b=0;b<2**w;b++){assert.equal(A.value(A.add(d.full,A.bits(a,w),A.bits(b,w)).bits),BigInt(a+b));adds++;}
for(let a=0;a<32;a++)for(let b=0;b<32;b++)for(const m of ['linear','binary']){assert.equal(A.value(A.calculate(d.full,'multiply',A.bits(a),A.bits(b),m).bits),BigInt(a*b));muls++;}
for(let a=0;a<=12;a++)for(let b=0;b<=12;b++)for(const m of ['linear','binary']){assert.equal(A.value(A.calculate(d.full,'power',A.bits(a),A.bits(b),m).bits),BigInt(a)**BigInt(b));pows++;}
for(let i=1;i<=128;i++){let a=(1n<<BigInt(i))-1n,b=1n;assert.equal(A.value(A.add(d.full,A.bits(a),A.bits(b)).bits),a+b);adds++;}
console.log('Primitive: '+d.primitive+'; library: '+d.library.length);
for(const k of ['half','fullPlain','fullLib'])console.log(k,JSON.stringify({gates:d[k].gates,expressions:d[k].exprs,checks:d[k].checks}));
console.log('Verified cases: rows='+rows+', add='+adds+', multiply='+muls+', power='+pows+'; total='+(rows+adds+muls+pows));
for(const [kind,a,b] of [['add',13,7],['multiply',13,31],['power',3,20],['power',2,64]])for(const m of ['linear','binary']){let r=A.calculate(d.full,kind,A.bits(a),A.bits(b),m);console.log(kind,a,b,m,A.value(r.bits).toString(),JSON.stringify(r.stats));}
