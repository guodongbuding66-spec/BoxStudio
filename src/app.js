import {boxCodeSvgV106,assertBoxCodeRouteV106} from './boxGeneratedQrV106.js';
import {openBoxNavigatorV102} from './boxObjectNavigatorV102.js';
import {receiver0427V102,receiverEditorArtworkV102} from './receiverInkV102.js';
import {assertAuditedStructureExportV101,assertCorrugatedArtworkV101} from './structureProductionGateV101.js';
import {openProjectPersonalPaintV97} from './personalIconPaintUiV97.js';
import {prepareTemplateStateV47} from './productExperienceV47.js';
import {openMotifLibraryV92} from './motifLibraryUiV92.js';
import {openCartonKitsV90} from './cartonKitsUiV90.js';
import {windowEditorArtworkV90} from './windowInkV90.js';
import {fitZoomV94,fitBoundsV94} from './workspaceFitV94.js';
import {shelfHeaderV88,bindCommandShelfV88,viewportControlsV88,createBoxViewportV88} from './workbenchV88.js';
import {createCompoundPathUiV87} from './compoundPathUiV87.js';
import {COMPOUND_TYPE_V87,isCompoundPathV87,compoundPathSvgV87,assertCompoundsProductionV87,visibleCompoundPathV87} from './compoundPathV87.js';
import {createArtworkPathUiV86} from './artworkPathUiV86.js';
import {PATH_TYPE_V86,isArtworkPathV86,artworkPathSvgV86,assertPathsProductionV86,visibleArtworkPathV86} from './artworkPathV86.js';
import {deleteSelectionV85} from './boxGroupsV85.js';
import {createBoxGroupsUiV85} from './boxGroupsUiV85.js';
import {BOX_GROUP_CLIP_V85,BOX_GROUP_MIME_V85} from './boxGroupsV85.js';
import {scopePanelsV84,scopeLabelV84,normalizeBoxScopeV84,boxScopeFaceAtV84,scopeOverlayV84,repeatBoxInsertV84,captureBoxClipboardV84,pasteBoxClipboardV84,reorderBoxSelectionV84,continuousVectorV84,continuousColorV84,crossPreviewMarkupV84,BOX_CLIP_MIME_V84,BOX_CLIP_SCHEMA_V84} from './boxEditingV84.js';
import {boxPlacementV82,boxSnapInsertV82,boxToleranceV82} from './boxPlacementV82.js';
import {placementGuidesV82} from './snapPlacementV82.js';
import {dimensionSvgV77,PX_MM_V77} from './editorGeometryV77.js';
import {patternSvgV76} from './patternLibraryV76.js';
import {artworkSvgV74,artworkPrimitivesV74} from './artworkLibraryV74.js';
import {fontTextSvgV74} from './fontSystemV74.js';
import {handlingSvgV72,handlingSymbolV72,handlingParamsV72} from './handlingSymbolsV72.js';
import {barcodeGroupLayoutV70,barcodeSizeV70,assertBarcodeProductionV70,BARCODE_SIZE_MESSAGE_V70} from './barcodeGroupV70.js';
import {addMarkPresetV66} from './shippingMarkLayoutV66.js';
import {iconV67} from './uiIconsV67.js';
import { STORAGE_KEY, LEGACY_STORAGE_KEYS, defaultState, cloneState, stateForTemplate } from './model.js';
import { renderTemplate, isPackageNoticeVisible, normalizeVariables } from './variables.js';
import { generateGeometry, resolveElementRect, clampElementToPanel, reanchorElementByAbsolute, fitCssSize, defaultsForTemplate } from './geometry.js';
import { buildFoldGraph, graphStats } from './foldgraph.js';
import { runPreflight } from './preflight.js';
import { exportSvg, exportPng, exportPdf, exportDxf, cleanSvg, buildProductionPdf, buildMultiPagePdf, downloadBytes } from './export.js';
import { barcodeSvg, BARCODE_TYPES } from './barcode.js';
import { qrSvgRects } from './qrcode.js';
import { parseBatchWorkbook, autoMapHeaders, rowToVariables, safeBatchFileName, VARIABLE_FIELDS } from './batch.js';
import { mountThreePreview, disposeThreePreview } from './threePreview.js';
import { parseDielineFile, curveToPath, inferFoldCandidates } from './importDieline.js';
import { analyzeImportedGeometry, repairImportedGeometry, addPanel, addPolygonPanel, updatePolygonPanel, deletePanel, splitPanel, mergePanels } from './repair.js';
import { STANDARD_TEMPLATE_CATALOG } from './templates.js';
import { loadUserTtf, clearUserTtf, userTtfInfo } from './fontRegistry.js';
import { loadOutputIcc, clearOutputIcc, outputIccInfo } from './iccRegistry.js';
import { PRINT_PROFILES, applyPrintProfile, spotNameFor } from './printProfiles.js';

