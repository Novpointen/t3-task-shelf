'use strict';
// Run the actual sidebar navigation, route reveal and folder selection code
// against a virtual offscreen row. No user thread or preference data needed.
const fs=require('node:fs'), assert=require('node:assert/strict');
const bundle=fs.readFileSync(process.env.PATCHED_ENTRY,'utf8');
const original=fs.readFileSync(process.env.STOCK_ENTRY,'utf8');
const slice=(source,a,b)=>{
  const start=source.indexOf(a), end=source.indexOf(b,start+a.length);
  assert(start>=0 && end>start && end-start<2200, 'missing source boundary '+a+' ... '+b);
  return source.slice(start,end);
};
const revealHelpers=source=>slice(source,'function UJ(','var tse=');
const openCode=slice(bundle,'ki=(e,t)=>(AJ.getState().selectedThreadKeys.size','),t[111]=').slice(3)+')';
const {$,Z}={ $:{c:()=>[]}, Z:{useRef:x=>({current:x})} };
const window=new EventTarget(), AJ={getState:()=>({selectedThreadKeys:new Set()})};
const ql=t=>t.environmentId+'/'+t.threadId, rn=t=>t, b=false;
const y={state:{location:{}},navigate:({params,state})=>{y.state.location={params,state:state??{}};return Promise.resolve()}};
const open=eval(openCode);
const T3ShelfOpen=eval(slice(bundle,'function T3ShelfOpen(','function T3UseTasks(')+';T3ShelfOpen');
const target={environmentId:'desk',threadId:'outside-view'};
const alternate={environmentId:'remote',threadId:target.threadId};
const requestAnimationFrame=f=>{f();return 1};
const cancelAnimationFrame=()=>{};
const __=(arr,opts)=>opts.scopedProjectKeys ? [] : arr;
function createNavigationSimulator(source){
 source=source.slice(source.indexOf('function Cde('));
 const selected=source.indexOf('t3KeepShelf=')!==-1;
 const {Qoe,ese}=eval(revealHelpers(selected?bundle:original)+';({Qoe,ese})');
 const state={observedKey:null,pendingKey:null};
 const getRouteParts=eval('(Pt,Xt,De,Wt)=>{let '+slice(source,selected?'t3KeepShelf=Pt':'Zt=De?.promotedTo!=null',',Qt=')+';return {Zt,'+
     slice(source,'routeKeyInPlace:Zt,',',scopedProjectKeys:Bt')+','+
     slice(source,'routeRowThreadKey:',',departingThreadKey:cn')+'}}');
 return function(ref,visible=true,key=ql(ref),promoted=false){
   const parts=getRouteParts(ql(ref),key,promoted?{promotedTo:'dest'}:null,true);
   const {widensScope}=ese({...parts,reveal:state,routeKey:key,findThread:()=>ref,scopedProjectKeys:new Set(['unrelated'])});
   const callback=Qoe(state,key,parts.Zt);
   const viewport={scrollTop:47}, tasks={scrollTop:22};
   if(visible)callback({isConnected:true,matches:()=>false,getClientRects:()=>[{}],scrollIntoView(){viewport.scrollTop=830}},key);
   return {top:viewport.scrollTop,taskTop:tasks.scrollTop,widensScope,row:parts.routeRowThreadKey};
 };
}
const render=createNavigationSimulator(bundle), before=createNavigationSimulator(original);
const still={top:47,taskTop:22,widensScope:false,row:null};
T3ShelfOpen(open,target,true);
assert.deepEqual(y.state.location.params,target);
assert.equal(before(target).top,830);
assert.deepEqual(render(target),still);
T3ShelfOpen(open,alternate,true);
assert.deepEqual(render(alternate,false),still);
assert.deepEqual(render(alternate),still);
assert.deepEqual(render(alternate,true,'remote/parent'),still);
T3ShelfOpen(open,target,false);
assert.deepEqual(render(target),{top:830,taskTop:22,widensScope:true,row:ql(target)});
T3ShelfOpen(open,alternate,true);
assert.deepEqual(render(alternate),still);
assert.equal(render(target).top,830); // same local id in another environment
open(alternate);
assert.equal(render(alternate,true,ql(alternate),true).top,47);
open(target);
assert.equal(render(target).top,830);
console.log('PASS: native reveal reproduced, shelf stays in place, deferred mount, project filter, parent row, ordinary navigation, scoped id, draft promotion');
