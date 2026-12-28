import {mountFoldPlayerV78} from './foldPlayerV78.js';
import {mountSymbolLibraryV73,openSymbolGalleryV95,rememberSymbolV95} from './symbolLibraryV73.js';
import {handlingSvgV72} from './handlingSymbolsV72.js';
import {iconV67} from './uiIconsV67.js';
import { STORAGE_KEY, defaultState, cloneState } from './model.js';
import { mountArtworkProof } from './threeArtworkProof.js';
import { buildLinkedWorkspaceModelV49 } from './linkedWorkspaceV49.js';
import { V58_PRODUCT_VERSION, V58_FREE_POLICY, V58_STUDIO_FLOW, V58_MARK_GROUPS, V58_MARK_PRESETS, V58_PRINT_ADVISORIES, addMarkPresetV58, markPanelOptionsV58, studioSummaryV58, productAcceptanceV58 } from './productExperienceV58.js';
import { addMarkPresetV66,addPersonalHandlingV96 } from './shippingMarkLayoutV66.js';
import {dropBoxSymbolV73} from './symbolPlacementV73.js';

const esc=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let queued=false,miniProof=null,miniHost=null,autoMarkNoticeV114=null;
const v64Runtime=window.BoxStudioUiRuntimeV64;
const legacyNavRetired=()=>v64Runtime?.policy?.suppressLegacyNavigation===true;