const app = document.getElementById('app');
const scopeCssV84=document.createElement('link');scopeCssV84.rel='stylesheet';scopeCssV84.href=new URL('./boxEditingV84.css',import.meta.url).href;document.head.append(scopeCssV84);
const pathCssV86=document.createElement('link');pathCssV86.rel='stylesheet';pathCssV86.href=new URL('./artworkPathV86.css',import.meta.url).href;document.head.append(pathCssV86);
const compoundCssV87=document.createElement('link');compoundCssV87.rel='stylesheet';compoundCssV87.href=new URL('./compoundPathV87.css',import.meta.url).href;document.head.append(compoundCssV87);
let state = load();
const entryPathV69=location.pathname.replace(/\/$/,'');
if(entryPathV69==='/marks')state.page='mark-studio';
else if(entryPathV69==='/box'){state.page='editor';state.editorTab='Structure';}
let history = [cloneState(state)];
let historyIndex = 0;
let dragging = null;
let dielineDragging = null;
let curveDragging = null;
let activeTool = 'select';
let boxScopeV84={mode:'single',ids:[]},boxScopeExplicitV84=false,boxScopeProjectV84='',boxPickFaceV84=false,boxClipboardV84='';
const boxIdV84=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const boxGroupUiV85=createBoxGroupsUiV85({state:()=>state,geometry:()=>geo(),active:editableBoxViewV84,picking:()=>boxPickFaceV84,status:boxStatusV84,selectKey:id=>{state.selectedId=id;state.crossPanelEdit={...(state.crossPanelEdit||{}),selection:[]};},refresh:()=>{persist();render();},commit:next=>window.BoxStudioEditor.commitState(next)});
const artworkPathUiV86=createArtworkPathUiV86({cancelCompound:()=>compoundUiV87.cancel({silent:true}),state:()=>state,geometry:()=>geo(),active:editableBoxViewV84,picking:()=>boxPickFaceV84,clearPicking:()=>{boxPickFaceV84=false;refreshBoxToolsV84();},groupActive:()=>boxGroupUiV85.handles(),status:boxStatusV84,refresh:()=>{persist();render();},commit:next=>window.BoxStudioEditor.commitState(next),deletePath:id=>{const e=state.elements.find(x=>x.id===id);return deleteSelectionV85(state,geo(),[id],{isolate:boxGroupUiV85.isolated()?e?.boxGroupV85:null});}});
const compoundUiV87=createCompoundPathUiV87({state:()=>state,geometry:()=>geo(),active:editableBoxViewV84,picking:()=>boxPickFaceV84,clearPicking:()=>{boxPickFaceV84=false;refreshBoxToolsV84();},groupActive:()=>boxGroupUiV85.handles(),selection:()=>boxGroupUiV85.current(),cancelPath:()=>artworkPathUiV86.cancel({silent:true}),status:boxStatusV84,refresh:()=>{persist();render();},commit:next=>window.BoxStudioEditor.commitState(next),deleteCompound:id=>{const e=state.elements.find(x=>x.id===id);return deleteSelectionV85(state,geo(),[id],{isolate:boxGroupUiV85.isolated()?e?.boxGroupV85:null});}});
const boxViewportV88=createBoxViewportV88({active:()=>state.page==='editor'&&['Design','Marks','Structure'].includes(state.editorTab),context:()=>[state.projectId||state.projectName,state.editorTab].join('|'),busy:()=>!!(dragging||dielineDragging||curveDragging),getZoom:()=>state.zoom,zoom:setBoxZoomV88,fit:()=>window.BoxStudioEditor.fitCanvas(),select:selectBoxViewportV88});
function selectBoxViewportV88(){artworkPathUiV86.cancel({silent:true});compoundUiV87.cancel({silent:true});activeTool='select';boxPickFaceV84=false;document.querySelectorAll('.toolbar [data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool==='select'));refreshBoxToolsV84();}
function setBoxZoomV88(value){state.zoom=Math.max(10,Math.min(800,Math.round(value)));persist();const size=fitCssSize(geo(),state.zoom),svg=document.querySelector('#designSvg');if(svg){svg.style.width=size.width+'px';svg.style.height=size.height+'px';}const range=document.querySelector('#zoomRange'),label=document.querySelector('#zoomLabel');if(range)range.value=state.zoom;if(label)label.textContent=state.zoom+'%';return state.zoom;}
function editableBoxViewV84(){return state.page==='editor'&&['Design','Marks'].includes(state.editorTab);}
function getBoxScopeV84(g=geo()){
 const key=(state.projectId||state.projectName||'')+'|'+state.structure.template;
 if(key!==boxScopeProjectV84){boxScopeProjectV84=key;boxScopeV84={mode:'single',ids:[]};boxScopeExplicitV84=false;boxPickFaceV84=false;}
 const fallback=state.elements.find(e=>e.id===state.selectedId)?.panelId||state.markEditorPanelId;
 const scope=normalizeBoxScopeV84(g,boxScopeExplicitV84?boxScopeV84:{...boxScopeV84,ids:[]},fallback);
 if(boxScopeExplicitV84)boxScopeV84=scope;return scope;
}
function boxStatusV84(message=''){const node=document.querySelector('[data-box-scope-status]');if(node)node.textContent=message;}
function boxSafeV84(fn){try{return fn();}catch(error){boxStatusV84(String(error.message||error));return null;}}
function boxToolsV84(g){
 if(!editableBoxViewV84())return '';
 const head=shelfHeaderV88([['insert','添加','plus'],['objects','对象','layers'],['arrange','排版','align'],['path','路径','pen'],['boolean','布尔','boolean']]);
 return '<section class="v84-box-tools v88-workbench" aria-label="纸盒图文工作台"><div class="v84-box-tool-row v88-scope"><div class="v84-box-scope-mode" role="group" aria-label="设计作用域"><button data-box-scope-mode="single">单面设计</button><button data-box-scope-mode="multi">多面设计</button><button data-box-scope-mode="whole">整版连续</button></div><button data-box-scope-choose title="指定添加/粘贴的印刷面">选择面</button><button data-box-scope-pick title="直接在刀版画布点选印刷面" aria-pressed="false">画布点选</button><span data-box-scope-label></span></div>'+head+'<div class="v88-command-track" data-v88-command-track aria-label="可横向浏览的图文指令"><div class="v84-box-tool-row" data-v88-group="insert" aria-label="添加图文"><button data-v90-kits title="复用不同正/背/侧印刷面的原生品牌组件，一次放置">'+iconV67('layers',15)+'品牌套件</button><button data-v92-motifs title="原创矢量插画 · 可独立编辑节点/颜色">'+iconV67('shape',15)+'原创插画</button><button data-box-art-insert="text" title="添加文字到目标印刷面">'+iconV67('text',15)+'文字</button><button data-box-art-insert="image" title="上传图片到目标印刷面">'+iconV67('image',15)+'上传图片</button><button data-box-continuous-svg title="导入跨展开面的连续 SVG 矢量">连续 SVG</button><label class="v91-artboard-exact" title="SVG 宽/高 mm 与 viewBox 必须匹配完整画板；当前仅支持未变换纯色矩形/简单多边形，不自动裁空白或缩放。"><input data-box-continuous-exact type="checkbox">毫米原版 1:1</label><label class="v84-box-continuous-color">颜色<input data-box-continuous-color type="color" value="#d4e4dc"></label><button data-box-continuous-fill title="填充跨整个展开的连续色块">整版色块</button><input type="file" data-box-continuous-file accept=".svg,image/svg+xml" hidden></div><div class="v84-box-tool-row" data-v88-group="objects" aria-label="对象操作"><button data-v102-nav-open type="button" title="按面、类型、名称查找重叠对象并在画布中选择">'+iconV67('layers',16)+'对象导航</button><button data-box-clipboard="copy" title="复制 (Ctrl/Cmd+C)">'+iconV67('copy',15)+'复制</button><button data-box-clipboard="paste" title="粘贴至选定面 (Ctrl/Cmd+V)">'+iconV67('file',15)+'粘贴</button><button data-box-clipboard="duplicate" title="原面重复 (Ctrl/Cmd+D)">重复</button><button data-box-layer="up" title="上移一层 (Ctrl/Cmd+])" aria-label="上移一层">↑ 上移</button><button data-box-layer="down" title="下移一层 (Ctrl/Cmd+[)" aria-label="下移一层">↓ 下移</button></div>'+boxGroupUiV85.toolbar()+artworkPathUiV86.toolbar()+compoundUiV87.toolbar()+'</div><small data-box-scope-status role="status"></small></section>';
}
function refreshBoxToolsV84(){
 if(!editableBoxViewV84())return;const host=document.querySelector('.v84-box-tools'),svg=document.querySelector('#designSvg');if(!host||!svg)return;
 const g=geo(),scope=getBoxScopeV84(g),panels=scopePanelsV84(g),names=scope.ids.map(id=>scopeLabelV84(g.panelMap[id]));
 host.querySelectorAll('[data-box-scope-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.boxScopeMode===scope.mode)));
 host.querySelector('[data-box-scope-choose]').disabled=scope.mode==='whole'||!panels.length;
 host.querySelector('[data-box-scope-pick]').disabled=scope.mode==='whole'||!panels.length;
 host.querySelector('[data-box-scope-pick]').setAttribute('aria-pressed',String(boxPickFaceV84));
 host.querySelector('[data-box-scope-label]').textContent=scope.mode==='whole'?'完整展开刀版 · 连续矢量':names.length?names.slice(0,3).join('、')+(names.length>3?' 等 '+names.length+' 面':''):'没有可印刷面';
 host.querySelectorAll('[data-box-continuous-svg],[data-box-continuous-fill],[data-box-continuous-color],[data-box-continuous-exact]').forEach(b=>b.disabled=scope.mode!=='whole');
 host.querySelectorAll('[data-box-art-insert],[data-box-clipboard="paste"]').forEach(b=>b.disabled=scope.mode==='whole'||(b.dataset.boxClipboard==='paste'&&!boxClipboardV84));
 const selected=state.elements.find(e=>e.id===state.selectedId),normal=selected&&['text','notice','icon','shape','line','image','svg-symbol','barcode-qr-group','generated-code',PATH_TYPE_V86,COMPOUND_TYPE_V87].includes(selected.type)&&!selected.v61PanelFill&&!selected.hidden&&!state.hiddenGroups?.[selected.group];
 host.querySelector('[data-box-clipboard="copy"]').disabled=!(normal||boxGroupUiV85.handles());host.querySelector('[data-box-clipboard="duplicate"]').disabled=!(normal||boxGroupUiV85.handles());
 host.querySelectorAll('[data-box-layer]').forEach(b=>b.disabled=!selected||selected.locked||selected.hidden||selected.v61PanelFill);
 svg.dataset.boxPickFace=String(boxPickFaceV84);svg.querySelector('[data-box-scope-overlay]')?.remove();
 svg.insertAdjacentHTML('beforeend',scopeOverlayV84(g,scope,{show:boxScopeExplicitV84||boxPickFaceV84||scope.mode==='whole'}));
 if(!host.querySelector('[data-box-scope-status]').textContent)boxStatusV84(scope.mode==='whole'?'在真实刀版各面连续裁切 SVG/色块；文字、图片及条码请用单面或多面模式。':scope.mode==='multi'?'新文字/图片/素材将按目标面同尺寸独立插入。所有目标均需可容纳。':'添加或粘贴到所选面，仍可在画布移动现有对象。');
}
function setBoxScopeModeV84(mode,ids){
 const g=geo(),prior=getBoxScopeV84(g);
 boxScopeV84=normalizeBoxScopeV84(g,{mode,ids:ids||prior.ids},state.markEditorPanelId);
 boxScopeExplicitV84=true;boxPickFaceV84=false;boxStatusV84('');refreshBoxToolsV84();
}
function chooseBoxFacesV84(){
 const g=geo(),scope=getBoxScopeV84(g),panels=scopePanelsV84(g);if(scope.mode==='whole'||!panels.length)return;
 const anchor=document.activeElement,d=document.createElement('dialog');d.className='v84-box-scope-dialog';
 d.innerHTML='<header><h2>选择目标印刷面</h2><button type="button" data-box-face-close aria-label="关闭">×</button></header><p>'+(scope.mode==='multi'?'选择任意连续或不连续的面。新对象按相同毫米尺寸创建于每面。':'请选择一个目标印刷面。')+'</p><div class="v84-face-list">'+panels.map(p=>'<label><input name="box-target-face" type="'+(scope.mode==='multi'?'checkbox':'radio')+'" value="'+esc(p.id)+'" '+(scope.ids.includes(p.id)?'checked':'')+'><span>'+esc(scopeLabelV84(p))+' <small>'+p.w.toFixed(1)+' × '+p.h.toFixed(1)+' mm</small></span></label>').join('')+'</div><footer>'+(scope.mode==='multi'?'<button type="button" data-box-face-all>选择全部非粘口面</button>':'')+'<button type="button" data-box-face-apply class="primary">应用选择</button></footer><p role="alert" data-box-face-error></p>';
 document.body.append(d);d.addEventListener('close',()=>{d.remove();anchor?.focus?.();},{once:true});d.querySelector('[data-box-face-close]').onclick=()=>d.close();
 d.querySelector('[data-box-face-all]')?.addEventListener('click',()=>d.querySelectorAll('input').forEach(e=>e.checked=true));
 d.querySelector('[data-box-face-apply]').onclick=()=>{const ids=[...d.querySelectorAll('input:checked')].map(e=>e.value);if(!ids.length){d.querySelector('[data-box-face-error]').textContent='请至少选择一个印刷面。';return;}setBoxScopeModeV84(scope.mode,ids);d.close();};d.showModal();
}
function scopeInsertedBoxV84(next,previous,g,{skipSnap=false}={}){
 if(!next.selectedId||previous.elements.some(e=>e.id===next.selectedId))return next;
 const scope=getBoxScopeV84(g);
 if(scope.mode==='whole')throw new Error('整版连续模式仅接收 SVG 或色块。文字、普通图片和条码保留原始可编辑对象，请切换单面/多面模式。');
 let result=next;
 if(scope.mode==='multi'){
  result=repeatBoxInsertV84(next,g,next.selectedId,scope.ids,{makeId:boxIdV84});
  // A single graphic is repeated without scaling, once per chosen face.
  // Do not separately snap copies: same local placement is the design intent.
 } else if(!skipSnap)boxSnapInsertV82(result,g,boxToleranceV82(document.querySelector('#designSvg'),g));
 return result;
}
function copyBoxObjectsV84(e){
 return boxSafeV84(()=>{const bundle=boxGroupUiV85.handles();boxClipboardV84=bundle?boxGroupUiV85.capture():captureBoxClipboardV84(state,state.selectedId);if(e?.clipboardData){try{e.clipboardData.setData(bundle?BOX_GROUP_MIME_V85:BOX_CLIP_MIME_V84,boxClipboardV84);}catch{}e.clipboardData.setData('text/plain',boxClipboardV84);e.preventDefault();}refreshBoxToolsV84();boxStatusV84('已复制对象，原图文与变量绑定保持不变。');});
}
function pasteBoxObjectsV84(value=boxClipboardV84,{duplicate=false}={}){
 return boxSafeV84(()=>{
  const g=geo(),scope=getBoxScopeV84(g),current=state.elements.find(e=>e.id===state.selectedId);
  if(duplicate&&boxGroupUiV85.handles())return boxGroupUiV85.duplicate();
  if(!duplicate&&scope.mode==='whole')throw new Error('请切换单面或多面设计后粘贴原始图文；整版连续仅适用于SVG/色块。');
  if(duplicate){value=captureBoxClipboardV84(state,state.selectedId);if(!current?.panelId)throw new Error('请选择普通面内图文。');}
  const ids=duplicate?[current.panelId]:scope.ids;
  if(!duplicate){let parsed;try{parsed=JSON.parse(value)}catch{}if(parsed?.schema===BOX_GROUP_CLIP_V85)return boxGroupUiV85.paste(value,ids);}
  const next=pasteBoxClipboardV84(state,g,value,ids,{makeId:boxIdV84,offset:6});window.BoxStudioEditor.commitState(next);boxStatusV84('已放置 '+ids.length+' 个独立对象，可撤销。');
 });
}
function moveBoxLayerV84(direction){boxSafeV84(()=>{if(boxGroupUiV85.handles())return boxGroupUiV85.order(direction);const next=reorderBoxSelectionV84(state,state.selectedId,direction);if(next)window.BoxStudioEditor.commitState(next);boxStatusV84(next?'图层顺序已更新。':'已在该方向的最外层。');});}
function bindBoxToolsV84(){
 const host=document.querySelector('.v84-box-tools'),svg=document.querySelector('#designSvg');if(!host||!svg)return;
 host.querySelectorAll('[data-box-scope-mode]').forEach(b=>b.onclick=()=>setBoxScopeModeV84(b.dataset.boxScopeMode));
 host.querySelector('[data-box-scope-choose]').onclick=chooseBoxFacesV84;
 host.querySelector('[data-box-scope-pick]').onclick=()=>{artworkPathUiV86.cancel({silent:true});compoundUiV87.cancel({silent:true});boxScopeV84=getBoxScopeV84();boxScopeExplicitV84=true;boxPickFaceV84=!boxPickFaceV84;refreshBoxToolsV84();boxStatusV84(boxPickFaceV84?'在展开图上点选目标面；再次点击“画布点选”结束。':'图文选择工具已恢复。');};
 host.querySelector('[data-v92-motifs]').onclick=()=>{boxViewportV88.reset();artworkPathUiV86.cancel({silent:true});compoundUiV87.cancel({silent:true});boxPickFaceV84=false;refreshBoxToolsV84();openMotifLibraryV92({mode:'box',getState:()=>window.BoxStudioEditor.getState(),commit:next=>window.BoxStudioEditor.commitState(next),status:boxStatusV84});};
 host.querySelector('[data-v90-kits]').onclick=()=>{boxViewportV88.reset();artworkPathUiV86.cancel({silent:true});compoundUiV87.cancel({silent:true});boxPickFaceV84=false;refreshBoxToolsV84();openCartonKitsV90({getState:()=>window.BoxStudioEditor.getState(),getSelection:()=>{const ids=boxGroupUiV85.current();return ids.length?ids:state.selectedId?[state.selectedId]:[];},commit:next=>window.BoxStudioEditor.commitState(next),status:boxStatusV84});};
 host.querySelector('[data-box-art-insert="text"]').onclick=()=>handleTool('text');
 host.querySelector('[data-box-art-insert="image"]').onclick=()=>document.querySelector('#v60ArtworkFile')?.click();
 host.querySelector('[data-box-continuous-svg]').onclick=()=>host.querySelector('[data-box-continuous-file]').click();
 host.querySelector('[data-box-continuous-file]').onchange=async e=>{const file=e.target.files[0],exactArtboard=host.querySelector('[data-box-continuous-exact]')?.checked===true;if(!file)return;try{if(file.size>2*1024*1024)throw new Error('SVG 超过 2 MB。');const body=await file.text();if(!editableBoxViewV84()||getBoxScopeV84().mode!=='whole')throw new Error('请保持整版连续模式并重新导入。');window.BoxStudioEditor.commitState(continuousVectorV84(state,geo(),body,{name:file.name,makeId:boxIdV84,exactArtboard}));boxStatusV84(exactArtboard?'已按完整毫米画板 1:1 导入连续矢量，不裁空白、不缩放；核对刀线和真实已绘出血。':'已加入连续矢量图文，按真实面板裁切。');}catch(error){boxStatusV84(error.message);}finally{e.target.value='';}};
 host.querySelector('[data-box-continuous-fill]').onclick=()=>boxSafeV84(()=>{window.BoxStudioEditor.commitState(continuousColorV84(state,geo(),host.querySelector('[data-box-continuous-color]').value,{makeId:boxIdV84}));boxStatusV84('已加入整版连续色块（含粘口等刀版实际面），可在跨面图文工具调整。');});
 host.querySelector('[data-box-clipboard="copy"]').onclick=()=>copyBoxObjectsV84();
 host.querySelector('[data-box-clipboard="paste"]').onclick=()=>pasteBoxObjectsV84();
 host.querySelector('[data-box-clipboard="duplicate"]').onclick=()=>pasteBoxObjectsV84(undefined,{duplicate:true});
 host.querySelector('[data-v102-nav-open]').onclick=event=>openBoxNavigatorV102({anchor:event.currentTarget,state:()=>state,geometry:geo,select:id=>{
  const el=state.elements.find(e=>e.id===id);if(!el||!editableBoxViewV84())throw Error('原对象不存在。');boxViewportV88.reset();selectBoxViewportV88();
  if(!boxGroupUiV85.chooseFromNavigator(id)){
   boxGroupUiV85.select([],{refresh:false});state.selectedId=id;state.crossPanelEdit={...state.crossPanelEdit,selection:el.type==='cross-panel-artwork'?[id]:[]};
  }
  persist();render();boxStatusV84('已在画布中选择对象；图层顺序与内容未改变。');
 }});
 host.querySelectorAll('[data-box-layer]').forEach(b=>b.onclick=()=>moveBoxLayerV84(b.dataset.boxLayer));
 svg.addEventListener('pointerdown',e=>{
  if(!boxPickFaceV84||e.button!==0)return;
  e.preventDefault();e.stopImmediatePropagation();const g=geo(),p=svgPoint(svg,e),id=boxScopeFaceAtV84(g,p.x,p.y);
  if(!id){boxStatusV84('请选择实际印刷面（粘口及刀版外区域不可选）。');return;}
  const scope=getBoxScopeV84(g),ids=scope.mode==='multi'?(scope.ids.includes(id)?scope.ids.filter(x=>x!==id):[...scope.ids,id]):[id];
  if(!ids.length){boxStatusV84('至少保留一个目标印刷面。');return;}
  boxScopeV84={...scope,ids};boxScopeExplicitV84=true;refreshBoxToolsV84();boxStatusV84('已选择 '+ids.length+' 个目标面。再次点击“画布点选”退出选面。');
 },{capture:true});
 refreshBoxToolsV84();compoundUiV87.bind(svg);artworkPathUiV86.bind(svg);boxGroupUiV85.bind(svg);host.addEventListener('click',e=>{if(e.target.closest?.('[data-v86-pen],[data-v86-edit],[data-v87-operands],[data-v85-multi],[data-v85-rulers],[data-v85-isolate],[data-box-scope-pick]'))boxViewportV88.reset();},true);bindCommandShelfV88(host,'box',{arrange:'.v85-group-toolbar',path:'.v86-path-toolbar',boolean:'.v87-boolean-toolbar'});
}
function isBoxClipboardContextV84(event){return editableBoxViewV84()&&!document.querySelector('dialog[open]')&&!event.target?.closest?.('input,textarea,select,[contenteditable],a')&&!window.getSelection()?.toString();}
window.addEventListener('copy',e=>{if(isBoxClipboardContextV84(e)&&state.selectedId)copyBoxObjectsV84(e);});
window.addEventListener('paste',e=>{if(!isBoxClipboardContextV84(e))return;const value=e.clipboardData?.getData(BOX_GROUP_MIME_V85)||e.clipboardData?.getData(BOX_CLIP_MIME_V84)||e.clipboardData?.getData('text/plain')||'';if(value.length>12*1024*1024)return;try{if(![BOX_CLIP_SCHEMA_V84,BOX_GROUP_CLIP_V85].includes(JSON.parse(value)?.schema))return;}catch{return;}e.preventDefault();pasteBoxObjectsV84(value);});

let threeController = null;

function load(){
  try{
    let raw=localStorage.getItem(STORAGE_KEY), migrated=false;
    if(!raw){for(const key of LEGACY_STORAGE_KEYS){raw=localStorage.getItem(key);if(raw){migrated=true;break}}}
    if(!raw) return cloneState(defaultState);
    const parsed=JSON.parse(raw);
    const merged={...cloneState(defaultState),...parsed,structure:{...defaultState.structure,...(parsed.structure||{})},variables:{...defaultState.variables,...(parsed.variables||{})},batch:{...defaultState.batch,...(parsed.batch||{})},dielineEdit:{...defaultState.dielineEdit,...(parsed.dielineEdit||{})},curveEdit:{...defaultState.curveEdit,...(parsed.curveEdit||{})},panelEdit:{...defaultState.panelEdit,...(parsed.panelEdit||{})},exportOptions:{...defaultState.exportOptions,...(parsed.exportOptions||{})}};
    if(migrated)localStorage.setItem(STORAGE_KEY,JSON.stringify(merged));
    return merged;
  }catch{return cloneState(defaultState)}
}
function persist(){state.savedAt=new Date().toISOString();localStorage.setItem(STORAGE_KEY,JSON.stringify(state));updateSaveState()}
function pushHistory(){history=history.slice(0,historyIndex+1);history.push(cloneState(state));historyIndex=history.length-1;persist()}
// Undo reverses document edits, not a user's current 2D workbench stage.
function restoreHistoryV88(index){const previous=state;state=cloneState(history[index]);if(previous.page==='editor'&&state.page==='editor'&&['Design','Marks','Structure'].includes(previous.editorTab))state.editorTab=previous.editorTab;persist();render();}
function undo(){if(historyIndex>0){historyIndex--;restoreHistoryV88(historyIndex);}}
function redo(){if(historyIndex<history.length-1){historyIndex++;restoreHistoryV88(historyIndex);}}
function setState(fn,{history=true}={}){fn(state);if(history)pushHistory();else persist();render()}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function updateSaveState(){const el=document.querySelector('.save-state');if(el)el.textContent=state.savedAt?`Saved ${new Date(state.savedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}`:'Not saved'}
function geo(){return generateGeometry(state.structure)}
function templateLabel(){return state.structure.template==='imported'?'Imported Dieline':state.structure.template==='mailer-150010'?'Mailer 150010':state.structure.template}
function syncShippingDimensions(){
  if(!state.syncDimensions||state.structure.template==='tapered-glue-tray')return;
  const unit=String(state.variables.dimensionUnit||'INCH').toUpperCase();
  const k=unit==='INCH'?1/25.4:unit==='CM'?1/10:1;
  state.variables.length=(state.structure.length*k).toFixed(unit==='INCH'?2:unit==='CM'?1:0);
  state.variables.width=(state.structure.width*k).toFixed(unit==='INCH'?2:unit==='CM'?1:0);
  state.variables.height=(state.structure.height*k).toFixed(unit==='INCH'?2:unit==='CM'?1:0);
}
function applyTemplate(template){
  if(template==='tapered-glue-tray'){state=prepareTemplateStateV47(state,template);state.selectedId=null;return;}
  const preset=stateForTemplate(template,state.variables);
  state.structure=preset.structure;state.elements=preset.elements;state.selectedId=preset.selectedId;
  state.variables={...preset.variables,dimensionUnit:template==='mailer-150010'?'MM':'INCH'};
  state.projectName=template==='mailer-150010'?'Mailer 150010 / Demo Project':'美线侧封箱 / Demo Project';
  state.foldProgress=100;state.batch={...defaultState.batch};syncShippingDimensions();
}

function navButton(key,label){return `<button data-nav="${key}" class="${state.page===key?'active':''}">${label}</button>`}
function toolButton(name,icon,title,{disabled=false}={}){title=({select:"选择工具 · V",text:"添加文字",image:"添加图片",shape:"矩形",line:"直线",barcode:"条码 + 二维码组合",qr:"选择二维码组合",mark:"运输唛头",var:"变量文字",dieline:"结构 / 刀版"})[name]||title;return `<button class="tool ${activeTool===name?'active':''}" data-tool="${name}" title="${title}${disabled?' · 暂未启用':''}" ${disabled?'disabled aria-disabled="true"':''}>${iconV67(name)}</button>`}

function render(){
  const camera=boxViewportV88.capture();boxGroupUiV85.sync();artworkPathUiV86.sync();compoundUiV87.sync();disposeThreePreview();threeController=null;
  renderShell(state.page==='editor'?editorContent():pageContent());
  const workspace=document.querySelector('.workspace'),keep=workspace&&boxViewportV88.matches(camera,workspace.querySelector('#designSvg'));if(keep)workspace.dataset.v88KeepView='true';else boxViewportV88.markFit();
  bindCommon();
  if(state.page==='editor')bindEditor(); else bindPage();if(keep)requestAnimationFrame(()=>{if(workspace.isConnected)boxViewportV88.restore(camera);});
}

function renderShell(content){
  app.innerHTML=`<div class="app"><header class="topbar"><div class="brand">BOXSTUDIO <small>V0.8</small></div><nav class="nav">${navButton('dashboard','Dashboard')}${navButton('templates','Templates')}${navButton('projects','Projects')}${navButton('editor','Editor')}${navButton('marks','Marks')}${navButton('mark-studio','独立唛头')}</nav><span class="save-state"></span><button class="primary" id="quickExport">Export</button></header>${content}</div>`;
}
function bindCommon(){
  document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{state.page=b.dataset.nav;persist();render()});
  const ex=document.querySelector('#quickExport');if(ex)ex.onclick=()=>{state.page='editor';state.editorTab='Export';persist();render()};
  updateSaveState();
}
function bindPage(){
  document.querySelectorAll('[data-open-editor]').forEach(b=>b.onclick=()=>{state.page='editor';state.editorTab=b.dataset.openEditor||'Design';persist();render()});
  document.querySelectorAll('[data-use-template]').forEach(b=>b.onclick=()=>setState(s=>{applyTemplate(b.dataset.useTemplate);s.page='editor';s.editorTab='Structure'}));
  const reset=document.querySelector('#resetDemo');if(reset)reset.onclick=resetDemo;
}

function pageContent(){
  if(state.page==='mark-studio')return '<main data-v67-mark-page class="v67-mark-page"></main>';
  if(state.page==='dashboard')return `<main class="page"><div class="page-head"><div><h1>Dashboard</h1><p class="muted">参数化结构、导入刀版、真实条码、Hinge Pivot 3D、批量唛头与生产文件集中在一个项目内。</p></div><button class="primary" data-open-editor="Design">打开编辑器</button></div><div class="kpis"><div class="kpi"><b>1</b><span>Projects</span></div><div class="kpi"><b>2 + Import</b><span>Structure sources</span></div><div class="kpi"><b>${state.elements.length}</b><span>Mark elements</span></div><div class="kpi"><b>${state.batch.rows.length}</b><span>Batch rows</span></div></div><h2>最近项目</h2><div class="cards"><div class="card"><div class="eyebrow">${esc(templateLabel().toUpperCase())}</div><h3>${esc(state.projectName)}</h3><p class="muted">${state.structure.template==='imported'?`${Math.round(geo().width)}×${Math.round(geo().height)} mm imported artboard`:`${state.structure.layers} 层 ${esc(state.structure.flute)} 楞 · ${state.structure.length}×${state.structure.width}×${state.structure.height} mm`}</p><div class="card-actions"><button class="primary" data-open-editor="Design">继续设计</button><button class="mini" data-open-editor="3D">3D Fold</button><button class="mini" data-open-editor="Preflight">Preflight</button></div></div></div></main>`;
  if(state.page==='templates'){const std=STANDARD_TEMPLATE_CATALOG.map(t=>`<div class="card"><div class="eyebrow">${esc(t.standard)} · ${esc(t.code)}</div><h3>${esc(t.name)}</h3><p class="muted">Template schema v1 · ${t.parameters.map(esc).join(' / ')}</p><div class="badge">${esc(t.status)}</div>${t.engine?`<div class="card-actions"><button class="primary" data-use-template="${esc(t.engine)}">使用结构</button></div>`:'<div class="notice template-ref">仅建立标准模板数据结构；未生成未经验证的刀版几何。</div>'}</div>`).join('');return `<main class="page"><div class="page-head"><div><h1>Templates</h1><p class="muted">V0.8 保留标准模板 schema，并新增 PDF / PDF-compatible AI 矢量刀版导入。只有已验证引擎可直接生成；FEFCO/ECMA 未实现条目不会伪造几何。</p></div></div><div class="cards">${std}<div class="card"><div class="eyebrow">IMPORT · VECTOR</div><h3>SVG / DXF / PDF / AI Dieline</h3><p class="muted">PDF-compatible AI、Spot 语义、Bezier/Arc、Polygon Panel、Topology/Intersection 检查。</p><div class="card-actions"><button class="primary" data-open-editor="Structure">进入导入器</button></div></div></div></main>`;}
  if(state.page==='projects')return `<main class="page"><h1>Projects</h1><div class="cards"><div class="card"><h3>${esc(state.projectName)}</h3><p class="muted">自动保存在浏览器 localStorage。结构、导入刀线、变量、批量映射与位置都会保存。</p><div class="card-actions"><button class="primary" data-open-editor="Design">Open</button><button class="mini" id="resetDemo">Reset Demo Data</button></div></div></div></main>`;
  if(state.page==='marks')return `<main class="page"><div class="page-head"><div><h1>Marks Library</h1><p class="muted">结构化唛头组件、五类真实一维码、QR 与 Excel 多 Sheet 字段映射。</p></div><button class="primary" data-open-editor="Marks">批量唛头</button></div><div class="cards">${['SKU Block','Weight Block','Measurement','Origin','Package Notice','Barcode + QR Group','This Side Up','Fragile','Keep Dry','Excel / CSV Batch'].map((x,i)=>`<div class="card"><div class="mark-preview">${['SKU','N.W. / G.W.','L×W×H','Made in','Pkg X/Y','▥ ▦','↑↑','♢','☂','XLSX'][i]}</div><h3>${x}</h3><p class="muted">${x==='Barcode + QR Group'?'Code 39 / EAN-13 / UPC-A / ITF-14 / GS1-128 + 可扫描 QR。':x==='Excel / CSV Batch'?'读取 .xlsx / .csv，多 Sheet、手工字段映射并批量导出。':'可绑定变量或作为矢量运输标识使用。'}</p></div>`).join('')}</div></main>`;
  return '';
}

function editorContent(){
  const g=geo();
  return `<div class="workspace"><aside class="toolbar">${toolButton('select','↖','Select')}${toolButton('text','T','Text')}${toolButton('image','▧','Image',{disabled:true})}${toolButton('shape','□','Rectangle')}${toolButton('line','╱','Line')}${toolButton('barcode','▥','Barcode + QR Group')}${toolButton('qr','▦','Select QR Group')}${toolButton('mark','⇧','Shipping Mark')}${toolButton('var','{}','Variable Text')}${toolButton('dieline','⌁','Structure / Dieline')}</aside><section class="main"><div class="tabbar">${['Design','Structure','Marks','3D','Preflight','Export'].map(t=>`<button data-tab="${t}" class="${state.editorTab===t?'active':''}">${t}</button>`).join('')}<span class="spacer"></span><button id="undo" title="Ctrl/Cmd+Z" ${historyIndex<=0?'disabled':''}>撤销</button><button id="redo" title="Ctrl/Cmd+Shift+Z" ${historyIndex>=history.length-1?'disabled':''}>重做</button></div>${boxToolsV84(g)}${editorBody(g)}<div class="status" data-v88-status><span>mm</span><span>展开: ${Math.round(g.width)} × ${Math.round(g.height)} mm</span><span>${esc(templateLabel())}: ${state.structure.length} × ${state.structure.width} × ${state.structure.height}</span><div class="right">${['Design','Marks','Structure'].includes(state.editorTab)?viewportControlsV88():''}<label><input id="gridToggle" type="checkbox" ${state.grid?'checked':''}> 网格</label><label><input id="guideToggle" type="checkbox" ${state.guides?'checked':''}> 辅助线</label><label class="zoomctl"><input id="zoomRange" aria-label="画布缩放比例" type="range" min="10" max="800" value="${state.zoom}"> <span id="zoomLabel">${state.zoom}%</span></label></div></div></section><aside class="rightpanel" data-v85-group-active="${editableBoxViewV84()&&boxGroupUiV85.handles()}">${rightPanel(g)}</aside></div>`;
}

function editorBody(g){
  if(state.editorTab==='3D')return threeBody(g);
  if(state.editorTab==='Preflight')return preflightBody();
  if(state.editorTab==='Export')return exportBody();
  const css=fitCssSize(g,state.zoom);
  return `<div class="canvas-shell"><div class="canvas-wrap"><svg id="designSvg" class="paper" tabindex="0" aria-label="毫米纸盒设计画布" viewBox="0 0 ${g.width} ${g.height}" style="width:${css.width}px;height:${css.height}px" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="#edf0f2" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="#fff"/>${state.grid?'<rect width="100%" height="100%" class="grid-bg ui-only"/>':''}${state.showRulers?rulerSvg(g):''}${state.guides?guideSvg(g):''}${dielineSvg(g)}${state.dimensionsV77!==false?dimensionSvgV77(g,{advanced:state.advancedDimensionsV77}):''}${foldOverlaySvg(g)}${dielineEditSvg(g)}${curveEditSvg()}${elementsSvg(g)}${state.elements.some(e=>e.type==='cross-panel-artwork'&&!e.hidden)?'<g class="ui-only" pointer-events="none" opacity=".75">'+dielineSvg(g)+'</g>':''}</svg></div></div>`;
}

function rulerSvg(g){
  let out='<g class="ui-only ruler-svg">';
  for(let x=0;x<=g.width;x+=100){const major=x%500===0;out+=`<line x1="${x}" y1="0" x2="${x}" y2="${major?30:16}"/><text x="${x+5}" y="${major?26:14}">${major?x:''}</text>`}
  for(let y=0;y<=g.height;y+=100){const major=y%500===0;out+=`<line x1="0" y1="${y}" x2="${major?30:16}" y2="${y}"/><text x="5" y="${y-5}">${major?y:''}</text>`}
  return out+'</g>';
}
function guideSvg(g){
  const bleed=(g.bleedRects||[]).map(r=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" class="guide-bleed"/>`).join('')+(g.bleedPolygons||[]).map(r=>`<polygon points="${r.points.map(p=>p.join(',')).join(' ')}" class="guide-bleed"/>`).join('');
  const safe=(g.safeRects||[]).map(r=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" class="guide-safe"/>`).join('')+(g.safePolygons||[]).map(r=>`<polygon points="${r.points.map(p=>p.join(',')).join(' ')}" class="guide-safe"/>`).join('');
  return `<g class="ui-only">${bleed}${safe}</g>`;
}
function foldOverlaySvg(g){
  if(state.editorTab!=='Structure'||g.template!=='imported')return'';
  const selected=new Set(state.panelEdit?.selected||[]),panels=(g.bodyPanels||[]).map(p=>p.points?.length>=3?`<polygon data-panel-id="${esc(p.id)}" points="${p.points.map(q=>q.join(',')).join(' ')}" class="panel-edit-box ${selected.has(p.id)?'selected':''}"/>`:`<rect data-panel-id="${esc(p.id)}" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" class="panel-edit-box ${selected.has(p.id)?'selected':''}"/>`).join('');
  const folds=(g.foldCandidates||[]).map(f=>{const h=f.hinge||{},mx=((h.x1||0)+(h.x2||0))/2,my=((h.y1||0)+(h.y2||0))/2,label=f.confirmed?(Number(f.angle)<0?'V':'M'):'?';return `<g class="fold-overlay ${f.confirmed?(Number(f.angle)<0?'valley':'mountain'):'candidate'}"><line x1="${h.x1||0}" y1="${h.y1||0}" x2="${h.x2||0}" y2="${h.y2||0}"/><circle cx="${mx}" cy="${my}" r="7"/><text x="${mx}" y="${my+3}" text-anchor="middle">${label}</text></g>`}).join('');
  return `<g class="ui-only fold-graph-overlay">${panels}${folds}</g>`;
}
function dielineSvg(g){
  if(state.hiddenGroups.dieline)return'';
  const cuts=g.cutLines.map(l=>`<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" class="dieline-cut"/>`).join('');
  const creases=g.creaseLines.map(l=>`<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" class="dieline-crease"/>`).join('');
  const perfs=(g.perfLines||[]).map(l=>`<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" class="dieline-perf"/>`).join('');
  const glues=(g.glueLines||[]).map(l=>`<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" class="dieline-glue"/>`).join('');
  const curveSvg=(arr,cls)=>(arr||[]).map(c=>`<path d="${curveToPath(c)}" class="${cls}"/>`).join('');
  const curves=curveSvg(g.cutCurves,'dieline-cut')+curveSvg(g.creaseCurves,'dieline-crease')+curveSvg(g.perfCurves,'dieline-perf')+curveSvg(g.glueCurves,'dieline-glue');
  const labels=g.bodyPanels.map(p=>`<text x="${p.x+p.w/2}" y="${p.y+p.h/2}" text-anchor="middle" class="panel-label ui-only">${esc(p.label)}${p.points?.length?' · POLY':''}</text>`).join('');
  return `<g id="dieline-layer">${cuts}${creases}${perfs}${glues}${curves}${labels}</g>`;
}


function dielineSets(){
  const src=state.structure?.importedGeometry;if(!src)return{};
  return {CUT:src.cutLines||[],CREASE:src.creaseLines||[],PERF:src.perfLines||[],GLUE:src.glueLines||[]};
}
function selectedDielineLine(){
  if(state.structure.template!=='imported')return null;const e=state.dielineEdit||defaultState.dielineEdit,arr=dielineSets()[e.kind]||[];return arr[Math.max(0,Math.min(arr.length-1,Number(e.index)||0))]||null;
}
function dielineEditSvg(){
  if(state.editorTab!=='Structure'||state.structure.template!=='imported')return'';const e=state.dielineEdit||defaultState.dielineEdit,l=selectedDielineLine();if(!l)return'';
  return `<g class="ui-only dieline-node-edit"><line id="selectedDielineLine" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}"/><circle data-dieline-handle="1" cx="${l.x1}" cy="${l.y1}" r="6"/><circle data-dieline-handle="2" cx="${l.x2}" cy="${l.y2}" r="6"/><text x="${(l.x1+l.x2)/2+8}" y="${(l.y1+l.y2)/2-8}">${esc(e.kind)} #${Number(e.index||0)+1}</text></g>`;
}

function curveSets(){
  const src=state.structure?.importedGeometry;if(!src)return{};
  return {CUT:src.cutCurves||[],CREASE:src.creaseCurves||[],PERF:src.perfCurves||[],GLUE:src.glueCurves||[]};
}
function selectedCurve(){
  if(state.structure.template!=='imported')return null;const e=state.curveEdit||defaultState.curveEdit,arr=curveSets()[e.kind]||[];return arr[Math.max(0,Math.min(arr.length-1,Number(e.index)||0))]||null;
}
function curveHandlePoints(c){
  if(!c)return[];const pts=[['start',c.x1,c.y1],['end',c.x2,c.y2]];
  if(c.type==='C')pts.push(['c1',c.c1x,c.c1y],['c2',c.c2x,c.c2y]);
  if(c.type==='Q')pts.push(['c',c.cx,c.cy]);
  return pts;
}
function curveEditSvg(){
  if(state.editorTab!=='Structure'||state.structure.template!=='imported')return'';const e=state.curveEdit||defaultState.curveEdit,c=selectedCurve();if(!c)return'';
  const pts=curveHandlePoints(c);let helpers='';
  if(c.type==='C')helpers=`<line x1="${c.x1}" y1="${c.y1}" x2="${c.c1x}" y2="${c.c1y}"/><line x1="${c.x2}" y1="${c.y2}" x2="${c.c2x}" y2="${c.c2y}"/>`;
  if(c.type==='Q')helpers=`<line x1="${c.x1}" y1="${c.y1}" x2="${c.cx}" y2="${c.cy}"/><line x1="${c.x2}" y1="${c.y2}" x2="${c.cx}" y2="${c.cy}"/>`;
  return `<g class="ui-only curve-node-edit"><path id="selectedCurvePath" d="${curveToPath(c)}"/>${helpers}${pts.map(([k,x,y])=>`<circle data-curve-handle="${k}" cx="${x}" cy="${y}" r="${k==='start'||k==='end'?6:5}"/>`).join('')}<text x="${c.x1+8}" y="${c.y1-8}">${esc(e.kind)} ${c.type} curve #${Number(e.index||0)+1}</text></g>`;
}

function iconSvg(el,g){
  const rr=resolveElementRect(el,g),x=rr.absX,y=rr.absY;
  const common=`transform="translate(${x} ${y}) rotate(${el.r||0} ${el.w/2} ${el.h/2})" data-element-id="${el.id}" class="element-hit"`;
  return `<g ${common}>${handlingSvgV72(el)}</g>`;
}
function textBlock(el,text,g){
  const rr=resolveElementRect(el,g),lines=String(text).split('\n');
  return `<g transform="translate(${rr.absX} ${rr.absY}) rotate(${el.r||0} ${el.w/2} ${el.h/2})" data-element-id="${el.id}" class="element-hit"><rect width="${el.w}" height="${el.h}" fill="rgba(255,255,255,.01)" stroke="none"/>${fontTextSvgV74(el,lines.join('\n'),4,1,state.variables)||lines.map((line,i)=>`<text x="4" y="${Math.min(el.h-4,(i+1)*(el.fontSize||14)+2)}" class="svg-text" font-size="${el.fontSize||14}" ${el.bold?'font-weight="700"':''}>${esc(line)}</text>`).join('')}</g>`;
}
function barcodeQrSvg(el,g){
  const rr=resolveElementRect(el,g), barcodeValue=renderTemplate(el.barcodeValue,state.variables), qrValue=renderTemplate(el.qrValue,state.variables);
  const {pad,gap,qrSide,bw,bh,fontSize,labelBaseline,stroke}=barcodeGroupLayoutV70(el);
  let bars;try{bars=barcodeSvg(el.barcodeType||'CODE39',barcodeValue,bw,bh)}catch(err){return `<g transform="translate(${rr.absX} ${rr.absY})" data-element-id="${el.id}" class="element-hit"><rect width="${el.w}" height="${el.h}" fill="#fff" stroke="#c74c4c" stroke-width="2"/><text x="8" y="20" class="warning-label">BARCODE ERROR: ${esc(err.message)}</text></g>`}let qr;
  try{qr=qrSvgRects(qrValue,qrSide,qrSide)}catch(err){return `<g transform="translate(${rr.absX} ${rr.absY})" data-element-id="${el.id}" class="element-hit"><rect width="${el.w}" height="${el.h}" fill="#fff" stroke="#c74c4c" stroke-width="2"/><text x="8" y="20" class="warning-label">QR ERROR: ${esc(err.message)}</text></g>`}
  const qx=el.w-pad-qrSide,qy=pad;
  return `<g transform="translate(${rr.absX} ${rr.absY}) rotate(${el.r||0} ${el.w/2} ${el.h/2})" data-element-id="${el.id}" class="element-hit"><rect width="${el.w}" height="${el.h}" fill="#fff" stroke="#111" stroke-width="${stroke}"/>${bars.bearer?`<rect x="${pad}" y="${pad}" width="${bw}" height="${bh}" fill="none" stroke="#111" stroke-width="${2*el.w/250}"/>`:''}<g transform="translate(${pad} ${pad})" fill="#111">${bars.rects}</g><text x="${pad+bw/2}" y="${labelBaseline}" text-anchor="middle" class="svg-text" font-size="${fontSize}">${esc(bars.label)}</text><g transform="translate(${qx} ${qy})"><rect width="${qrSide}" height="${qrSide}" fill="#fff"/><g fill="#111">${qr.rects}</g></g><line x1="${qx-gap/2}" y1="${pad}" x2="${qx-gap/2}" y2="${el.h-pad}" stroke="#d1d5db" stroke-width="${el.w/250}"/></g>`;
}
function shapeSvg(el,g){const rr=resolveElementRect(el,g);return `<g transform="translate(${rr.absX} ${rr.absY}) rotate(${el.r||0} ${el.w/2} ${el.h/2})" data-element-id="${el.id}" class="element-hit">${el.patternIdV76?patternSvgV76(el):el.assetIdV74?artworkSvgV74(el):`<rect width="${el.w}" height="${el.h}" fill="${el.fill||'none'}" stroke="#111" stroke-width="2"/>`}</g>`}
function lineSvg(el,g){const rr=resolveElementRect(el,g);return `<g transform="translate(${rr.absX} ${rr.absY}) rotate(${el.r||0} ${el.w/2} ${el.h/2})" data-element-id="${el.id}" class="element-hit"><line x1="0" y1="0" x2="${el.w}" y2="${el.h}" stroke="#111" stroke-width="2"/><rect width="${Math.max(6,el.w)}" height="${Math.max(6,el.h)}" fill="transparent"/></g>`}
function selectionSvg(el,g){const rr=resolveElementRect(el,g);return `<rect class="selection-box ui-only" x="${rr.absX-5}" y="${rr.absY-5}" width="${el.w+10}" height="${el.h+10}"/>`}
import {printImageSvgV106} from './boxRasterV106.js';
function elementsSvg(g,{previewCross=true}={}){
  if(state.hiddenGroups.marks)return'';let out='',windowUi='';
  for(const el of state.elements){
    if(el.hidden||state.hiddenGroups?.[el.group])continue;
    if(el.type==='cross-panel-artwork'){if(previewCross)out+=crossPreviewMarkupV84(el,g);continue;}
    if(el.type==='notice'&&!isPackageNoticeVisible(state.variables))continue;
    if(!g.panelMap[el.panelId])continue;
    if(isCompoundPathV87(el)){try{out+=compoundPathSvgV87(el,g,{interactive:previewCross});}catch(error){if(previewCross){const rr=resolveElementRect(el,g);out+='<text class="ui-only" x="'+rr.absX+'" y="'+rr.absY+'" fill="#b42318" font-size="4">'+esc('复合路径预检失败：'+error.message)+'</text>';}}}
    else if(isArtworkPathV86(el)){try{out+=artworkPathSvgV86(el,g,{interactive:previewCross});}catch(error){if(previewCross){const rr=resolveElementRect(el,g);out+='<text class="ui-only" x="'+rr.absX+'" y="'+rr.absY+'" fill="#b42318" font-size="4">'+esc('路径预检失败：'+error.message)+'</text>';}}}
    else if(el.type==='text'||el.type==='notice')out+=textBlock(el,renderTemplate(el.template,state.variables),g);
    else if(el.type==='generated-code')out+=boxCodeSvgV106(el,g,state.variables,{interactive:previewCross});
    else if(el.type==='barcode-qr-group')out+=barcodeQrSvg(el,g);
    else if(el.type==='icon')out+=iconSvg(el,g);
    else if(el.type==='shape')out+=shapeSvg(el,g);
    else if(el.type==='line')out+=lineSvg(el,g);
    else if(el.type==='image'&&!previewCross){const rr=resolveElementRect(el,g);out+=printImageSvgV106(el,rr.absX,rr.absY);}
    if(el.id===state.selectedId&&!boxGroupUiV85.handles()){if(g.physicalWindowV89||receiver0427V102(g))windowUi+=selectionSvg(el,g);else out+=selectionSvg(el,g);}
  }
  return receiverEditorArtworkV102(g,windowEditorArtworkV90(g,`<g id="artwork-layer">${out}</g>`))+windowUi;
}

function preflightBody(){
  const results=runPreflight(state),counts={pass:0,warning:0,error:0};results.forEach(x=>counts[x.severity]++);
  return `<div class="canvas-shell"><div class="review-page"><div class="review-head"><div><div class="eyebrow">LIVE CHECK</div><h2>Preflight</h2><p class="muted">检查读取当前模板、Fold Graph、变量和画布对象，不使用固定演示结果。</p></div><div class="score"><span class="pass">${counts.pass} Passed</span><span class="warning">${counts.warning} Warning</span><span class="error">${counts.error} Error</span></div></div><div class="preflight">${results.map(item=>`<div class="check ${item.severity}"><div class="icon">${item.severity==='pass'?'✓':item.severity==='warning'?'!':'×'}</div><div><strong>${esc(item.title)}</strong><p>${esc(item.detail)}</p></div></div>`).join('')}</div></div></div>`;
}
function exportBody(){
  const o=state.exportOptions||{},outline=Boolean(o.outlineText),mode=o.fontMode||'technical',ttf=userTtfInfo(),spot=o.spotDielines!==false,overprint=o.overprintDielines!==false,pdfx=o.pdfxMode==='candidate',icc=outputIccInfo(),profile=o.printProfile||'generic';
  const hasNativePaths=state.elements.some(e=>visibleArtworkPathV86(e,state)||visibleCompoundPathV87(e,state));
  const profileOptions=Object.values(PRINT_PROFILES).map(p=>`<option value="${p.id}" ${profile===p.id?'selected':''}>${esc(p.label)}</option>`).join('');
  const spotFields=['CUT','CREASE','PERF','GLUE'].map(k=>`<div class="field"><label>${k} spot name</label><input data-spot-kind="${k}" value="${esc(spotNameFor(o,k))}"></div>`).join('');
  return `<div class="canvas-shell"><div class="review-page"><div class="review-head"><div><div class="eyebrow">PRODUCTION OUTPUT</div><h2>Export</h2><p class="muted">V0.8 增加自定义印前 Profile、用户 CMYK ICC OutputIntent 与 PDF/X-4 Candidate 输出门控。Candidate 不是第三方认证，仍需专业 preflight 验证。</p></div></div>
  <div class="outline-option"><label><input id="outlineTextExport" type="checkbox" ${outline?'checked':''}> <b>Text → Vector Outlines</b></label><div class="field"><label>Outline source</label><select id="fontMode"><option value="technical" ${mode==='technical'?'selected':''}>BoxStudio Technical Vector</option><option value="ttf" ${mode==='ttf'?'selected':''}>Uploaded TrueType (.ttf) Exact glyf Outline</option></select></div><label class="file-drop compact"><input id="ttfFile" type="file" accept=".ttf,font/ttf"><b>Load licensed/user-owned TTF</b><span>${ttf?`${esc(ttf.name)} · ${ttf.unitsPerEm} UPM · ${ttf.numGlyphs} glyphs`:'当前会话未加载 TTF。字体文件不会打包进项目，也不会随导出分享。'}</span></label>${ttf?'<button class="mini" id="clearTtf">Clear loaded font</button>':''}<p>TTF 模式读取用户字体 glyf/cmap/hmtx 并输出真实 path；当前不支持 CFF/CFF2 OTF。</p></div>
  <div class="outline-option"><div class="field"><label>Print profile</label><select id="printProfile">${profileOptions}</select></div><label><input id="spotDielines" type="checkbox" ${spot?'checked':''}> <b>Dieline Spot Separations</b></label><label><input id="overprintDielines" type="checkbox" ${overprint?'checked':''}> <b>Overprint dielines</b></label><div class="export-settings-grid">${spotFields}</div><p>Spot 名称会同时写入 PDF Separation 与 SVG data-spot-name。修改任一名称会自动切换为 Custom Profile。</p></div>
  <div class="outline-option"><div class="field"><label>PDF mode</label><select id="pdfxMode"><option value="off" ${!pdfx?'selected':''}>Production PDF</option><option value="candidate" ${pdfx?'selected':''}>PDF/X-4 Candidate</option></select></div><label class="file-drop compact"><input id="iccFile" type="file" accept=".icc,.icm,application/vnd.iccprofile"><b>Load user-supplied CMYK ICC / ICM</b><span>${icc?`${esc(icc.name)} · ${esc(icc.colorSpace||'Unknown')} · ${icc.size} bytes · ICC ${esc(icc.version)}`:'当前会话未加载 ICC。Candidate 模式需要 CMYK ICC OutputIntent。ICC 仅保存在当前页面会话。'}</span></label>${icc?'<button class="mini" id="clearIcc">Clear loaded ICC</button>':''}<div class="export-settings-grid"><div class="field"><label>OutputConditionIdentifier</label><input id="outputConditionIdentifier" value="${esc(o.outputConditionIdentifier||'Custom CMYK')}"></div><div class="field"><label>OutputCondition Info</label><input id="outputConditionInfo" value="${esc(o.outputConditionInfo||'User supplied CMYK ICC output profile')}"></div></div><p>Candidate 模式会写入 OutputIntent、DestOutputProfile、XMP、GTS_PDFXVersion、TrimBox/BleedBox，并要求文字转曲；不把未满足条件的文件伪装成 PDF/X。</p></div>
  <div class="export-grid"><div class="export-card"><div class="filetype">SVG</div><h4>Production SVG</h4><p class="muted">1:1 mm；${outline?(mode==='ttf'?'用户 TTF glyf 精确路径。':'技术矢量字形。'):'保留 SVG text。'}</p><button class="primary" id="exportSvg">Export SVG</button></div><div class="export-card"><div class="filetype">PNG</div><h4>Preview PNG</h4><p class="muted">高分辨率视觉预览，不作为 spot separation 生产文件。</p><button class="primary" id="exportPng">Export PNG</button></div><div class="export-card"><div class="filetype">PDF</div><h4>${pdfx?'PDF/X-4 Candidate':'Production PDF 1:1'}</h4><p class="muted">${pdfx?'CMYK ICC OutputIntent + XMP + outlined text gate。':`${hasNativePaths?'Native cubic artwork · RGB 路径色彩':'CMYK artwork'} + ${spot?'Separation spots':'Process Black dielines'} + Overprint ${overprint?'ON':'OFF'}。`}</p><button class="primary" id="exportPdf">Export PDF</button></div><div class="export-card"><div class="filetype">DXF</div><h4>Structure DXF</h4><p class="muted">R12 ASCII DXF，CUT / CREASE / PERF / GLUE 分层。</p><button class="primary" id="exportDxf">Export DXF</button></div></div><div class="notice strong-note"><b>PDF/X boundary:</b> V0.8 的 Candidate 是受约束的生产输出路线，不等于 Acrobat/Callas 等专业工具的合规认证。未加载 CMYK ICC、未转曲或存在 PDF 未实现旋转对象时会阻断 Candidate 导出。${hasNativePaths?' 当前原生路径采用 RGB 填描，可导出普通生产 PDF；印厂需完成相应 CMYK 色彩校验。':''}</div></div></div>`;
}
function threeBody(g){
  const graph=buildFoldGraph(g),stats=graphStats(graph);
  return `<div class="canvas-shell three-page"><div class="three-toolbar"><div><div class="eyebrow">PANEL / FOLD GRAPH</div><strong>${esc(templateLabel())}</strong> · ${stats.panels} panels · ${stats.hinges} hinges</div><label>Fold <input id="foldRange" type="range" min="0" max="100" value="${state.foldProgress}"> <b id="foldLabel">${state.foldProgress}%</b></label></div><div id="threeCanvas" class="three-webgl"></div><div class="three-help">拖动旋转 · 滚轮缩放 · Fold 0% = 平面刀版 / 100% = 组装状态</div></div>`;
}

function rightPanel(g){
  if(state.editorTab==='Preflight')return `<div class="panel-section"><h3>Preflight</h3><div class="notice">规则会检查必填字段、多包裹条件、QR 编码、Barcode+QR 比例、对象越界、Fold Graph 与结构补偿状态。</div></div>`;
  if(state.editorTab==='Export')return `<div class="panel-section"><h3>Export</h3><div class="notice">V0.8 支持自定义 Spot Profile、Overprint、用户 TTF 转曲与用户 CMYK ICC OutputIntent。</div></div><div class="panel-section"><h3>PDF/X-4 Candidate</h3><div class="notice">开启 Candidate 后会执行导出门控并写入 OutputIntent + XMP；仍需专业 preflight 软件做最终验证。</div></div>`;
  if(state.editorTab==='3D')return foldGraphPanel(g);
  if(state.editorTab==='Structure')return structurePanel(g);

  if(editableBoxViewV84()&&boxGroupUiV85.handles())return boxGroupUiV85.summary();
  const el=state.elements.find(e=>e.id===state.selectedId);
  return `<div class="panel-section"><div class="section-title"><h3>Data</h3><label class="micro"><input id="syncDims" type="checkbox" ${state.structure.template==='tapered-glue-tray'?'disabled':state.syncDimensions?'checked':''}> ${state.structure.template==='tapered-glue-tray'?'折线基准不联动运输尺寸':'尺寸跟随结构'}</label></div>${Object.entries(state.variables).map(([k,v])=>`<div class="field"><label>${k}</label><input data-var="${k}" value="${esc(v)}"></div>`).join('')}</div><div class="panel-section"><h3>Layers</h3><div class="layer"><input type="checkbox" data-layer-visible="dieline" ${!state.hiddenGroups.dieline?'checked':''}><span class="name">Dieline</span><span class="badge">locked</span></div><div class="layer"><input type="checkbox" data-layer-visible="marks" ${!state.hiddenGroups.marks?'checked':''}><span class="name">Marks</span><span class="badge">editable</span></div></div>${state.editorTab==='Marks'?batchPanel():''}${el?propertiesPanel(el,g):''}<div class="panel-section"><h3>Project</h3><div class="row"><button class="mini" id="resetDemo">Reset Demo</button><button class="mini" id="openReference">PDF Vector Ref</button></div></div>`;
}
function structurePanel(g){
  const s=state.structure,m=g.manufacturing,isMailer=s.template==='mailer-150010',isImported=s.template==='imported';
  const importBox=`<div class="panel-section" data-v94-structure-group="import"><h3>导入矢量刀版</h3><label class="file-drop"><input id="dielineFile" type="file" accept=".svg,.dxf,.pdf,.ai,image/svg+xml,application/dxf,application/pdf"><b>Import SVG / DXF / PDF / AI</b><span>PDF-compatible AI · Spot/颜色线型识别 · SVG Transform · Bezier / Arc</span></label><div class="batch-samples"><a href="./assets/sample-dieline.svg" download>Sample SVG</a><a href="./assets/sample-transform-curves.svg" download>Transform + Curves</a><a href="./assets/sample-dieline.dxf" download>Sample DXF</a><a href="./assets/sample-dieline.pdf" download>Sample PDF</a><a href="./assets/sample-dieline.ai" download>PDF-compatible AI</a></div><div class="notice">AI 仅支持开启 <b>Create PDF Compatible File</b> 的 Illustrator 文件；Legacy PostScript AI 不会被伪解析。</div></div>`;
  const guideFields=`<div class="panel-section" data-v94-structure-group="engineering"><h3>印刷参考线</h3><div class="field"><label>出血 · mm</label><input type="number" min="0" step="0.1" data-structure="bleed" value="${s.bleed}"></div><div class="field"><label>安全区 · mm</label><input type="number" min="0" step="0.1" data-structure="safe" value="${s.safe}"></div><div class="notice">Bleed / Safe 是实际几何参考，不再只是视觉装饰；Preflight 会检查唛头是否进入 Safe Area。</div></div>`;
  if(isImported){
    const sets=dielineSets(),edit=state.dielineEdit||defaultState.dielineEdit,arr=sets[edit.kind]||[],idx=Math.max(0,Math.min(arr.length-1,Number(edit.index)||0)),ln=arr[idx],src=s.importedGeometry||{};
    const csets=curveSets(),cedit=state.curveEdit||defaultState.curveEdit,carr=csets[cedit.kind]||[],cidx=Math.max(0,Math.min(carr.length-1,Number(cedit.index)||0)),cv=carr[cidx];
    const warnings=(src.warnings||[]).map(w=>`<div class="notice import-warning">${esc(w)}</div>`).join('');
    const fields=ln?['x1','y1','x2','y2'].map(k=>`<div class="field"><label>${k.toUpperCase()} mm</label><input type="number" step="0.1" data-dline-prop="${k}" value="${Number(ln[k]).toFixed(2)}"></div>`).join(''):'<div class="notice">该图层暂无线段，可点击 Add line。</div>';
    let cfields='<div class="notice">该图层没有原生曲线。</div>';
    if(cv){const keys=['x1','y1','x2','y2'];if(cv.type==='C')keys.push('c1x','c1y','c2x','c2y');if(cv.type==='Q')keys.push('cx','cy');if(cv.type==='A')keys.push('rx','ry','rotation');cfields=`<div class="notice"><b>${cv.type}</b> curve · 保持原生控制点</div>`+keys.map(k=>`<div class="field"><label>${k.toUpperCase()}</label><input type="number" step="0.1" data-curve-prop="${k}" value="${Number(cv[k]||0).toFixed(2)}"></div>`).join('')+(cv.type==='A'?`<div class="field"><label>Large Arc</label><select data-curve-prop="largeArc"><option value="0" ${!cv.largeArc?'selected':''}>0</option><option value="1" ${cv.largeArc?'selected':''}>1</option></select></div><div class="field"><label>Sweep</label><select data-curve-prop="sweep"><option value="0" ${!cv.sweep?'selected':''}>0</option><option value="1" ${cv.sweep?'selected':''}>1</option></select></div>`:'');}
    const folds=src.foldCandidates||[],confirmed=folds.filter(f=>f.confirmed).length,root=src.foldRoot||g.bodyPanels[0]?.id||'artboard';
    const foldUi=folds.length?`<div class="field"><label>Root panel</label><select id="foldRoot">${g.bodyPanels.map(p=>`<option value="${p.id}" ${p.id===root?'selected':''}>${esc(p.label)} · ${p.id}</option>`).join('')}</select></div><div class="fold-candidates">${folds.map(f=>`<div class="fold-candidate"><label><input type="checkbox" data-fold-confirm="${esc(f.id)}" ${f.confirmed?'checked':''}> <b>${esc(f.a)}</b> ↔ <b>${esc(f.b)}</b></label><select data-fold-angle="${esc(f.id)}"><option value="90" ${Number(f.angle)!==-90?'selected':''}>Mountain +90°</option><option value="-90" ${Number(f.angle)===-90?'selected':''}>Valley −90°</option></select><span>${esc(f.hinge?.orientation||'')}</span></div>`).join('')}</div>`:'<div class="notice">当前刀版未从 CREASE + Panel 边界推断出可确认折叠关系。可继续编辑刀线或手工创建 Panel。</div>';
    const selectedPanels=(state.panelEdit?.selected||[]).filter(id=>g.panelMap[id]),primary=g.panelMap[selectedPanels[0]],primaryPoly=Boolean(primary?.points?.length>=3);
    const panelFields=primary?(primaryPoly?`<div class="notice"><b>Polygon Panel</b> · bounding box ${primary.w.toFixed(1)} × ${primary.h.toFixed(1)} mm</div><div class="field stack"><label>Points · x,y x,y …</label><textarea id="polygonPoints">${esc(primary.points.map(q=>`${Number(q[0]).toFixed(2)},${Number(q[1]).toFixed(2)}`).join(' '))}</textarea></div><button class="mini full" id="applyPolygonPoints">Apply polygon points</button>`:['x','y','w','h'].map(k=>`<div class="field"><label>${k.toUpperCase()} mm</label><input type="number" step="0.1" data-panel-prop="${k}" value="${Number(primary[k]).toFixed(2)}"></div>`).join('')):'<div class="notice">选择一个 Panel 编辑；选择两个矩形相邻 Panel 可合并。Polygon 使用顶点坐标编辑。</div>';
    const hasPoly=selectedPanels.some(id=>g.panelMap[id]?.points?.length>=3);
    const panelUi=`<div class="panel-section"><div class="section-title"><h3>Manual Panel Editor</h3><span class="badge">${selectedPanels.length} selected</span></div><div class="panel-list">${g.bodyPanels.map(p=>`<label class="panel-row"><input type="checkbox" data-panel-select="${esc(p.id)}" ${(state.panelEdit?.selected||[]).includes(p.id)?'checked':''}><span>${esc(p.label)}</span><b>${p.points?.length?`POLY ${p.points.length}`:`${p.w.toFixed(1)}×${p.h.toFixed(1)}`}</b></label>`).join('')}</div>${panelFields}<div class="row"><button class="mini" id="addPanel">Add Rect</button><button class="mini" id="addPolygonPanel">Add Polygon</button><button class="mini danger" id="deletePanel" ${selectedPanels.length!==1?'disabled':''}>Delete</button></div><div class="field"><label>Split Rect</label><select id="splitOrientation"><option value="vertical" ${(state.panelEdit?.splitOrientation||'vertical')==='vertical'?'selected':''}>Vertical</option><option value="horizontal" ${state.panelEdit?.splitOrientation==='horizontal'?'selected':''}>Horizontal</option></select></div><div class="field"><label>Ratio</label><input id="splitRatio" type="number" min="0.1" max="0.9" step="0.05" value="${state.panelEdit?.splitRatio??0.5}"></div><div class="row"><button class="mini" id="splitPanel" ${selectedPanels.length!==1||hasPoly?'disabled':''}>Split selected</button><button class="mini" id="mergePanels" ${selectedPanels.length!==2||hasPoly?'disabled':''}>Merge 2 rects</button></div><div class="notice">V0.8 支持自由 Polygon Panel。自动 Fold Candidate 暂只使用矩形 Panel；异形面不会被错误当成矩形参与折叠推断。</div></div>`;
    const health=analyzeImportedGeometry(src,Number(state.repairTolerance)||.5);
    const repairUi=`<div class="panel-section"><div class="section-title"><h3>Topology Repair</h3><span class="badge">${health.lineCount} lines</span></div><div class="field"><label>Tolerance mm</label><input id="repairTolerance" type="number" min="0.05" max="5" step="0.05" value="${state.repairTolerance||0.5}"></div><div class="spec-list"><span>degenerate ${health.degenerate}</span><span>duplicates ${health.duplicates}</span><span>near endpoints ${health.nearEndpointPairs}</span><span>CUT crossings ${health.cutIntersections}</span><span>polygon self-x ${health.polygonSelfIntersections}</span></div><button class="mini full" id="repairDieline">Snap endpoints + remove duplicate/zero lines</button><div class="notice">Repair 只处理直线端点拓扑，不会自动删除交叉线，也不会擅自改变 Bezier/Arc 或纸箱工艺尺寸。</div></div>`;
    return `<div class="panel-section"><h3>Template</h3><div class="field"><label>结构</label><select id="templateSelect"><option value="side-seal-rsc">Side-Seal / RSC</option><option value="mailer-150010">Mailer 150010</option><option value="imported" selected>Imported Dieline</option></select></div><div class="notice">${esc(src.source||'Vector')} · ${Math.round(g.width)} × ${Math.round(g.height)} mm · ${g.bodyPanels.length} auto panels</div></div>${importBox}${repairUi}${panelUi}<div class="panel-section"><div class="section-title"><h3>Dieline Line Editor</h3><span class="badge">drag endpoints</span></div><div class="field"><label>Line type</label><select id="dielineKind">${['CUT','CREASE','PERF','GLUE'].map(k=>`<option ${edit.kind===k?'selected':''}>${k}</option>`).join('')}</select></div><div class="field"><label>Line</label><select id="dielineIndex">${arr.map((_,i)=>`<option value="${i}" ${i===idx?'selected':''}>#${i+1}</option>`).join('')}</select></div>${fields}<div class="row"><button class="mini" id="addDielineLine">Add line</button><button class="mini danger" id="deleteDielineLine" ${ln?'':'disabled'}>Delete</button></div></div><div class="panel-section"><div class="section-title"><h3>Bezier / Arc Editor</h3><span class="badge">native curves</span></div><div class="field"><label>Curve type layer</label><select id="curveKind">${['CUT','CREASE','PERF','GLUE'].map(k=>`<option ${cedit.kind===k?'selected':''}>${k}</option>`).join('')}</select></div><div class="field"><label>Curve</label><select id="curveIndex">${carr.map((c,i)=>`<option value="${i}" ${i===cidx?'selected':''}>#${i+1} · ${c.type}</option>`).join('')}</select></div>${cfields}<div class="notice">C/Q 控制柄和起终点可在画布上直接拖动。Arc 保留 rx / ry / rotation / flags；任意 skew transform 下的椭圆弧仍需生产前核对。</div></div><div class="panel-section"><div class="section-title"><h3>CREASE → Fold Graph</h3><span class="badge">${confirmed}/${folds.length} confirmed</span></div>${foldUi}<div class="notice">系统只推断相邻 Panel + CREASE 候选，不自动决定折叠方向。勾选确认后才进入 3D Fold Graph，避免错误折叠关系被当成事实。</div></div>${guideFields}<div class="panel-section"><h3>Imported Semantics</h3><div class="spec-list"><span>CUT ${sets.CUT?.length||0} + ${csets.CUT?.length||0} curves</span><span>CREASE ${sets.CREASE?.length||0} + ${csets.CREASE?.length||0} curves</span><span>PERF ${sets.PERF?.length||0} + ${csets.PERF?.length||0} curves</span><span>GLUE ${sets.GLUE?.length||0} + ${csets.GLUE?.length||0} curves</span><span>Panels ${g.bodyPanels.length}</span></div>${warnings}</div>`;
  }
  if(g.taperedTrayV93){const r=g.taperedTrayV93;return `<div class="panel-section" data-v94-structure-group="template"><h3>当前盒型</h3><div class="field"><label>结构</label><select id="templateSelect">${STANDARD_TEMPLATE_CATALOG.filter(t=>t.engine).map(t=>`<option value="${esc(t.id)}" ${s.template===t.id?'selected':''}>${esc(t.nameZh||t.name)} · ${esc(t.code)}</option>`).join('')}<option value="imported">Imported Dieline</option></select></div><button class="mini full" id="loadTemplateDefaults">恢复结构默认基准</button></div><div class="panel-section" data-v93-basis-summary><h3>斜壁托盘工程基准</h3><div class="notice">底折线 ${r.baseMm.L} × ${r.baseMm.W} mm；垂直高 ${r.verticalHeightMm} mm；口沿 ${r.openingMm.L} × ${r.openingMm.W} mm。未经纸厚压线补偿，不是成品内外尺寸。请使用左侧“尺寸与结构”或画板参数修改；纸张材质在纸材面板调整。</div></div>${guideFields}<div class="panel-section"><h3>结构语义</h3><div class="spec-list"><span>28 CUT</span><span>8 CREASE</span><span>斜铰链</span><span>实际胶翼</span></div></div>${importBox}`;}

  return `<div class="panel-section" data-v94-structure-group="template"><h3>当前盒型</h3><div class="field"><label>结构</label><select id="templateSelect">${STANDARD_TEMPLATE_CATALOG.filter(t=>t.engine).map(t=>`<option value="${esc(t.id)}" ${s.template===t.id?'selected':''}>${esc(g.facetedSleeveV110&&s.template===t.id?'八面倒角开口纸套':(t.nameZh||t.name))} · ${esc(t.code)}</option>`).join('')}<option value="imported">Imported Dieline</option></select></div><button class="mini full" id="loadTemplateDefaults">恢复盒型默认参数</button></div><div class="panel-section" data-v94-structure-group="engineering"><h3>工程参数</h3>${!isMailer?`<div class="field"><label>糊口 mm</label><input type="number" step="0.1" data-structure="glue" value="${s.glue}"></div>`:`<div class="field"><label>锁翼 · mm</label><input type="number" step="0.1" data-structure="wing" value="${s.wing}"></div>`}<div class="field"><label>楞型</label><select data-structure="flute">${['CUSTOM','F','E','B','C','EB','BC','AA'].map(v=>`<option ${s.flute===v?'selected':''}>${v}</option>`).join('')}</select></div><div class="field"><label>层数</label><input type="number" min="1" max="7" data-structure="layers" value="${s.layers}"></div><div class="field"><label>耐破 psi</label><input type="number" data-structure="burstPsi" value="${s.burstPsi}"></div><div class="field checkfield"><label>基础补偿</label><input type="checkbox" data-structure-check="compensation" ${s.compensation?'checked':''}></div><div class="notice">尺寸输入和口径核对请使用左侧结构参数。工程补偿不等同最终压线表。</div></div>${guideFields}<div class="panel-section"><h3>结构语义</h3><div class="spec-list"><span>CUT</span><span>CREASE</span><span>Panel IDs</span><span>Hinge Pivot</span><span>${esc(s.flute)} flute</span></div></div>${importBox}`;
}
function foldGraphPanel(g){
  const graph=buildFoldGraph(g),stats=graphStats(graph),imported=g.template==='imported',unreached=graph.unreached||[];
  const edgeList=graph.edges.length?`<div class="hinge-list">${graph.edges.map(e=>`<div><span>${esc(e.from)}</span><i>→</i><span>${esc(e.to)}</span><b>${e.angle}° ${e.hinge?.orientation||''}</b></div>`).join('')}</div>`:`<div class="notice">暂无已确认 Hinge。导入刀版请先在 Structure → CREASE → Fold Graph 中确认候选关系。</div>`;
  return `<div class="panel-section" data-v77-fold-details><h3>Fold Graph</h3><div class="graph-stats"><span><b>${stats.panels}</b> Panels</span><span><b>${stats.hinges}</b> Hinges</span></div><div class="notice">Root: <b>${esc(stats.root)}</b>. V0.8 使用共享折线 Hinge-Pivot；导入结构只采用人工确认关系。</div>${imported&&unreached.length?`<div class="notice import-warning">未连接到 Root 的 Panel：${unreached.map(esc).join(', ')}</div>`:''}</div><div class="panel-section" data-v77-fold-details><h3>Hinges</h3>${edgeList}</div><div class="panel-section" data-v77-fold-details><h3>Renderer</h3><div class="notice" id="threeStatus">优先 Three.js；CDN 不可用时自动使用离线 Canvas Hinge-Pivot 3D。</div></div>`;
}
function batchPanel(){
  const b=state.batch||defaultState.batch,rows=b.rows||[],idx=Math.max(0,Math.min(rows.length-1,b.selectedIndex||0)),mapping=(b.mapping&&Object.keys(b.mapping).length)?b.mapping:autoMapHeaders(b.columns||[]);
  const preview=rows.slice(Math.max(0,idx-2),Math.min(rows.length,idx+3)).map((r,i)=>{const actual=Math.max(0,idx-2)+i,headers=b.columns||Object.keys(r).filter(k=>!k.startsWith('__')),mapped=rowToVariables(r,headers,mapping,state.variables);return `<button class="batch-row ${actual===idx?'active':''}" data-batch-row="${actual}"><b>${esc(mapped.sku||`Row ${actual+1}`)}</b><span>Pkg ${esc(mapped.packageIndex||'-')}/${esc(mapped.packageCount||'-')} · ${esc(mapped.crn||'no CRN')}</span></button>`}).join('');
  const sheets=(b.sheets||[]),sheetSelect=sheets.length>1?`<div class="field"><label>Sheet</label><select id="batchSheet">${sheets.map((sh,i)=>`<option value="${i}" ${i===(b.sheetIndex||0)?'selected':''}>${esc(sh.name)} · ${sh.rows.length} rows</option>`).join('')}</select></div>`:'';
  const mapUi=(b.columns||[]).length?`<details class="mapping"><summary>Field mapping · ${b.columns.length} columns</summary>${b.columns.map(h=>`<div class="field"><label title="${esc(h)}">${esc(h)}</label><select data-map-header="${esc(h)}">${VARIABLE_FIELDS.map(([v,l])=>`<option value="${v}" ${(mapping[h]||'')===v?'selected':''}>${l}</option>`).join('')}</select></div>`).join('')}<button class="mini full" id="applyMapping">Apply mapping to current row</button></details>`:'';
  return `<div class="panel-section"><div class="section-title"><h3>Batch Marks</h3><span class="badge">${rows.length} rows</span></div><label class="file-drop"><input id="batchFile" type="file" accept=".xlsx,.csv,.tsv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"><b>Import Excel / CSV</b><span>Excel 多 Sheet + 自定义字段映射</span></label><div class="batch-samples"><a href="./assets/sample-batch.xlsx" download>Sample XLSX</a><a href="./assets/sample-batch.csv" download>Sample CSV</a></div>${rows.length?`<div class="batch-file">${esc(b.fileName||'Imported data')}</div>${sheetSelect}${mapUi}<div class="batch-list">${preview}</div><div class="row"><button class="mini" id="prevBatch">← Prev</button><button class="mini" id="nextBatch">Next →</button></div><div class="row batch-export"><button class="mini" id="batchSvg">SVG ZIP</button><button class="mini" id="batchPdf">PDF ZIP</button><button class="mini" id="batchCombinedPdf">Combined PDF</button></div>`:`<div class="notice">第一行作为字段名。导入后可手工映射每一列，不再依赖自动识别。</div>`}</div>`;
}
function propertiesPanel(el,g){
  if(isArtworkPathV86(el))return artworkPathUiV86.properties(el,g);if(isCompoundPathV87(el))return compoundUiV87.properties(el,g);
  if(el.type==='cross-panel-artwork'){
    return '<section class="panel-section" data-v84-cross-properties><h3>整版连续矢量</h3><p class="tiny muted">'+esc(el.label||el.id)+' · 原版全局坐标 mm</p>'+['x','y','w','h','r'].map((k,i)=>'<div class="field"><label>'+['全局 X','全局 Y','宽度','高度','旋转 °'][i]+'</label><input type="number" step=".1" data-box-cross-prop="'+k+'" value="'+Number(el[k]||0)+'" '+(el.locked?'disabled':'')+'></div>').join('')+'<div class="row"><button data-box-cross-lock class="mini">'+(el.locked?'解锁':'锁定')+'</button><button data-box-cross-delete class="mini danger" '+(el.locked?'disabled':'')+'>删除对象</button></div><p class="muted tiny">连续图文按实际展开面裁切。拖动紫色边框或标签，不遮挡普通面内对象；可使用全局位置数值编辑。</p></section>';
  }
  const p=g.panelMap[el.panelId]||g.panelMap.front||g.bodyPanels[0];if(!p)return'';
  const fields=['x','y','w','h','r'].map(k=>`<div class="field"><label>${k==='r'?'旋转':({x:'X 位置',y:'Y 位置',w:'W 宽',h:'H 高'})[k]||k.toUpperCase()} ${k==='r'?'°':'mm'}</label><input type="number" step="0.1" data-prop="${k}" value="${el[k]}" ${el.type==='barcode-qr-group'&&['w','h','r'].includes(k)?'readonly':''}></div>`).join(''),panels=g.bodyPanels.filter(x=>x.kind==='panel').map(x=>`<option value="${x.id}" ${x.id===el.panelId?'selected':''}>${x.label}</option>`).join('');let special='';
  if(el.template!==undefined)special+=`<div class="field stack"><label>文字内容 / 变量</label><textarea data-prop="template">${esc(el.template)}</textarea></div>`;if(el.fontSize!==undefined)special+=`<div class="field"><label>字号 mm</label><input type="number" step="0.5" data-prop="fontSize" value="${el.fontSize}"></div>`;
  if(el.type==='barcode-qr-group')special+=`<div class="field"><label>条码类型</label><select id="barcodeType">${BARCODE_TYPES.map(t=>`<option value="${t.value}" ${(el.barcodeType||'CODE39')===t.value?'selected':''}>${t.label}</option>`).join('')}</select></div><div class="field"><label>整体规格</label><select id="barcodePreset"><option value="250x80" ${el.preset==='250x80'?'selected':''}>250 × 80 mm</option><option value="200x64" ${el.preset==='200x64'?'selected':''}>200 × 64 mm</option></select></div><div class="field stack"><label>条码内容</label><input data-prop="barcodeValue" value="${esc(el.barcodeValue)}"></div><div class="field stack"><label>二维码内容</label><input data-prop="qrValue" value="${esc(el.qrValue)}"></div><div class="notice">优先 250 × 80 mm，空间不足可用 200 × 64 mm；禁止拆分，统一等比例缩放。支持 Code 39 / EAN-13 / UPC-A / ITF-14 / GS1-128。GS1-128 可输入 (01)…(10)… 格式；可变长度 AI 会自动插入 FNC1。</div>`;
  if(el.icon==='personal-v96')special+='<button type="button" data-v97-project-box-paint '+(el.locked?'disabled':'')+'>原生图元颜色 / 节点 / 层序编辑</button>';
  if(el.type==='icon'){const params=handlingParamsV72(el),labels={stackLimit:'堆码层数上限 · 含底箱',stackHeight:'最大堆码高度 · m',stackWeight:'堆码重量上限 · kg',temperatureMin:'最低温度 · °C',temperatureMax:'最高温度 · °C'};special+=Object.entries(params).map(([key,value])=>`<div class="field"><label>${labels[key]}</label><input type="number" step="${key==='stackHeight'?'.1':'1'}" data-prop="${key}" value="${value}"></div>`).join('');}
  return `<div class="panel-section"><h3>对象属性 · ${esc(el.id)}</h3><div class="field"><label>印刷面</label><select data-prop="panelId">${panels}</select></div>${fields}${special}<div class="muted tiny">面板尺寸：${p.w.toFixed(1)} × ${p.h.toFixed(1)} mm</div></div>`;
}
function bindEditor(){
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{artworkPathUiV86.cancel({silent:true});compoundUiV87.cancel({silent:true});state.editorTab=b.dataset.tab;activeTool='select';persist();render()});
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{boxViewportV88.reset();handleTool(b.dataset.tool);});
  const u=document.querySelector('#undo');if(u)u.onclick=undo;const r=document.querySelector('#redo');if(r)r.onclick=redo;
  const grid=document.querySelector('#gridToggle');if(grid)grid.onchange=e=>setState(s=>s.grid=e.target.checked,{history:false});
  const guides=document.querySelector('#guideToggle');if(guides)guides.onchange=e=>setState(s=>s.guides=e.target.checked,{history:false});
  const zoom=document.querySelector('#zoomRange');if(zoom)zoom.oninput=e=>boxViewportV88.markManual(setBoxZoomV88(Number(e.target.value)));

  document.querySelectorAll('[data-var]').forEach(inp=>inp.onchange=e=>setState(s=>{s.variables[e.target.dataset.var]=e.target.value;s.variables=normalizeVariables(s.variables)}));
  const sync=document.querySelector('#syncDims');if(sync)sync.onchange=e=>setState(s=>{s.syncDimensions=e.target.checked;if(s.syncDimensions)syncShippingDimensions()});
  document.querySelectorAll('[data-layer-visible]').forEach(inp=>inp.onchange=e=>setState(s=>s.hiddenGroups[e.target.dataset.layerVisible]=!e.target.checked,{history:false}));
  document.querySelectorAll('[data-structure]').forEach(inp=>inp.onchange=e=>setState(s=>{const k=e.target.dataset.structure;s.structure[k]=e.target.tagName==='SELECT'?e.target.value:Number(e.target.value);syncShippingDimensions()}));
  document.querySelectorAll('[data-structure-check]').forEach(inp=>inp.onchange=e=>setState(s=>{s.structure[e.target.dataset.structureCheck]=e.target.checked;syncShippingDimensions()}));
  document.querySelector('[data-v97-project-box-paint]')?.addEventListener('click',e=>boxSafeV84(()=>openProjectPersonalPaintV97({getState:()=>window.BoxStudioEditor.getState(),getSelection:()=>{if(!editableBoxViewV84()||boxGroupUiV85.handles())return [];return state.selectedId?[state.selectedId]:[];},commit:next=>window.BoxStudioEditor.commitState(next),anchor:e.currentTarget})));
  document.querySelectorAll('[data-box-cross-prop]').forEach(input=>input.onchange=e=>boxSafeV84(()=>{
   const next=cloneState(state),el=next.elements.find(x=>x.id===next.selectedId),k=e.target.dataset.boxCrossProp,v=Number(e.target.value),g=geo();
   if(!el||el.type!=='cross-panel-artwork'||el.locked||!Number.isFinite(v)||(['w','h'].includes(k)&&v<1)||Math.abs(v)>Math.max(g.width,g.height)*4&&k!=='r')throw new Error('跨面参数超出可编辑范围或对象已锁定。');
   el[k]=k==='r'?((v%360)+360)%360:v;window.BoxStudioEditor.commitState(next);
  }));
  document.querySelector('[data-box-cross-lock]')?.addEventListener('click',()=>boxSafeV84(()=>{const n=cloneState(state),e=n.elements.find(e=>e.id===n.selectedId);if(e){e.locked=!e.locked;window.BoxStudioEditor.commitState(n);}}));
  document.querySelector('[data-box-cross-delete]')?.addEventListener('click',()=>boxSafeV84(()=>{const n=cloneState(state),e=n.elements.find(e=>e.id===n.selectedId);if(!e||e.locked)throw new Error('请先解锁对象。');n.elements=n.elements.filter(x=>x.id!==e.id);n.selectedId=null;n.crossPanelEdit={...n.crossPanelEdit,selection:[]};window.BoxStudioEditor.commitState(n);}));
  document.querySelectorAll('[data-prop]').forEach(inp=>inp.onchange=e=>{const selected=state.elements.find(x=>x.id===state.selectedId),key=e.target.dataset.prop;if(selected?.locked){e.target.value=selected[key];boxStatusV84('对象已锁定，请先解锁。');return;}if(selected?.type==='icon'&&['stackLimit','stackHeight','stackWeight','temperatureMin','temperatureMax'].includes(key)){try{handlingParamsV72({...selected,[key]:Number(e.target.value)});e.target.setCustomValidity('');}catch(error){e.target.setCustomValidity(error.message);e.target.reportValidity();return;}}setState(s=>{const g=geo(),el=s.elements.find(x=>x.id===s.selectedId);if(!el)return;const k=e.target.dataset.prop;if(k==='template'&&e.target.value!==el.template&&el.textRunsV77)el.textRunsV77=[];if(k==='template'||k==='panelId'||k==='barcodeValue'||k==='qrValue'||k==='barcodeType')el[k]=e.target.value;else if(el.type==='barcode-qr-group'&&['w','h','r'].includes(k))return;else el[k]=Number(e.target.value);Object.assign(el,clampElementToPanel(el,g))});});
  const preset=document.querySelector('#barcodePreset');if(preset)preset.onchange=e=>setState(s=>{const el=s.elements.find(x=>x.id===s.selectedId);if(!el)return;el.preset=e.target.value;if(el.preset==='250x80'){el.w=250;el.h=80}else{el.w=200;el.h=64}Object.assign(el,clampElementToPanel(el,geo()))});
  const barcodeType=document.querySelector('#barcodeType');if(barcodeType)barcodeType.onchange=e=>setState(s=>{const el=s.elements.find(x=>x.id===s.selectedId);if(el)el.barcodeType=e.target.value});

  const templateSelect=document.querySelector('#templateSelect');if(templateSelect)templateSelect.onchange=e=>setState(()=>{if(e.target.value==='imported'){state.structure=defaultsForTemplate('imported');state.elements=[];state.selectedId=null;state.projectName='Imported Dieline / New';state.dielineEdit={kind:'CUT',index:0};state.curveEdit={kind:'CUT',index:0}}else applyTemplate(e.target.value)});
  const loadDefaults=document.querySelector('#loadTemplateDefaults');if(loadDefaults)loadDefaults.onclick=()=>setState(()=>{const t=state.structure.template;if(t==='imported')return;if(t==='tapered-glue-tray'){applyTemplate(t);return;}const vars=state.variables;state.structure=defaultsForTemplate(t);state.elements=stateForTemplate(t,vars).elements;state.variables={...vars,dimensionUnit:t==='mailer-150010'?'MM':'INCH'};state.selectedId='sku';syncShippingDimensions()});

  const reset=document.querySelector('#resetDemo');if(reset)reset.onclick=resetDemo;
  const ref=document.querySelector('#openReference');if(ref)ref.onclick=()=>window.open('./assets/sample-dieline.svg','_blank');
  const exs=document.querySelector('#exportSvg');if(exs)exs.onclick=()=>{try{assertAuditedStructureExportV101(state);assertCorrugatedArtworkV101(state);assertBoxCodeRouteV106(state,'directSvg');exportSvg(buildHiddenSvg(),state.exportOptions||{});}catch(err){alert(err.message);}};
  const exp=document.querySelector('#exportPng');if(exp)exp.onclick=async()=>await exportPng(buildHiddenSvg(),state.exportOptions||{});
  const expdf=document.querySelector('#exportPdf');if(expdf)expdf.onclick=()=>{try{exportPdf(state)}catch(err){alert('PDF export blocked: '+(err?.message||err))}};
  const exdxf=document.querySelector('#exportDxf');if(exdxf)exdxf.onclick=()=>{try{exportDxf(state);}catch(err){alert(err.message);}};
  const outlineTextExport=document.querySelector('#outlineTextExport');if(outlineTextExport)outlineTextExport.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),outlineText:e.target.checked}},{history:false});
  const fontMode=document.querySelector('#fontMode');if(fontMode)fontMode.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),fontMode:e.target.value}},{history:false});
  const ttfFile=document.querySelector('#ttfFile');if(ttfFile)ttfFile.onchange=async e=>{try{const file=e.target.files?.[0];if(!file)return;loadUserTtf(await file.arrayBuffer(),file.name);state.exportOptions={...(state.exportOptions||{}),outlineText:true,fontMode:'ttf'};persist();render()}catch(err){alert('TTF load failed: '+(err?.message||err))}};
  const clearTtfBtn=document.querySelector('#clearTtf');if(clearTtfBtn)clearTtfBtn.onclick=()=>{clearUserTtf();state.exportOptions={...(state.exportOptions||{}),fontMode:'technical'};persist();render()};
  const spotDielines=document.querySelector('#spotDielines');if(spotDielines)spotDielines.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),spotDielines:e.target.checked}},{history:false});
  const overprintDielines=document.querySelector('#overprintDielines');if(overprintDielines)overprintDielines.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),overprintDielines:e.target.checked}},{history:false});
  const printProfile=document.querySelector('#printProfile');if(printProfile)printProfile.onchange=e=>setState(s=>{s.exportOptions=applyPrintProfile(s.exportOptions||{},e.target.value)},{history:false});
  document.querySelectorAll('[data-spot-kind]').forEach(inp=>inp.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),printProfile:'custom',spotNames:{...(s.exportOptions?.spotNames||{}),[e.target.dataset.spotKind]:e.target.value}}},{history:false}));
  const pdfxMode=document.querySelector('#pdfxMode');if(pdfxMode)pdfxMode.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),pdfxMode:e.target.value,outlineText:e.target.value==='candidate'?true:s.exportOptions?.outlineText}},{history:false});
  const iccFile=document.querySelector('#iccFile');if(iccFile)iccFile.onchange=async e=>{try{const file=e.target.files?.[0];if(!file)return;const info=loadOutputIcc(await file.arrayBuffer(),file.name);state.exportOptions={...(state.exportOptions||{}),pdfxMode:'candidate',outlineText:true,outputConditionIdentifier:state.exportOptions?.outputConditionIdentifier||file.name};persist();render();if(!info.isCmyk)alert(`ICC loaded, but color space is ${info.colorSpace||'Unknown'}. PDF/X Candidate will remain blocked until a CMYK profile is loaded.`)}catch(err){alert('ICC load failed: '+(err?.message||err))}};
  const clearIccBtn=document.querySelector('#clearIcc');if(clearIccBtn)clearIccBtn.onclick=()=>{clearOutputIcc();state.exportOptions={...(state.exportOptions||{}),pdfxMode:'off'};persist();render()};
  const outputConditionIdentifier=document.querySelector('#outputConditionIdentifier');if(outputConditionIdentifier)outputConditionIdentifier.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),outputConditionIdentifier:e.target.value}},{history:false});
  const outputConditionInfo=document.querySelector('#outputConditionInfo');if(outputConditionInfo)outputConditionInfo.onchange=e=>setState(s=>{s.exportOptions={...(s.exportOptions||{}),outputConditionInfo:e.target.value}},{history:false});

  const dielineFile=document.querySelector('#dielineFile');if(dielineFile)dielineFile.onchange=async e=>{try{const file=e.target.files?.[0],parsed=await parseDielineFile(file);state.structure={...defaultsForTemplate('imported'),length:Math.max(80,parsed.width),width:Math.max(60,parsed.height),height:60,importedGeometry:parsed};state.elements=[];state.selectedId=null;state.projectName=`Imported · ${file.name}`;state.editorTab='Structure';state.dielineEdit={kind:'CUT',index:0};state.curveEdit={kind:'CUT',index:0};pushHistory();render()}catch(err){alert('Dieline import failed: '+(err?.message||err))}};
  const dk=document.querySelector('#dielineKind');if(dk)dk.onchange=e=>setState(s=>{s.dielineEdit.kind=e.target.value;s.dielineEdit.index=0},{history:false});
  const di=document.querySelector('#dielineIndex');if(di)di.onchange=e=>setState(s=>{s.dielineEdit.index=Number(e.target.value)||0},{history:false});
  document.querySelectorAll('[data-dline-prop]').forEach(inp=>inp.onchange=e=>setState(()=>{const l=selectedDielineLine();if(l)l[e.target.dataset.dlineProp]=Number(e.target.value)||0}));
  const addDl=document.querySelector('#addDielineLine');if(addDl)addDl.onclick=()=>setState(()=>{const sets=dielineSets(),kind=state.dielineEdit.kind,arr=sets[kind]||[];arr.push({x1:10,y1:10,x2:80,y2:10,type:kind});state.dielineEdit.index=arr.length-1});
  const delDl=document.querySelector('#deleteDielineLine');if(delDl)delDl.onclick=()=>setState(()=>{const sets=dielineSets(),kind=state.dielineEdit.kind,arr=sets[kind]||[],idx=Math.max(0,Math.min(arr.length-1,Number(state.dielineEdit.index)||0));if(arr.length){arr.splice(idx,1);state.dielineEdit.index=Math.max(0,idx-1)}});
  const ck=document.querySelector('#curveKind');if(ck)ck.onchange=e=>setState(s=>{s.curveEdit.kind=e.target.value;s.curveEdit.index=0},{history:false});
  const ci=document.querySelector('#curveIndex');if(ci)ci.onchange=e=>setState(s=>{s.curveEdit.index=Number(e.target.value)||0},{history:false});
  document.querySelectorAll('[data-curve-prop]').forEach(inp=>inp.onchange=e=>setState(()=>{const c=selectedCurve();if(!c)return;const k=e.target.dataset.curveProp;c[k]=Number(e.target.value)||0}));
  const foldRoot=document.querySelector('#foldRoot');if(foldRoot)foldRoot.onchange=e=>setState(s=>{if(s.structure.importedGeometry)s.structure.importedGeometry.foldRoot=e.target.value});
  document.querySelectorAll('[data-fold-confirm]').forEach(inp=>inp.onchange=e=>setState(s=>{const f=s.structure.importedGeometry?.foldCandidates?.find(x=>x.id===e.target.dataset.foldConfirm);if(f)f.confirmed=e.target.checked}));
  document.querySelectorAll('[data-fold-angle]').forEach(sel=>sel.onchange=e=>setState(s=>{const f=s.structure.importedGeometry?.foldCandidates?.find(x=>x.id===e.target.dataset.foldAngle);if(f)f.angle=Number(e.target.value)||90}));

  document.querySelectorAll('[data-panel-select]').forEach(inp=>inp.onchange=e=>setState(s=>{const id=e.target.dataset.panelSelect,current=new Set(s.panelEdit?.selected||[]);e.target.checked?current.add(id):current.delete(id);s.panelEdit={...(s.panelEdit||{}),selected:[...current].slice(-2)}},{history:false}));
  document.querySelectorAll('[data-panel-prop]').forEach(inp=>inp.onchange=e=>setState(s=>{const id=s.panelEdit?.selected?.[0],src=s.structure.importedGeometry,p=src?.panels?.find(x=>x.id===id);if(!p)return;p[e.target.dataset.panelProp]=Math.max(e.target.dataset.panelProp==='x'||e.target.dataset.panelProp==='y'?0:5,Number(e.target.value)||0);src.foldCandidates=inferFoldCandidates(src.panels||[],src.creaseLines||[])}));
  const addPanelBtn=document.querySelector('#addPanel');if(addPanelBtn)addPanelBtn.onclick=()=>setState(s=>{const src=s.structure.importedGeometry;if(!src)return;s.structure.importedGeometry=addPanel(src,{x:20,y:20,w:80,h:60});const p=s.structure.importedGeometry.panels.at(-1);s.panelEdit={...(s.panelEdit||{}),selected:p?[p.id]:[]}});
  const addPolygonBtn=document.querySelector('#addPolygonPanel');if(addPolygonBtn)addPolygonBtn.onclick=()=>setState(s=>{const src=s.structure.importedGeometry;if(!src)return;s.structure.importedGeometry=addPolygonPanel(src);const p=s.structure.importedGeometry.panels.at(-1);s.panelEdit={...(s.panelEdit||{}),selected:p?[p.id]:[]}});
  const applyPolygonPoints=document.querySelector('#applyPolygonPoints');if(applyPolygonPoints)applyPolygonPoints.onclick=()=>{try{setState(s=>{const id=s.panelEdit?.selected?.[0],raw=document.querySelector('#polygonPoints')?.value||'',pts=raw.trim().split(/\s+/).map(pair=>pair.split(',').map(Number)).filter(q=>q.length===2&&q.every(Number.isFinite));s.structure.importedGeometry=updatePolygonPanel(s.structure.importedGeometry,id,pts)})}catch(err){alert(err?.message||err)}};
  const deletePanelBtn=document.querySelector('#deletePanel');if(deletePanelBtn)deletePanelBtn.onclick=()=>setState(s=>{const id=s.panelEdit?.selected?.[0];if(!id||!s.structure.importedGeometry)return;s.structure.importedGeometry=deletePanel(s.structure.importedGeometry,id);s.panelEdit.selected=[]});
  const splitOrientation=document.querySelector('#splitOrientation');if(splitOrientation)splitOrientation.onchange=e=>setState(s=>{s.panelEdit={...(s.panelEdit||{}),splitOrientation:e.target.value}},{history:false});
  const splitRatio=document.querySelector('#splitRatio');if(splitRatio)splitRatio.onchange=e=>setState(s=>{s.panelEdit={...(s.panelEdit||{}),splitRatio:Math.max(.1,Math.min(.9,Number(e.target.value)||.5))}},{history:false});
  const splitPanelBtn=document.querySelector('#splitPanel');if(splitPanelBtn)splitPanelBtn.onclick=()=>setState(s=>{const id=s.panelEdit?.selected?.[0];if(!id||!s.structure.importedGeometry)return;s.structure.importedGeometry=splitPanel(s.structure.importedGeometry,id,s.panelEdit?.splitOrientation||'vertical',s.panelEdit?.splitRatio||.5);s.panelEdit.selected=[]});
  const mergePanelsBtn=document.querySelector('#mergePanels');if(mergePanelsBtn)mergePanelsBtn.onclick=()=>{try{setState(s=>{s.structure.importedGeometry=mergePanels(s.structure.importedGeometry,s.panelEdit?.selected||[]);s.panelEdit.selected=[]})}catch(err){alert(err?.message||err)}};
  const repairTolerance=document.querySelector('#repairTolerance');if(repairTolerance)repairTolerance.onchange=e=>setState(s=>{s.repairTolerance=Math.max(.05,Math.min(5,Number(e.target.value)||.5))},{history:false});
  const repairDieline=document.querySelector('#repairDieline');if(repairDieline)repairDieline.onclick=()=>setState(s=>{if(s.structure.importedGeometry)s.structure.importedGeometry=repairImportedGeometry(s.structure.importedGeometry,Number(s.repairTolerance)||.5)});


  const batchFile=document.querySelector('#batchFile');if(batchFile)batchFile.onchange=async e=>{try{const file=e.target.files?.[0],wb=await parseBatchWorkbook(file),sh=wb.sheets[0],mapping=autoMapHeaders(sh.headers);state.batch={fileName:file.name,sheets:wb.sheets,sheetIndex:0,rows:sh.rows,columns:sh.headers,selectedIndex:0,mapping};if(sh.rows.length)state.variables=normalizeVariables(rowToVariables(sh.rows[0],sh.headers,mapping,state.variables));pushHistory();render()}catch(err){alert('Batch import failed: '+(err?.message||err))}};
  const batchSheet=document.querySelector('#batchSheet');if(batchSheet)batchSheet.onchange=e=>{const i=Number(e.target.value)||0,sh=state.batch.sheets?.[i];if(!sh)return;state.batch.sheetIndex=i;state.batch.rows=sh.rows;state.batch.columns=sh.headers;state.batch.selectedIndex=0;state.batch.mapping=autoMapHeaders(sh.headers);if(sh.rows.length)state.variables=normalizeVariables(rowToVariables(sh.rows[0],sh.headers,state.batch.mapping,state.variables));pushHistory();render()};
  document.querySelectorAll('[data-map-header]').forEach(sel=>sel.onchange=e=>{state.batch.mapping={...(state.batch.mapping||{}),[e.target.dataset.mapHeader]:e.target.value};persist()});
  const applyMapping=document.querySelector('#applyMapping');if(applyMapping)applyMapping.onclick=()=>applyBatchRow(state.batch.selectedIndex||0);

  document.querySelectorAll('[data-batch-row]').forEach(b=>b.onclick=()=>applyBatchRow(Number(b.dataset.batchRow)));
  const prev=document.querySelector('#prevBatch');if(prev)prev.onclick=()=>applyBatchRow(Math.max(0,(state.batch.selectedIndex||0)-1));
  const next=document.querySelector('#nextBatch');if(next)next.onclick=()=>applyBatchRow(Math.min(state.batch.rows.length-1,(state.batch.selectedIndex||0)+1));
  const bsvg=document.querySelector('#batchSvg');if(bsvg)bsvg.onclick=()=>exportBatchZip('svg');
  const bpdf=document.querySelector('#batchPdf');if(bpdf)bpdf.onclick=()=>exportBatchZip('pdf');
  const bcombined=document.querySelector('#batchCombinedPdf');if(bcombined)bcombined.onclick=()=>exportBatchCombinedPdf();

  const svg=document.querySelector('#designSvg');if(svg){svg.querySelectorAll('[data-element-id]').forEach(node=>node.addEventListener('pointerdown',startDrag));svg.querySelectorAll('[data-dieline-handle]').forEach(node=>node.addEventListener('pointerdown',startDielineDrag));svg.querySelectorAll('[data-curve-handle]').forEach(node=>node.addEventListener('pointerdown',startCurveDrag));svg.querySelectorAll('[data-panel-id]').forEach(node=>node.addEventListener('pointerdown',e=>{const id=e.currentTarget.dataset.panelId,current=new Set(state.panelEdit?.selected||[]);current.has(id)?current.delete(id):current.add(id);state.panelEdit={...(state.panelEdit||{}),selected:[...current].slice(-2)};persist();render();e.stopPropagation()}));svg.addEventListener('pointermove',dragMove);svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointerleave',endDrag);svg.addEventListener('pointerdown',e=>{if(e.target===svg||e.target.tagName==='rect'&&e.target.getAttribute('width')==='100%'){state.selectedId=null;persist();render()}})}
  bindBoxToolsV84();boxViewportV88.bind();

  if(state.editorTab==='3D'){
    const container=document.querySelector('#threeCanvas');
    mountThreePreview(container,state,geo(),{onStatus:(mode)=>{const s=document.querySelector('#threeStatus');if(s)s.textContent=mode==='three'?'Three.js renderer active · hierarchical hinge-pivot kinematics.':'Offline Canvas 3D active · no CDN required · hinge-pivot kinematics.'}}).then(c=>{threeController=c});
    const fold=document.querySelector('#foldRange');if(fold)fold.oninput=e=>{state.foldProgress=Number(e.target.value);persist();const label=document.querySelector('#foldLabel');if(label)label.textContent=state.foldProgress+'%';threeController?.setProgress(state.foldProgress)};
  }
}

