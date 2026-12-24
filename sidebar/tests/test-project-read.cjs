'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const bundle=fs.readFileSync(process.env.PATCHED_ENTRY,'utf8');
const timeline=fs.readFileSync(process.env.PATCHED_TIMELINE,'utf8');
const path=require('node:path'),crypto=require('node:crypto');
const html=fs.readFileSync(path.resolve(process.env.PATCHED_ENTRY,'../../index.html'),'utf8');
const map=html.match(/<script type="importmap">(.*?)<\/script>/);
assert(map && map.index<html.indexOf('<script type="module"'));
const {imports}=JSON.parse(map[1]);
for(const file of [process.env.PATCHED_ENTRY,process.env.PATCHED_TIMELINE]){
 const url='/assets/'+path.basename(file);
 const hash=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,12);
 assert.equal(imports[url],url+'?shelf='+hash);
}
assert(bundle.includes('items.push(t(r,`active`,n,!recent))'));
assert(bundle.includes('projectVisit:vd(y.stores.location,T3ProjectVisit)'));
assert(bundle.includes('taskVisit:vd(y.stores.location,T3ShelfLocation)'));
assert(bundle.includes('T3UseTasks(d!==null,N,P,F,e.viewKey,e.projectVisit,e.taskVisit)'));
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

// Exercise the actual sidebar hooks with a virtual timeline and no wall-clock delays.
const window=new EventTarget(),ql=ref=>ref.environmentId+'/'+ref.threadId,kde=t=>t.key;
const qh=a=>a,c1=t=>t.status,v1=()=>false,Lm=()=>({}),Kue=null;
let saved=null,click=null,frame=null,mutate=null,focused=true,location={},key='env/t';
const requestAnimationFrame=f=>frame=f,cancelAnimationFrame=f=>{if(frame===f)frame=null};
function paint(){const callback=frame;frame=null;callback?.()}
class MutationObserver {
 constructor(f){this.notify=f}
 observe(){mutate=this.notify}
 disconnect(){if(mutate===this.notify)mutate=null}
}
const localStorage={getItem:()=>null,setItem:()=>{}};
const node={scrollHeight:1000,clientHeight:400,scrollTop:300,checkVisibility:()=>true,querySelector:()=>({})};
const root={dataset:{threadFindKey:key,t3Result:'r1'},querySelector:()=>node};
const document=Object.assign(new EventTarget(),{body:{},visibilityState:'visible',hasFocus:()=>focused,querySelectorAll:()=>[root]});
let effects=[],cleanup=[];
const Z={useMemo:f=>f(),useLayoutEffect:f=>effects.push(f),useState:init=>init===null?
 [click,x=>click=typeof x==='function'?x(click):x]:
 [saved??=init(),x=>saved=typeof x==='function'?x(saved):x]};
const {T3UseTasks,T3ShelfOpen,T3ProjectVisit,T3ShelfLocation}=eval(fs.readFileSync('shelf.js','utf8')+
 ';({T3UseTasks,T3ShelfOpen,T3ProjectVisit,T3ShelfLocation})');
const thread={key,status:'working',latestRun:{runId:'r1',status:'running'}};
function render(){
 cleanup.forEach(f=>f?.()); effects=[];
 const tasks=T3UseTasks(true,[],[thread],[],key,T3ProjectVisit(location),T3ShelfLocation(location));
 cleanup=effects.map(f=>f());
 return tasks.list.map(t=>t.label);
}
function open(origin,id='t'){
 T3ShelfOpen((ref,state)=>{key=ql(ref);location={state}}, {environmentId:'env',threadId:id},origin);
}
const pending=['已完成'];
function start(id){
 thread.latestRun={runId:id,status:'running'};thread.status='working';
 assert.deepEqual(render(),['工作中']);
}
function finish(){
 thread.status='ready';Object.assign(thread.latestRun,{status:'completed',completedAt:'now'});
 assert.deepEqual(render(),pending);
}
function scroll(){document.dispatchEvent(new Event('scroll'))}
assert.deepEqual(render(),['工作中']);
open('project');render();finish();paint();
assert.equal(saved[key].state,'pending'); // still scrolled up
open('project','other');assert.deepEqual(render(),pending);
node.scrollTop=600;scroll();assert.deepEqual(render(),pending);
assert.equal(mutate,null);
open('project');render();
for(const overrides of [{threadFindKey:'remote/t'},{t3Result:'old'},{timelineLoading:'true'}]){
 const before=root.dataset;root.dataset={...before,...overrides};mutate();paint();scroll();
 assert.equal(saved[key].state,'pending');root.dataset=before;
}
focused=false;scroll();assert.equal(saved[key].state,'pending');
focused=true;node.scrollTop=550;window.dispatchEvent(new Event('focus'));
assert.equal(saved[key].state,'pending');
node.scrollTop=600;scroll(); // already read in this event, without a timer or another frame
assert.equal(saved[key].state,'read');
assert.equal(mutate,null);assert.equal(frame,null);assert.deepEqual(render(),[]);
// Leaving partway through a task keeps the shortcut, even after native visit tracking.
open('project','other');start('r2');root.dataset.t3Result='r2';finish();
node.scrollTop=220;
open(true);render();paint();
open('project','other');assert.deepEqual(render(),pending);
assert.equal(mutate,null);
// Automatic scrolling to the end followed by scrolling back up is a partial read.
node.scrollTop=600;
open(true);render();paint();assert.deepEqual(render(),pending);
node.scrollTop=320;scroll();
open('project','other');assert.deepEqual(render(),pending);
// Background, stale and still-loading timelines cannot acknowledge the result.
node.scrollTop=600;focused=false;
open(true);render();paint();scroll();
open('project','other');assert.deepEqual(render(),pending);
focused=true;root.dataset.t3Result='r1';
open(true);render();paint();scroll();
root.dataset.t3Result='r2';root.dataset.timelineLoading='true';mutate();paint();
open('project','other');assert.deepEqual(render(),pending);
delete root.dataset.timelineLoading;
// Opening from the task shortcut keeps the result until switching, even at the bottom.
open(true);render();paint();scroll();assert.deepEqual(render(),pending);
open('project','other');assert.deepEqual(render(),[]);
// A short answer already fits on the first frame after changing entrances.
start('r3');finish();open(true);render();open('project');render();
node.scrollTop=0;node.scrollHeight=node.clientHeight;root.dataset.t3Result='r3';
paint();assert.equal(saved[key].state,'read');assert.deepEqual(render(),[]);
// A newer run supersedes the pending frame. Its detail may arrive later.
start('r4');finish();start('r5');assert.equal(frame,null);finish();paint();
assert.equal(saved[key].state,'pending');
document.visibilityState='hidden';root.dataset.t3Result='r5';mutate();paint();
assert.equal(saved[key].state,'pending');
document.visibilityState='visible';document.dispatchEvent(new Event('visibilitychange'));
assert.equal(saved[key].state,'read');assert.deepEqual(render(),[]);
start('r6');finish();paint();assert.equal(saved[key].state,'pending');
root.dataset.t3Result='r6';mutate();paint();assert.deepEqual(render(),[]);
// The task can finish while already open. Ignore the old run until the new result loads.
open('project','other');start('r7');open(true);render();finish();paint();
open('project','other');assert.deepEqual(render(),pending);
open(true);render();root.dataset.t3Result='r7';mutate();paint();
assert.deepEqual(render(),pending);
key='draft:new';assert.deepEqual(render(),[]);
console.log('PASS: project read at end, task read on switch, partial read, scroll back, focus, loading and new run');
