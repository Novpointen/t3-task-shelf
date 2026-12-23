'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const bundle=fs.readFileSync(process.env.PATCHED_ENTRY,'utf8');
const timeline=fs.readFileSync(process.env.PATCHED_TIMELINE,'utf8');
assert(bundle.includes('items.push(t(r,`active`,n,!recent))'));
assert(bundle.includes('projectVisit:vd(y.stores.location,T3ProjectVisit)'));
assert(bundle.includes('Ji(event,ref,"project")'));
assert(bundle.includes('ref=>T3ShelfOpen(Ai,ref,"project")'));
assert(timeline.includes('"data-t3-result":t3Result'));
const marker=timeline.match(/let t3Result=(.*?),Ls;t\[495\]/)[1];
const result=eval('({Jt,lt,Ue,p,ar,V})=>('+marker+')');
const ready={V:{status:'completed',completedAt:'now',runId:'r1'},ar:[{}]};
assert.equal(result(ready),'r1');
for(const flag of ['Jt','lt','Ue','p']) assert.equal(result({...ready,[flag]:true}),undefined);
assert.equal(result({...ready,ar:[]}),undefined);
assert.equal(result({...ready,V:{...ready.V,status:'running'}}),undefined);

// Exercise the actual sidebar hooks with a deterministic clock and a virtual timeline.
const window=new EventTarget(),ql=ref=>ref.environmentId+'/'+ref.threadId,kde=t=>t.key;
const qh=a=>a,c1=t=>t.status,v1=()=>false,Lm=()=>({}),Kue=null;
let saved=null,click=null,now=0,timer,focused=true,location={},key='env/t';
const performance={now:()=>now},setInterval=f=>timer=f,clearInterval=f=>{if(timer===f)timer=null};
const localStorage={getItem:()=>null,setItem:()=>{}};
const node={scrollHeight:1000,clientHeight:400,scrollTop:300,checkVisibility:()=>true,querySelector:()=>({})};
const root={dataset:{threadFindKey:key,t3Result:'r1'},querySelector:()=>node};
const document={visibilityState:'visible',hasFocus:()=>focused,querySelectorAll:()=>[root]};
let effects=[],cleanup=[];
const Z={useMemo:f=>f(),useLayoutEffect:f=>effects.push(f),useState:init=>init===null?
 [click,x=>click=typeof x==='function'?x(click):x]:
 [saved??=init(),x=>saved=typeof x==='function'?x(saved):x]};
const {T3UseTasks,T3ShelfOpen,T3ProjectVisit}=eval(fs.readFileSync('shelf.js','utf8')+
 ';({T3UseTasks,T3ShelfOpen,T3ProjectVisit})');
const thread={key,status:'working',latestRun:{runId:'r1',status:'running'}};
function render(){
 cleanup.forEach(f=>f?.()); effects=[];
 const tasks=T3UseTasks(true,[],[thread],[],key,T3ProjectVisit(location));
 cleanup=effects.map(f=>f());
 return tasks.list.map(t=>t.label);
}
function open(origin,id='t'){
 T3ShelfOpen((ref,state)=>{key=ql(ref);location={state}}, {environmentId:'env',threadId:id},origin);
}
function wait(ms){for(let i=0;i<ms;i+=200){now+=200;timer?.()}}
const pending=['已完成'];
assert.deepEqual(render(),['工作中']);
open('project');render();
thread.status='ready';Object.assign(thread.latestRun,{status:'completed',completedAt:'now'});
assert.deepEqual(render(),pending);
wait(1200); // still scrolled up
open('project','other');assert.deepEqual(render(),pending);
node.scrollTop=600;wait(1200);assert.deepEqual(render(),pending);
open('project');render();
for(const overrides of [{threadFindKey:'remote/t'},{t3Result:'old'},{timelineLoading:'true'}]){
 const before=root.dataset;root.dataset={...before,...overrides};wait(1200);
 assert.equal(saved['env/t'].state,'pending');root.dataset=before;
}
focused=false;wait(1200);focused=true;
wait(600);window.dispatchEvent(new Event('blur'));wait(600);
assert.equal(saved['env/t'].state,'pending');
wait(600);assert.equal(timer,null);assert.deepEqual(render(),[]);
assert.equal(key,'env/t');
// A new result from the task shortcut stays until switching conversations.
thread.latestRun={runId:'r2',status:'running'};thread.status='working';render();
thread.status='ready';Object.assign(thread.latestRun,{status:'completed',completedAt:'now'});
root.dataset.t3Result='r2';render();
open(true);render();wait(1500);assert.deepEqual(render(),pending);
open('project','other');assert.deepEqual(render(),[]);
// Same-thread navigation, a short answer, and replacement while waiting.
thread.latestRun={runId:'r3',status:'running'};thread.status='working';render();
thread.status='ready';Object.assign(thread.latestRun,{status:'completed',completedAt:'now'});
open(true);render();open('project');render();
node.scrollTop=0;node.scrollHeight=node.clientHeight;root.dataset.t3Result='r3';
wait(600);
thread.latestRun={runId:'r4',status:'running'};thread.status='working';
assert.deepEqual(render(),['工作中']);wait(1200);assert.equal(timer,null);
thread.status='ready';Object.assign(thread.latestRun,{status:'completed',completedAt:'now'});
render();wait(1200);assert.deepEqual(render(),pending);
root.dataset.t3Result='r4';wait(1200);assert.deepEqual(render(),[]);
console.log('PASS: project read at stable end, partial read retained, focus, scoped run, short answer and task origin');