function handleTool(tool){
 boxViewportV88.reset();artworkPathUiV86.cancel({silent:true});compoundUiV87.cancel({silent:true});activeTool=tool;
 if(tool==='select'){boxPickFaceV84=false;render();return}
 if(tool==='dieline'){state.editorTab='Structure';persist();render();return}
 if(tool==='qr'){const group=state.elements.find(e=>e.type==='barcode-qr-group');if(group){state.selectedId=group.id;state.editorTab='Marks';persist();render()}return}
 return boxSafeV84(()=>{
  const g=geo(),scope=getBoxScopeV84(g);
  if(scope.mode==='whole')throw new Error('整版连续模式仅适用于连续 SVG 或色块，请切换单面/多面添加文字、图片或条码。');
  const front=g.panelMap[scope.ids[0]]||g.panelMap.front||g.panelMap.base||g.bodyPanels[0];if(!front)return;
  const targets=scope.mode==='multi'?scope.ids.map(id=>g.panelMap[id]):[front],maxW=Math.min(...targets.map(p=>p.w))-Math.min(20,Math.min(...targets.map(p=>p.w))*.2),maxH=Math.min(...targets.map(p=>p.h))-Math.min(20,Math.min(...targets.map(p=>p.h))*.2);
  const id=`${tool}-${boxIdV84()}`,next=cloneState(state);
  if(tool==='barcode'){
    if(scope.mode!=='single')throw new Error('固定条码 + QR 仅支持单面放置。');
    const old=next.elements.find(e=>e.type==='barcode-qr-group');if(old){state.selectedId=old.id;state.editorTab='Marks';persist();render();return;}
    const result=addMarkPresetV66(next,'barcodeQr',{panelId:front.id});result.state.editorTab='Marks';window.BoxStudioEditor.commitState(result.state);return;
  }
  if(maxW<4||maxH<4)throw new Error('目标印刷面太小，无法放置图文。');
  const x=Math.min(10,maxW>=20?10:4),y=Math.min(10,maxH>=20?10:4),w=Math.min(180,maxW),h=Math.min(24,maxH),fontSize=Math.max(1,Math.min(10,scope.mode==='single'?front.h*.18:h*.5));
  let object={id,group:'marks',panelId:front.id,x,y,w,h,r:0};
  if(tool==='text')Object.assign(object,{type:'text',template:'New text',fontSize,y:scope.mode==='single'?Math.max(5,front.h-30):y});
  else if(tool==='var')Object.assign(object,{type:'text',template:'SKU: {{sku}}',fontSize,bold:true});
  else if(tool==='shape')Object.assign(object,{type:'shape',w:Math.min(80,maxW),h:Math.min(35,maxH),fill:'none'});
  else if(tool==='line')Object.assign(object,{type:'line',w:Math.min(100,maxW),h:0});
  else if(tool==='mark')Object.assign(object,{type:'icon',icon:'up',w:Math.min(38,maxW,maxH),h:Math.min(38,maxW,maxH)});
  else return;
  if(scope.mode==='single'){object.x=Math.min(x,Math.max(0,front.w-object.w));object.y=Math.min(y,Math.max(0,front.h-object.h));}
  next.elements.push(object);next.selectedId=id;next.editorTab=tool==='mark'?'Marks':'Design';window.BoxStudioEditor.commitState(next,{snapInsertion:true});
 });
}

