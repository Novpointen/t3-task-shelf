"""Exact replacements for the T3 Code 0.1.17 web bundle only.

Anchor snippets from T3 Code © 2026 T3 Tools Inc. See licenses/t3-code.txt.
"""
def patch_timeline(s):
    # B3 memoizes the virtual list wrapper. Invalidate it when the loaded
    # result changes, even if its child elements are reused.
    replacements = [
        ('var B3=(0,$.memo)(function(e){let t=(0,Q.c)(495)',
         'var B3=(0,$.memo)(function(e){let t=(0,Q.c)(496)'),
        ('let Ls;t[478]!==co||t[479]!==At',
         'let t3Result=!Jt&&!lt&&!Ue&&!p&&ar.length&&V?.status==="completed"'
         '&&V.completedAt?V.runId:void 0,Ls;t[495]!==t3Result||t[478]!==co||t[479]!==At'),
        ('"data-thread-find-key":At,"data-timeline-loading":xs',
         '"data-thread-find-key":At,"data-t3-result":t3Result,"data-timeline-loading":xs'),
        ('t[484]=Is,t[485]=Ls', 't[484]=Is,t[485]=Ls,t[495]=t3Result'),
    ]
    for before, after in replacements:
        if s.count(before) != 1:
            raise ValueError('Unexpected timeline layout near ' + repr(before))
        s = s.replace(before, after)
    return s


