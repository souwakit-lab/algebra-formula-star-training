const assert=require('node:assert/strict'),G=require('./geometry-lessons.js');require('./geometry-triangles.js');
const parts=kinds=>kinds.map(kind=>({kind}));
// Screenshot: keep the substitution order, but allow either subtraction order.
const q={topic:8,work:[
 {parts:parts(['operator','number','operator','number','number','reason'])},
 {parts:parts(['number','operator','number','operator','number','number','reason']),subtrahendIndices:[2,4]}
],paths:[[
 ['＋','26°','＋','80°','180°','等量代換'],
 ['180°','－','26°','－','80°','74°','計算']
]]};
const history=[q.paths[0][0]],swapped=['180°','－','80°','－','26°','74°','計算'];
assert.equal(G.check(q,1,swapped,history).correct,true,'180° − 80° − 26° = 74° must pass');
const permutations=xs=>xs.length?xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>j!==i)).map(rest=>[x,...rest])):[[]];
let seed=20261217,count=0;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const methods=new Set();
for(const topic of [8,9])for(let sample=0;sample<40;sample++){
 const question=G.generate(topic,1,random);methods.add(question.method);
 // Every generated solution path must continue to work after reordered subtraction.
 for(const path of question.paths){
  const prior=[];
  path.forEach((row,index)=>{
   const group=question.work[index].subtrahendIndices;
   assert.equal(G.check(question,index,row,prior).correct,true);
   if(group){
    assert.equal(group.length,topic===9&&question.method===1&&index===8?3:2);
    for(const order of permutations(group)){
     const values=[...row];group.forEach((k,i)=>{values[k]=row[order[i]];});
     assert.equal(G.check(question,index,values,prior).correct,true);
     for(const reason of ['計算','等量代換']){const alternative=[...values];alternative[alternative.length-1]=reason;assert.equal(G.check(question,index,alternative,prior).correct,true);}
     const missing=[...values];missing[group[0]]=missing[group[0]].replace('°','');
     assert.equal(G.check(question,index,missing,prior).correct,false);
     assert.ok(G.check(question,index,missing,prior).message.includes('°'));
     for(const k of [0,...group,values.length-2]){const wrong=[...values];wrong[k]=(parseInt(wrong[k])+1)+'°';assert.equal(G.check(question,index,wrong,prior).correct,false);}
     const sign=[...values];sign[group[0]-1]='＋';assert.equal(G.check(question,index,sign,prior).correct,false);
     const duplicate=[...values];duplicate[group[0]]=values[group[1]];
     if(values[group[0]]!==values[group[1]])assert.equal(G.check(question,index,duplicate,prior).correct,false);
     count++;
    }
    const reversed=[...row];group.forEach((k,i)=>{reversed[k]=row[group[group.length-1-i]];});prior.push(reversed);
   }else prior.push([...row]);
  });
 }
}
assert.ok(methods.has(1)&&methods.has(2));
// Existing substitution steps still require numbers matching the previous angle order.
assert.equal(G.check(q,0,['＋','80°','＋','26°','180°','等量代換']).correct,false);
console.log(`PASS: screenshot regression and ${count} subtraction permutations across both triangle topics and methods; later steps, repeated values, units, operators and results checked.`);