function applyBatchRow(index){
  const b=state.batch;if(!b?.rows?.length)return;const i=Math.max(0,Math.min(b.rows.length-1,index));
  state.batch.selectedIndex=i;state.variables=normalizeVariables(rowToVariables(b.rows[i],b.columns,b.mapping||autoMapHeaders(b.columns),state.variables));pushHistory();render();
}
async function exportBatchZip(kind){
  const b=state.batch;if(!b?.rows?.length){alert('请先导入 Excel / CSV');return}if(!globalThis.JSZip){alert('JSZip 未加载');return}
  const zip=new globalThis.JSZip();const original=cloneState(state);
  try{
    for(let i=0;i<b.rows.length;i++){
      state.variables=normalizeVariables(rowToVariables(b.rows[i],b.columns,b.mapping||autoMapHeaders(b.columns),original.variables));
      if(kind==='svg'){assertBoxCodeRouteV106(state,'directSvg');zip.file(safeBatchFileName(state.variables,i,'svg'),cleanSvg(buildHiddenSvg(),state.exportOptions||{}))}
      else{zip.file(safeBatchFileName(state.variables,i,'pdf'),buildProductionPdf(state))}
    }
    const bytes=await zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:6}});
    downloadBytes(`boxstudio-batch-${kind}.zip`,bytes,'application/zip');
  }finally{state=original;persist();render()}
}

