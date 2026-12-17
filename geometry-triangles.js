/* Worksheet 30 examples 1 and 2. No new topics are mapped onto old progress slots. */
(function(root){
 'use strict';
 const G=root.GeometryLessons||(typeof require==='function'?require('./geometry-lessons.js'):null);
 const field=(kind,label)=>({kind,label,options:kind==='reason'?G.reasons:kind==='operator'?['＋','－']:null});
 const A=()=>field('angle','角的名稱'),N=()=>field('number','角度'),O=()=>field('operator','加減符號'),R=()=>field('reason','理由'),T=()=>field('triangle','三角形名稱');
 const step=(label,prefix,...parts)=>({label,prefix,parts});
 const norm=v=>Math.hypot(...v),unit=v=>v.map(x=>x/norm(v)),minus=(a,b)=>a.map((v,i)=>v-b[i]);
 const distance=(p,a,b)=>{const d=minus(b,a),t=Math.max(0,Math.min(1,minus(p,a).reduce((s,v,i)=>s+v*d[i],0)/(norm(d)**2)));return norm(minus(p,a.map((v,i)=>v+t*d[i])));};
 function singleAngleVertices(points,edges,labels){
  return points.flatMap((p,index)=>{
   const rays=[];
   edges.forEach(([a,b])=>{if(distance(p,points[a],points[b])>1e-7)return;for(const endpoint of [points[a],points[b]]){
    const vector=minus(endpoint,p);if(norm(vector)<1e-7)continue;const direction=unit(vector);
    if(!rays.some(v=>norm(minus(v,direction))<1e-7))rays.push(direction);
   }});
   return rays.length===2?[labels[index]]:[];
  });
 }
 function diagram(raw,edges,labels,marks,rng){
  const turn=rng()*Math.PI*2,mirror=rng()<.5?-1:1;
  const rotated=raw.map(([x,y])=>[mirror*x*Math.cos(turn)-y*Math.sin(turn),mirror*x*Math.sin(turn)+y*Math.cos(turn)]);
  const lo=[0,1].map(i=>Math.min(...rotated.map(p=>p[i]))),hi=[0,1].map(i=>Math.max(...rotated.map(p=>p[i])));
  const scale=Math.min(410/(hi[0]-lo[0]),220/(hi[1]-lo[1]));
  const points=rotated.map(p=>p.map((v,i)=>(v-(lo[i]+hi[i])/2)*scale+(i?160:260)));
  const center=[0,1].map(i=>points.reduce((n,p)=>n+p[i],0)/points.length);
  const texts=[];
  const labelPoints=points.map(p=>{
   let best,bestScore=-Infinity;
   for(let k=0;k<72;k++){
    const theta=k*Math.PI/36,candidate=[p[0]+25*Math.cos(theta),p[1]+25*Math.sin(theta)];
    const clearance=Math.min(...edges.map(([a,b])=>distance(candidate,points[a],points[b])));
    const away=norm(minus(candidate,center))-norm(minus(p,center));
    const score=clearance+away*.12;
    if(score>bestScore){bestScore=score;best=candidate;}
   }
   return best;
  });
  const f=p=>p.map(x=>x.toFixed(2)).join(' ');
  let draw=edges.map(([a,b])=>`<path class="lesson-ray" d="M ${f(points[a])} L ${f(points[b])}"/>`).join('');
  marks.forEach(({at,left,right,text,wide})=>{
   const p=points[at],u=unit(minus(points[left],p)),v=unit(minus(points[right],p));
   const available=Math.min(norm(minus(points[left],p)),norm(minus(points[right],p)));
   const radius=Math.min(wide?49:32,available*.26),a=p.map((x,i)=>x+u[i]*radius),b=p.map((x,i)=>x+v[i]*radius);
   const cross=u[0]*v[1]-u[1]*v[0],bisector=unit(u.map((x,i)=>x+v[i]));
   let textPoint,bestTextScore=-Infinity;
   const desiredClearance=text.length*4.3+3;
   for(let r=radius+16;r<=Math.max(radius+16,available*.72);r+=3){
    const candidate=p.map((x,i)=>x+bisector[i]*r);
    const clearance=Math.min(...edges.map(([a,b])=>distance(candidate,points[a],points[b])));
    const other= Math.min(100,...texts.map(t=>norm(minus(candidate,t.point))));
    const score=Math.min(clearance,desiredClearance)+Math.min(other,40)*.12-r*.035;
    if(score>bestTextScore){bestTextScore=score;textPoint=candidate;}
   }
   draw+=`<path class="lesson-arc" d="M ${f(a)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 0 ${cross>0?1:0} ${f(b)}"/>`;
   texts.push({point:textPoint,text,kind:/[xy]/.test(text)?'lesson-letter':'lesson-degree'});
  });
  texts.forEach(({point,text,kind})=>{draw+=`<text class="${kind}" x="${point[0].toFixed(2)}" y="${point[1].toFixed(2)}">${text}</text>`;});
  labelPoints.forEach((p,i)=>{draw+=`<text class="lesson-letter" x="${p[0].toFixed(2)}" y="${p[1].toFixed(2)}">${labels[i]}</text>`;});
  return {figure:`<svg xmlns="http://www.w3.org/2000/svg" class="geometry-figure lesson-figure triangle-figure" viewBox="0 0 520 330" role="img" aria-label="${marks.map(m=>(labels[m.left]+labels[m.at]+labels[m.right])+'='+m.text).join('；')}">${draw}</svg>`,layout:{points,edges,labelPoints,angleLabels:texts,marks}};
 }
 function generate(topic,level=1,rng=Math.random){
  if(![8,9].includes(topic))throw Error('Unknown triangle topic');
  const int=(a,b)=>a+Math.floor(rng()*(b-a+1));
  const bag=[...'ABCDEFGHJKLMNPQRSTUVWXYZ'],labels=Array.from({length:4},()=>bag.splice(int(0,bag.length-1),1)[0]);
  const angle=(a,b,c)=>'∠'+labels[a]+labels[b]+labels[c],triangle=(a,b,c)=>'△'+labels[a]+labels[b]+labels[c];
  const work=[],paths=[[]];
  let solutions=paths;
  const add=(s,variants)=>{work.push(s);solutions=solutions.flatMap(p=>variants.map(v=>[...p,v]));};
  const context=(name)=>{const s=step('填寫所用的三角形','', '在 ',T(),' 中，');s.focusTriangle=[...name.slice(1)].map(letter=>labels.indexOf(letter));add(s,[[name]]);};
  const sum=(unknown,a,b,unknownAngle)=>{
   const s=step('列出三角形內角和','∵',unknownAngle?field('angle','所求角的名稱'):unknown,' ',O(),' ',A(),' ',O(),' ',A(),' = ',N(),'（',R(),'）');
   s.knownFirst=a;s.knownFirstIndex=unknownAngle?2:1;
   if(unknownAngle)s.angleSumIndices=[0,2,4];
   const prefix=unknownAngle?[unknownAngle]:[];
   add(s,[[...prefix,'＋',a,'＋',b,'180°','三角形內角和定理'],[...prefix,'＋',b,'＋',a,'180°','三角形內角和定理']]);
  };
  const substitute=(unknown,a,b)=>{
   const previous=work.at(-1);
   work.push(step('代入已知角度','∴',unknown,' ',O(),' ',N(),' ',O(),' ',N(),' = ',N(),'（',R(),'）'));
   solutions=solutions.map(p=>{const swapped=G.norm(p.at(-1)[previous.knownFirstIndex],'angle')!==G.norm(previous.knownFirst,'angle');return [...p,['＋',(swapped?b:a)+'°','＋',(swapped?a:b)+'°','180°','等量代換']];});
  };
  const calculate=(unknown,a,b,result)=>{
   work.push(step('計算所求角','∴',unknown,' = ',N(),' ',O(),' ',N(),' ',O(),' ',N(),' = ',N(),'（',R(),'）'));
   work.at(-1).subtrahendIndices=[2,4];
   solutions=solutions.map(p=>[...p,['180°','－',p.at(-1)[1],'－',p.at(-1)[3],result+'°','計算']]);
  };
  let drawing,instruction,answer,method=0,metrics;
  if(topic===8){
   const a=int(25,75),b=int(25,Math.min(85,155-a)),c=180-a-b;
   const height=Math.sin(a*Math.PI/180)*Math.sin(b*Math.PI/180)/Math.sin(c*Math.PI/180);
   const px=Math.sin(b*Math.PI/180)*Math.cos(a*Math.PI/180)/Math.sin(c*Math.PI/180);
   const raw=[[0,0],[1,0],[px,height]],u=angle(0,2,1);
   context(triangle(0,1,2));sum(u,angle(2,0,1),angle(0,1,2));substitute(u,a,b);calculate(u,a,b,c);
   drawing=diagram(raw,[[0,1],[1,2],[2,0]],labels.slice(0,3),[
    {at:0,left:1,right:2,text:a+'°'},{at:1,left:2,right:0,text:b+'°'},
    {at:2,left:0,right:1,text:'?'}],rng);
   instruction=`參考附圖，求 ${u}。`;answer=`${u} = ${c}°`;metrics={a,b,c};
  }else{
   const a=int(22,60),x=int(22,60),b=180-a-x,g=int(18,Math.min(55,b-18)),y=b-g;
   const py=Math.sin(a*Math.PI/180)*Math.sin(b*Math.PI/180)/Math.sin(x*Math.PI/180);
   const px=Math.sin(b*Math.PI/180)*Math.cos(a*Math.PI/180)/Math.sin(x*Math.PI/180);
   const theta=Math.atan2(-py,1-px)+g*Math.PI/180,sx=px-py/Math.tan(theta);
   // P = 0, Q = 1, R = 2, S = 3; Q,R,S lie on one straight line.
   const raw=[[px,py],[0,0],[1,0],[sx,0]],leftBase=angle(0,1,2),leftMiddle=angle(1,2,0),rightMiddle=angle(0,2,3),apexRight=angle(2,0,3);
   method=rng()<.5?1:2;
   context(triangle(0,1,2));sum('x',leftBase,leftMiddle,angle(1,0,2));substitute('x',a,b);calculate('x',a,b,x);
   if(method===1){
    context(triangle(0,1,3));
    add(step('列出大三角形內角和','∵',A(),' ',O(),' ',A(),' ',O(),' ',A(),' = ',N(),'（',R(),'）'),[[angle(1,0,3),'＋',angle(0,1,3),'＋',angle(0,3,1),'180°','三角形內角和定理']]);
    work.at(-1).angleSumIndices=[0,2,4];
    add(step('代入圖中的角度','∴','x ',O(),' ',N(),' ',O(),' ',N(),' ',O(),' y = ',N(),'（',R(),'）'),[['＋',g+'°','＋',a+'°','＋','180°','等量代換']]);
    add(step('代入已求得及已知角度','∴',N(),' ',O(),' ',N(),' ',O(),' ',N(),' ',O(),' y = ',N(),'（',R(),'）'),[[x+'°','＋',g+'°','＋',a+'°','＋','180°','等量代換']]);
    add(step('計算所求角','∴','y = ',N(),' ',O(),' ',N(),' ',O(),' ',N(),' ',O(),' ',N(),' = ',N(),'（',R(),'）'),[['180°','－',x+'°','－',g+'°','－',a+'°',y+'°','計算']]);
    work.at(-1).subtrahendIndices=[2,4,6];
   }else{
    add(step('列出平角關係','∵',A(),' ',O(),' ',A(),' = ',N(),'（',R(),'）'),[[leftMiddle,'＋',rightMiddle,'180°','平角定義'],[rightMiddle,'＋',leftMiddle,'180°','平角定義']]);
    // Addition is commutative; put the known angle first for substitution.
    work.push(step('代入已知角度','∴',N(),' ',O(),' ',A(),' = ',N(),'（',R(),'）'));
    solutions=solutions.map(p=>[...p,[b+'°','＋',rightMiddle,'180°','等量代換']]);
    add(step('計算相鄰的角','∴',rightMiddle,' = ',N(),' ',O(),' ',N(),' = ',N(),'（',R(),'）'),[['180°','－',b+'°',(180-b)+'°','計算']]);
    context(triangle(0,2,3));sum('y',apexRight,rightMiddle,angle(0,3,2));substitute('y',g,180-b);calculate('y',g,180-b,y);
   }
   drawing=diagram(raw,[[0,1],[0,3],[1,3],[0,2]],labels,[
    {at:0,left:1,right:2,text:'x'},{at:0,left:2,right:3,text:g+'°',wide:true},
    {at:1,left:0,right:2,text:a+'°'},{at:2,left:1,right:0,text:b+'°'},
    {at:3,left:0,right:2,text:'y'}],rng);
   instruction=`已知 ${labels[1]}、${labels[2]}、${labels[3]} 三點共線，求 x 和 y。`;
   answer=`x = ${x}°；y = ${y}°`;metrics={a,b,g,x,y,adjacent:180-b};
  }
  let activeTriangle=null;
  work.forEach(s=>{if(s.label==='填寫所用的三角形')activeTriangle=s.focusTriangle;if(s.label==='列出平角關係')activeTriangle=null;s.focusTriangle=activeTriangle?[...activeTriangle]:null;});
  const q={topic,level,instruction,answer,method,methodLabel:method?(method===1?'本題方法：大三角形法':'本題方法：平角與小三角形法'):'',figure:drawing.figure,keys:labels.slice(0,topic===8?3:4),work,paths:solutions,metrics,triangleLayout:drawing.layout};
  q.singleAngleVertices=singleAngleVertices(drawing.layout.points,drawing.layout.edges,labels);
  q.steps=solutions[0].map((row,i)=>G.formatStep(work[i],row));
  q.key=[topic,labels.join(''),JSON.stringify(metrics),method,q.figure].join(':');
  return q;
 }
 function figureForStep(q,index){
  if(q.topic!==9)return q.figure;
  const focus=q.work[index]?.focusTriangle,key=focus?focus.join('-'):'none';
  let svg=q.figure.replace('<svg ',`<svg data-focus-key="${key}" `);
  if(!focus)return svg;
  const name=focus.map(i=>q.keys[i]).join('');svg=svg.replace(/aria-label="([^"]*)"/,(_,text)=>`aria-label="${text}；目前高亮三角形${name}"`);
  const d=focus.map((i,k)=>`${k?'L':'M'} ${q.triangleLayout.points[i].map(n=>n.toFixed(2)).join(' ')}`).join(' ')+' Z';
  const fill=`<path class="triangle-focus-area" d="${d}"/>`,outline=`<path class="triangle-focus-outline" d="${d}"/>`;
  svg=svg.replace('<path class="lesson-ray"',fill+'<path class="lesson-ray"');
  return svg.replace('<path class="lesson-arc"',outline+'<path class="lesson-arc"');
 }
 const api={generate,figureForStep,distanceToSegment:distance};root.GeometryTriangles=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
