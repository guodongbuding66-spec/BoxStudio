// Workspace presentation state is deliberately separate from document history.
import {iconV67} from './uiIconsV67.js';
export const LAYOUT_KEY_V83='boxstudio-workspace-layout-v83';
export const DEFAULT_LAYOUT_V83=Object.freeze({left:true,inspector:true,preview:true,stack:true,leftWidth:240,inspectorWidth:280,previewWidth:270});
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function workspacePrefsV83(value={}){const p=value&&typeof value==='object'?value:{};const out={};for(const k of ['left','inspector','preview','stack'])out[k]=typeof p[k]==='boolean'?p[k]:DEFAULT_LAYOUT_V83[k];for(const [k,lo,hi] of [['leftWidth',190,340],['inspectorWidth',245,420],['previewWidth',240,380]])out[k]=Number.isFinite(p[k])?Math.round(clamp(p[k],lo,hi)):DEFAULT_LAYOUT_V83[k];return out;}
export function workspaceWidthsV83(width,value,hasLeft=true,hasPreview=true){
 const p=workspacePrefsV83(value),w=Math.max(0,Math.floor(width)),rail=w>=1280?56:52,minimum=w>=1360?490:w>=1150?470:430;
 let left=hasLeft&&p.left?p.leftWidth:0, inspector=p.inspector?p.inspectorWidth:0,preview=hasPreview&&p.preview?p.previewWidth:0;
 // On narrower screens both panes stay available in a stacked, independently
 // collapsible column. Width preferences are remembered for wider screens.
 const split=!p.stack&&inspector>0&&preview>0&&w>=1360&&w-rail-left-245-240>=minimum;
 let right=split?inspector+preview:Math.max(inspector,preview);
 if(w-rail-left-right<minimum&&left){left=Math.max(0,Math.min(left,w-rail-right-minimum));if(left<190)left=0;}
 if(w-rail-left-right<minimum&&right){const available=Math.max(0,w-rail-left-minimum);if(split){const total=Math.max(485,available),extra=Math.max(0,total-485),i=Math.min(inspector-245,extra);inspector=245+i;preview=Math.max(240,Math.min(preview,total-inspector));right=inspector+preview;}else right=Math.min(right,Math.max(245,available));}
 // A split can be requested only where both minimum widths actually fit.
 if(split&&right!==inspector+preview)right=inspector+preview;
 return {rail,left,inspector:inspector?split?inspector:right:0,preview:preview?split?preview:right:0,right,split,canvas:Math.max(0,w-rail-left-right),autoLeft:hasLeft&&p.left&&!left};
}
let prefs;function getPrefs(){if(!prefs){try{prefs=workspacePrefsV83(JSON.parse(localStorage.getItem(LAYOUT_KEY_V83)||'{}'));}catch{prefs=workspacePrefsV83();}}return prefs;}
function persist(){try{localStorage.setItem(LAYOUT_KEY_V83,JSON.stringify(prefs));}catch{/* Layout preferences are optional; keep current session usable. */}}
function makePane(right,key,label){let node=right.querySelector(':scope > [data-v83-pane="'+key+'"]');if(!node){node=document.createElement('section');node.dataset.v83Pane=key;node.setAttribute('aria-label',label);right.append(node);}return node;}
function arrangeRight(right){const inspector=makePane(right,'inspector','对象属性与生产设置'),preview=makePane(right,'preview','实时三维预览与纸材');const previewMatch='[data-v58-mini3d],.v77-side-tools:not([data-v79-craft])';
 for(const e of [...right.children])if(e!==inspector&&e!==preview){(e.matches(previewMatch)?preview:inspector).append(e);}
 // A later UI enhancer can add a material block beside the live model. Keep
 // it in the correct pane without remounting the expensive 3D canvas.
 for(const e of [...inspector.children])if(e.matches(previewMatch))preview.append(e);
 for(const e of [...preview.children])if(!e.matches(previewMatch))inspector.append(e);
 return {inspector,preview};
}
function handle(workspace,key,label,apply){let e=workspace.querySelector(':scope > [data-v83-split="'+key+'"]');if(e){e.v83Apply=apply;return e;}e=document.createElement('div');e.v83Apply=apply;e.dataset.v83Split=key;e.tabIndex=0;e.setAttribute('role','separator');e.setAttribute('aria-orientation','vertical');e.setAttribute('aria-label',label);e.title=label+' · 拖动或方向键调整，双击复位';const prop=key+'Width',sign=key==='left'?1:-1;const limits=key==='left'?[190,340]:key==='preview'?[240,380]:[245,420];e.setAttribute('aria-valuemin',limits[0]);e.setAttribute('aria-valuemax',limits[1]);
 const change=n=>{prefs=workspacePrefsV83({...getPrefs(),[prop]:n});e.v83Apply();};
 let drag=null;e.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;drag={id:ev.pointerId,x:ev.clientX,value:getPrefs()[prop]};e.setPointerCapture(ev.pointerId);workspace.dataset.v83Resizing='true';ev.preventDefault();});e.addEventListener('pointermove',ev=>{if(drag?.id===ev.pointerId)change(drag.value+(ev.clientX-drag.x)*sign);});const stop=ev=>{if(!drag||ev.pointerId!==drag.id)return;drag=null;delete workspace.dataset.v83Resizing;persist();};e.addEventListener('pointerup',stop);e.addEventListener('pointercancel',stop);e.addEventListener('lostpointercapture',stop);e.addEventListener('dblclick',()=>{change(DEFAULT_LAYOUT_V83[prop]);persist();});e.addEventListener('keydown',ev=>{const k=ev.key;if(!['ArrowLeft','ArrowRight','Home','End'].includes(k))return;ev.preventDefault();ev.stopPropagation();const n=k==='Home'?limits[0]:k==='End'?limits[1]:getPrefs()[prop]+(k==='ArrowRight'?1:-1)*sign*(ev.shiftKey?24:8);change(n);persist();});workspace.append(e);return e;}