function exportBatchCombinedPdf(){
  const b=state.batch;if(!b?.rows?.length){alert('请先导入 Excel / CSV');return}
  const mapping=b.mapping||autoMapHeaders(b.columns),base=cloneState(state),pages=b.rows.map((row)=>{const s=cloneState(base);s.variables=normalizeVariables(rowToVariables(row,b.columns,mapping,base.variables));return s});
  try{downloadBytes('boxstudio-batch-combined.pdf',buildMultiPagePdf(pages),'application/pdf')}
  catch(err){alert('Combined PDF export failed: '+(err?.message||err))}
}

function resetDemo(){if(!confirm('Reset all BoxStudio demo data?'))return;state=cloneState(defaultState);history=[cloneState(state)];historyIndex=0;localStorage.setItem(STORAGE_KEY,JSON.stringify(state));render()}

function svgPoint(svg,evt){const pt=svg.createSVGPoint();pt.x=evt.clientX;pt.y=evt.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse())}
function startDrag(evt){
  const svg=document.querySelector('#designSvg'),id=evt.currentTarget.dataset.elementId,el=state.elements.find(e=>e.id===id);if(!svg||!el||el.locked)return;
  state.selectedId=id;const p=svgPoint(svg,evt),rr=resolveElementRect(el,geo());
  dragging={id,startX:p.x,startY:p.y,origAbsX:rr.absX,origAbsY:rr.absY,currentAbsX:rr.absX,currentAbsY:rr.absY,moved:false,node:evt.currentTarget};
  evt.currentTarget.setPointerCapture?.(evt.pointerId);evt.stopPropagation();evt.preventDefault();
}

