const assert=require('node:assert/strict'),G=require('./geometry-lessons.js');require('./geometry-triangles.js');
const fields=kinds=>kinds.map(kind=>({kind}));
// Exact screenshot regression: left-hand angle XML is M, so RHS must be L and X.
const q={topic:8,singleAngleVertices:['L','X','M'],work:[{parts:fields(['operator','angle','operator','angle','number','reason'])},{parts:fields(['operator','number','operator','number','number','reason'])}],paths:[
 [['＋','∠XLM','＋','∠LXM','180°','三角形內角和定理'],['＋','27°','＋','68°','180°','等量代換']],
 [['＋','∠LXM','＋','∠XLM','180°','三角形內角和定理'],['＋','68°','＋','27°','180°','等量代換']]
]};
const left=['＋','∠L','＋','∠X','180°','三角形內角和定理'],reversed=['＋','∠X','＋','∠L','180°','三角形內角和定理'];
assert.equal(G.check(q,0,left).correct,true);assert.equal(G.check(q,0,reversed).correct,true);
assert.equal(G.check(q,1,q.paths[0][1],[left]).correct,true);assert.equal(G.check(q,1,q.paths[1][1],[left]).correct,false);
assert.equal(G.check(q,1,q.paths[1][1],[reversed]).correct,true);
assert.equal(G.check(q,0,['＋','∠L','＋','∠M','180°','三角形內角和定理']).correct,false);
assert.equal(G.check(q,0,['＋','L','＋','∠X','180°','三角形內角和定理']).correct,false);
const split=G.generate(9);assert.equal(split.singleAngleVertices.length,2);
for(const path of split.paths){const history=[];path.forEach((row,i)=>{
 const short=row.map((value,k)=>G.fields(split.work[i])[k].kind==='angle'&&split.singleAngleVertices.includes(value[2])?'∠'+value[2]:value);
 assert.equal(G.check(split,i,short,history).correct,true);history.push(short);
});}
console.log('PASS: screenshot aliases, swapped angle/number consistency, wrong vertex rejection, required symbol and split-triangle ambiguity.');
