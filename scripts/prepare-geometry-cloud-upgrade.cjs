// Run only against a freshly cloned Apps Script project. Preserve every non-geometry byte.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),vm=require('node:vm'),crypto=require('node:crypto');
const dir=process.argv[2];if(!dir)throw Error('Fresh clone directory required');
const file=path.join(dir,'程式碼.js'),cloud=fs.readFileSync(file,'utf8'),marker='// Isolated geometry service. Invoked ONLY for requests with game=geometry26.';
const at=cloud.indexOf(marker);if(at<0||cloud.indexOf(marker,at+1)>=0)throw Error('Geometry section ambiguous');
const old=cp.execFileSync('git',['show','HEAD:geometry-backend.gs'],{encoding:'utf8'});
if(cloud.slice(at).trim()!==old.trim())throw Error('Remote geometry source changed: review before updating');
const next=cloud.slice(0,at)+fs.readFileSync('geometry-backend.gs','utf8');new vm.Script(next);
if(next.slice(0,at)!==cloud.slice(0,at))throw Error('Non-geometry section changed');
fs.writeFileSync(dir+'-before-geometry-triangles.js',cloud);
fs.writeFileSync(file,next);
console.log(JSON.stringify({updatedFile:file,nonGeometryPrefixPreserved:true,prefixSha256:crypto.createHash('sha256').update(cloud.slice(0,at)).digest('hex'),backup:dir+'-before-geometry-triangles.js'}));
