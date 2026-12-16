const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./geometry-lessons.js');let seed=987654321;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const distanceToSegment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
let count=0;
for(const topic of [5,6,7])for(let level=1;level<=6;level++)for(let sample=0;sample<150;sample++){
 const q=G.generate(topic,level,random);assert.ok(q.wedges.every(v=>v>0));assert.ok(q.wedges.reduce((a,b)=>a+b,0)<360);assert.ok(q.figure.includes('<svg'));assert.ok(q.figure.length<12000);
 assert.ok(!/先求|再求|再寫出/.test(q.instruction));
 assert.ok(q.work.every(s=>['∵','∴'].includes(s.prefix)));assert.ok(q.steps.every(s=>/^[∵∴] /.test(s)));assert.ok(q.steps.every(s=>!s.includes('理由：')));
 q.work.forEach(s=>assert.ok(!s.parts.some(p=>typeof p==='string'&&p.includes('°')),'no prefilled degree symbols'));
 q.labelLayout.rays.forEach(end=>assert.ok(distanceToSegment(q.labelLayout.vertex,q.labelLayout.center,end)>16,'vertex glyph clearance'));
 if(topic===7){assert.equal(q.work.length,level<4?4:6);assert.equal(q.work[0].label,'寫出已知條件');assert.deepEqual(G.fields(q.work[0]).map(f=>f.kind),['angle','angle','relation','reason']);assert.equal(q.work[0].prefix,'∵');assert.equal(q.paths.length>=2,true);const given=[...q.paths[0][0]];given[3]='計算';assert.equal(G.check(q,0,given).correct,false);given[3]='';assert.equal(G.check(q,0,given).complete,false);}
 q.work.forEach(s=>{if(s.label==='寫出角的加減關係')assert.ok(G.fields(s).every(f=>f.kind!=='reason'));});
 for(const path of q.paths){const history=[];path.forEach((values,i)=>{
  assert.equal(G.check(q,i,values,history).correct,true);const reversed=values.map((v,k)=>G.fields(q.work[i])[k].kind==='angle'?'∠'+v.slice(1).split('').reverse().join(''):v);
  assert.equal(G.check(q,i,reversed,history).correct,true);assert.equal(G.check(q,i,[],history).complete,false);
  for(const [k,f] of G.fields(q.work[i]).entries())if(f.kind==='angle'||f.kind==='number'){
   const missing=[...values],symbol=f.kind==='angle'?'∠':'°';missing[k]=missing[k].replace(symbol,'');const checked=G.check(q,i,missing,history);assert.equal(checked.correct,false);assert.ok(checked.invalid.includes(k));assert.ok(checked.message.includes(symbol));
  }
  const alternate=values.map((v,k)=>G.fields(q.work[i])[k].kind==='reason'&&['等量代換','計算'].includes(v)?(v==='計算'?'等量代換':'計算'):v);
  const changed=alternate.some((v,k)=>v!==values[k]);assert.equal(G.check(q,i,alternate,history).correct,!changed||topic!==7);
  const wrong=[...values];wrong[0]='錯';assert.equal(G.check(q,i,wrong,history).correct,false);history.push(topic===7?values:alternate);
 });}
 if(topic===6)assert.equal(q.work.length,level<4?2:4);count++;
}
assert.deepEqual([0,1,2,3,4,100].map(G.reward),[10,8,6,4,4,4]);
assert.ok(!G.reasons.includes('角的相加'));assert.ok(!G.reasons.includes('角的相減'));
assert.ok(fs.readFileSync('geometry-step-ui.js','utf8').includes("'∠','°'"));
assert.ok(!fs.readFileSync('geometry-step-ui.js','utf8').includes("'✓ '"));
const script=[...fs.readFileSync('geometry-student.html','utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const TOPICS'))[1];
const ctx=vm.createContext({console,Date,window:{GEOMETRY_CONFIG:{apiUrl:''},addEventListener(){}},document:{addEventListener(){}}});vm.runInContext(script,ctx);
vm.runInContext(`state=createProgress();state.topics.length=4;state.topics[0].xp=30;normalizeProgress(state);`,ctx);
assert.equal(vm.runInContext("completeConversion(['1','90','90'])",ctx),true);
assert.equal(vm.runInContext("correctConversion(['1','90','90'],[1,1,90,90])",ctx),false);
assert.equal(vm.runInContext("correctConversion(['1','90°','90°'],[1,1,90,90])",ctx),true);
for(let i=0;i<1000;i++){
 const q=vm.runInContext('angleNamingQuestion()',ctx),vertex=q.answer[2];
 assert.equal(q.accepted.includes('∠'+vertex),q.singleAngleVertices.includes(vertex));
 const match=[...q.figure.matchAll(/<text x="([\d.\-]+)" y="([\d.\-]+)">([^<]+)<\/text>/g)].find(m=>m[3]===vertex);assert.ok(match);
 const p=[Number(match[1]),Number(match[2])];
 for(const m of q.figure.matchAll(/d="M ([\d.\-]+) ([\d.\-]+) L ([\d.\-]+) ([\d.\-]+)"/g))assert.ok(distanceToSegment(p,[+m[1],+m[2]],[+m[3],+m[4]])>12,'legacy vertex letter clearance');
}
assert.equal(vm.runInContext('state.topics.length',ctx),9);assert.equal(vm.runInContext('state.topics[0].xp',ctx),30);
for(let errors=0;errors<=6;errors++){
 vm.runInContext(`state=createProgress();state.topics[4].xp=20;applyAttempt(state,{topic:5,isCorrect:false,errors:${errors}})`,ctx);assert.equal(vm.runInContext('state.topics[4].xp',ctx),20);
 vm.runInContext(`applyAttempt(state,{topic:5,isCorrect:true,errors:${errors}})`,ctx);assert.equal(vm.runInContext('state.topics[4].xp',ctx),20+G.reward(errors));
}
new vm.Script(fs.readFileSync('geometry-step-ui.js','utf8'));
console.log(`PASS: ${count} seeded questions, every accepted solution path, reversed names, blank/incorrect guards, diagrams, Lv4 proof boundary, rewards and legacy migration.`);
