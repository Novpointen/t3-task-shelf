// Sidebar shortcuts only. Scoped thread keys and run markers stay in this client.
const T3ShelfStorage = "t3:local:project-task-shelf:v1";
function T3ShelfRead() {
  try {
    const saved = JSON.parse(localStorage.getItem(T3ShelfStorage));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
  } catch {}
  return {};
}
function T3ShelfCompute(threads, visits, saved, viewKey, click, projectVisit, taskVisit) {
  const next = {...saved}, list = [], seen = new Set();
  // Keep a viewed result until another conversation actually becomes visible.
  // A modal, a temporary empty route, or changing sidebar entry is not a switch.
  for (const [key,mark] of Object.entries(saved)) {
    if (mark?.state==='viewing' && viewKey!=null && viewKey!==key)
      next[key]={id:mark.id,state:'read'};
  }
  const labels = {working:'工作中', preparing:'准备中', waiting:'等待中',
    approval:'待批准', input:'待回复', request:'待处理', action:'待处理'};
  for (const t of threads) {
    const key = kde(t);
    if (seen.has(key)) continue;
    seen.add(key);
    const row = {...t, lastVisitedAt:qh(t.lastVisitedAt, visits[key])};
    const status = c1(row), run = t.latestRun;
    const id = run?.runId || run?.startedAt || '';
    const stamp = id || run?.completedAt || '';
    const prev = next[key];
    const current = prev && (!prev.id || prev.id === stamp);
    const ended = run?.completedAt && !['interrupted','cancelled'].includes(run.status);
    const failed = status === 'failed' || status === 'limited' || run?.status === 'failed';
    const live = Object.hasOwn(labels,status);
    if (live) {
      // A new run may still have the preceding run's metadata while starting.
      next[key] = {id:run?.completedAt ? '' : id, state:'pending'};
    } else {
      if (!ended || row.source?.latestRunQuiet || row.source?.latestRunStopRequested) {
        if (run?.completedAt) delete next[key];
        continue;
      }
      if (current && prev.state === 'read') {
        if (!v1(row)) delete next[key];
        continue;
      }
      const completed = !failed && run.status==='completed' && viewKey===key;
      const project = completed && projectVisit===key;
      const task = completed && taskVisit===key;
      // A task click selects the row. Only the timeline can confirm it was read.
      const viewing = !project && ((current && prev.state==='viewing') ||
        (!task && viewKey===key && click?.key===key && click.stamp===stamp));
      if (!viewing && !(current && ['pending','viewing'].includes(prev.state)) && !v1(row)) {
        delete next[key];
        continue;
      }
      next[key] = {id:stamp, state:viewing?'viewing':'pending'};
    }
    list.push({key, thread:t, live, stamp,
      label:live ? labels[status] : failed ? '失败待阅' : '已完成',
      color:live ? ['working','preparing','waiting'].includes(status) ? '#699cff' : '#e4ac54'
                 : failed ? '#e88783' : '#31bc96',
      time:Date.parse((live ? run?.startedAt : run?.completedAt) || t.updatedAt) || 0});
  }
  list.sort((a,b)=>Number(b.live)-Number(a.live) || b.time-a.time);
  return {list,next};
}
function T3ShelfWatchEnd(key,stamp,trackPosition,onPosition) {
  // Scroll events report the end immediately. For initial mount and lazy
  // timeline updates, check after React commits the pending mark and layout.
  const events=new AbortController();
  let frame=null, previousEnd;
  function check() {
    if (events.signal.aborted || document.visibilityState!=='visible' || !document.hasFocus()) return;
    const root=Array.from(document.querySelectorAll('[data-t3-result]')).find(el=>
      el.dataset.threadFindKey===key && el.dataset.t3Result===stamp && !el.dataset.timelineLoading);
    const node=root?.querySelector('.messages-timeline-scroll');
    if (!node?.clientHeight || !node.checkVisibility({visibilityProperty:true,opacityProperty:true}) ||
        !node.querySelector('[data-timeline-row-id]')) return;
    const atEnd=node.scrollHeight-node.clientHeight-node.scrollTop<=2;
    if (atEnd===previousEnd || (!trackPosition && !atEnd)) return;
    previousEnd=atEnd;
    // Task views can auto-scroll to the end before the user scrolls back up.
    if (!trackPosition) stop();
    onPosition(atEnd);
  }
  function schedule() {
    if (frame===null) frame=requestAnimationFrame(()=>{frame=null;check()});
  }
  const observer=new MutationObserver(schedule);
  observer.observe(document.body,{subtree:true,childList:true,
    attributeFilter:['data-t3-result','data-thread-find-key','data-timeline-loading']});
  const options={signal:events.signal};
  document.addEventListener('scroll',check,{...options,capture:true,passive:true});
  document.addEventListener('visibilitychange',check,options);
  window.addEventListener('focus',check,options);
  window.addEventListener('resize',schedule,options);
  function stop(){
    events.abort();
    observer.disconnect();
    if (frame!==null) cancelAnimationFrame(frame);
  }
  schedule();
  return stop;
}
// Keep the origin on the history entry, including same-thread navigation.
function T3ShelfOpen(open, ref, origin = false) {
  const key = ql(ref);
  const nav = origin===true ? open(ref, {t3LocalTaskShelfKey:key}) :
    origin==="project" ? open(ref, {t3LocalProjectKey:key}) : open(ref);
  window.dispatchEvent(new CustomEvent('t3-local-shelf-open',{detail:{key,nav}}));
  return nav;
}
function T3ProjectVisit(location) {
  return location.state?.t3LocalProjectKey ?? null;
}
function T3UseTasks(enabled,pins,active,working,viewKey,projectVisit,taskVisit) {
  const visits = Lm(Kue);
  const [saved,setSaved] = Z.useState(T3ShelfRead);
  const [click,setClick] = Z.useState(null);
  const {list,next} = Z.useMemo(()=>T3ShelfCompute(enabled?[...pins,...active,...working]:[],visits,saved,viewKey,click,projectVisit,taskVisit),
    [enabled,pins,active,working,visits,saved,viewKey,click,projectVisit,taskVisit]);
  const task = viewKey!=null && viewKey===taskVisit;
  const stamp = (task || viewKey===projectVisit) && list.find(item=>item.key===viewKey &&
    !item.live && item.thread.latestRun.status==='completed')?.stamp;
  Z.useLayoutEffect(()=>{
    if (!stamp) return;
    return T3ShelfWatchEnd(viewKey,stamp,task,atEnd=>setSaved(current=>{
      const mark=current[viewKey];
      const state=task ? (atEnd?'viewing':'pending') : 'read';
      if (mark?.id!==stamp || mark.state==='read' || mark.state===state) return current;
      return {...current,[viewKey]:{id:stamp,state}};
    }));
  },[viewKey,stamp,task]);
  Z.useLayoutEffect(()=>{
    if (click && (viewKey===click.key || (viewKey!=null && viewKey!==click.from))) setClick(null);
    const value = JSON.stringify(next);
    if (value !== JSON.stringify(saved)) setSaved(next);
    try { if (localStorage.getItem(T3ShelfStorage)!==value) localStorage.setItem(T3ShelfStorage,value); } catch {}
    function opened(event) {
      const {key,nav} = event.detail;
      const item = list.find(x=>x.key===key);
      if (!item || item.live) {setClick(null);return;}
      const request={key,stamp:item.stamp,from:viewKey};
      setClick(request);
      Promise.resolve(nav).catch(()=>setClick(current=>current===request?null:current));
    }
    function sync(e){ if(e.key===T3ShelfStorage) setSaved(T3ShelfRead()); }
    window.addEventListener('t3-local-shelf-open',opened);
    window.addEventListener('storage',sync);
    return ()=>{
      window.removeEventListener('t3-local-shelf-open',opened);
      window.removeEventListener('storage',sync);
    };
  },[saved,next,list,viewKey,click]);
  return {list,keys:new Set(list.map(item=>item.key)),taskVisit};
}
function T3ShelfLocation(location) {
  return location.state?.t3LocalTaskShelfKey ?? null;
}
function T3ActiveShortcut(routeKey, origin, tasks) {
  return routeKey !== null && origin === routeKey && tasks.keys.has(routeKey) ? routeKey : null;
}
// Native folder rows supply selection, keyboard handling and the hover menu.
// Keep the project and pin data intact for actions and after reading.
function T3TaskShelf({tasks,renderRow,open,click,activeKey}) {
  const [fold,collapse] = Z.useState(false);
  const {list}=tasks, h=Z.createElement;
  if (!list.length) return null;
  const common = {width:'100%',display:'flex',alignItems:'center',gap:'8px',padding:'0 10px',
    borderRadius:'8px',cursor:'pointer',fontSize:'13px',textAlign:'left'};
  return h('li',{'data-local-task-shelf':'',style:{listStyle:'none',order:-4,minWidth:0,margin:'6px 0 2px'}},
    h('button',{type:'button','aria-expanded':!fold,onClick:()=>collapse(!fold),
      className:'text-muted-foreground hover:bg-sidebar-accent',style:{...common,height:'27px',fontWeight:500}},
      '任务',h('span',{style:{fontSize:'11px',opacity:.85}},list.length),
      h('svg',{width:13,height:13,viewBox:'0 0 16 16',fill:'none','aria-hidden':true,style:{marginLeft:'auto',transform:fold?'rotate(-90deg)':'rotate(0deg)'}},
        h('path',{d:'M3 6l5 5 5-5',stroke:'currentColor',strokeWidth:1.4,strokeLinecap:'round'}))),
    h(T3Slide,{open:!fold,section:'tasks'},fold?null:list.map(item=>{
      const row=renderRow(item.thread,item.thread.pinnedAt!=null?'pinned':'active','shelf:tasks');
      return Z.cloneElement(row,{
        key:item.key, variant:'folder',navigationParent:'shelf:tasks',localTask:item,
        sortableId:'task:'+item.key, sortableDisabled:true, revealRef:undefined, isPinned:false,
        isActive:activeKey===item.key, isRenaming:false, jumpLabel:null, sweepAction:null,
        onThreadClick:(event,ref)=>click(event,ref,true),
        onThreadActivate:ref=>T3ShelfOpen(open,ref,true)
      });
    })));
}

