const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./geometry-lessons.js');let seed=987654321;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
let count=0;
for(const topic of [5,6,7])for(let level=1;level<=6;level++)for(let sample=0;sample<150;sample++){
 const q=G.generate(topic,level,random);assert.ok(q.wedges.every(v=>v>0));assert.ok(q.wedges.reduce((a,b)=>a+b,0)<360);assert.ok(q.figure.includes('<svg'));assert.ok(q.figure.length<12000);
 assert.ok(!/先求|再求|再寫出/.test(q.instruction));
 q.work.forEach(s=>{if(s.label==='寫出角的加減關係')assert.ok(G.fields(s).every(f=>f.kind!=='reason'));});
 for(const path of q.paths){const history=[];path.forEach((values,i)=>{
  assert.equal(G.check(q,i,values,history).correct,true);const reversed=values.map((v,k)=>G.fields(q.work[i])[k].kind==='angle'?'∠'+v.slice(1).split('').reverse().join(''):v);
  assert.equal(G.check(q,i,reversed,history).correct,true);assert.equal(G.check(q,i,[],history).complete,false);
  const degrees=values.map((v,k)=>G.fields(q.work[i])[k].kind==='number'?v+'°':v);assert.equal(G.check(q,i,degrees,history).correct,true);
  const wrong=[...values];wrong[0]='錯';assert.equal(G.check(q,i,wrong,history).correct,false);history.push(values);
 });}
 if(topic===6)assert.equal(q.work.length,level<4?2:4);count++;
}
assert.deepEqual([0,1,2,3,4,100].map(G.reward),[10,8,6,4,4,4]);
assert.ok(!G.reasons.includes('角的相加'));assert.ok(!G.reasons.includes('角的相減'));
assert.ok(fs.readFileSync('geometry-step-ui.js','utf8').includes("'∠','°'"));
const script=[...fs.readFileSync('geometry-student.html','utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const TOPICS'))[1];
const ctx=vm.createContext({console,Date,window:{GEOMETRY_CONFIG:{apiUrl:''},addEventListener(){}},document:{addEventListener(){}}});vm.runInContext(script,ctx);
vm.runInContext(`state=createProgress();state.topics.length=4;state.topics[0].xp=30;normalizeProgress(state);`,ctx);
assert.equal(vm.runInContext('state.topics.length',ctx),7);assert.equal(vm.runInContext('state.topics[0].xp',ctx),30);
for(let errors=0;errors<=6;errors++){
 vm.runInContext(`state=createProgress();state.topics[4].xp=20;applyAttempt(state,{topic:5,isCorrect:false,errors:${errors}})`,ctx);assert.equal(vm.runInContext('state.topics[4].xp',ctx),20);
 vm.runInContext(`applyAttempt(state,{topic:5,isCorrect:true,errors:${errors}})`,ctx);assert.equal(vm.runInContext('state.topics[4].xp',ctx),20+G.reward(errors));
}
new vm.Script(fs.readFileSync('geometry-step-ui.js','utf8'));
console.log(`PASS: ${count} seeded questions, every accepted solution path, reversed names, blank/incorrect guards, diagrams, Lv4 proof boundary, rewards and legacy migration.`);
