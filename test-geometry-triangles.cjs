const assert=require('node:assert/strict');
const G=require('./geometry-lessons.js'),T=require('./geometry-triangles.js');
let seed=541122;const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const methods={1:0,2:0};let count=0;
for(const topic of [8,9])for(let i=0;i<1000;i++){
 const q=G.generate(topic,1+i%6,random),m=q.metrics;count++;
 assert.ok(q.figure.length<12000);assert.ok(q.work.length<=12);assert.ok(!/先求|再求/.test(q.instruction));
 if(topic===8){assert.equal(m.a+m.b+m.c,180);assert.equal(q.work.length,4);}
 else{methods[q.method]++;assert.equal(m.a+m.b+m.x,180);assert.equal(m.x+m.g+m.a+m.y,180);assert.equal(m.g+m.adjacent+m.y,180);assert.equal(m.b+m.adjacent,180);assert.equal(q.work.length,q.method===1?9:11);}
 assert.equal(q.singleAngleVertices.length,topic===8?3:2);
 if(topic===9)q.work.filter(s=>/列出.*三角形內角和/.test(s.label)).forEach(s=>{assert.equal(G.fields(s).filter(f=>f.kind==='angle').length,3);assert.ok(!s.parts.some(p=>typeof p==='string'&&/[xy]/.test(p)));});
 const {points,edges,labelPoints,marks}=q.triangleLayout;
 points.forEach(p=>p.forEach(v=>assert.ok(Number.isFinite(v))));
 labelPoints.forEach(p=>{assert.ok(p[0]>10&&p[0]<510&&p[1]>10&&p[1]<320);for(const [a,b]of edges)assert.ok(T.distanceToSegment(p,points[a],points[b])>15,'letter-ray clearance');});
 marks.forEach(mark=>{if(!mark.text.endsWith('°'))return;const a=points[mark.left].map((v,i)=>v-points[mark.at][i]),b=points[mark.right].map((v,i)=>v-points[mark.at][i]);const actual=Math.acos(Math.max(-1,Math.min(1,a.reduce((s,v,i)=>s+v*b[i],0)/Math.hypot(...a)/Math.hypot(...b))))*180/Math.PI;assert.ok(Math.abs(actual-parseFloat(mark.text))<1e-7,'drawn angle matches question');});
 for(const path of q.paths){const history=[];
  path.forEach((values,step)=>{
   assert.equal(G.check(q,step,values,history).correct,true);
   const alternative=values.map((v,k)=>{const kind=G.fields(q.work[step])[k].kind;if(kind==='triangle')return 'Δ'+v.slice(1).split('').reverse().join('');if(kind==='angle')return '∠'+v.slice(1).split('').reverse().join('');if(kind==='reason'&&['計算','等量代換'].includes(v))return v==='計算'?'等量代換':'計算';return v;});
   assert.equal(G.check(q,step,alternative,history).correct,true);
   const shortened=alternative.map((v,k)=>G.fields(q.work[step])[k].kind==='angle'&&q.singleAngleVertices.includes(v[2])?'∠'+v[2]:v);
   assert.equal(G.check(q,step,shortened,history).correct,true);
   if(q.work[step].angleSumIndices){const reordered=[...shortened],indices=q.work[step].angleSumIndices;indices.forEach((k,i)=>{reordered[k]=shortened[indices[(i+1)%3]];});assert.equal(G.check(q,step,reordered,history).correct,true);shortened.splice(0,shortened.length,...reordered);}
   for(const [k,f]of G.fields(q.work[step]).entries())if(f.kind==='angle'&&!q.singleAngleVertices.includes(values[k][2])){const ambiguous=[...values];ambiguous[k]='∠'+values[k][2];const result=G.check(q,step,ambiguous,history);assert.equal(result.correct,false);assert.ok(result.message.includes('三個字母'));}
   for(const [k,f]of G.fields(q.work[step]).entries()){
    if(!['triangle','angle','number'].includes(f.kind))continue;
    const missing=[...values],symbol=f.kind==='triangle'?'△':f.kind==='angle'?'∠':'°';missing[k]=missing[k].replace(symbol,'');const result=G.check(q,step,missing,history);assert.equal(result.correct,false);assert.ok(result.message.includes(symbol));
   }
   assert.equal(G.check(q,step,[],history).complete,false);history.push(shortened);
  });
 }
}
assert.ok(methods[1]>420&&methods[1]<580);assert.ok(methods[2]>420&&methods[2]<580);
console.log(`PASS: ${count} triangle questions; method mix ${JSON.stringify(methods)}; every path, angle measures, symbols, alternatives and label clearance.`);