function startDielineDrag(evt){
  const svg=document.querySelector('#designSvg'),l=selectedDielineLine();if(!svg||!l)return;const which=Number(evt.currentTarget.dataset.dielineHandle)||1;dielineDragging={which,line:l,moved:false};evt.currentTarget.setPointerCapture?.(evt.pointerId);evt.stopPropagation();evt.preventDefault();
}
function startCurveDrag(evt){
  const svg=document.querySelector('#designSvg'),curve=selectedCurve();if(!svg||!curve)return;curveDragging={handle:evt.currentTarget.dataset.curveHandle,curve,moved:false};evt.currentTarget.setPointerCapture?.(evt.pointerId);evt.stopPropagation();evt.preventDefault();
}
function curveHandleKeys(handle){if(handle==='start')return['x1','y1'];if(handle==='end')return['x2','y2'];if(handle==='c1')return['c1x','c1y'];if(handle==='c2')return['c2x','c2y'];return['cx','cy']}

function dragMove(evt){
  const svg=document.querySelector('#designSvg');
  if(dielineDragging&&svg){const p=svgPoint(svg,evt),l=dielineDragging.line,k=dielineDragging.which===1?['x1','y1']:['x2','y2'];l[k[0]]=Math.max(0,p.x);l[k[1]]=Math.max(0,p.y);dielineDragging.moved=true;const lineNode=document.querySelector('#selectedDielineLine'),handles=document.querySelectorAll('[data-dieline-handle]');if(lineNode){lineNode.setAttribute(k[0],l[k[0]]);lineNode.setAttribute(k[1],l[k[1]])}handles.forEach(h=>{if(Number(h.dataset.dielineHandle)===dielineDragging.which){h.setAttribute('cx',l[k[0]]);h.setAttribute('cy',l[k[1]])}});return}
  if(curveDragging&&svg){const p=svgPoint(svg,evt),c=curveDragging.curve,k=curveHandleKeys(curveDragging.handle);c[k[0]]=Math.max(0,p.x);c[k[1]]=Math.max(0,p.y);curveDragging.moved=true;const path=document.querySelector('#selectedCurvePath');if(path)path.setAttribute('d',curveToPath(c));const h=document.querySelector(`[data-curve-handle="${curveDragging.handle}"]`);if(h){h.setAttribute('cx',c[k[0]]);h.setAttribute('cy',c[k[1]])}return}
  if(!dragging)return;const p=svgPoint(svg,evt),dx=p.x-dragging.startX,dy=p.y-dragging.startY,el=state.elements.find(e=>e.id===dragging.id);if(!el)return;const geometry=geo(),delta=boxPlacementV82(state,geometry,el,dx,dy,boxToleranceV82(svg,geometry),{skip:evt.altKey});
  const proposedX=dragging.origAbsX+delta.dx,proposedY=dragging.origAbsY+delta.dy,anchored=reanchorElementByAbsolute(el,geometry,proposedX,proposedY),placed=resolveElementRect(anchored,geometry);
  dragging.currentAbsX=placed.absX;dragging.currentAbsY=placed.absY;
  const guides=delta.guides.filter(g=>g.axis==='x'?Math.abs(proposedX-placed.absX)<.001:Math.abs(proposedY-placed.absY)<.001);
  svg.querySelector('.v77-smart-guides')?.remove();svg.insertAdjacentHTML('beforeend',placementGuidesV82(guides,geometry.width,geometry.height));dragging.moved=Math.abs(dx)+Math.abs(dy)>.5;dragging.node.setAttribute('transform',`translate(${dragging.currentAbsX} ${dragging.currentAbsY}) rotate(${el.r||0} ${el.w/2} ${el.h/2})`);
}
function endDrag(){if(dielineDragging){const d=dielineDragging;dielineDragging=null;if(d.moved)pushHistory();else persist();render();return}if(curveDragging){const d=curveDragging;curveDragging=null;if(d.moved)pushHistory();else persist();render();return}if(!dragging)return;const d=dragging;dragging=null;document.querySelector('.v77-smart-guides')?.remove();const el=state.elements.find(e=>e.id===d.id);if(el&&d.moved){Object.assign(el,reanchorElementByAbsolute(el,geo(),d.currentAbsX,d.currentAbsY));pushHistory()}else persist();render()}

