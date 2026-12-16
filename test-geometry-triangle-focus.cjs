const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('./geometry-lessons.js'),T=require('./geometry-triangles.js');
let seed=1702;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let count=0;
for(const method of [1,2])for(let i=0;i<100;i++){
 let q;do{q=G.generate(9,1,random);}while(q.method!==method);
 const baseline=q.figure,answers=JSON.stringify(q.paths);
 q.work.forEach((s,index)=>{
  const expected=index<4?[0,1,2]:method===1?[0,1,3]:index<7?null:[0,2,3];
  assert.deepEqual(s.focusTriangle,expected);
  const svg=T.figureForStep(q,index);
  assert.equal((svg.match(/class="triangle-focus-area"/g)||[]).length,expected?1:0);
  assert.equal((svg.match(/class="triangle-focus-outline"/g)||[]).length,expected?1:0);
  assert.ok(svg.length<12000);
  if(expected){
   const d=expected.map((p,k)=>`${k?'L':'M'} ${q.triangleLayout.points[p].map(n=>n.toFixed(2)).join(' ')}`).join(' ')+' Z';
   assert.ok(svg.includes(`class="triangle-focus-area" d="${d}"`));
   assert.ok(svg.indexOf('class="triangle-focus-area"')<svg.indexOf('class="lesson-ray"'));
   assert.ok(svg.indexOf('class="triangle-focus-outline"')<svg.indexOf('class="lesson-arc"'));
   assert.ok(svg.indexOf('class="triangle-focus-outline"')<svg.indexOf('<text'));
   assert.ok(svg.includes('目前高亮三角形'+expected.map(p=>q.keys[p]).join('')));
  }
 });
 assert.ok(!T.figureForStep(q,-1).includes('triangle-focus-area'));
 assert.ok(!T.figureForStep(q,q.work.length).includes('triangle-focus-area'));
 assert.equal(q.figure,baseline);assert.equal(JSON.stringify(q.paths),answers);count++;
}
const simple=G.generate(8);assert.equal(T.figureForStep(simple,0),simple.figure);
new vm.Script(fs.readFileSync('geometry-step-ui.js','utf8'));
console.log(`PASS: ${count} questions, both methods, all focus stages, flat-angle clearing, completion clearing, paint order, accessible names and unchanged grading.`);
