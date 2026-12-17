/* Pure generators and step checking. Topic slot 3 stays reserved for old data. */
(function(root){
 'use strict';
 const reasons=['已知','餘角定義','補角定義','三角形內角和定理','平角定義','等量代換','計算'];
 const field=(kind,label)=>({kind,label,options:kind==='reason'?reasons:kind==='operator'?['＋','－']:kind==='relation'?['互餘','互補']:null});
 const A=()=>field('angle','角的名稱'),N=()=>field('number','角度'),O=()=>field('operator','加減符號'),R=()=>field('reason','理由'),C=()=>field('relation','角的關係');
 const step=(label,...parts)=>({label,parts});
 const reward=errors=>Math.max(4,10-2*Math.max(0,Math.floor(Number(errors)||0)));
 const norm=(v,kind)=>{
  let s=String(v||'').trim().toUpperCase().replace(/\s/g,'');
  if(kind==='angle'){s=s.replace(/^∠/,'');return /^[A-Z]{3}$/.test(s)?[s[0],s[2]].sort().join('')+s[1]:s;}
  if(kind==='triangle'){s=s.replace(/^[△Δ]/,'');return /^[A-Z]{3}$/.test(s)?s.split('').sort().join(''):s;}
  if(kind==='number'){s=s.replace(/°$/,'');return /^\d+$/.test(s)?String(Number(s)):s;}
  return s.replace('+','＋').replace(/[-−]/g,'－');
 };
 const fields=s=>s.parts.filter(p=>typeof p!=='string');
 function angleEquivalent(q,expected,actual){
  const clean=v=>String(v||'').toUpperCase().replace(/\s/g,''),a=clean(expected),b=clean(actual);
  const shortA=/^∠[A-Z]$/.test(a),shortB=/^∠[A-Z]$/.test(b),allowed=q.singleAngleVertices||[];
  if(shortA&&!allowed.includes(a[1])||shortB&&!allowed.includes(b[1]))return false;
  if(shortA||shortB){const vertex=v=>v.length===2?v[1]:/^∠[A-Z]{3}$/.test(v)?v[2]:'';return Boolean(vertex(a))&&vertex(a)===vertex(b);}
  return norm(a,'angle')===norm(b,'angle');
 }
 function formatStep(s,values){let i=0;const prefix=s.prefix??'∴';return (prefix?prefix+' ':'')+s.parts.map(p=>typeof p==='string'?p:String(values[i++]||'')).join('');}
 function check(q,index,values,history=[]){
  const fs=fields(q.work[index]);
  if(values.length!==fs.length||fs.some((_,i)=>!String(values[i]||'').trim()))return {complete:false,correct:false,invalid:[]};
  const missing=fs.flatMap((f,i)=>f.kind==='angle'&&!String(values[i]).includes('∠')||f.kind==='number'&&!String(values[i]).includes('°')||f.kind==='triangle'&&!/[△Δ]/.test(String(values[i]))?[i]:[]);
  if(missing.length){const symbols=[...new Set(missing.map(i=>fs[i].kind==='angle'?'∠':fs[i].kind==='triangle'?'△':'°'))];return {complete:true,correct:false,invalid:missing,message:`缺少 ${symbols.join('、')} 符號，請在格內補上。`};}
  const ambiguous=fs.flatMap((f,i)=>{const s=String(values[i]).toUpperCase().replace(/\s/g,'');return f.kind==='angle'&&/^∠[A-Z]$/.test(s)&&!(q.singleAngleVertices||[]).includes(s[1])?[i]:[];});
  if(ambiguous.length)return {complete:true,correct:false,invalid:ambiguous,message:'此角不能只用頂點字母表示，請用三個字母清楚寫出角名。'};
  const fieldRows=q.work.map(fields);
  const equal=(expected,actual,i,k)=>{const kind=fieldRows[i][k].kind;return (kind==='angle'?angleEquivalent(q,expected,actual):norm(expected,kind)===norm(actual,kind))||(q.topic!==7&&kind==='reason'&&['等量代換','計算'].includes(expected)&&['等量代換','計算'].includes(actual));};
  const invalidForRow=(row,vs,i)=>{
   const group=q.work[i].angleSumIndices||q.work[i].subtrahendIndices||[],remaining=group.map(k=>row[k]);
   return row.flatMap((v,k)=>{
    if(group.includes(k)){const at=remaining.findIndex(expected=>equal(expected,vs[k],i,k));if(at<0)return [k];remaining.splice(at,1);return [];}
    return equal(v,vs[k],i,k)?[]:[k];
   });
  };
  const matches=(row,vs,i)=>row.length===vs.length&&((q.work[i].angleSumIndices||q.work[i].subtrahendIndices)?invalidForRow(row,vs,i).length===0:row.every((v,k)=>equal(v,vs[k],i,k)));
  const paths=q.paths.filter(p=>history.every((h,i)=>matches(p[i],h,i)));
  const candidates=paths.map(p=>p[index]);
  const correct=candidates.some(row=>matches(row,values,index));
  const invalid=candidates.map(row=>invalidForRow(row,values,index)).sort((a,b)=>a.length-b.length)[0]||fs.map((_,i)=>i);
  return {complete:true,correct,invalid:correct?[]:invalid};
 }
 function generate(topic,level=1,rng=Math.random){
  if(topic>=8){if(!root.GeometryTriangles)throw Error('Triangle lessons are not loaded');return root.GeometryTriangles.generate(topic,level,rng);}
  const int=(a,b)=>a+Math.floor(rng()*(b-a+1));
  const shuffle=arr=>{for(let i=arr.length-1;i>0;i--){const j=int(0,i);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;};
  const letters=shuffle('ABCDEFGHJKLMNPQRSTUVWXYZ'.split('')).slice(0,6),vertex=letters.pop();
  const angle=(i,j)=>'∠'+letters[i]+vertex+letters[j];
  const rotation=int(0,23)*15,mirror=rng()<.5?-1:1;
  let wedges=[],marks=[],work=[],paths=[[]],instruction='',answer='';
  const append=(s,variants)=>{work.push(s);paths=paths.flatMap(p=>variants.map(v=>[...p,v]));};
  const calc=(target,left,right,a,b,operator)=>{
   append(step('寫出角的加減關係',target,' = ',A(),' ',O(),' ',A()),operator==='＋'?[[left,operator,right],[right,operator,left]]:[[left,operator,right]]);
   // Keep numerical order consistent with the names chosen in the previous step.
   work.push(step('代入角度並計算',target,' = ',N(),' ',O(),' ',N(),' = ',N(),'°　理由：',R()));
   paths=paths.map(p=>{const prior=p[p.length-1],swapped=norm(prior[0],'angle')!==norm(left,'angle');return [...p,[String(swapped?b:a),operator,String(swapped?a:b),String(operator==='＋'?a+b:a-b),'計算']];});
  };
  const target=topic===6&&level<=2?(level===1?90:180):(rng()<.5?90:180);
  const relation=target===90?'互餘':'互補',definition=target===90?'餘角定義':'補角定義';
  if(topic===5){
   const op=level===1?'＋':level===2?'－':rng()<.5?'＋':'－';
   const a=int(18,52),b=int(20,55),c=int(15,40);wedges=[a,b,c];
   if(level>=4){marks=[[0,1,a],[1,3,b+c],[2,3,c]];instruction=`參考附圖，求 ${angle(1,2)} 和 ${angle(0,2)}。`;calc(angle(1,2),angle(1,3),angle(2,3),b+c,c,'－');calc(angle(0,2),angle(0,1),angle(1,2),a,b,'＋');answer=`${angle(1,2)} = ${b}°；${angle(0,2)} = ${a+b}°`;}
   else if(op==='＋'){marks=[[0,1,a],[1,2,b]];instruction=`參考附圖，求 ${angle(0,2)}。`;calc(angle(0,2),angle(0,1),angle(1,2),a,b,op);answer=`${angle(0,2)} = ${a+b}°`;}
   else{marks=[[0,2,a+b],[1,2,b]];instruction=`參考附圖，求 ${angle(0,1)}。`;calc(angle(0,1),angle(0,2),angle(1,2),a+b,b,op);answer=`${angle(0,1)} = ${a}°`;}
  }else if(topic===6){
   let pairs=[];
   if(level<=3){
    const a=int(20,target-20);wedges=shuffle([a,target-a,int(12,35),int(12,35)]);marks=wedges.map((v,i)=>[i,i+1,v]);
    for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(wedges[i]+wedges[j]===target)pairs.push([angle(i,i+1),angle(j,j+1),wedges[i],wedges[j]]);
    instruction=`參考附圖，寫出一對${target===90?'餘':'補'}角的名稱，並完成證明。`;
   }else{
    const p=int(12,Math.min(45,target-35)),q=int(12,Math.min(45,target-p-12)),other=target-p-q;
    wedges=[p,q,int(12,30),other];marks=[[0,1,p],[1,2,q],[3,4,other]];
    instruction=`參考附圖，寫出一對${target===90?'餘':'補'}角的名稱，並完成證明。`;
    calc(angle(0,2),angle(0,1),angle(1,2),p,q,'＋');pairs=[[angle(0,2),angle(3,4),p+q,other]];
   }
   const before=paths;
   work.push(step('列式證明角度總和',A(),' ',O(),' ',A(),' = ',N(),' ',O(),' ',N(),' = ',N(),'°　理由：',R()));
   work.push(step('寫出結論及理由',A(),' 和 ',A(),' 是一對',C(),'的角。理由：',R()));
   paths=before.flatMap(p=>pairs.flatMap(([x,y,a,b])=>[[x,y,a,b],[y,x,b,a]].flatMap(([u,v,c,d])=>[[u,v],[v,u]].map(([e,f])=>[...p,[u,'＋',v,String(c),'＋',String(d),String(target),'計算'],[e,f,relation,definition]]))));
   answer=pairs.map(([a,b])=>`${a} 和 ${b} ${relation}`).join('；');
  }else if(topic===7){
   const known=int(25,target-20),unknown=target-known,distract=int(12,25);
   const advanced=level>=4,p=int(10,known-10),q=known-p;
   wedges=advanced?[unknown,distract,p,q]:[unknown,distract,known,int(12,25)];
   const u=angle(0,1),k=advanced?angle(2,4):angle(2,3);
   marks=advanced?[[2,3,p],[3,4,q]]:[[2,3,known]];
   instruction=`已知 ${u} 和 ${k} ${relation}，求 ${u}。`;
   append(step('寫出已知條件',A(),' 和 ',A(),' ',C(),'　理由：',R()),[[u,k,relation,'已知'],[k,u,relation,'已知']]);
   append(step('運用餘角或補角定義',u,' ',O(),' ',k,' = ',N(),'°　理由：',R()),[['＋',String(target),definition]]);
   if(advanced)calc(k,angle(2,3),angle(3,4),p,q,'＋');
   append(step('將已知角度代入',u,' ',O(),' ',N(),'° = ',N(),'°　理由：',R()),[['＋',String(known),String(target),'等量代換']]);
   append(step('計算所求角',u,' = ',N(),' ',O(),' ',N(),' = ',N(),'°　理由：',R()),[[String(target),'－',String(known),String(unknown),'計算']]);
   answer=`${u} = ${unknown}°`;
  }else throw Error('Unknown step topic');
  const directions=[0];wedges.forEach(v=>directions.push(directions[directions.length-1]+v));
  const point=(degree,r)=>{const d=(rotation+mirror*degree)*Math.PI/180;return [210+r*Math.cos(d),138-r*Math.sin(d)];};
  const pos=(degree,r)=>point(degree,r).map(v=>v.toFixed(2)).join(' ');
  let draw=directions.map((d,i)=>{const p=point(d,112),l=point(d,132);return `<path d="M 210 138 L ${p[0].toFixed(2)} ${p[1].toFixed(2)}" class="lesson-ray"/><text x="${l[0].toFixed(2)}" y="${l[1].toFixed(2)}" class="lesson-letter">${letters[i]}</text>`;}).join('');
  marks.forEach(([i,j,value],index)=>{const delta=directions[j]-directions[i],r=j-i>1?82:index%2?58:32;draw+=`<path d="M ${pos(directions[i],r)} A ${r} ${r} 0 ${delta>180?1:0} ${mirror>0?0:1} ${pos(directions[j],r)}" class="lesson-arc"/>`;const p=point((directions[i]+directions[j])/2,r+18);draw+=`<text x="${p[0].toFixed(2)}" y="${(p[1]+5).toFixed(2)}" class="lesson-degree">${value}°</text>`;});
  // Put the vertex name in the empty sector outside the fan, never on a ray.
  const vertexPosition=point((directions[directions.length-1]+360)/2,24);
  draw+=`<text x="${vertexPosition[0].toFixed(2)}" y="${vertexPosition[1].toFixed(2)}" class="lesson-letter lesson-vertex">${vertex}</text>`;
  const figure=`<svg class="geometry-figure lesson-figure" viewBox="0 0 420 285" role="img" aria-label="${marks.map(([i,j,v])=>angle(i,j)+'='+v+'度').join('；')}">${draw}</svg>`;
  work.forEach((s,i)=>{
   s.prefix=i===0||s.label==='列式證明角度總和'?'∵':'∴';
   s.parts=s.parts.map((part,k)=>{if(typeof part!=='string')return part;const text=part.replace(/　?理由：/g,'（');return s.parts[k-1]?.kind==='number'?text.replace(/^°/,''):text;});
   if(s.parts.at(-1)?.kind==='reason')s.parts.push('）');
  });
  paths=paths.map(path=>path.map((values,i)=>values.map((v,k)=>fields(work[i])[k].kind==='number'?String(v)+'°':v)));
  const solution=paths[0].map((row,i)=>formatStep(work[i],row));
  return {topic,instruction,figure,keys:[...letters,vertex],answer,steps:solution,work,paths,wedges,marks,level,labelLayout:{vertex:vertexPosition,rays:directions.map(d=>point(d,112)),center:[210,138]},key:[topic,level,letters.join(''),vertex,wedges.join(','),rotation,mirror,answer].join(':')};
 }
 const api={generate,check,reward,fields,norm,reasons,formatStep,angleEquivalent};
 root.GeometryLessons=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
