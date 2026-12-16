/* Integrates the six-topic lessons with the existing heroes, skills and sync. */
(function(){
 'use strict';
 const originalGenerate=generateQuestion,originalRender=renderQuestion,originalEntry=renderEntry,originalSubmit=submitAnswer;
 let focusField=0;
 const isStep=()=>Boolean(question?.work);
 const run=()=>question._run||(question._run={id:attemptId(),index:0,errors:0,history:[],values:[],invalid:[],message:'',completed:false});
 generateQuestion=function(id,used){
  if(id<5)return originalGenerate(id,used);
  let q;for(let i=0;i<24;i++){q=GeometryLessons.generate(id,currentTopic().level);if(!used.includes(q.key))break;}return q;
 };
 renderQuestion=function(){
  document.body.classList.toggle('step-mode',isStep());
  document.body.classList.toggle('triangle-mode',topicId>=8);
  originalRender();
  const rewardCopy=document.querySelector('.reward-positive strong');if(rewardCopy)rewardCopy.textContent=isStep()?'+4～10 EXP':'+10 EXP';
  if(isStep())renderStep();else document.getElementById('step-workspace')?.remove();
 };
 renderEntry=function(){if(isStep()){renderStep();return;}originalEntry();};
 submitAnswer=function(){if(isStep())verify();else originalSubmit();};
 function format(s,values){return GeometryLessons.formatStep(s,values);}
 function currentFigure(){return question.topic===9?GeometryTriangles.figureForStep(question,run().completed?-1:run().index):question.figure;}
 function record(correct){
  const r=run(),a={id:r.id+(correct?':complete':':error:'+r.errors),questionId:r.id,eventType:correct?'complete':'step-error',errors:r.errors,step:r.index+1,topic:topicId,isCorrect:correct,timestamp:new Date().toISOString(),question:[question.instruction,question.methodLabel].filter(Boolean).join(' '),figure:currentFigure(),studentAnswer:format(question.work[Math.min(r.index,question.work.length-1)],r.values),correctAnswer:question.answer,diagnosis:correct?'':`第 ${r.index+1} 步核對未通過`,process:r.history.map((v,i)=>format(question.work[i],v)).join('\n')};
  const castLevel=currentTopic().level,result=applyAttempt(state,a);
  if(API_URL)pending.push(a);
  if(correct){bossHp=Math.max(0,bossHp-HIT_DAMAGE);Battle.castSkill(selectedSkill,state.streak,HIT_DAMAGE,castLevel);}else Battle.enemyBreath();
  saveLocal();updateProgressUI();sync();return result;
 }
 function verify(){
  if(!isStep()||run().completed)return;
  const r=run(),checked=GeometryLessons.check(question,r.index,r.values,r.history);
  if(!checked.complete){r.message='請先填妥這一步的所有空格。';renderStep();return;}
  if(!checked.correct){r.errors++;r.invalid=checked.invalid;r.message=`${checked.message||'這一步尚未正確，請檢查紅框。'} 已有 EXP 不變；完成本題可得 ${GeometryLessons.reward(r.errors)} EXP。`;record(false);renderStep();return;}
  r.history.push([...r.values]);r.invalid=[];r.message='';
  if(r.index+1===question.work.length){r.completed=true;locked=true;record(true);}
  else{r.index++;r.values=[];focusField=0;}
  renderStep();renderSkills();
 }
 function renderStep(){
  if(!isStep())return;
  let box=document.getElementById('step-workspace');
  if(!box){box=document.createElement('section');box.id='step-workspace';$('question-math').after(box);}
  const r=run();box.replaceChildren();
  if(question.topic===9){const svg=$('question-math').querySelector('svg.triangle-figure'),focus=r.completed?null:question.work[r.index]?.focusTriangle,key=focus?focus.join('-'):'none';if(svg&&svg.getAttribute('data-focus-key')!==key)svg.outerHTML=currentFigure();}
  const header=document.createElement('div');header.className='step-status';header.innerHTML='<strong></strong><span></span>';
  header.firstChild.textContent=`${r.completed?'本題完成':'第 '+(r.index+1)+' / '+question.work.length+' 步'}`;
  header.lastChild.textContent=`本題${r.completed?'獲得':'可得'} ${GeometryLessons.reward(r.errors)} EXP`;box.append(header);
  if(question.methodLabel){const method=document.createElement('p');method.className='triangle-method';method.textContent=question.methodLabel;box.append(method);}
  if(question.topic===9&&!r.completed&&question.work[r.index]?.focusTriangle){const note=document.createElement('p');note.className='triangle-focus-note';note.textContent='高亮部分是本步討論的三角形。';box.append(note);}
  r.history.forEach((values,i)=>{const row=document.createElement('p');row.className='step-done';row.textContent=format(question.work[i],values);box.append(row);});
  if(r.completed){
   const note=document.createElement('p');note.className='step-success';note.textContent=`完成全部步驟！＋${GeometryLessons.reward(r.errors)} EXP`;
   const next=document.createElement('button');next.type='button';next.className='next-question-button';next.textContent='下一題';next.onclick=nextQuestion;box.append(note,next);return;
  }
  const s=question.work[r.index],label=document.createElement('h3');label.textContent=s.label;box.append(label);
  const row=document.createElement('div');row.className='step-equation';let k=0;
  if(s.prefix){const logic=document.createElement('span');logic.className='step-logic';logic.textContent=s.prefix;logic.setAttribute('aria-label',s.prefix==='∵'?'因為':'所以');row.append(logic);}
  s.parts.forEach(part=>{
   if(typeof part==='string'){const span=document.createElement('span');span.dataset.stepLiteral=part;span.textContent=part.startsWith('°')&&row.lastChild?.value?.endsWith('°')?part.slice(1):part;row.append(span);return;}
   const index=k++;let control;
   if(part.options){control=document.createElement('select');const empty=new Option('請選擇','');control.append(empty,...part.options.map(value=>new Option(value,value)));}
   else{control=document.createElement('input');control.type='text';control.autocomplete='off';control.spellcheck=false;control.inputMode=part.kind==='number'?'numeric':'text';control.maxLength=4;control.placeholder=part.kind==='angle'?'∠ABC':part.kind==='triangle'?'△ABC':'數值°';control.onfocus=()=>{focusField=index;};}
   control.value=r.values[index]||'';control.className='step-blank '+part.kind+(r.invalid.includes(index)?' step-invalid':'');control.setAttribute('aria-label',`${part.label} ${index+1}`);
   if(r.invalid.includes(index))control.setAttribute('aria-invalid','true');
   const change=()=>{if(['angle','triangle'].includes(part.kind))control.value=control.value.toUpperCase();r.values[index]=control.value;const suffix=control.nextElementSibling,literal=suffix?.dataset.stepLiteral;if(literal?.startsWith('°'))suffix.textContent=control.value.endsWith('°')?literal.slice(1):literal;button.disabled=!GeometryLessons.fields(s).every((_,i)=>String(r.values[i]||'').trim());};
   control.oninput=change;control.onchange=change;control.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();verify();}};row.append(control);
  });box.append(row);
  const message=document.createElement('p');message.className='step-message';message.setAttribute('aria-live','polite');message.textContent=r.message||'填妥本步，再按「核對這一步」。';box.append(message);
  const button=document.createElement('button');button.type='button';button.id='verify-step';button.className='step-verify';button.textContent='核對這一步';button.disabled=!GeometryLessons.fields(s).every((_,i)=>String(r.values[i]||'').trim());button.onclick=verify;box.append(button);
  const keyboard=document.createElement('div');keyboard.className='step-keyboard';keyboard.setAttribute('aria-label','填空鍵盤');
  [...question.keys,...(topicId>=8?['△']:[]),'∠','°',...'1234567890','清除','⌫'].forEach(key=>{const b=document.createElement('button');b.type='button';b.textContent=key;b.setAttribute('aria-label',key==='△'?'△ 三角形符號':key==='∠'?'∠ 角符號':key==='°'?'° 度數符號':key);b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{
   const controls=[...row.querySelectorAll('input,select')];let input=controls[focusField];if(!input||input.tagName!=='INPUT'){input=controls.find(c=>c.tagName==='INPUT');focusField=controls.indexOf(input);}if(!input)return;
   input.value=key==='清除'?'':key==='⌫'?input.value.slice(0,-1):(input.value+key).slice(0,4);input.dispatchEvent(new Event('input'));input.focus();
  };keyboard.append(b);});box.append(keyboard);
 }
 document.addEventListener('DOMContentLoaded',()=>{
  $('answer-hint').textContent=isStep()?'逐步填空，核對正確後繼續。':$('answer-hint').textContent;
 });
})();