// The built-in unassigned group is the source for 最近. Keep its own
// expansion, pagination, new-thread action, and stable scoped keys.
function T3IsRecent(group) {
  return typeof group?.projectKey==='string' && group.projectKey.endsWith('no-project');
}
function T3FolderOrder(folders) {
  return [...folders.filter(f=>!T3IsRecent(f.group)),...folders.filter(f=>T3IsRecent(f.group))];
}
// The heading hides the entire list. Reopen with the folder summaries only.
function T3ProjectToggle({folders,toggle,folded,setFolded,onAddProject,chevron}) {
  function apply() {
    if (folded) {
      for (const folder of folders) if (!T3IsRecent(folder.group) && !folder.collapsed) toggle(folder.group);
    }
    setFolded(!folded);
  }
  return T3SectionToggle('项目',!folded,folded?'展开项目列表':'收起项目列表',apply,onAddProject,chevron);
}
function T3PinsToggle({folded,setFolded}) {
  return T3SectionToggle('已置顶',!folded,folded?'展开置顶会话':'收起置顶会话',
    ()=>setFolded(!folded));
}
function T3SectionToggle(label,expanded,action,apply,onAddProject,chevron) {
  const h=Z.createElement;
  const section=label==='项目'
    ? {'data-local-projects':'',style:{listStyle:'none',marginBottom:0,position:'relative'}}
    : {'data-local-pins':'',style:{listStyle:'none',order:-3}};
  return h('li',section,
    h('button',{type:'button','aria-expanded':expanded,'aria-label':label+'，'+action,title:action,
      onClick:apply,className:'text-muted-foreground hover:bg-sidebar-accent',
      style:{display:'flex',width:'100%',alignItems:'center',height:36,padding:'12px 16px 4px',gap:6,
        borderRadius:10,cursor:'pointer',textAlign:'left',fontFamily:'inherit',fontSize:13.5,
        fontWeight:500,lineHeight:'20px',color:'var(--mu, currentColor)'}},
      label,
      chevron?h(chevron,{'aria-hidden':true,className:'size-3 shrink-0',style:{marginLeft:'auto',rotate:expanded?'0deg':'-90deg'}}):
      h('svg',{width:13,height:13,viewBox:'0 0 16 16',fill:'none','aria-hidden':true,style:{marginLeft:'auto',transform:expanded?'rotate(0deg)':'rotate(-90deg)'}},
        h('path',{d:'M3 6l5 5 5-5',stroke:'currentColor',strokeWidth:1.4,strokeLinecap:'round'}))),
    onAddProject && h('button',{type:'button','aria-label':'新建项目',title:'新建项目',
      'aria-haspopup':'dialog',onClick:onAddProject,className:'hover:bg-sidebar-row-hover',
      style:{position:'absolute',right:33,top:9,width:26,height:26,maxHeight:26,padding:0,
        display:'grid',placeItems:'center',cursor:'pointer',borderRadius:7,
        color:'var(--mu, currentColor)',transition:'background-color 120ms ease'}},
      h('svg',{width:16,height:16,viewBox:'0 0 16 16',fill:'none','aria-hidden':true},
        h('path',{d:'M8 2.75v10.5M2.75 8h10.5',stroke:'currentColor',strokeWidth:1.5,strokeLinecap:'round'}))));
}

