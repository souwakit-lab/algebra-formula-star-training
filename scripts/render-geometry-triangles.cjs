// Static SVG inspection only; does not launch or automate a browser.
const fs=require('node:fs'),path=require('node:path'),sharp=require(process.argv[3]||'sharp');
const G=require('../geometry-lessons.js');require('../geometry-triangles.js');
const out=process.argv[2];if(!out)throw Error('Output directory required');fs.mkdirSync(out,{recursive:true});
let seed=31557;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const examples=[G.generate(8,1,random),G.generate(8,1,random)];
for(const method of [1,2]){let q;do{q=G.generate(9,1,random);}while(q.method!==method);examples.push(q);}
const style=fs.readFileSync(path.join(__dirname,'../geometry-lessons.css'),'utf8');
(async()=>{
 const tiles=[];
 for(let i=0;i<examples.length;i++){
  const q=examples[i],name=`triangle-${i+1}`;
  const svg=q.figure.replace('viewBox=', 'width="520" height="330" viewBox=').replace(/(<svg[^>]+>)/,`$1<style>${style}</style><path fill="#182235" d="M0 0H520V330H0Z"/>`);
  fs.writeFileSync(path.join(out,name+'.svg'),svg);fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({instruction:q.instruction,answer:q.answer,method:q.method,steps:q.steps},null,2));
  const png=await sharp(Buffer.from(svg)).resize(1040,660).png().toBuffer();fs.writeFileSync(path.join(out,name+'.png'),png);tiles.push({input:png,left:(i%2)*1040,top:Math.floor(i/2)*660});
 }
 await sharp({create:{width:2080,height:1320,channels:4,background:'#182235'}}).composite(tiles).png().toFile(path.join(out,'triangle-overview.png'));
 console.log(path.join(out,'triangle-overview.png'));
})().catch(e=>{console.error(e);process.exitCode=1;});
