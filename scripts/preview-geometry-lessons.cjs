// Disposable, cloud-disabled QA build. No real class records are written.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'geometry-six-qa-'));
let html=fs.readFileSync('geometry-student.html','utf8').replace(/window\.GEOMETRY_CONFIG = \{apiUrl:"[^"]*"/,'window.GEOMETRY_CONFIG = {apiUrl:""');
const boot=`<script>document.addEventListener('DOMContentLoaded',()=>{player={className:'SG1A',id:1,name:'本機測試'};state=createProgress();const level=Number(new URL(location.href).searchParams.get('level')||1);state.topics.forEach(t=>t.level=level);document.getElementById('login-screen').classList.add('hidden');topicId=Number(new URL(location.href).searchParams.get('topic')||5);nextQuestion();});</script>`;
html=html.replace('</head>',boot+'</head>');fs.writeFileSync(path.join(dir,'index.html'),html);
for(const file of ['geometry-lessons.js','geometry-triangles.js','geometry-step-ui.js','geometry-lessons.css'])fs.copyFileSync(file,path.join(dir,file));
console.log(dir);
