'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
let retained=true, previous={current:null}, effects=[],cancel,timeout,reduced=false;
const Z={
  createElement:(tag,props,...children)=>({tag,props,children}),
  useState:()=>[retained,v=>retained=v],useRef:()=>previous,
  useLayoutEffect:fn=>effects.push(fn)
};
const setTimeout=(fn,ms)=>{assert(ms>=210);timeout=fn;return 1};
const clearTimeout=()=>{timeout=null};
const window={matchMedia:()=>({matches:reduced})};
const slide=eval(fs.readFileSync('shelf.js','utf8')+';T3Slide');
const render=(open,section='projects',children=[])=>{
  cancel?.(); effects=[];
  const el=slide({open,section,children});
  effects[0]();cancel=effects[1]();
  return el;
};
const content=el=>el.children[0].children[0].children[0];
for (const section of ['tasks','pins','projects','folder','recent','settled']) {
 const rows=['1','2'];
 const show=render(true,section,rows);
 assert.equal(show.props.style.gridTemplateRows,'1fr');
 const hide=render(false,section);
 assert.equal(hide.props.style.gridTemplateRows,'0fr');
 assert.equal(hide.props.inert,true);
 assert.deepEqual(content(hide),rows);
 assert(timeout);
 const again=render(true,section,['3']);
 assert.equal(timeout,null);
 assert.deepEqual(content(again),['3']);
 const close=render(false,section);
 close.props.onTransitionEnd({target:1,currentTarget:2,propertyName:'grid-template-rows'});
 assert(retained);
 close.props.onTransitionEnd({target:1,currentTarget:1,propertyName:'grid-template-rows'});
 assert.equal(content(render(false,section)),null);
 render(true,section,rows);render(false,section);timeout();
 assert.equal(content(render(false,section)),null);
 reduced=true;render(true,section,rows);render(false,section);
 assert(!retained);
 reduced=false;
}
const settled=eval(fs.readFileSync('shelf.js','utf8')+';T3SettledRows');
const controls=['recent','settled-shelf-header','settled-placeholder'].map(key=>({key}));
const rows=[{key:'thread1'},{key:'thread2'}], more={key:'settled-more'};
const [first,header,drop,panel]=settled([...controls,...rows],true,more);
assert.deepEqual([first,header,drop],controls);
assert.equal(panel.props.section,'settled');
assert.equal(panel.props.open,true);
assert.deepEqual(panel.children[0],[...rows,more]);
const folded=settled([...controls],false,null);
assert.equal(folded[3].props.key,panel.props.key);
assert.equal(folded[3].props.open,false);
assert.deepEqual(folded[3].children[0],[]);
assert.deepEqual(settled([...controls,...rows],true,null)[3].children[0],rows);
console.log('PASS: six disclosure types, settled controls and pagination, exit, rapid reversal, timeout cleanup and reduced motion');