function readState(){
  try{const p=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'),b=cloneState(defaultState);return p?{...b,...p,structure:{...b.structure,...(p.structure||{})},variables:{...b.variables,...(p.variables||{})},batch:{...b.batch,...(p.batch||{})}}:b}catch{return cloneState(defaultState)}
}
function saveState(state){state.savedAt=new Date().toISOString();localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}
function go(page,editorTab=null){if(window.BoxStudioEditor?.navigate)return window.BoxStudioEditor.navigate(page,editorTab);const s=readState();s.page=page;if(editorTab)s.editorTab=editorTab;saveState(s);location.reload()}
function currentPage(){return document.querySelector('.nav button.active')?.dataset.nav||readState().page}
function currentTab(){return document.querySelector('.tabbar button.active')?.dataset.tab||readState().editorTab}

function syncAdvancedState(){const on=localStorage.getItem('boxstudio-v58-advanced')==='1';document.body.dataset.v58Advanced=on?'true':'false';return on}
function enhanceTopbar(){
  const top=document.querySelector('.topbar');if(!top)return;document.body.dataset.v58Studio='true';
  if(top.dataset.v58!=='true'){top.dataset.v58='true';const brand=top.querySelector('.brand');if(brand){brand.innerHTML=`BOXSTUDIO <small>${V58_PRODUCT_VERSION}</small>`;brand.title='Free packaging design studio'}}
  if(legacyNavRetired()){
    top.querySelector('.v58-quicknav')?.remove();syncAdvancedState();document.body.dataset.v58LegacyNav='retired';const ex=top.querySelector('#quickExport');if(ex&&ex.textContent!=='导出文件')ex.textContent='导出文件';return;
  }
  if(!top.querySelector('.v58-quicknav')){const quick=document.createElement('div');quick.className='v58-quicknav';quick.innerHTML=`<button data-v58-go="templates">盒型库</button><button data-v58-go="Design">2D设计</button><button data-v58-go="3D">3D预览</button><button data-v58-go="Marks">唛头</button><button data-v58-go="Export">导出</button><button class="advanced" data-v58-advanced>高级生产</button>`;const nav=top.querySelector('.nav');nav?.insertAdjacentElement('afterend',quick);quick.querySelectorAll('[data-v58-go]').forEach(b=>b.onclick=()=>b.dataset.v58Go==='templates'?go('templates'):go('editor',b.dataset.v58Go));const adv=quick.querySelector('[data-v58-advanced]'),sync=()=>{const on=syncAdvancedState();adv.classList.toggle('active',on);const text=on?'收起高级生产':'高级生产';if(adv.textContent!==text)adv.textContent=text};adv.onclick=()=>{localStorage.setItem('boxstudio-v58-advanced',localStorage.getItem('boxstudio-v58-advanced')==='1'?'0':'1');sync()};sync()}
  const ex=top.querySelector('#quickExport');if(ex&&ex.textContent!=='导出文件')ex.textContent='导出文件';
}

const TOOL_LABELS={select:'选择',text:'文字',image:'图片',shape:'形状',line:'线条',barcode:'条码+QR',qr:'QR',mark:'搬运标识',var:'变量',dieline:'刀版'};
function enhanceToolbar(){document.querySelectorAll('.toolbar [data-tool]').forEach(b=>{if(b.dataset.v58Label)return;b.dataset.v58Label=TOOL_LABELS[b.dataset.tool]||b.dataset.tool;b.insertAdjacentHTML('beforeend',`<span>${esc(b.dataset.v58Label)}</span>`)})}

function contextBar(){
  const s=readState(),m=studioSummaryV58(s);return `<div class="v58-contextbar" data-v58-context><div class="v58-context-main"><span>当前结构</span><b>${esc(m.templateId)}</b><small>${m.length} × ${m.width} × ${m.height} mm · ${esc(m.materialId||'material')} · ${m.thickness} mm${m.flute?` · ${esc(m.flute)}`:''}</small></div><div class="v58-context-actions"><button data-v58-context-go="Structure">修改尺寸 / 材料</button><button data-v58-context-go="3D">查看 3D</button><button data-v58-context-go="Marks">编辑唛头</button></div></div>`
}
function enhanceEditorHeader(){
  const main=document.querySelector('.workspace .main'),tabbar=main?.querySelector('.tabbar');if(!main||!tabbar)return;
  if(legacyNavRetired()){main.querySelector('[data-v58-context]')?.remove();return}
  if(!main.querySelector('[data-v58-context]'))tabbar.insertAdjacentHTML('afterend',contextBar());main.querySelectorAll('[data-v58-context-go]').forEach(b=>b.onclick=()=>go('editor',b.dataset.v58ContextGo));
}

let miniMotion=null;
function disposeMini(){miniMotion?.dispose();miniMotion=null;if(miniProof){try{miniProof.dispose?.()}catch{}miniProof=null}miniHost=null}
function mountMiniPreview(){
  const tab=currentTab(),right=document.querySelector('.rightpanel');if(!right||!['Design','Marks','Structure'].includes(tab)){disposeMini();return}if(right.querySelector('[data-v58-mini3d]'))return;
  disposeMini();const card=document.createElement('section');card.className='v58-mini3d-card';card.dataset.v58Mini3d='true';card.innerHTML=`<div class="v58-mini3d-head"><div><span>LIVE 3D</span><b>实时成型预览</b></div><button type="button" data-v58-open3d aria-label="进入完整 3D 工作台" title="进入完整 3D 工作台">${iconV67('focus',16)} 3D</button></div><div class="v58-mini3d-host" data-v58-mini3d-host></div><div class="v77-mini-fold"><span>展开</span><input aria-label="侧栏开合进度" data-v77-mini-fold type="range" min="0" max="100" value="100"><span>闭合</span><button data-v77-mini-play aria-label="侧栏开合动画">▶</button></div><div class="v58-mini3d-foot"><span data-v58-mini3d-status>Preparing…</span><small>拖动旋转 · 滚轮缩放</small></div>`;right.prepend(card);card.querySelector('[data-v58-open3d]').onclick=()=>go('editor','3D');miniHost=card.querySelector('[data-v58-mini3d-host]');
  try{const s=readState(),model=buildLinkedWorkspaceModelV49(s);miniProof=mountArtworkProof(miniHost,s,model.review.geo,model.review.graph,{selectedPanelId:s.markEditorPanelId||model.selected?.panelId||null,materialStyle:model.review.material,onStatus:st=>{const e=card.querySelector('[data-v58-mini3d-status]');if(e){const text=`${st.panels} panels · ${st.texturedPanels} artwork`;if(e.textContent!==text)e.textContent=text}}});const progress=Math.max(0,Math.min(100,Number.isFinite(Number(s.foldProgress))?Number(s.foldProgress):100));miniProof?.setProgress?.(progress);card.querySelector('.v77-mini-fold').remove();miniMotion=mountFoldPlayerV78(card,{graph:model.review.graph,proof:()=>miniProof,progress,mini:true,onFrame:v=>window.BoxStudioEditor?.setFoldViewProgress?.(v,{save:false}),onCommit:v=>window.BoxStudioEditor?.setFoldViewProgress?.(v)});card.append(card.querySelector('.v58-mini3d-foot'));}catch(error){miniHost.innerHTML=`<div class="v58-mini3d-error">3D preview unavailable<br><small>${esc(error?.message||error)}</small></div>`}
}

function markButton(id){const p=V58_MARK_PRESETS[id];return `<button data-v58-mark="${esc(id)}"><span>${p.kind==='icon'?`<svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">${handlingSvgV72({icon:p.icon,w:40,h:40})}</svg>`:iconV67(p.kind==='barcode-qr-group'?'barcode':'text',20)}</span><b>${esc(p.label)}</b></button>`}
// Automatic mark insertion has already solved physical clearance on one
// explicitly selected print face. Do not run the independent artwork scope
// or smart-guide edge solver a second time: it can consume the 3 mm gap.
function markNoticeV114(s){
 const n=autoMarkNoticeV114,e=n&&s.elements.find(e=>e.id===n.id);
 if(!e||s.selectedId!==n.id||e.panelId!==n.panelId||['x','y','w','h','r'].some(k=>Number(e[k]||0)!==n[k]))return '';
 return n.text;
}
function showMarkPlacementV114(result){
 const {element:e,panel:p}=result,mm=n=>Number(Number(n).toFixed(3));
 autoMarkNoticeV114={id:e.id,panelId:e.panelId,...Object.fromEntries(['x','y','w','h','r'].map(k=>[k,Number(e[k]||0)])),text:'已放置 · '+p.label+' · X '+mm(e.x)+' / Y '+mm(e.y)+' mm · 自动占位间隔 ≥ 3 mm'};
 const node=document.querySelector('[data-v58-placement-status]');if(node)node.textContent=markNoticeV114(readState());
}
function marksPalette(){
  const s=readState(),panels=markPanelOptionsV58(s),selected=s.markEditorPanelId||s.linkedV49?.selectedPanelId||panels[0]?.id||'';
  return `<section class="v58-marks-studio" data-v58-marks-studio><div class="v58-marks-head"><div><span>SHIPPING MARK STUDIO</span><b>唛头组件</b><small>选择目标面，单击自动找空位 · 保留已有对象 3 mm 占位间隔</small></div><label>目标面<select data-v58-mark-panel>${panels.map(p=>`<option value="${esc(p.id)}" ${p.id===selected?'selected':''}>${esc(p.label)} · ${esc(p.role)}</option>`).join('')}</select></label></div><p data-v58-placement-status role="status" aria-live="polite">${esc(markNoticeV114(s))}</p><div class="v58-mark-groups">${V58_MARK_GROUPS.map(g=>g.id==='handling'?'<div data-v73-box-symbols></div>':`<div class="v58-mark-group"><strong>${esc(g.label)}</strong><div>${g.items.map(markButton).join('')}</div></div>`).join('')}</div><details class="v58-print-note"><summary>印前检查提示</summary>${V58_PRINT_ADVISORIES.map(x=>`<p>✓ ${esc(x.label)}</p>`).join('')}</details><button class="v58-batch-focus" data-v58-batch-focus>批量唛头 · Excel / CSV 字段映射 →</button></section>`
}
function enhanceMarks(){
  const main=document.querySelector('.workspace .main');if(!main||currentTab()!=='Marks'||document.querySelector('[data-v58-marks-studio]'))return;const canvas=main.querySelector('.canvas-shell');if(!canvas)return;canvas.insertAdjacentHTML('beforebegin',marksPalette());const studio=main.querySelector('[data-v58-marks-studio]'),panel=studio.querySelector('[data-v58-mark-panel]');
  studio.querySelectorAll('[data-v58-mark]').forEach(b=>b.onclick=()=>{try{const result=addMarkPresetV66(readState(),b.dataset.v58Mark,{panelId:panel.value});if(window.BoxStudioEditor?.commitState){window.BoxStudioEditor.commitState(result.state);showMarkPlacementV114(result);}else{saveState(result.state);location.reload()}}catch(error){autoMarkNoticeV114=null;const status=studio.querySelector('[data-v58-placement-status]');if(status)status.textContent='';let message=studio.querySelector('[data-mark-error]');if(!message){message=document.createElement('p');message.dataset.markError='true';message.setAttribute('role','alert');studio.appendChild(message)}message.textContent=error?.message||String(error);studio.dataset.error=message.textContent}});
  const symbolTargetLabel=()=>panel.selectedOptions[0]?.textContent||'当前印刷面';
  const insertSymbol=(id,params,targetId=panel.value)=>{
   const current=readState();if(current.page!=='editor'||current.editorTab!=='Marks'||!markPanelOptionsV58(current).some(p=>p.id===targetId))throw new Error('目标印刷面已改变，请重新选择。');
   const owner=studio.closest('dialog[open]'),result=addMarkPresetV66(current,id,{panelId:targetId});if(params)Object.assign(result.element,params);
   // The mark placer already checked clearance, aspect ratio and free space.
   // Icon library insertion deliberately obeys the one explicit target, not
   // the independent multi-face artwork scope/snap instruction.
   window.BoxStudioEditor.commitState(result.state);if(owner?.isConnected)owner.querySelector('[data-close]')?.click();return true;
  };
  const insertPersonal=(record,targetId=panel.value)=>{
   const current=readState();if(current.page!=='editor'||current.editorTab!=='Marks'||!markPanelOptionsV58(current).some(p=>p.id===targetId))throw new Error('目标印刷面已改变，请重新选择。');
   const owner=studio.closest('dialog[open]'),result=addPersonalHandlingV96(current,record,{panelId:targetId});
   // Safe one-face placement is already determined by the actual physical panel.
   // Never let independent multi-scope repeat a private mark unintentionally.
   window.BoxStudioEditor.commitState(result.state);if(owner?.isConnected)owner.querySelector('[data-close]')?.click();return true;
  };
  const openGallery=options=>{
   const current=readState(),targets=markPanelOptionsV58(current).map(p=>({id:p.id,label:p.label+' · '+p.w.toFixed(1)+' × '+p.h.toFixed(1)+' mm'})),targetId=panel.value,owner=studio.closest('dialog[open]');
   if(owner)owner.querySelector('[data-close]')?.click();
   if(!targets.length)throw new Error('没有可放置标识的印刷面。');
   openSymbolGalleryV95({...options,targets,targetId:targets.some(t=>t.id===targetId)?targetId:targets[0].id,
    getContext:()=>{const s=readState();return JSON.stringify([s.page,s.editorTab,s.projectId||s.projectName,s.structure]);},onInsert:insertSymbol,onInsertPersonal:insertPersonal,
    onClose:issued=>{if(issued)requestAnimationFrame(()=>document.querySelector('#designSvg')?.focus({preventScroll:true}));}});
  };
  mountSymbolLibraryV73(studio.querySelector('[data-v73-box-symbols]'),{onInsert:insertSymbol,getTargetLabel:symbolTargetLabel,openGallery});
  // Expose the real gallery in the existing horizontally scrollable insertion
  // shelf as well as the mark resource pane; no second insertion implementation.
  const cmd=main.querySelector('[data-v88-group=insert]');if(cmd){const b=document.createElement('button');b.type='button';b.dataset.v95BoxSymbolGallery='true';b.innerHTML=iconV67('mark',16)+'全部标识';b.title='打开全部运输与包装标识库';b.setAttribute('aria-label','全部运输与包装标识');cmd.prepend(b);b.onclick=()=>{try{openGallery({anchor:b});}catch(e){studio.querySelector('[data-symbol-error]').textContent=e.message;}};}

  const svg=main.querySelector('#designSvg');
  if(svg){svg.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/boxstudio-mark')){e.preventDefault();e.dataTransfer.dropEffect='copy';}});svg.addEventListener('drop',e=>{const id=e.dataTransfer.getData('application/boxstudio-mark');if(!id)return;e.preventDefault();try{const point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const local=point.matrixTransform(svg.getScreenCTM().inverse());window.BoxStudioEditor.commitState(dropBoxSymbolV73(readState(),id,local));rememberSymbolV95(id);}catch(error){studio.querySelector('[data-symbol-error]').textContent=error.message;}});}
  studio.querySelector('[data-v58-batch-focus]').onclick=()=>{const file=document.querySelector('#batchFile')?.closest('.panel-section');file?.scrollIntoView({behavior:'smooth',block:'start'});document.querySelector('#batchFile')?.closest('.file-drop')?.classList.add('v58-pulse')};
}

function enhanceTemplates(){
  const page=document.querySelector('.page');if(currentPage()!=='templates'||!page||page.dataset.v58Templates==='true')return;page.dataset.v58Templates='true';page.classList.add('v58-template-page');const hero=page.querySelector('.v47-hero');if(hero)hero.insertAdjacentHTML('beforebegin',`<div class="v58-library-head"><div><span>STRUCTURE LIBRARY</span><h1>选择结构，输入尺寸，直接开始设计</h1><p>盒型参数化、2D 刀版、3D 成型、唛头与生产导出保持在同一个项目里。</p></div><div class="v58-flow-mini">${V58_STUDIO_FLOW.map((x,i)=>`<span><b>${i+1}</b>${esc(x.label)}</span>`).join('')}</div></div>`);
  const toolbar=page.querySelector('.v47-template-toolbar');if(toolbar&&!toolbar.querySelector('.v58-template-note'))toolbar.insertAdjacentHTML('beforeend','<div class="v58-template-note">只展示真实可计算结构；未实现结构不会伪造刀版。</div>');
}

function collapseAdvancedProduction(){
  const nodes=[...document.querySelectorAll('[data-v55-manufacturing],[data-v56-factory],[data-v57-routing]')];nodes.forEach(n=>{n.classList.add('v58-advanced-production')});syncAdvancedState();
}

function markActiveQuickNav(){const p=currentPage(),t=currentTab();document.querySelectorAll('.v58-quicknav [data-v58-go]').forEach(b=>{const v=b.dataset.v58Go;b.classList.toggle('active',(v==='templates'&&p==='templates')||(p==='editor'&&v===t))})}
function enhance(){
  enhanceTopbar();enhanceToolbar();markActiveQuickNav();enhanceTemplates();if(currentPage()==='editor'){enhanceEditorHeader();enhanceMarks();mountMiniPreview();collapseAdvancedProduction()}else disposeMini();document.body.dataset.v58Acceptance=productAcceptanceV58().ok?'pass':'fail';
}
function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;enhance()})}
if(v64Runtime?.register)v64Runtime.register('v58',enhance);else{new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});enhance()}

window.BoxStudioV58={version:V58_PRODUCT_VERSION,freePolicy:V58_FREE_POLICY,flow:V58_STUDIO_FLOW,markGroups:V58_MARK_GROUPS,markPresets:V58_MARK_PRESETS,getState:readState,getSummary:()=>studioSummaryV58(readState()),getAcceptance:productAcceptanceV58,addMark:(id,panelId)=>{const r=addMarkPresetV58(readState(),id,{panelId});saveState(r.state);return r},go};
