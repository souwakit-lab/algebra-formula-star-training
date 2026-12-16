const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Sheet{constructor(){this.rows=[];}appendRow(r){this.rows.push(r);}setFrozenRows(){}getLastRow(){return this.rows.length;}getDataRange(){return{getValues:()=>this.rows.map(r=>r.slice())};}getRange(r,c,h,w){return{setValues:values=>values.forEach((row,i)=>{this.rows[r+i-1]||=[];row.forEach((v,j)=>this.rows[r+i-1][c+j-1]=v);})};}}
const sheets={},props={},ss={getSheetByName:n=>sheets[n],insertSheet:n=>sheets[n]=new Sheet()};
const context=vm.createContext({console,Date,spreadsheet_:()=>ss,SpreadsheetApp:{flush(){}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v,getProperties:()=>({...props})})}});
vm.runInContext(fs.readFileSync('geometry-backend.gs','utf8'),context);
const identity={className:'SG1A',id:1,name:'同步測試'},params={...identity,ids:'a,b'};
const answer=(id,topic=1,isCorrect=true)=>({id,topic,isCorrect,studentAnswer:'AB',correctAnswer:'CD',question:'TEST',timestamp:new Date().toISOString(),figure:'<svg><path d="M 1 2 L 3 4"/></svg>'});
let initial=context.geo26Player_(params);assert.equal(initial.state.epoch,':');
context.geo26Save_({player:identity,epoch:'',answers:[answer('a'),answer('b',2,false)]});
context.geo26Save_({player:identity,epoch:':',answers:[answer('a'),answer('b',2,false)]});
let data=context.geo26Player_(params);assert.equal(data.received.length,2);assert.equal(data.state.topics[0].total,1);assert.equal(data.state.topics[1].total,1);assert.equal(data.state.wrongAnswers.length,1);assert.ok(data.state.wrongAnswers[0].figure.includes('<svg>'));assert.equal(data.bossHp,299955);
assert.equal(context.geo26Dashboard_('SG1A').players[0].total,2);assert.equal(context.geo26Dashboard_('SG1B').players.length,0);assert.equal(context.geo26Dashboard_('').angleMistakes.length,1);
for(let i=0;i<4;i++)context.geo26Save_({player:identity,epoch:':',answers:[answer('level-'+i)]});
assert.equal(context.geo26Player_(params).state.topics[0].level,2);
// Reproduce a snapshot committed before journal append, then retry.
const snap=context.geo26Read_(context.geo26Sheets_(),identity);context.geo26Apply_(snap.state,answer('partial'));snap.state.appliedIds.push('partial');context.geo26Store_(context.geo26Sheets_(),identity,snap.state);
const before=context.geo26Player_(params).state.topics[0].total;context.geo26Save_({player:identity,epoch:':',answers:[answer('partial')]});assert.equal(context.geo26Player_(params).state.topics[0].total,before);
context.geo26Reset_('resetPlayer',{...identity,resetId:'reset1'});data=context.geo26Player_(params);assert.equal(data.state.topics[0].total,0);assert.ok(data.state.epoch.endsWith(':reset1'));assert.equal(context.geo26Save_({player:identity,epoch:':',answers:[answer('old')]}).stale,true);
context.geo26Save_({player:identity,epoch:data.state.epoch,answers:[answer('after')]});
context.geo26Reset_('resetClass',{className:'SG1A',resetId:'reset2'});assert.equal(context.geo26Dashboard_('SG1A').players.length,0);assert.equal(context.geo26Dashboard_('SG1A').resetId,'reset2');assert.equal(context.geo26Player_(params).state.topics[0].total,0);
assert.ok(Object.keys(sheets).every(k=>k.startsWith('幾何26_')));assert.throws(()=>context.geo26Identity_({className:'SG1B',id:29}));assert.throws(()=>context.geo26Attempt_(answer('invalid',3)));
assert.equal(context.geo26Attempt_({...answer('x'),figure:'<svg onload="alert(1)"></svg>'}).figure,'');
console.log('PASS: isolated geometry sheets, class filtering, 3 topics, 50 EXP, persisted answers/figures, deduplication, interrupted-write retry, reset receipts, stale epoch rejection; no production data used.');
const topicIdentity={className:'SG1A',id:2,name:'TOPIC TEST'},otherIdentity={className:'SG1B',id:2,name:'OTHER CLASS'};
function seedTopics(p){const data=context.geo26Player_(p);context.geo26Save_({player:p,epoch:data.state.epoch,topicEpochs:data.state.topicEpochs,answers:[answer('seed-1',1),answer('seed-2',2,false),answer('seed-4',4)]});}
seedTopics(topicIdentity);seedTopics(otherIdentity);
const old=context.geo26Player_(topicIdentity).state,unaffected=JSON.stringify(old.topics[0]),otherBefore=JSON.stringify(context.geo26Player_(otherIdentity).state.topics);
context.geo26Reset_('resetClass',{className:'SG1A',topic:2,resetId:'topic-only'});
let reset=context.geo26Player_(topicIdentity).state;
assert.equal(reset.topics[1].total,0);assert.equal(reset.wrongAnswers.length,0);assert.equal(JSON.stringify(reset.topics[0]),unaffected);assert.equal(reset.topics[3].total,1);assert.equal(JSON.stringify(context.geo26Player_(otherIdentity).state.topics),otherBefore);
context.geo26Save_({player:topicIdentity,epoch:old.epoch,topicEpochs:old.topicEpochs,answers:[answer('stale-topic',2),answer('unaffected-new',1)]});
assert.equal(context.geo26Player_(topicIdentity).state.topics[1].total,0);assert.equal(context.geo26Player_(topicIdentity).state.topics[0].total,2);
assert.ok(context.geo26Player_({...topicIdentity,ids:'stale-topic'}).received.includes('stale-topic'));
reset=context.geo26Player_(topicIdentity).state;
context.geo26Save_({player:topicIdentity,epoch:reset.epoch,topicEpochs:reset.topicEpochs,answers:[answer('fresh-topic',2)]});
context.geo26Reset_('resetClass',{className:'SG1A',topic:2,resetId:'topic-only'});assert.equal(context.geo26Player_(topicIdentity).state.topics[1].total,1);
context.geo26Save_({player:topicIdentity,epoch:reset.epoch,answers:[{...answer('old-client-stale',2),timestamp:'2000-01-01T00:00:00.000Z'}]});assert.equal(context.geo26Player_(topicIdentity).state.topics[1].total,1);assert.ok(context.geo26Player_({...topicIdentity,ids:'old-client-stale'}).received.includes('old-client-stale'));
assert.equal(context.geo26Dashboard_('SG1A').resetReceipts[2],'topic-only');assert.equal(context.geo26Dashboard_('').capabilities.topicReset,true);
assert.throws(()=>context.geo26Reset_('resetClass',{className:'SG1A',topic:3,resetId:'invalid-topic'}));
context.geo26Reset_('resetClass',{className:'',topic:4,resetId:'both-classes-topic'});assert.equal(context.geo26Player_(topicIdentity).state.topics[3].total,0);assert.equal(context.geo26Player_(otherIdentity).state.topics[3].total,0);assert.equal(context.geo26Player_(otherIdentity).state.topics[0].total,1);
console.log('PASS: reset one topic only, preserve other topics/classes, block stale uploads, drain legacy queues, reset retry idempotency and all-class topic scope.');
async function frontendContract(){
 const scripts=who=>[...fs.readFileSync(`geometry-${who}.html`,'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const TOPICS'))[1];
 const calls=[],node={textContent:'',value:'SG1A'},base={console,URL,URLSearchParams,AbortSignal,Date,clearTimeout(){},setTimeout(){},document:{getElementById:()=>node,addEventListener(){}},window:{GEOMETRY_CONFIG:{apiUrl:'https://example.test/exec?game=geometry26'},addEventListener(){}}};
 base.fetch=async(url,options={})=>{
  url=new URL(url);assert.equal(url.searchParams.get('game'),'geometry26');calls.push(url.searchParams.get('action'));
  if(options.method==='POST'){context.geo26Save_(JSON.parse(options.body.get('data')));return {ok:true};}
  const value=url.searchParams.get('action')==='dashboard'?context.geo26Dashboard_(url.searchParams.get('className')||''):context.geo26Player_(Object.fromEntries(url.searchParams));
  return {ok:true,json:async()=>JSON.parse(JSON.stringify(value))};
 };
 const student=vm.createContext({...base});vm.runInContext(scripts('student'),student);
 vm.runInContext(`player={className:'SG1B',id:1,name:'TEST'};state=createProgress();saveLocal=()=>{};updateProgressUI=()=>{};`,student);
 await vm.runInContext('sync()',student);
 vm.runInContext(`pending=[${JSON.stringify(answer('browser-sync',4))}];applyAttempt(state,pending[0]);`,student);
 await vm.runInContext('sync()',student);assert.equal(vm.runInContext('pending.length',student),0);assert.equal(vm.runInContext('state.topics[3].correct',student),1);
 await vm.runInContext('sync()',student);assert.equal(context.geo26Dashboard_('SG1B').players.find(p=>p.id===1).total,1);
 const teacher=vm.createContext({...base});vm.runInContext(scripts('teacher'),teacher);const data=await vm.runInContext('remoteSnapshot()',teacher);
 // Default fake selector is SG1A; change it to SG1B for the second device.
 node.value='SG1B';const linked=await vm.runInContext('remoteSnapshot()',teacher);assert.equal(linked.players.find(p=>p.id===1).topics[3].correct,1);assert.equal(linked.bossHp,300000-45*linked.players.reduce((n,p)=>n+p.correct,0));
 assert.ok(calls.includes('save')&&calls.includes('dashboard'));console.log('PASS: actual student sync() -> independent backend -> teacher remoteSnapshot(); receipts drain queue, repeated sync does not double score.');
}
const stepIdentity={className:'SG1B',id:3,name:'STEP QA'};
for(const topic of [5,6,7,8,9]){
 const stateBefore=context.geo26Player_(stepIdentity).state;
 const batch=[1,2,3,4].map(errors=>({...answer(`step-${topic}-e${errors}`,topic,false),errors,questionId:`question-${topic}`,eventType:'step-error'}));
 const completion={...answer(`step-${topic}-complete`,topic),errors:4,questionId:`question-${topic}`,eventType:'complete',process:'定義、代入、計算'};
 context.geo26Save_({player:stepIdentity,epoch:stateBefore.epoch,topicEpochs:stateBefore.topicEpochs,answers:batch});
 assert.equal(context.geo26Player_(stepIdentity).state.topics[topic-1].xp,0);
 context.geo26Save_({player:stepIdentity,epoch:stateBefore.epoch,topicEpochs:stateBefore.topicEpochs,answers:[completion,completion]});
 let after=context.geo26Player_(stepIdentity).state;assert.equal(after.topics[topic-1].xp,4);assert.equal(after.topics[topic-1].total,5);assert.equal(after.topics[topic-1].correct,1);
 context.geo26Save_({player:stepIdentity,epoch:stateBefore.epoch,topicEpochs:stateBefore.topicEpochs,answers:[completion]});assert.equal(context.geo26Player_(stepIdentity).state.topics[topic-1].xp,4);
}
const sixBefore=context.geo26Player_(stepIdentity).state;
context.geo26Reset_('resetClass',{className:'SG1B',topic:6,resetId:'new-topic-proof'});
const sixAfter=context.geo26Player_(stepIdentity).state;assert.equal(sixAfter.topics[5].xp,0);assert.equal(sixAfter.topics[4].xp,4);assert.equal(sixAfter.topics[6].xp,4);
const oldState=context.geo26New_(':');oldState.topics.length=4;oldState.topics[0].xp=34;context.geo26TopicVersions_(oldState,'SG1A',{});assert.equal(oldState.topics.length,9);assert.equal(oldState.topics[0].xp,34);
assert.equal(context.geo26Dashboard_('').capabilities.stepLessons,true);
assert.equal(context.geo26Dashboard_('').capabilities.triangleLessons,true);
const triangleBefore=context.geo26Player_(stepIdentity).state;
context.geo26Reset_('resetClass',{className:'SG1B',topic:8,resetId:'triangle-only-reset'});
const triangleAfter=context.geo26Player_(stepIdentity).state;assert.equal(triangleAfter.topics[7].xp,0);assert.equal(triangleAfter.topics[8].xp,4);assert.equal(triangleAfter.topics[4].xp,4);
console.log('PASS: all eight topics, zero deductions, 4 EXP floor, deduplication, new-topic reset isolation and legacy migration.');
frontendContract().catch(e=>{console.error(e);process.exitCode=1;});