const SVG_STYLE=`.svg-text{font-family:Arial,Helvetica,sans-serif;fill:#111;white-space:pre}.dieline-cut{fill:none;stroke:#111;stroke-width:2}.dieline-crease{stroke:#c93d3d;stroke-width:2;stroke-dasharray:14 9}.dieline-perf{stroke:#6b4fb3;stroke-width:2;stroke-dasharray:5 5}.dieline-glue{stroke:#2d8a61;stroke-width:2;stroke-dasharray:20 6}.panel-label{font-family:Arial,sans-serif;font-size:16px;fill:#9da4ae}.warning-label{fill:#b42318;font-family:Arial,sans-serif;font-size:10px}`;
function buildHiddenSvg(){const g=geo(),holder=document.createElement('div');holder.innerHTML=`<svg viewBox="0 0 ${g.width} ${g.height}" xmlns="http://www.w3.org/2000/svg"><style>${SVG_STYLE}</style><rect width="100%" height="100%" fill="#fff"/>${dielineSvg(g)}${foldOverlaySvg(g)}${dielineEditSvg(g)}${curveEditSvg()}${elementsSvg(g,{previewCross:false})}</svg>`;return holder.querySelector('svg')}

window.addEventListener('keydown',e=>{if(boxViewportV88.keyboard(e))return;if(compoundUiV87.keyboard(e))return;if(artworkPathUiV86.keyboard(e))return;if(boxGroupUiV85.keyboard(e))return;if(state.page==='mark-studio'||document.querySelector('dialog[open]'))return;if(e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}if(e.key==='Escape'){if(boxPickFaceV84&&editableBoxViewV84()){e.preventDefault();boxPickFaceV84=false;refreshBoxToolsV84();boxStatusV84('图文选择工具已恢复。');return;}activeTool='select';render()}if(editableBoxViewV84()&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();pasteBoxObjectsV84(undefined,{duplicate:true});}if(editableBoxViewV84()&&(e.ctrlKey||e.metaKey)&&['[',']'].includes(e.key)){e.preventDefault();moveBoxLayerV84(e.key===']'?'up':'down');}});
render();

