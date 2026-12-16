// Isolated geometry service. Invoked ONLY for requests with game=geometry26.
// Existing routes, sheets, passwords and game state are not modified.
const GEO26_SHEETS = {players:'幾何26_學生進度',answers:'幾何26_作答紀錄',meta:'幾何26_班級狀態'};
const GEO26_CLASSES = ['SG1A','SG1B'];
const GEO26_TOPICS = [1,2,4,5,6,7,8,9];
const GEO26_PASSWORD_HASH = '0b3116c18e089621c175bdceb30ff91fed2a21e96fd899109dacdbf002397936';
function geo26Json_(data){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);}
function geo26Get_(e){
 try{
  const p=e.parameter||{};
  if(p.action==='dashboard')return geo26Json_(geo26Dashboard_(String(p.className||'')));
  if(p.action==='player')return geo26Json_(geo26Player_(p));
  return geo26Json_({ok:false,error:'Unknown geometry action'});
 }catch(error){return geo26Json_({ok:false,error:String(error.message||error)});}
}
function geo26Post_(e,payload){
 try{
  const action=String(e.parameter.action||'');
  if(action==='save')return geo26Json_(geo26Save_(payload));
  if(action==='resetPlayer'||action==='resetClass'){
   geo26Password_(payload.password);
   return geo26Json_(geo26Reset_(action,payload));
  }
  return geo26Json_({ok:false,error:'Unknown geometry action'});
 }catch(error){return geo26Json_({ok:false,error:String(error.message||error)});}
}
function geo26Sheets_(){
 const ss=spreadsheet_(),headers={players:['班別','學號','姓名','進度JSON','最後更新'],answers:['版本','班別','學號','作答識別碼','題型','作答JSON','時間'],meta:['班別','版本','重設識別碼']};
 const result={};Object.keys(GEO26_SHEETS).forEach(key=>{
  let s=ss.getSheetByName(GEO26_SHEETS[key]);if(!s){s=ss.insertSheet(GEO26_SHEETS[key]);s.appendRow(headers[key]);s.setFrozenRows(1);}result[key]=s;
 });return result;
}
function geo26Rows_(sheet){return sheet.getLastRow()>1?sheet.getDataRange().getValues().slice(1):[];}
function geo26Scope_(scope){if(scope&&!GEO26_CLASSES.includes(scope))throw Error('Invalid class');return scope;}
function geo26Identity_(p){
 const className=geo26Scope_(String(p.className||'')),id=Number(p.id);
 if(!className||!Number.isInteger(id)||id<1||id>34||(className==='SG1B'&&id===29))throw Error('Invalid student');
 return {className,id,name:String(p.name||'').slice(0,40)};
}
function geo26New_(epoch){return {epoch:epoch||':',expPerLevel:50,topics:Array.from({length:9},()=>({level:1,xp:0,total:0,correct:0,streak:0,mistakes:0})),streak:0,mistakes:0,wrongAnswers:[]};}
function geo26Epoch_(sheets,className){const row=geo26Rows_(sheets.meta).find(r=>r[0]===className);return row?String(row[1]):':';}
function geo26TopicVersions_(state,className,properties){
 while(state.topics.length<9)state.topics.push(geo26New_().topics[0]);
 const props=properties||PropertiesService.getScriptProperties().getProperties();
 state.topicEpochs=state.topicEpochs||{};
 GEO26_TOPICS.forEach(topic=>{
  const epoch=props['geo26:topic-epoch:'+className+':'+topic]||':';
  if((state.topicEpochs[topic]||':')!==epoch){state.topics[topic-1]=geo26New_().topics[topic-1];state.streak=0;state.mistakes=0;}
  state.topicEpochs[topic]=epoch;
 });return state;
}
function geo26AnswerEpoch_(state,topic){const epoch=state.topicEpochs&&state.topicEpochs[topic]||':';return epoch===':'?state.epoch:state.epoch+'|'+epoch;}
function geo26CurrentAnswer_(row,state,identity){return row[1]===identity.className&&Number(row[2])===identity.id&&String(row[0])===geo26AnswerEpoch_(state,Number(row[4]));}
function geo26Read_(sheets,identity){
 const row=geo26Rows_(sheets.players).find(r=>r[0]===identity.className&&Number(r[1])===identity.id);
 const epoch=geo26Epoch_(sheets,identity.className);
 if(!row)return {identity,state:geo26TopicVersions_(geo26New_(epoch),identity.className)};
 const state=JSON.parse(row[3]);
 // A class reset makes all earlier player snapshots inactive, without deleting history.
 const active=state.classEpoch===epoch;
 const result=geo26TopicVersions_(active?state:geo26New_(epoch),identity.className);
 result.wrongAnswers=geo26Rows_(sheets.answers).filter(r=>geo26CurrentAnswer_(r,result,identity)).map(r=>JSON.parse(r[5])).filter(a=>!a.isCorrect).slice(-300).reverse();
 return {identity:{className:row[0],id:Number(row[1]),name:row[2]},state:result};
}
function geo26Store_(sheets,identity,state){
 state.classEpoch=geo26Epoch_(sheets,identity.className);
 const rows=geo26Rows_(sheets.players),at=rows.findIndex(r=>r[0]===identity.className&&Number(r[1])===identity.id);
 const values=[[identity.className,identity.id,geo26SafeCell_(identity.name),JSON.stringify(Object.assign({},state,{wrongAnswers:[]})),new Date()]];
 sheets.players.getRange(at<0?sheets.players.getLastRow()+1:at+2,1,1,5).setValues(values);
}
function geo26SafeCell_(value){return /^[=+\-@]/.test(value)?"'"+value:value;}
function geo26Summary_(identity,state){
 const topics=GEO26_TOPICS.map(id=>state.topics[id-1]),total=topics.reduce((n,t)=>n+t.total,0),correct=topics.reduce((n,t)=>n+t.correct,0);
 return Object.assign({},identity,{expPerLevel:50,topics:state.topics,streak:state.streak,mistakes:state.mistakes,total,correct,accuracy:total?correct/total:0,level:Math.max(...topics.map(t=>t.level))});
}
function geo26Boss_(sheets,scope){
 return Math.max(0,300000-45*geo26Records_(sheets,scope).reduce((n,r)=>n+geo26Summary_(r.identity,r.state).correct,0));
}
function geo26Records_(sheets,scope){
 const meta=geo26Rows_(sheets.meta),answers=geo26Rows_(sheets.answers),props=PropertiesService.getScriptProperties().getProperties();
 return geo26Rows_(sheets.players).filter(r=>(!scope||r[0]===scope)).map(row=>{
  const identity={className:row[0],id:Number(row[1]),name:row[2]},epoch=String((meta.find(r=>r[0]===identity.className)||[])[1]||':');
  const saved=JSON.parse(row[3]),state=geo26TopicVersions_(saved.classEpoch===epoch?saved:geo26New_(epoch),identity.className,props);
  state.wrongAnswers=answers.filter(r=>geo26CurrentAnswer_(r,state,identity)).map(r=>JSON.parse(r[5])).filter(a=>!a.isCorrect).slice(-300).reverse();
  return {identity,state};
 }).filter(r=>geo26Summary_(r.identity,r.state).total>0);
}
function geo26Player_(params){
 const identity=geo26Identity_(params),sheets=geo26Sheets_(),record=geo26Read_(sheets,identity),ids=String(params.ids||'').split(',').filter(Boolean).slice(0,12);
 const received=geo26Rows_(sheets.answers).filter(r=>geo26CurrentAnswer_(r,record.state,identity)&&ids.includes(String(r[3]))).map(r=>String(r[3]));
 (record.state.discardedIds||[]).forEach(id=>{if(ids.includes(id)&&!received.includes(id))received.push(id);});
 return {ok:true,state:record.state,received,bossHp:geo26Boss_(sheets,identity.className),bossMaxHp:300000,capabilities:{triangleLessons:true,supportedTopics:GEO26_TOPICS}};
}
function geo26Dashboard_(scope){
 geo26Scope_(scope);const sheets=geo26Sheets_(),records=geo26Records_(sheets,scope),players=records.map(r=>geo26Summary_(r.identity,r.state));
 const angleMistakes=records.flatMap(r=>r.state.wrongAnswers.filter(a=>a.topic===2).map(a=>Object.assign({},a,r.identity))).sort((a,b)=>String(b.timestamp).localeCompare(String(a.timestamp))).slice(0,100);
 const props=PropertiesService.getScriptProperties(),resetReceipts={};GEO26_TOPICS.forEach(topic=>resetReceipts[topic]=props.getProperty('geo26:reset:'+(scope||'all')+':topic:'+topic)||'');
 return {ok:true,players,angleMistakes,bossHp:Math.max(0,300000-45*players.reduce((n,p)=>n+p.correct,0)),bossMaxHp:300000,resetId:props.getProperty('geo26:reset:'+ (scope||'all'))||'',resetReceipts,capabilities:{topicReset:true,stepLessons:true,triangleLessons:true,supportedTopics:GEO26_TOPICS}};
}
function geo26Attempt_(raw){
 if(!raw||!GEO26_TOPICS.includes(raw.topic)||typeof raw.isCorrect!=='boolean'||!/^[-A-Za-z0-9_:]{1,100}$/.test(String(raw.id||'')))throw Error('Invalid attempt');
 const text=(v,max)=>String(v||'').slice(0,max);
 const figure=text(raw.figure,12000);
 const safeFigure=!/<\s*(?:script|foreignObject|iframe|image|use|a)\b|\bon\w+\s*=|(?:href|src)\s*=|javascript:/i.test(figure)?figure:'';
 return {id:String(raw.id),topic:raw.topic,isCorrect:raw.isCorrect,timestamp:text(raw.timestamp,40)||new Date().toISOString(),question:text(raw.question,1200),figure:safeFigure,studentAnswer:text(raw.studentAnswer,400),correctAnswer:text(raw.correctAnswer,400),diagnosis:text(raw.diagnosis,160),questionId:text(raw.questionId,80),eventType:raw.eventType==='complete'?'complete':'step-error',errors:Math.max(0,Math.min(10000,Math.floor(Number(raw.errors)||0))),step:Math.max(1,Math.min(12,Math.floor(Number(raw.step)||1))),process:text(raw.process,3000)};
}
function geo26Apply_(state,a){
 const t=state.topics[a.topic-1],correct=a.isCorrect;
 const reward=correct?(a.topic>=5?Math.max(4,10-2*Math.max(0,Math.floor(Number(a.errors)||0))):10):0;
 t.xp=Math.max(0,t.xp+reward);if(t.xp>=50){t.xp-=50;t.level++;}
 t.total++;t.correct+=Number(correct);t.streak=correct?t.streak+1:0;t.mistakes=correct?0:t.mistakes+1;
 state.streak=correct?state.streak+1:0;state.mistakes=correct?0:state.mistakes+1;
 if(!correct)state.wrongAnswers=[a,...state.wrongAnswers].slice(0,300);
}
function geo26Save_(payload){
 const identity=geo26Identity_(payload.player||{}),sheets=geo26Sheets_(),record=geo26Read_(sheets,identity),state=record.state;
 if(String(payload.epoch||':')!==state.epoch)return {ok:true,stale:true};
 if(!Array.isArray(payload.answers)||payload.answers.length>12)throw Error('Invalid batch');
 const discarded=new Set(state.discardedIds||[]);
 const attempts=payload.answers.map(geo26Attempt_).filter(a=>{
  const expected=state.topicEpochs[a.topic]||':';
  let valid;
  if(payload.topicEpochs)valid=String(payload.topicEpochs[a.topic]||':')===expected;
  // Compatibility for already-open older clients: only accept work created
  // after the topic reset, never a queued answer from before the reset.
  else valid=expected===':'||Date.parse(a.timestamp)>=Number(expected.split(':')[0]);
  if(!valid)discarded.add(a.id);return valid;
 }),rows=geo26Rows_(sheets.answers),seen=new Set(rows.filter(r=>geo26CurrentAnswer_(r,state,identity)).map(r=>String(r[3])));
 // Snapshot + receipts are persisted together in the same player JSON, so a retry
 // after a partial journal write cannot award EXP twice.
 const applied=new Set(state.appliedIds||[]),fresh=[];
 attempts.forEach(a=>{if(!applied.has(a.id)&&!seen.has(a.id)){geo26Apply_(state,a);applied.add(a.id);}if(!seen.has(a.id)){fresh.push(a);seen.add(a.id);}});
 state.appliedIds=Array.from(applied).slice(-300);state.discardedIds=Array.from(discarded).slice(-100);geo26Store_(sheets,identity,state);
 if(fresh.length)sheets.answers.getRange(sheets.answers.getLastRow()+1,1,fresh.length,7).setValues(fresh.map(a=>[geo26AnswerEpoch_(state,a.topic),identity.className,identity.id,a.id,a.topic,JSON.stringify(a),new Date()]));
 SpreadsheetApp.flush();return {ok:true};
}
function geo26Password_(password){
 const hash=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(password||''),Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');
 if(hash!==GEO26_PASSWORD_HASH)throw Error('Invalid password');
}
function geo26Reset_(action,payload){
 const id=String(payload.resetId||'');if(!/^[-A-Za-z0-9_:]{1,100}$/.test(id))throw Error('Invalid reset receipt');
 const sheets=geo26Sheets_();
 if(action==='resetPlayer'){
  const identity=geo26Identity_(payload),record=geo26Read_(sheets,identity);
  if(record.state.epoch.endsWith(':'+id))return {ok:true};
  geo26Store_(sheets,record.identity,geo26New_(Date.now()+':'+id));
 }else{
  const topic=payload.topic===undefined?0:Number(payload.topic);
  if(!Number.isInteger(topic)||(topic!==0&&!GEO26_TOPICS.includes(topic)))throw Error('Invalid topic');
  const scope=geo26Scope_(String(payload.className||'')),props=PropertiesService.getScriptProperties(),key='geo26:reset:'+(scope||'all')+(topic?':topic:'+topic:'');
  if(props.getProperty(key)===id)return {ok:true};
  (scope?[scope]:GEO26_CLASSES).forEach(c=>{
   if(topic){props.setProperty('geo26:topic-epoch:'+c+':'+topic,Date.now()+':'+id);return;}
   const rows=geo26Rows_(sheets.meta),at=rows.findIndex(r=>r[0]===c);sheets.meta.getRange(at<0?sheets.meta.getLastRow()+1:at+2,1,1,3).setValues([[c,Date.now()+':'+id,id]]);
  });
  props.setProperty(key,id);
 }SpreadsheetApp.flush();return {ok:true};
}
