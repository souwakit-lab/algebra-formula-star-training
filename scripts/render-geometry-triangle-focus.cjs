// Static SVG rendering, not a browser screenshot.
const fs=require('node:fs'),path=require('node:path'),sharp=require(process.argv[3]||'sharp');
const G=require('../geometry-lessons.js'),T=require('../geometry-triangles.js');
const out=process.argv[2];if(!out)throw Error('Output directory required');fs.mkdirSync(out,{recursive:true});
let seed=74315;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let q;do{q=G.generate(9,1,random);}while(q.method!==2);
const large={...q,work:[{focusTriangle:[0,1,3]}]};
const items=[['小三角形',T.figureForStep(q,0)],['大三角形',T.figureForStep(large,0)],['另一個小三角形',T.figureForStep(q,7)]];
const style=fs.readFileSync(path.join(__dirname,'../geometry-lessons.css'),'utf8');
(async()=>{
 const tiles=[];
 for(let i=0;i<items.length;i++){
  const [name,source]=items[i];
  const svg=source.replace('viewBox=','width="520" height="330" viewBox=').replace(/(<svg[^>]+>)/,`$1<style>${style}</style><path fill="#182235" d="M0 0H520V330H0Z"/>`);
  fs.writeFileSync(path.join(out,name+'.svg'),svg);
  const png=await sharp(Buffer.from(svg)).resize(780,495).png().toBuffer();fs.writeFileSync(path.join(out,name+'.png'),png);tiles.push({input:png,left:i*780,top:0});
 }
 await sharp({create:{width:2340,height:495,channels:4,background:'#182235'}}).composite(tiles).png().toFile(path.join(out,'三角形高亮預覽.png'));
 console.log(path.join(out,'三角形高亮預覽.png'));
})().catch(e=>{console.error(e);process.exitCode=1;});
