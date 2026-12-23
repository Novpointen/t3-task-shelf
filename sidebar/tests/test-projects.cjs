'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const Z={createElement:(type,props,...children)=>({type,props,children})};
const toggleRow=eval(fs.readFileSync('shelf.js','utf8')+';T3ProjectToggle');
const folders=[true,false,false,true].map((collapsed,group)=>({collapsed,group}));
function toggle(group){folders[group].collapsed=!folders[group].collapsed}
let projectsFolded=false;
function button(){return toggleRow({folders,toggle,folded:projectsFolded,setFolded:v=>projectsFolded=v}).children[0].props}
assert.equal(button()['aria-expanded'],true);
button().onClick();
assert.equal(button()['aria-expanded'],false);
assert.equal(button()['aria-label'],'项目，展开项目列表');
button().onClick();
assert.equal(button()['aria-expanded'],true);
assert(folders.every(f=>f.collapsed));
toggle(1);assert.equal(folders[1].collapsed,false);
button().onClick();assert.equal(projectsFolded,true);
button().onClick();assert(folders.every(f=>f.collapsed));
const bundle=fs.readFileSync(process.env.PATCHED_ENTRY,'utf8');
assert(bundle.includes('setFolded:setProjectsFolded,onAddProject:Mt'));
assert(bundle.includes('s1({open:`add-project`})'));
for(const folded of [false,true]){
  let added=0;
  const [disclosure,add]=toggleRow({folders,folded,chevron:'native',toggle:assert.fail,setFolded:assert.fail,
    onAddProject:()=>added++}).children;
  assert.equal(disclosure.props['aria-expanded'],!folded);
  assert.equal(disclosure.children[1].props.style.rotate,folded?'-90deg':'0deg');
  assert.equal(add.type,'button');
  assert.equal(add.props['aria-label'],'新建项目');
  add.props.onClick();
  assert.equal(added,1);
}
console.log('PASS: native add-project button operates independently in both disclosure states');
const map=bundle.split('T3FolderOrder(ute(d,P,f)).map(')[1].split('),ae=[')[0];
const Tm=w=>w, Sg=g=>g, IX=t=>t, ade=(arr,key)=>arr.filter(x=>x===key), E=new Set(),jX=[],l=7;
let w=false;
const f=eval(map), folder={group:{projectKey:'demo'},threads:[1,2,3,4,5,6,7,8]};
assert.deepEqual(f(folder).threads,[]);assert.equal(f(folder).hiddenThreads.length,8);
w=true;
assert.deepEqual(f(folder).threads,[1,2,3,4,5,6,7]);
assert.deepEqual(f(folder).hiddenThreads,[8]);
assert(bundle.includes('if(projectsFolded&&!recent)continue;'));
assert(bundle.includes('target=recent?recentRows:projectRows'));
assert(bundle.indexOf('a.push(...recentRows)')>bundle.indexOf('"t3-projects-panel"'));
assert(bundle.includes('orderedThreadKeys:(projectsFolded&&ie!==null?'));
console.log('PASS: hide entire project list, reopen summaries, individual toggles, current row and overflow');
const pins=eval(fs.readFileSync('shelf.js','utf8')+';T3PinsToggle');
let folded=false;
const pinButton=()=>pins({folded,setFolded:v=>folded=v}).children[0].props;
assert.equal(pinButton()['aria-expanded'],true);
pinButton().onClick();assert.equal(pinButton()['aria-expanded'],false);
assert.equal(pinButton()['aria-label'],'已置顶，展开置顶会话');
const guard=bundle.split('for(let e of oo)if(')[1].split(')continue;else if(e.kind===`group`)')[0];
const hidden=eval('(e,pinsFolded)=>'+guard);
for(const kind of ['group','thread']){
  assert.equal(hidden({section:'pinned',kind},folded),true);
  assert.equal(hidden({section:'active',kind},folded),false);
}
assert.equal(hidden({kind:'marker',marker:'pinned-header'},folded),false);
pinButton().onClick();assert.equal(folded,false);
assert.equal(hidden({kind:'thread',section:'pinned'},folded),false);
assert(folders.every(f=>f.collapsed));
console.log('PASS: pin header, grouped and individual pins, independent expansion');

const {T3IsRecent,T3FolderOrder}=eval(fs.readFileSync('shelf.js','utf8')+';({T3IsRecent,T3FolderOrder})');
const recent={group:{projectKey:'desk:no-project'},collapsed:false,threads:['recent']};
const project={group:{projectKey:'desk:one'},collapsed:false,threads:['project']};
let toggled=[];
const openProjects=toggleRow({folders:[recent,project],toggle:g=>toggled.push(g),folded:true,setFolded:v=>assert.equal(v,false)});
openProjects.children[0].props.onClick();
assert.deepEqual(toggled,[project.group]);
assert.equal(T3IsRecent(project.group),false);
assert.deepEqual(T3FolderOrder([recent,project]),[project,recent]);
assert.deepEqual(T3FolderOrder([recent]),[recent]);
assert(bundle.includes('...ie.filter(f=>T3IsRecent(f.group)).flatMap(fde)'));
console.log('PASS: Recent last, distinct from projects, preserves expansion and keyboard navigation');
