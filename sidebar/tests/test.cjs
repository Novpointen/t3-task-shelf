"use strict";
const assert=require('node:assert/strict'),fs=require('node:fs');
const window=new EventTarget(), store=new Map();
const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const ql=x=>x.environmentId+'/'+x.threadId,dc=(environmentId,threadId)=>({environmentId,threadId}),kde=t=>ql(dc(t.environmentId,t.id));
const qh=(a,b)=>b||a,c1=t=>t.status,v1=t=>!!t.lastVisitedAt&&t.latestRun.completedAt>t.lastVisitedAt;
const Kue=null,Lm=()=>visits;
let intent=null,state,visits={},effect,cleanup,opened,rows,navState;
const Z={cloneElement:(row,props)=>({...row,props:{...row.props,...props}}),createElement:(tag,props,...children)=>({tag,props,children}),
 useState:init=>init===null?[intent,v=>intent=typeof v==='function'?v(intent):v]:typeof init==='function'?[state??=init(),v=>state=typeof v==='function'?v(state):v]:[false,()=>{}],
 useMemo:f=>f(),useLayoutEffect:f=>effect=f};
const {T3TaskShelf,T3ShelfOpen,T3UseTasks,T3ActiveShortcut,T3ShelfLocation}=eval(fs.readFileSync('shelf.js','utf8')+';({T3TaskShelf,T3ShelfOpen,T3UseTasks,T3ActiveShortcut,T3ShelfLocation})');
const t={environmentId:'local',id:'a',title:'test',status:'working',latestRun:{runId:'r1'}};
let threads=[t];
function open(ref,options){opened=ref;navState=options;return Promise.resolve()}
let nativeSelected;
const click=(event,ref,fromShelf)=>T3ShelfOpen(open,ref,fromShelf);
const renderRow=(thread,section)=>({props:{thread,section,isActive:opened&&ql(opened)===kde(thread),onSnooze:noop,onSettle:noop}});
function noop(){}
function render(){
 cleanup?.();
 const route=opened ? ql(opened) : null;
 const tasks=T3UseTasks(true,[t],threads,[],route,null,T3ShelfLocation({state:navState}));
 const activeKey=T3ActiveShortcut(route,tasks.taskVisit,tasks);
 nativeSelected=route===kde(t)&&activeKey===null;
 let tree=T3TaskShelf({tasks,renderRow,open,click,activeKey});
 cleanup=effect();
 rows=tree?.children[1].children[0]||[];
 for(const r of rows){
   assert.equal(r.props.variant,'folder');
   assert.equal(r.props.onSettle,noop);
   assert.equal(r.props.onSnooze,noop);
   assert(threads.includes(r.props.thread));
   assert.equal(r.props.sortableId,'task:'+kde(r.props.thread));
   assert.equal(r.props.revealRef,undefined);
   if (nativeSelected) assert.equal(r.props.isActive,false);
 }
 return rows.map(r=>r.props.localTask.label);
}
(async()=>{
 assert.deepEqual(render(),['工作中']);
 rows[0].props.onThreadClick({},dc('local','a'));await Promise.resolve();assert.equal(ql(opened),'local/a');
 assert.deepEqual(navState,{t3LocalTaskShelfKey:'local/a'});
 assert.deepEqual(render(),['工作中']);
 assert.equal(rows[0].props.isActive,true);
 assert.equal(nativeSelected,false);
 T3ShelfOpen(open,dc('local','a'));await Promise.resolve();assert.deepEqual(render(),['工作中']);
 assert.equal(nativeSelected,true);assert.equal(rows[0].props.isActive,false);
 rows[0].props.onThreadActivate(dc('local','a'));await Promise.resolve();render();
 assert.equal(nativeSelected,false);assert.equal(rows[0].props.isActive,true);
 t.status='ready';t.latestRun.status='completed';t.latestRun.completedAt='2026-12-23T12:00:00Z';visits['local/a']='2026-12-23T12:01:00Z';
 assert.deepEqual(render(),['已完成']);state=undefined;assert.deepEqual(render(),['已完成']);
 T3ShelfOpen(open,dc('other','a'));await Promise.resolve();assert.equal(navState,undefined);assert.deepEqual(render(),['已完成']);
 // Clicking a result retains the same selected task, even after reload or a temporary null route.
 rows[0].props.onThreadClick({},dc('local','a'));await Promise.resolve();
 assert.deepEqual(render(),['已完成']);assert.equal(rows[0].props.isActive,true);
 assert.equal(state['local/a'].state,'pending');
 state=undefined;assert.deepEqual(render(),['已完成']);
 opened=null;assert.deepEqual(render(),['已完成']);
 T3ShelfOpen(open,dc('local','a'));assert.deepEqual(render(),['已完成']);
 assert.equal(nativeSelected,true);
 assert.equal(threads.length,1);
 // Navigation without a sidebar click also clears the viewed result.
 open(dc('other','a'));assert.deepEqual(render(),[]);
 open(dc('local','a'));assert.deepEqual(render(),[]);
 t.latestRun={runId:'r2'};t.status='working';assert.deepEqual(render(),['工作中']);
 const other={...t,environmentId:'other',lastVisitedAt:'2026-12-22',status:'ready',latestRun:{runId:'r3',completedAt:'2026-12-23'}};
 threads.push(other);assert.deepEqual(render(),['工作中','已完成']);
 T3ShelfOpen(open,dc('other','a'));await Promise.resolve();
 assert.deepEqual(render(),['工作中','已完成']);
 t.status='ready';t.latestRun.completedAt='2026-12-24';
 assert.deepEqual(render(),['已完成','已完成']);
 T3ShelfOpen(open,dc('local','a'));await Promise.resolve();
 assert.deepEqual(render(),['已完成']);assert.equal(rows[0].props.thread,t);
 state=undefined;assert.deepEqual(render(),['已完成']);
 open(dc('local','b'));assert.deepEqual(render(),[]);
 state=undefined;assert.deepEqual(render(),[]);
 // Unconfirmed route changes never dismiss results. A later run supersedes the viewed run.
 t.status='working';t.latestRun={runId:'new'};render();
 t.status='ready';t.latestRun.completedAt='2026-12-25';render();
 T3ShelfOpen(()=>Promise.reject(new Error('blocked')),dc('local','a'),true);await Promise.resolve();
 assert.deepEqual(render(),['已完成']);
 open(dc('local','c'));assert.deepEqual(render(),['已完成']);
 rows[0].props.onThreadActivate(dc('local','a'));render();
 t.status='working';t.latestRun={runId:'newer'};assert.deepEqual(render(),['工作中']);
 open(dc('local','b'));assert.deepEqual(render(),['工作中']);
 t.status='preparing';assert.deepEqual(render(),['准备中']);
 t.status='ready';t.latestRun={runId:'r4',completedAt:'2026-12-25',status:'cancelled'};assert.deepEqual(render(),[]);
 const bundle=fs.readFileSync(process.env.PATCHED_ENTRY,'utf8');
 assert(bundle.includes('e.hidden||a.push(t(br.get(e.key),e.section))'));
 assert(bundle.includes('T3FolderOrder(ute(d,P,f)).map(e=>{let t='));
 assert(bundle.includes('ae=[...N,...ie===null?P:ie.flatMap(fde)'));
 assert(bundle.includes('isActive:Xt===i&&t3Shortcut===null'));
 console.log('PASS: native pins and folders preserved, same-thread selection both ways, retained result until switch, failed navigation, reload, new run, environment scope');
})().catch(e=>{console.error(e);process.exitCode=1});