function T3SettledRows(rows, open, more) {
  // Keep the native toggle and drag target available while folded.
  const boundary=rows.findIndex(row=>row?.key==='settled-placeholder');
  if(boundary<0) return more?[...rows,more]:rows;
  const items=rows.splice(boundary+1);
  if(more) items.push(more);
  rows.push(Z.createElement(T3Slide,{key:'t3-settled-panel',open,section:'settled'},items));
  return rows;
}

// Keep the last committed rows only for the exit transition. The grid animates
// to the list's intrinsic height, including wrapped titles and nested folders.
function T3Slide({open, section, children}) {
  const h=Z.createElement;
  const previous=Z.useRef(null);
  const [retained,setRetained]=Z.useState(open);
  Z.useLayoutEffect(()=>{
    if(open) previous.current=children;
    else if(!retained) previous.current=null;
  },[open,children,retained]);
  Z.useLayoutEffect(()=>{
    if(open) {setRetained(true);return;}
    if(!retained) return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRetained(false);return;
    }
    // Also release if the transition was suppressed or the window was hidden.
    const id=setTimeout(()=>setRetained(false),280);
    return ()=>clearTimeout(id);
  },[open,retained]);
  const tasks=section==='tasks';
  return h(tasks?'div':'li',{
    'data-t3-slide':section,'aria-hidden':!open,inert:!open,role:'presentation',
    style:{display:'grid',gridTemplateRows:open?'1fr':'0fr',gridTemplateColumns:'minmax(0,1fr)',
      minWidth:0,listStyle:'none',marginBottom:open||tasks?0:-1},
    onTransitionEnd:e=>{
      if(!open&&e.target===e.currentTarget&&e.propertyName==='grid-template-rows') setRetained(false);
    }
  },h('div',{style:{minHeight:0,overflow:'clip'}},
    h('ul',{role:'presentation',style:{display:'flex',flexDirection:'column',gap:1,
      listStyle:'none',margin:0,padding:0,minWidth:0,
      ...(tasks?{maxHeight:'min(32vh, 311px)',overflowY:'auto'}:{})}},
      open?children:retained?previous.current:null)));
}

