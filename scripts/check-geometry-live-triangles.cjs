// Opt-in live check for the single student account explicitly authorized for testing.
// It awards one legitimately completed question per new topic; never resets anything.
if(process.argv[2]!=='--authorized-sg1a-4'){console.log('Requires --authorized-sg1a-4; no live requests made.');process.exit(0);}
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const G=require('../geometry-lessons.js');require('../geometry-triangles.js');
const studentHtml=fs.readFileSync('geometry-student.html','utf8'),teacherHtml=fs.readFileSync('geometry-teacher.html','utf8');
const apiUrl=JSON.parse(studentHtml.match(/window\.GEOMETRY_CONFIG = \{apiUrl:("[^"]+")/)[1]);
const script=html=>[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const TOPICS'))[1];
const node={value:'SG1A',textContent:''};
const base={console,Date,URL,URLSearchParams,AbortSignal,fetch,crypto:crypto.webcrypto,clearTimeout(){},setTimeout(){},window:{GEOMETRY_CONFIG:{apiUrl},addEventListener(){}},document:{addEventListener(){},getElementById:()=>node}};
async function main(){
 const student=vm.createContext({...base});vm.runInContext(script(studentHtml),student);
 vm.runInContext("player={className:'SG1A',id:4,name:studentDB.SG1A[4]};state=createProgress();saveLocal=()=>{};updateProgressUI=()=>{};",student);
 await vm.runInContext('sync()',student);
 assert.equal(vm.runInContext('triangleSyncReady',student),true,'new backend must confirm support before any write');
 const before=JSON.parse(vm.runInContext('JSON.stringify(state.topics)',student));
 const oldTestIds=JSON.parse(vm.runInContext("JSON.stringify((state.appliedIds||[]).filter(id=>id.startsWith('triangleQA:')))",student));
 if(oldTestIds.length){student.oldTestIds=oldTestIds;const receipts=await vm.runInContext("api('player',{className:'SG1A',id:4,ids:oldTestIds.join(',')})",student);oldTestIds.forEach(id=>assert.ok(receipts.received.includes(id),'existing journal receipt must be readable'));}
 const written=new Set();
 for(const topic of [8,9]){
  const already=vm.runInContext(`(state.appliedIds||[]).some(id=>id.startsWith('triangleQA:')&&id.endsWith(':${topic}'))`,student);
  if(already){console.log(JSON.stringify({verifiedTopic:topic-1,reusingExistingTestRecord:true}));continue;}
  const q=G.generate(topic,before[topic-1].level),history=[];
  q.paths[0].forEach((values,i)=>{assert.equal(G.check(q,i,values,history).correct,true);history.push(values);});
  const id='triangleQA:'+Date.now()+':'+topic;
  const answer={id,questionId:id,eventType:'complete',errors:0,step:q.work.length,topic,isCorrect:true,timestamp:new Date().toISOString(),question:[q.instruction,q.methodLabel].filter(Boolean).join(' '),figure:q.figure,studentAnswer:G.formatStep(q.work.at(-1),history.at(-1)),correctAnswer:q.answer,process:q.steps.join('\n')};
  student.testAnswer=answer;vm.runInContext('pending.push(testAnswer);applyAttempt(state,testAnswer);',student);
  await vm.runInContext('sync()',student);
  // Give a slow journal/receipt request one bounded retry without adding a new answer.
  if(vm.runInContext('pending.length',student))await vm.runInContext('sync()',student);
  assert.equal(vm.runInContext('pending.length',student),0,'answer receipt must drain the queue');
  written.add(topic);console.log(JSON.stringify({verifiedTopic:topic-1,receiptReceived:true}));
 }
 const after=JSON.parse(vm.runInContext('JSON.stringify(state.topics)',student));
 for(let i=0;i<7;i++)assert.deepEqual(after[i],before[i],'old topic must stay unchanged');
 for(const topic of [8,9]){const extra=written.has(topic)?1:0;assert.equal(after[topic-1].correct,before[topic-1].correct+extra);assert.equal((after[topic-1].level-1)*50+after[topic-1].xp,(before[topic-1].level-1)*50+before[topic-1].xp+10*extra);}
 const teacher=vm.createContext({...base});vm.runInContext(script(teacherHtml),teacher);
 const dashboard=await vm.runInContext('remoteSnapshot()',teacher),player=dashboard.players.find(p=>p.id===4&&p.className==='SG1A');
 assert.ok(player);for(const topic of [8,9])assert.equal(player.topics[topic-1].correct,after[topic-1].correct);
 console.log(JSON.stringify({ok:true,account:'SG1A-4',oneCompletedQuestionEach:true,verifiedTestExp:{topic7:10,topic8:10},oldTopicsUnchanged:true,teacherSyncVerified:true,recordsKept:true}));
}
const keepAlive=setInterval(()=>{},1000);
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>clearInterval(keepAlive));