// External Artwork modules commit through the same state/history as core tools.
window.BoxStudioEditor = {
  getState: () => cloneState(state),
  navigate: (page,tab=null,beforeRender=null) => {const previous=state,raw=localStorage.getItem(STORAGE_KEY);let written=false;state={...cloneState(state),page,...(tab?{editorTab:tab}:{})};try{persist();written=true;beforeRender?.();}catch(error){state=previous;if(written){if(raw===null)localStorage.removeItem(STORAGE_KEY);else localStorage.setItem(STORAGE_KEY,raw);}throw error;}render();},
  commitState: (next,{snapInsertion=false}={}) => {const previous=state,previousHistory=history,previousIndex=historyIndex;state=cloneState(next);try{if(snapInsertion&&!previous.elements.some(e=>e.id===state.selectedId))state=scopeInsertedBoxV84(state,previous,geo());pushHistory();}catch(error){state=previous;history=previousHistory;historyIndex=previousIndex;throw error;}render();window.dispatchEvent(new CustomEvent('boxstudio:statechange'));return cloneState(state);},
  selectCrossArtworkV84: next=>{state=cloneState(next);persist();render();},
  getBoxSelectionV85:()=>boxGroupUiV85.current(),
  moveBoxSelectionV85:(dx,dy)=>{if(!editableBoxViewV84()||(!boxGroupUiV85.handles()&&!boxGroupUiV85.isolated()&&!isArtworkPathV86(state.elements.find(e=>e.id===state.selectedId))&&!isCompoundPathV87(state.elements.find(e=>e.id===state.selectedId))))return false;try{boxGroupUiV85.translate(dx,dy);}catch(error){boxStatusV84(error.message);}return true;},
  alignBoxSelectionV85:direction=>{if(!editableBoxViewV84()||(!boxGroupUiV85.handles()&&!boxGroupUiV85.isolated()&&!isArtworkPathV86(state.elements.find(e=>e.id===state.selectedId))&&!isCompoundPathV87(state.elements.find(e=>e.id===state.selectedId))))return false;try{boxGroupUiV85.align(direction);}catch(error){boxStatusV84(error.message);}return true;},
  reloadFromStorage: ({history: record=true}={}) => {
    const scroll = [...document.querySelectorAll('.canvas-shell,.rightpanel')].map(node => ({selector: node.classList.contains('rightpanel')?'.rightpanel':'.canvas-shell',x:node.scrollLeft,y:node.scrollTop}));
    state=load();
    if(record)pushHistory();else persist();
    render();
    for(const saved of scroll){const node=document.querySelector(saved.selector);if(node){node.scrollLeft=saved.x;node.scrollTop=saved.y}}
    window.dispatchEvent(new CustomEvent('boxstudio:statechange'));
    return cloneState(state);
  },
  fitCanvas: ({automatic=false}={}) => {
    const shell=document.querySelector('.canvas-shell'),svg=document.querySelector('#designSvg'),wrap=shell?.querySelector('.canvas-wrap');
    // A panel/viewport resize may re-fit a fitted camera, but never steals a
    // deliberate hand-pan or manual zoom, nor interferes with a live gesture.
    if(!shell||!svg||!wrap||automatic&&(boxViewportV88.capture()||dragging||dielineDragging||curveDragging))return false;
    const g=geo(),base=fitCssSize(g,100),zoom=fitZoomV94({baseWidth:base.width,baseHeight:base.height,...fitBoundsV94(shell,wrap)});
    if(zoom===null)return false;boxViewportV88.markFit();state.zoom=zoom;
    // Automatic view fits are not saves/edits; preserve project savedAt.
    if(!automatic)persist();const size=fitCssSize(g,state.zoom);svg.style.width=size.width+'px';svg.style.height=size.height+'px';
    const range=document.querySelector('#zoomRange');if(range){range.min='10';range.max='800';range.value=state.zoom}
    const label=document.querySelector('#zoomLabel');if(label)label.textContent=state.zoom+'%';
    shell.scrollLeft=0;shell.scrollTop=0;return state.zoom;
  },
  // Preview pose is view state, not an artwork or manufacturing edit.
  setFoldViewProgress: (value,{fromStorage=false,save=true}={}) => {const n=Number(value);if(!Number.isFinite(n))return state.foldProgress;if(fromStorage)state=load();state.foldProgress=Math.max(0,Math.min(100,n));if(state.linkedV49)state.linkedV49={...state.linkedV49,lastFoldProgress:state.foldProgress};if(save)persist();return state.foldProgress;},
  undo,redo,
  getHistory: () => ({canUndo:historyIndex>0,canRedo:historyIndex<history.length-1,index:historyIndex,length:history.length})
};

// Capture before any versioned export handler. Project JSON and structure-only DXF remain available.
document.addEventListener('click',event=>{const button=event.target.closest?.('button');if(!button||state.page!=='editor')return;const id=button.id||'';
 // A physical cut window is blocked in legacy combined production routes until their
 // artwork serializers can clip to its true perforated panel. Do not intercept
 // the independent structure download, handoff or visual PNG/JPG routes.
 const windowArtworkExport=/^(?:exportSvg|exportPdf|batchSvg|batchPdf|batchCombinedPdf|v11BatchCombined|v11BatchPdfZip|v12ExportBundle|v(?:13|14|15|19|20|21|22|23|24|25|26|27|31)(?:Production|ProductionPdf|Draft|DraftPdf|Pdf|Svg|Approved|ApprovedPdf|Checked))$/.test(id);
 if(windowArtworkExport){try{if(['exportSvg','batchSvg'].includes(id))assertBoxCodeRouteV106(state,'directSvg');if(geo().physicalWindowV89){event.preventDefault();event.stopImmediatePropagation();alert('当前结构包含真实开窗。旧合并图文输出仍未验证；请使用独立「生产交接」或「图文拼版」核对零毫米出血图文，或使用「刀版文件下载」。');return;}}catch(error){event.preventDefault();event.stopImmediatePropagation();alert(error.message);return;}}
 if(!/exportSvg|exportPng|batchSvg|batchPdf|batchCombinedPdf|Pdf|PDF|Approved|Checked/.test(id))return;try{assertBarcodeProductionV70(state);assertPathsProductionV86(state,geo());assertCompoundsProductionV87(state,geo());}catch(error){event.preventDefault();event.stopImmediatePropagation();alert(error.message);}},true);