// Use the same scratch workspace resolution and project picker as T3's commands.
function T3NewChat({button}) {
  const {scratchEnvironmentId,startScratchThread}=yH();
  const {activeThread,activeDraftThread}=m2();
  const {isMobile,setOpenMobile}=tC();
  const pending=Z.useRef(false);
  const env=scratchEnvironmentId(activeThread?.environmentId??activeDraftThread?.environmentId??null);
  const closeMobile=()=>{if(isMobile)setOpenMobile(false)};
  function chooseProject() {
    closeMobile();
    s1({open:'new-thread-in'});
  }
  async function create(event) {
    if(event.shiftKey) return button.props.onClick(event);
    if(pending.current) return;
    if(env==null) return chooseProject();
    pending.current=true;
    try {
      closeMobile();
      await startScratchThread(env);
    } finally {pending.current=false}
  }
  const h=Z.createElement;
  return h(Z.Fragment,null,
    Z.cloneElement(button,{'data-t3-new-main':'',onClick:create,
      disabled:env==null && button.props.disabled,
      tooltip:env==null?'选择项目新建对话':'新建无项目对话'}),
    h('button',{type:'button','data-t3-pick-project':'','aria-label':'选择项目新建对话',
      'aria-haspopup':'dialog',title:'选择项目新建对话',onClick:chooseProject,
      disabled:button.props.disabled,
      className:'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-sidebar-row-hover'},
      h('svg',{width:16,height:16,viewBox:'0 0 16 16',fill:'none','aria-hidden':true},
        h('path',{d:'M3.5 6l4.5 4.5L12.5 6',stroke:'currentColor',strokeWidth:1.5,strokeLinecap:'round',strokeLinejoin:'round'}))));
}
