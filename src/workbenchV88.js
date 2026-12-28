// A shared command shelf: every original command stays mounted and keyboard-accessible.
// Group navigation, scrolling and active group are presentation state, never document edits.
import {iconV67} from './uiIconsV67.js';
import {bindCommandPaletteV92} from './commandPaletteV92.js';
const remembered=new Map();
export function shelfHeaderV88(groups,extra=''){
 return '<div class="v88-shelf-head"><nav aria-label="指令分组" data-v88-section-nav>'+groups.map(([key,label,icon])=>'<button type="button" data-v88-section-tab="'+key+'" aria-pressed="false">'+iconV67(icon,14)+'<span>'+label+'</span></button>').join('')+'</nav>'+extra+'<button type="button" class="v92-palette-trigger" data-v92-palette-open title="快速指令 · Ctrl/⌘ K" aria-label="快速指令">'+iconV67('search',15)+'指令</button><div class="v88-shelf-arrows"><button type="button" data-v88-scroll="-1" aria-label="上一组指令" title="向左浏览指令">'+iconV67('chevronLeft',15)+'</button><button type="button" data-v88-scroll="1" aria-label="下一组指令" title="向右浏览指令">'+iconV67('chevronRight',15)+'</button></div></div>';
}
export function bindCommandShelfV88(shelf,kind,selectors={}){
 if(!shelf||shelf.dataset.v88Bound)return;
 const track=shelf.querySelector('[data-v88-command-track]'),nav=shelf.querySelector('[data-v88-section-nav]');
 if(!track||!nav)return;shelf.dataset.v88Bound='true';bindCommandPaletteV92(shelf,kind);
 for(const [name,selector] of Object.entries(selectors)){const group=track.querySelector(selector);if(group)group.dataset.v88Group=name;}
 const groups=[...track.querySelectorAll('[data-v88-group]')],tabs=[...nav.querySelectorAll('[data-v88-section-tab]')],arrows=[...shelf.querySelectorAll('[data-v88-scroll]')];
 let active=remembered.get(kind)?.active||groups[0]?.dataset.v88Group,preferred=null,restoring=true;
 const start=el=>el.getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft;
 const set=key=>{active=key;tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v88SectionTab===key)));remembered.set(kind,{active,scroll:track.scrollLeft});};
 const update=()=>{const max=Math.max(0,track.scrollWidth-track.clientWidth);arrows.forEach(b=>b.disabled=b.dataset.v88Scroll==='-1'?track.scrollLeft<=1:track.scrollLeft>=max-1);};
 function goto(key){const g=groups.find(x=>x.dataset.v88Group===key);if(!g)return;preferred=key;track.scrollLeft=start(g);set(key);update();}
 function onScroll(){if(restoring)return;const group=groups.findLast(x=>start(x)<=track.scrollLeft+8)||groups[0];set(preferred||group?.dataset.v88Group);preferred=null;update();}
 tabs.forEach(b=>b.addEventListener('click',()=>goto(b.dataset.v88SectionTab)));
 arrows.forEach(b=>b.addEventListener('click',()=>{preferred=null;track.scrollLeft+=Number(b.dataset.v88Scroll)*Math.max(120,track.clientWidth*.82);onScroll();}));
 track.addEventListener('scroll',onScroll,{passive:true});
 // Retain the relevant command family across editor rerenders caused by real actions.
 function identify(e){const group=e.target.closest?.('[data-v88-group]');if(group){preferred=group.dataset.v88Group;set(preferred);}}
 track.addEventListener('focusin',identify);track.addEventListener('click',identify,true);
 track.addEventListener('wheel',()=>{preferred=null;},{passive:true});track.addEventListener('touchstart',()=>{preferred=null;},{passive:true});
 // Measure after other UI enhancers finish mounting. Restore scroll without forcing focus.
 const prior=remembered.get(kind);
 set(active);
 requestAnimationFrame(()=>{if(!shelf.isConnected)return;if(prior){track.scrollLeft=prior.scroll;set(prior.active);}restoring=false;update();});
 const resize=new ResizeObserver(()=>{if(shelf.isConnected)update();else resize.disconnect();});resize.observe(track);
}
export function viewportControlsV88(){
 return '<div class="v88-viewport-controls" data-v88-viewport role="group" aria-label="画布导航"><button type="button" data-v88-view="select" title="选择工具 · V" aria-label="选择工具（V）" aria-pressed="true">'+iconV67('select',16)+'</button><button type="button" data-v88-view="pan" title="手形平移 · H 或空格" aria-label="手形平移（H）" aria-pressed="false">'+iconV67('hand',16)+'</button><span class="v88-view-divider"></span><button type="button" data-v88-zoom="-1" title="缩小 · −" aria-label="缩小">'+iconV67('zoomOut',16)+'</button><button type="button" data-v88-zoom="1" title="放大 · +" aria-label="放大">'+iconV67('zoomIn',16)+'</button><button type="button" data-v88-fit title="适合窗口 · 0" aria-label="适合窗口">'+iconV67('fit',16)+'</button><button type="button" data-v88-shortcuts title="显示画布快捷键" aria-label="画布快捷键">'+iconV67('help',16)+'</button></div>';
}
const shortcutRows=[
 ['选择 / 手形','V / H','切回选择；手形拖动画布，不移动对象'],
 ['临时平移','空格 + 拖动','松开空格回到原工具'],
 ['画布缩放','Ctrl / ⌘ + 滚轮','以光标位置为锚点'],
 ['放大 / 缩小 / 适合窗口','+ / − / 0','画布缩放不改变毫米尺寸'],
 ['撤销 / 重做','Ctrl / ⌘ + Z / Shift + Z','对实际文档修改生效'],
 ['多选','Shift + 点击','添加或移除对象选择'],
 ['复制 / 粘贴 / 重复','Ctrl / ⌘ + C / V / D','粘贴遵循当前目标印刷面'],
 ['编组 / 解组','Ctrl / ⌘ + G / Shift + G','仅同面对象可编组'],
 ['上移 / 下移一层','Ctrl / ⌘ + ] / [','移动对象层级'],
 ['精确位移','← ↑ → ↓ / Shift + 方向键','1 / 10 px 等效毫米位移'],
 ['临时关闭智能吸附','Alt + 拖动','对普通图文和组的拖动生效'],
 ['钢笔完成 / 闭合','Enter / Shift + Enter','提交开放 / 闭合轮廓'],
 ['取消当前操作','Esc','退出手形、节点、操作数或选面']
];
function shortcutHelp(anchor){
 if(document.querySelector('dialog[open]'))return;const d=document.createElement('dialog');d.className='v84-box-scope-dialog v88-shortcut-dialog';
 d.innerHTML='<header><div><small>BOXSTUDIO / 工作台</small><h2>画布快捷键</h2></div><button type="button" data-v88-close aria-label="关闭">'+iconV67('close',18)+'</button></header><p>在画布编辑时使用。输入文字、表单数据时保留常规键盘操作。</p><dl>'+shortcutRows.map(([label,key,hint])=>'<div><dt>'+label+'<small>'+hint+'</small></dt><dd><kbd>'+key+'</kbd></dd></div>').join('')+'</dl>';
 document.body.append(d);d.querySelector('[data-v88-close]').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();anchor?.focus?.();},{once:true});d.showModal();
}
export function createBoxViewportV88(api){
 let mode='select',space=false,drag=null,shell=null,svg=null,tools=null,project=null,manual=false,manualZoom=null;
 const active=()=>api.active()&&!!shell?.isConnected&&!!svg?.isConnected;
 const editing=e=>e.target?.closest?.('input,textarea,select,[contenteditable],a,dialog')||document.querySelector('dialog[open]');
 const panning=()=>mode==='pan'||space;
 function paint(){if(!active())return;shell.dataset.v88Pan=String(panning());shell.dataset.v88Dragging=String(!!drag);tools?.querySelectorAll('[data-v88-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v88View===(panning()?'pan':'select'))));}
 function stop(){if(drag){const was=drag;drag=null;try{if(was.shell.hasPointerCapture(was.id))was.shell.releasePointerCapture(was.id);}catch{}}paint();}
 function setMode(next,select=false){mode=next;space=false;stop();if(select)api.select();paint();}
 function zoomAt(value,x,y){if(!active())return;
  const r=shell.getBoundingClientRect(),cX=Math.max(r.left,Math.min(r.right,x??r.left+r.width/2)),cY=Math.max(r.top,Math.min(r.bottom,y??r.top+r.height/2));
  const old=svg.getScreenCTM();if(!old)return;const point=svg.createSVGPoint();point.x=cX;point.y=cY;const world=point.matrixTransform(old.inverse());
  manual=true;manualZoom=api.zoom(value);const next=svg.getScreenCTM();if(!next)return;const result=world.matrixTransform(next);shell.scrollLeft+=result.x-cX;shell.scrollTop+=result.y-cY;
 }
 function step(direction){const current=api.getZoom(),value=direction>0?Math.max(current+1,Math.round(current*1.2)):Math.min(current-1,Math.round(current/1.2));zoomAt(value);}
 function bind(){const next=document.querySelector('.canvas-shell'),s=document.querySelector('#designSvg');if(!next||!s||!api.active()){stop();shell=svg=tools=null;space=false;mode='select';manual=false;manualZoom=null;return;}
  if(shell===next&&shell.dataset.v88ViewportBound)return;stop();shell=next;svg=s;tools=document.querySelector('[data-v88-viewport]');const key=api.context();if(project!==key){project=key;mode='select';space=false;manual=false;manualZoom=null;}shell.dataset.v88ViewportBound='true';
  shell.addEventListener('pointerdown',e=>{if(!panning()||e.button!==0||api.busy?.())return;e.preventDefault();e.stopImmediatePropagation();manual=true;manualZoom=api.getZoom();drag={id:e.pointerId,shell,x:e.clientX,y:e.clientY,left:shell.scrollLeft,top:shell.scrollTop};shell.setPointerCapture(e.pointerId);paint();},true);
  shell.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();shell.scrollLeft=drag.left-(e.clientX-drag.x);shell.scrollTop=drag.top-(e.clientY-drag.y);},true);
  for(const key of ['pointerup','pointercancel','lostpointercapture'])shell.addEventListener(key,e=>{if(drag?.id!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();stop();},true);
  shell.addEventListener('click',e=>{if(panning()){e.preventDefault();e.stopImmediatePropagation();}},true);
  shell.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey)||api.busy?.())return;e.preventDefault();e.stopPropagation();const units=e.deltaMode===1?16:e.deltaMode===2?200:1,delta=Math.max(-200,Math.min(200,e.deltaY*units));zoomAt(api.getZoom()*Math.exp(-delta*.003),e.clientX,e.clientY);},{passive:false});
  tools?.querySelectorAll('[data-v88-view]').forEach(b=>b.onclick=()=>setMode(b.dataset.v88View,b.dataset.v88View==='select'));
  tools?.querySelectorAll('[data-v88-zoom]').forEach(b=>b.onclick=()=>step(Number(b.dataset.v88Zoom)));
  tools?.querySelector('[data-v88-fit]')?.addEventListener('click',()=>api.fit());
  tools?.querySelector('[data-v88-shortcuts]')?.addEventListener('click',e=>shortcutHelp(e.currentTarget));paint();
 }
 function keyboard(e){if(!active()||e.defaultPrevented||editing(e)||api.busy?.()||e.ctrlKey||e.metaKey||e.altKey)return false;
  const k=e.key.toLowerCase();
  if(k==='escape'&&panning()){e.preventDefault();setMode('select');return true;}
  if(k==='v'){e.preventDefault();setMode('select',true);return true;}
  if(k==='h'){e.preventDefault();setMode('pan');return true;}
  if(e.code==='Space'&&!e.target?.closest?.('button')){e.preventDefault();space=true;paint();return true;}
  if(k==='+'||k==='='){e.preventDefault();step(1);return true;}
  if(k==='-'||k==='−'){e.preventDefault();step(-1);return true;}
  if(k==='0'){e.preventDefault();api.fit();return true;}return false;
 }
 function release(e){if(e?.code!=='Space'&&e?.type!=='blur')return;if(space){space=false;stop();paint();}if(e?.type==='blur')stop();}
 window.addEventListener('keyup',release);window.addEventListener('blur',release);
 function capture(){return manual&&shell?.isConnected&&svg?.isConnected?{project,viewBox:svg.getAttribute('viewBox'),zoom:manualZoom??api.getZoom(),x:shell.scrollLeft,y:shell.scrollTop}:null;}
 function matches(camera,node){return !!camera&&api.context()===camera.project&&node?.getAttribute('viewBox')===camera.viewBox;}
 function restore(camera){if(!active()||!matches(camera,svg))return false;manual=true;manualZoom=api.zoom(camera.zoom);shell.scrollLeft=camera.x;shell.scrollTop=camera.y;paint();return true;}
 return{bind,keyboard,reset:()=>setMode('select'),markManual:zoom=>{manual=true;manualZoom=zoom;},markFit:()=>{manual=false;manualZoom=null;},capture,matches,restore,step,zoomAt};
}
if(typeof document!=='undefined'&&!document.querySelector('[data-v88-workbench-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./workbenchV88.css',import.meta.url).href;link.dataset.v88WorkbenchCss='true';document.head.append(link);}
