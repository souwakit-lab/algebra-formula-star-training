const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=who=>[...fs.readFileSync(`geometry-${who}.html`,'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const TOPICS'))[1];
for(const who of ['teacher','student'])for(const [,code] of fs.readFileSync(`geometry-${who}.html`,'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(code);
async function main(){
 const nodes={},calls=[],n=id=>nodes[id]||=( {value:'',disabled:false,textContent:'',close(){}} );
 const ctx=vm.createContext({Date,console,URL,URLSearchParams,AbortSignal,document:{getElementById:n,addEventListener(){}},window:{GEOMETRY_CONFIG:{apiUrl:'https://example.test/exec?game=geometry26'}}});vm.runInContext(script('teacher'),ctx);
 vm.runInContext("resetScope='SG1A';remoteSnapshot=async()=>({capabilities:{topicReset:true},resetReceipts:{2:'receipt'}});showToast=()=>{};refreshData=()=>{};",ctx);
 ctx.crypto={randomUUID:()=> 'receipt'};
 ctx.fetch=async(url,options)=>{calls.push(JSON.parse(options.body.get('data')));return {ok:true};};
 n('reset-topic').value='';vm.runInContext('updateResetScope()',ctx);assert.equal(n('confirm-reset-button').disabled,true);await vm.runInContext('resetDashboard()',ctx);assert.equal(calls.length,0);
 n('reset-topic').value='2';vm.runInContext('updateResetScope()',ctx);assert.equal(n('confirm-reset-button').disabled,false);assert.ok(n('reset-dialog-copy').textContent.includes('其餘五個題型不受影響'));assert.equal(n('reset-scope-label').textContent,'班別範圍：SG1A');
 n('teacher-password').value='test-only';await vm.runInContext('resetDashboard()',ctx);assert.equal(calls.length,1);assert.equal(calls[0].topic,2);assert.equal(calls[0].className,'SG1A');assert.equal(n('teacher-password').value,'');
 vm.runInContext('remoteSnapshot=async()=>({})',ctx);await vm.runInContext('resetDashboard()',ctx);assert.equal(calls.length,1,'Unsupported backend must not receive a destructive request');
 console.log('PASS: explicit topic selection, class scope, password field, topic-specific request and receipt, old-backend fail-safe; no live reset performed.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