def patch(s, shelf):
    def change(a,b):
        nonlocal s
        if s.count(a)!=1:
            raise ValueError('Unexpected frontend layout near ' + repr(a[:60]))
        s=s.replace(a,b)
    # Leave native pinned rows, folder contents, overflow counts and keyboard order intact.
    # Use the actual displayed conversation. The reveal key is deliberately null
    # for task shortcuts, and the active row may instead be a parent conversation.
    change('activeKeys:Tr}=ode({projectScopeKey:tn,','activeKeys:Tr}=ode({viewKey:Pt??(Ce?.kind==="draft"?"draft:"+Ce.draftId:null),projectVisit:vd(y.stores.location,T3ProjectVisit),taskVisit:vd(y.stores.location,T3ShelfLocation),projectScopeKey:tn,')
    change('settledThreads:L}=M,R;t[2]', 'settledThreads:L}=M,t3Tasks=T3UseTasks(d!==null,N,P,F,e.viewKey,e.projectVisit,e.taskVisit),R;t[2]')
    change('projectFolders:ie,toggleProjectFolder:G,','t3Tasks,projectFolders:ie,toggleProjectFolder:G,')
    change('projectFolders:dr,toggleProjectFolder:fr,','t3Tasks,projectFolders:dr,toggleProjectFolder:fr,')
    # Observe history state even for clicks between two rows with the same URL.
    change('e.pinned&&!e.archived}),Er=OU(),Dr;', 'e.pinned&&!e.archived}),t3Shortcut=T3ActiveShortcut(Pt,t3Tasks.taskVisit,t3Tasks),Er=OU(),Dr;')
    change('isActive:Xt===i,revealRef:Xt===i?sn:void 0,','isActive:Xt===i&&t3Shortcut===null,revealRef:Xt===i?sn:void 0,')
    # The task shortcut is a second view, not a second sortable copy of the real row.
    change('"data-thread-item":D,"data-sidebar-section":e.section,...Rt,...u,','"data-thread-item":e.localTask?"task:"+D:D,"data-sidebar-section":e.section,...Rt,...u,')
    change('"data-sidebar-row":D,"data-sidebar-parent":e.navigationParent,"aria-label":Ht.label,"aria-current":Ht.current,"data-testid":r?', '"data-sidebar-row":e.localTask?"task:"+D:D,"data-sidebar-parent":e.navigationParent,"aria-label":Ht.label,"aria-current":Ht.current,"data-testid":r?')
    change('let te=AJ(ee),ne=pne()', 'let te=AJ(ee)&&!e.localTask,ne=pne()')
    hook='else switch(e.marker){case`pinned-header`:'
    change(hook,hook+"if(dr!==null)a.push((0,Q.jsx)(T3TaskShelf,{tasks:t3Tasks,renderRow:t,open:Ai,click:Ji,activeKey:t3Shortcut},'t3-local-task-shelf'));")
    change('Ji=hr((e,t)=>{if(Dee(e.target))', 'Ji=hr((e,t,origin=false)=>{if(Dee(e.target))')
    change('if(Ai(t),Pt!==r)return;', 'if(T3ShelfOpen(Ai,t,origin),Pt!==r)return;')
    change('t=(t,n,r)=>{let i=ql(dc(t.environmentId,t.id)),a=n===`active`',
           't=(t,n,r,project=false)=>{let i=ql(dc(t.environmentId,t.id)),a=n===`active`')
    change('onThreadClick:Ji,onThreadActivate:Ai,onStartRename:Hi',
           'onThreadClick:project?((event,ref)=>Ji(event,ref,"project")):Ji,'
           'onThreadActivate:project?(ref=>T3ShelfOpen(Ai,ref,"project")):Ai,onStartRename:Hi')
    # Preserve the task label within the native hover-to-actions slot.
    change('Ht=tg({title:S.title,statusLabel:M?', 'Ht=tg({title:S.title,statusLabel:e.localTask?e.localTask.label:M?')
    change('children:[f,r?mn:null,an,qt,', 'children:[e.localTask?(0,Q.jsx)("span",{"aria-hidden":true,style:{position:"absolute",insetInlineStart:15,width:7,height:7,borderRadius:"50%",backgroundColor:e.isActive?"currentColor":e.localTask.color,pointerEvents:"none"}}):f,r?mn:null,an,qt,')
    change('children:M?(0,Q.jsx)(`span`,{className:`text-xs`,children:(0,Q.jsx)(eY,', 'children:e.localTask?(0,Q.jsx)("span",{className:"text-xs",style:{color:e.isActive?"var(--sidebar-foreground)":e.localTask.color},children:e.localTask.label}):M?(0,Q.jsx)(`span`,{className:`text-xs`,children:(0,Q.jsx)(eY,')
    # Carry the source of this navigation in the existing router state. Pt is the
    # scoped thread key, whereas Xt may point to the parent row for a child.
    change('Zt=De?.promotedTo!=null,Qt=',
           't3KeepShelf=Pt!==null&&y.state.location.state?.t3LocalTaskShelfKey===Pt,Zt=De?.promotedTo!=null||t3KeepShelf,Qt=')
    # Avoid changing the project filter or forcing an otherwise hidden thread
    # into a collapsed/truncated section. Visible rows retain their active state.
    change('routeKeyInPlace:Zt,isSearching:!Wt,',
           'routeKeyInPlace:Zt,isSearching:!Wt||t3KeepShelf,')
    change('routeRowThreadKey:Xt,departingThreadKey:cn',
           'routeRowThreadKey:t3KeepShelf?null:Xt,departingThreadKey:cn')
    change('...r.collapsed&&n!==Xt?', '...r.collapsed&&(t3KeepShelf||n!==Xt)?')
    # Keep Recent outside the Projects toggle, including navigation and show-more.
    change('ute(d,P,f).map(e=>{let t=', 'T3FolderOrder(ute(d,P,f)).map(e=>{let t=')
    change('onDragProject:fe?Nn:void 0,draggedProject:Fn,', 'onDragProject:fe&&!T3IsRecent(e.group)?Nn:void 0,draggedProject:Fn,')
    change('children:[N,R,z,B,te,re]', 'children:T3IsRecent(i)?[(0,Q.jsx)("span",{className:"min-w-0 flex-1",children:"最近"}),B,(0,Q.jsx)("span",{"aria-hidden":true,style:{width:16}}),re]:[N,R,z,B,te,re]')
    change('"data-testid":`sidebar-project-folder`,className:`group/project-folder relative mt-2 list-none first:mt-0`', '"data-testid":T3IsRecent(i)?"sidebar-recent-section":`sidebar-project-folder`,className:T3IsRecent(i)?"group/project-folder relative list-none":`group/project-folder relative mt-2 list-none first:mt-0`')
    # A folded folder must hide even its currently open conversation.
    change('i=e.threads.slice(r),a=i.filter(e=>IX(e)!==l),o=n||a.length===0;return{group:e.group,collapsed:t,threads:o?',
           'i=e.threads.slice(r),a=t?i:i.filter(e=>IX(e)!==l),o=n||a.length===0;return{group:e.group,collapsed:t,threads:t?[]:o?')
    # Keep the full pin data for tasks, drag targets and actions. Only fold rendered
    # pinned groups and rows. The extra header follows the native drag boundary.
    change('[S,C]=y(tde,!1,Ct),w=Lm(hde)', '[S,C]=y(tde,!1,Ct),[projectsFolded,setProjectsFolded]=y("t3:local:sidebar:projects-folded",!1,Ct),[pinsFolded,setPinsFolded]=y("t3:local:sidebar:pins-folded",!1,Ct),w=Lm(hde)')
    change('t3Tasks,projectFolders:ie,', 'projectsFolded,setProjectsFolded,pinsFolded,setPinsFolded,t3Tasks,projectFolders:ie,')
    change('t3Tasks,projectFolders:dr,', 'projectsFolded,setProjectsFolded,pinsFolded,setPinsFolded,t3Tasks,projectFolders:dr,')
    change('orderedThreadKeys:ae.map(IX)', 'orderedThreadKeys:(projectsFolded&&ie!==null?[...pinsFolded?[]:N,...ie.filter(f=>T3IsRecent(f.group)).flatMap(fde),...re,...U,...ne]:pinsFolded?ae.slice(N.length):ae).map(IX)')
    change('for(let e of oo)if(e.kind===`group`)', 'for(let e of oo)if(pinsFolded&&e.section===`pinned`&&(e.kind===`thread`||e.kind===`group`))continue;else if(e.kind===`group`)')
    hook=',`pinned-header`));break;case`pinned-divider`:'
    change(hook,hook.replace('break;', 'if(Hn.length>0)a.push((0,Q.jsx)(T3PinsToggle,{folded:pinsFolded,setFolded:setPinsFolded},"t3-local-pin-toggle"));break;'))
    # Keep a stable disclosure wrapper even while the rows are unmounted.
    # Close each folder separately, and keep Recent outside the project panel.
    start='for(let e of dr){let n=wX(e.group.projectKey)'
    end='}else switch(e.marker){case`pinned-header`:'
    native=s[s.index(start):s.index(end,s.index(start))]
    folder=native[native.index('let n=wX'):]
    heading,rows=folder.split('for(let r of e.threads)')
    heading=heading.replace('a.push(', 'target.push(')
    rows=rows.replace('a.push(', 'items.push(')
    rows=rows.replace('t(r,`active`,n)', 't(r,`active`,n,!recent)')
    change(native+end,'''{
     const projectRows=[],recentRows=[];
     for(let e of dr){
       const recent=T3IsRecent(e.group);
       if(projectsFolded&&!recent)continue;
       const target=recent?recentRows:projectRows,items=[];
       '''+heading+'''
       for(let r of e.threads)'''+rows+''';
       target.push((0,Q.jsx)(T3Slide,{open:!e.collapsed,section:recent?"recent":"folder",children:items},"slide:"+n));
     }
     // Reuse the native Add project command, including when only Recent has rows.
     a.push((0,Q.jsx)(T3ProjectToggle,{folders:dr,toggle:fr,folded:projectsFolded,setFolded:setProjectsFolded,onAddProject:Mt,chevron:f},"t3-local-project-toggle"));
     a.push((0,Q.jsx)(T3Slide,{open:!projectsFolded,section:"projects",children:projectRows},"t3-projects-panel"));
     a.push(...recentRows);
    }else switch(e.marker){case`pinned-header`:''')
    hook='case`pinned-divider`:a.push((0,Q.jsx)(DX,'
    change(hook,'''case`pinned-divider`:{
     const index=a.findIndex(row=>row?.key==="t3-local-pin-toggle");
     if(index>=0)a.push((0,Q.jsx)(T3Slide,{open:!pinsFolded,section:"pins",children:a.splice(index+1)},"t3-pins-panel"));
    }a.push((0,Q.jsx)(DX,''')
    # The native list ends with the Settled heading, drop target and rows.
    # Move its separate pagination button into the same animated panel.
    start='}return a})(),ar&&rr>0?'
    end=':null]})})}):null,Os;'
    more=s[s.index(start)+len(start):s.index(end,s.index(start))]
    if '"data-sidebar-row":`settled:more`' not in more or not more.endswith('})'):
        raise ValueError('Unexpected Settled pagination layout')
    change(start+more+end,'}return T3SettledRows(a,ar,ar&&rr>0?'+more[:-1]+',"settled-more"):null)})()'+end[len(':null'):])
    # Split only the sidebar control. Leave global shortcuts and folder "+" actions native.
    change('children:[N,L]}),t[45]=N,t[46]=L,t[47]=R)',
           'children:[N,(0,Q.jsx)(T3NewChat,{button:L})]}),t[45]=N,t[46]=L,t[47]=R)')
    # Function declarations are hoisted. Initialize constants before the entrypoint mounts.
    anchor='function wde(e){return e.preventDefault()}'
    change(anchor,'\n'+shelf+'\n'+anchor)
    return s