const eligibleTabs=['Structure','Design','Marks'];
let compactPrefs={left:false,inspector:true,preview:true},compactReturnY=0;
function scheduleFit(workspace){
 if(workspace.v94FitFrame)return;
 workspace.v94FitFrame=requestAnimationFrame(()=>{workspace.v94FitFrame=0;if(workspace.isConnected)window.BoxStudioEditor?.fitCanvas({automatic:true});});
}
function compactNavigation(workspace,main){
 let nav=workspace.querySelector(':scope > [data-v94-mobile-panels]');if(nav)return nav;
 nav=document.createElement('nav');nav.dataset.v94MobilePanels='true';nav.setAttribute('aria-label','移动端工作区面板');
 nav.innerHTML='<button type="button" data-v94-mobile-panel="left">'+iconV67('layers',18)+'<span>参数 / 资源</span></button><button type="button" data-v94-mobile-panel="inspector">'+iconV67('settings',18)+'<span>对象属性</span></button><button type="button" data-v94-mobile-panel="preview">'+iconV67('box',18)+'<span>实时 3D</span></button>';
 main.after(nav);return nav;
}

export function enhanceWorkspaceLayoutV83(){
 const ed=window.BoxStudioEditor,s=ed?.getState(),workspace=document.querySelector('.workspace');if(!workspace||s?.page!=='editor'||!eligibleTabs.includes(s.editorTab))return;
 const bar=workspace.querySelector('.tabbar'),right=workspace.querySelector(':scope > .rightpanel'),left=workspace.querySelector(':scope > [data-v67-carton-library],:scope > [data-v77-structure-library]');if(!bar||!right)return;
 // Existing mobile UI and its normal scroll semantics are retained. Pane
 // grouping is safe because all historic controls remain inside .rightpanel.
 const panes=arrangeRight(right);workspace.dataset.v83Workspace='true';workspace.dataset.v83HasLeft=String(!!left);workspace.dataset.v94Task=s.editorTab;const hasPreview=!!right.querySelector('[data-v58-mini3d]');
 const mobileNav=compactNavigation(workspace,workspace.querySelector('.main'));
 let controls=bar.querySelector('[data-v83-layout-controls]');if(!controls){controls=document.createElement('div');controls.dataset.v83LayoutControls='true';controls.setAttribute('role','group');controls.setAttribute('aria-label','工作区布局');controls.innerHTML=`<button data-v83-toggle="left" aria-label="参数与资源栏" title="显示或收起参数与资源栏">${iconV67('layers',16)}<span>左栏</span></button><button data-v83-toggle="inspector" aria-label="对象属性栏" title="显示或收起对象属性栏">${iconV67('settings',16)}<span>属性</span></button><button data-v83-toggle="preview" aria-label="实时 3D 预览栏" title="显示或收起实时 3D 预览栏">${iconV67('box',16)}<span>3D</span></button><button data-v88-stack aria-label="宽画布布局" title="将属性与3D预览上下排列，保留更宽画布" aria-pressed="false">${iconV67('stack',16)}<span>宽画布</span></button><button data-v83-reset aria-label="恢复默认工作区布局" title="恢复默认栏宽与可见性">${iconV67('fit',16)}<span>复位</span></button>`;const sp=bar.querySelector('.spacer');sp?sp.before(controls):bar.append(controls);}
 const apply=()=>{
  if(!workspace.isConnected)return;
  const desktop=innerWidth>=901,p=getPrefs(),w=workspace.clientWidth||innerWidth,width=workspaceWidthsV83(w,p,!!left,hasPreview);
  const splitAllowed=workspaceWidthsV83(w,{...p,stack:false},!!left,hasPreview).split;
  const stacked=desktop&&!width.split&&p.inspector&&p.preview&&hasPreview;
  workspace.dataset.v83Desktop=String(desktop);workspace.dataset.v83Left=String(desktop&&width.left>0);
  workspace.dataset.v83Right=String(desktop?width.right>0:compactPrefs.inspector||compactPrefs.preview&&hasPreview);
  workspace.dataset.v83SplitMode=String(desktop&&width.split);workspace.dataset.v88Stacked=String(stacked);
  workspace.dataset.v94MobileLeft=String(!desktop&&!!left&&compactPrefs.left);
  const stack=controls.querySelector('[data-v88-stack]');stack.disabled=!hasPreview||!p.inspector||!p.preview||!splitAllowed;stack.setAttribute('aria-pressed',String(stacked||p.stack));
  stack.title=!splitAllowed?'此窗口使用上下布局；宽屏可切换为并排':stacked?'切换为属性和 3D 并排':'上下排列属性和 3D，获得宽画布';
  stack.setAttribute('aria-label',stacked?'并排布局 / 宽画布':'宽画布布局 / 并排');
  workspace.style.setProperty('--v83-rail',width.rail+'px');workspace.style.setProperty('--v83-left',width.left+'px');workspace.style.setProperty('--v83-right',width.right+'px');
  workspace.style.setProperty('--v83-inspector',width.inspector+'px');workspace.style.setProperty('--v83-preview',width.preview+'px');
  panes.inspector.dataset.v83Open=String(desktop?p.inspector:compactPrefs.inspector);panes.preview.dataset.v83Open=String(hasPreview&&(desktop?p.preview:compactPrefs.preview));
  for(const [key,val,enabled] of [['left',width.left>0,!!left],['inspector',p.inspector,true],['preview',p.preview,hasPreview]]){
   const b=controls.querySelector('[data-v83-toggle="'+key+'"]');b.disabled=!enabled;b.setAttribute('aria-pressed',String(val));
   const m=mobileNav.querySelector('[data-v94-mobile-panel="'+key+'"]');m.disabled=!enabled;m.setAttribute('aria-pressed',String(!!compactPrefs[key]&&enabled));
  }
  const label=mobileNav.querySelector('[data-v94-mobile-panel=left] span'),name=s.editorTab==='Structure'?'结构参数':'组件资源';if(label.textContent!==name)label.textContent=name;
  for(const [key,on,val] of [['left',width.left>0,width.left],['inspector',width.inspector>0,width.inspector],['preview',width.split&&width.preview>0,width.preview]]){
   const e=workspace.querySelector(':scope > [data-v83-split="'+key+'"]');if(e){e.hidden=!desktop||!on;e.setAttribute('aria-valuenow',String(val));}
  }
  const signature=[desktop,width.left,width.right,width.split,stacked,workspace.dataset.v94MobileLeft,panes.inspector.dataset.v83Open,panes.preview.dataset.v83Open].join('|');if(workspace.v94LayoutSignature!==signature){workspace.v94LayoutSignature=signature;scheduleFit(workspace);}
 };
 controls.querySelectorAll('[data-v83-toggle]').forEach(b=>b.onclick=()=>{const k=b.dataset.v83Toggle;const current=getPrefs(),layout=workspaceWidthsV83(workspace.clientWidth||innerWidth,current,!!left,hasPreview);prefs=workspacePrefsV83(k==='left'&&layout.autoLeft?{...current,left:true,inspector:false,preview:false}:{...current,[k]:!current[k]});persist();apply();});
 controls.querySelector('[data-v88-stack]').onclick=()=>{prefs=workspacePrefsV83({...getPrefs(),stack:!getPrefs().stack});persist();apply();};
 controls.querySelector('[data-v83-reset]').onclick=()=>{prefs=workspacePrefsV83();persist();apply();};
 if(left){
  let back=left.querySelector(':scope > [data-v94-mobile-return]');if(!back){back=document.createElement('button');back.type='button';back.dataset.v94MobileReturn='true';back.innerHTML=iconV67('chevronLeft',18)+' 返回画布';left.prepend(back);}
  back.onclick=()=>{compactPrefs={...compactPrefs,left:false};apply();requestAnimationFrame(()=>{if(!workspace.isConnected)return;window.scrollTo({top:compactReturnY,behavior:'instant'});mobileNav.querySelector('[data-v94-mobile-panel=left]')?.focus({preventScroll:true});});};
 }
 mobileNav.querySelectorAll('[data-v94-mobile-panel]').forEach(b=>b.onclick=()=>{
  const key=b.dataset.v94MobilePanel;
  // The existing controls stay mounted exactly once inside the workspace.
  // A compact panel toggle does not copy, remount, or alter project state.
  if(key==='left'&&!compactPrefs.left)compactReturnY=window.scrollY;compactPrefs={...compactPrefs,[key]:!compactPrefs[key]};apply();
  if(compactPrefs[key])requestAnimationFrame(()=>{const target=key==='left'?left:panes[key];if(target?.isConnected)target.scrollIntoView({block:'start',behavior:'instant'});});
 });
 for(const [k,title] of [['left','调整左侧栏宽度'],['inspector','调整对象属性栏宽度'],['preview','调整 3D 预览栏宽度']])handle(workspace,k,title,apply);
 apply();if(!workspace.dataset.v83ResizeBound){
  workspace.dataset.v83ResizeBound='true';
  const observer=new ResizeObserver(()=>{if(workspace.isConnected)enhanceWorkspaceLayoutV83();else observer.disconnect();});observer.observe(workspace);
  const shell=workspace.querySelector('.canvas-shell');if(shell){const fitObserver=new ResizeObserver(()=>{if(shell.isConnected)scheduleFit(workspace);else fitObserver.disconnect();});fitObserver.observe(shell);}
 }
}
const MARKS_LAYOUT_KEY_V94='boxstudio-marks-layout-v94';
let markPrefs,compactMarkInspector=true;
function marksPrefsV94(){if(!markPrefs){let v={};try{v=JSON.parse(localStorage.getItem(MARKS_LAYOUT_KEY_V94)||'{}');}catch{}markPrefs={left:typeof v?.left==='boolean'?v.left:true,inspector:typeof v?.inspector==='boolean'?v.inspector:true};}return markPrefs;}
function enhanceMarkLayoutV94(){
 const w=document.querySelector('.v67-mark-workspace'),footer=w?.querySelector('.v67-mark-status');if(!w||!footer)return;
 let controls=footer.querySelector('[data-v94-mark-layout]');if(!controls){
  controls=document.createElement('div');controls.dataset.v94MarkLayout='true';controls.setAttribute('role','group');controls.setAttribute('aria-label','唛头工作区布局');
  controls.innerHTML='<button type="button" data-v94-mark-panel="left" title="显示或收起组件栏" aria-label="组件栏">'+iconV67('layers',16)+'<span>组件</span></button><button type="button" data-v94-mark-panel="inspector" title="显示或收起对象和数据属性" aria-label="属性栏">'+iconV67('settings',16)+'<span>属性</span></button>';
  footer.querySelector('.spacer')?.before(controls);
 }
 const apply=()=>{const p=marksPrefsV94(),desktop=innerWidth>=761;
  w.dataset.v94MarksLayout='true';w.dataset.v94MarksLeft=String(innerWidth>=901&&p.left);w.dataset.v94MarksInspector=String(desktop?p.inspector:compactMarkInspector);
  for(const b of controls.querySelectorAll('button')){const left=b.dataset.v94MarkPanel==='left';b.hidden=left&&innerWidth<901;b.setAttribute('aria-pressed',String(left?p.left:desktop?p.inspector:compactMarkInspector));}
 };
 for(const b of controls.querySelectorAll('button'))b.onclick=()=>{const key=b.dataset.v94MarkPanel;if(innerWidth<=760){if(key==='inspector')compactMarkInspector=!compactMarkInspector;}else{const p=marksPrefsV94();markPrefs={...p,[key]:!p[key]};try{localStorage.setItem(MARKS_LAYOUT_KEY_V94,JSON.stringify(markPrefs));}catch{}}apply();};
 apply();
}
function enhanceLayoutV94(){if(window.BoxStudioEditor?.getState().page==='mark-studio')enhanceMarkLayoutV94();else enhanceWorkspaceLayoutV83();}
if(typeof document!=='undefined'){const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('./layoutV83.css',import.meta.url).href;sheet.dataset.v83LayoutStyles='true';if(!document.querySelector('[data-v83-layout-styles]'))document.head.append(sheet);window.BoxStudioUiRuntimeV64?.register('v83-layout',enhanceLayoutV94);window.addEventListener('resize',enhanceLayoutV94);}
