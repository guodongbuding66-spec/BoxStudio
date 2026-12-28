import {openOperationStampsV110} from './operationStampUiV110.js';
import {openMarkSwatchesV104} from './markSwatchesUiV104.js';
import {openMarkReplaceV103} from './markFindReplaceUiV103.js';
import {openProjectPersonalPaintV97} from './personalIconPaintUiV97.js';
import {markRotationEligibleV99,normalizeMarkAngleV99,markRotatedBoundsV99,markSafeBoundsV99,markBoundsInsideV99,markAngleFromPointerV99,rotateMarkElementV99} from './markTransformV99.js';
import {markRotateHandleSvgV99,markObjectTransformV99,markAngleLabelV99} from './markRotationUiV99.js';
import {markInspectorTransformV100,bindMarkInspectorV100} from './markInspectorV100.js';
import {markOutlineStrokeV100,makeMarkOutlineStrokeV100} from './markOutlineV100.js';
import {masterMarkFixedVariablesV100} from './masterMarkV100.js';
import {markGateHtmlV100,masterMarkBadgeV100} from './markProductionGateUiV100.js';
import {fitZoomV94,fitBoundsV94} from './workspaceFitV94.js';
import {openRepeatGridV93} from './repeatGridUiV93.js';
import {openPrecisionSpacingV91} from './precisionSpacingUiV91.js';
import {openMotifLibraryV92} from './motifLibraryUiV92.js';
import {openMarkBlocksV89} from './markBlocksUiV89.js';
import {shelfHeaderV88,bindCommandShelfV88} from './workbenchV88.js';
import {MARK_CLIPBOARD_MIME_V83,captureMarkClipboardV83,pasteMarkClipboardV83,markGuidesV83,updateMarkGuideV83,rulerTicksV83} from './markEditingV83.js';
import {solvePlacementV82,placementGuidesV82,alignToKeyV82,snapResizeV83,reachedResizeGuidesV83} from './snapPlacementV82.js';
import {PX_MM_V77} from './editorGeometryV77.js';
import {zipStoredV74} from './zipStoredV74.js';
import {fontOptionsV74,loadFontV74,prepareFontsV74,getFontV74} from './fontSystemV74.js';
import {fontWeightV79} from './fontCatalogV79.js';
import {createSideMarkFaceV74,MARK_FACES_V74,syncMarkFacesV74,switchMarkFaceV74} from './markFacesV74.js';
import {mountSymbolLibraryV73,openSymbolGalleryV95,rememberSymbolV95} from './symbolLibraryV73.js';
import {preview37RecordV109} from './preview37HandlingV109.js';
import {HANDLING_SYMBOLS_V72,handlingSymbolV72,handlingSvgV72,handlingParamsV72} from './handlingSymbolsV72.js';
import {CODE_TYPES_V72,codeTypeV72,insertGeneratedCodeV72} from './codeGeneratorV72.js';
import {openCodeGeneratorV72} from './codeGeneratorUiV72.js';
import {resizeStandaloneMarkV69} from './standaloneTransformV69.js';
import {MARK_DOCUMENT_KEY_V67,MARK_TEMPLATES_V67,createMarkDocumentV67,parseMarkDocumentV67,setMarkArtboardV67,insertStandaloneMarkV67,patchStandaloneElementV67,duplicateStandaloneElementV67,validateMarkDocumentV67,markPreflightV67,buildMarkSvgV67,buildMarkPdfV67,visibleMarkElementsV67} from './standaloneMarksV67.js';
import {MARK_FIELDS_V66,applyMarkDataV66,addPersonalHandlingV96} from './shippingMarkLayoutV66.js';
import {V58_MARK_GROUPS,V58_MARK_PRESETS} from './productExperienceV58.js';
import {processArtworkFileV60,createImageElementV60} from './artworkImageV60.js';
import {downloadText,downloadBytes} from './export.js';
import {loadUserTtf,userTtfInfo} from './fontRegistry.js';
import {iconV67} from './uiIconsV67.js';
import {withPngDpiV70} from './pngPrintV70.js';
import {markSelectionV68,markBoundsV68,boundedMarkMoveV68,moveMarkSelectionV68,alignMarkSelectionV68,distributeMarkSelectionV68,lockMarkSelectionV68,deleteMarkSelectionV68,duplicateMarkSelectionV68,reorderMarkSelectionV68} from './standaloneLayoutV68.js';
const esc=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now().toString(36)}-${Array.from(globalThis.crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-')}`;
const clone=x=>structuredClone(x),LIBRARY='boxstudio-standalone-library-v1';
let startupError='';
function load(){try{const raw=localStorage.getItem(MARK_DOCUMENT_KEY_V67);return raw?parseMarkDocumentV67(raw):createMarkDocumentV67();}catch(e){try{localStorage.setItem(MARK_DOCUMENT_KEY_V67+'-recovery',localStorage.getItem(MARK_DOCUMENT_KEY_V67)||'');}catch{}startupError='上次唛头文件无法读取，已保留恢复备份。请通过项目窗口导入有效 JSON。';return createMarkDocumentV67();}}
let doc=syncMarkFacesV74(load()),history=[clone(doc)],index=0,zoom=1,fitModeV94=true,inspectorTab='data',libraryTab='components',grid=false,host=null,drag=null;
let smartV77=localStorage.getItem('boxstudio-mark-smart-guides-v77')!=='0';
let selectionIds=doc.selectedId?[doc.selectedId]:[],multiSelect=false,snap=false,alignTarget='selection',symbolSearch='',symbolCategory='全部',symbolCollection='all';
const faceViewsV89=new Map();
let viewTool='select',spacePan=false,markClipboardV83='',rulersVisibleV83=localStorage.getItem('boxstudio-mark-rulers-v83')==='1',proportionLinkedV100=false;
const selected=()=>doc.elements.find(e=>e.id===doc.selectedId);
const selection=()=>markSelectionV68(doc,selectionIds);
function normalizeSelection(ids=selectionIds){
 selectionIds=markSelectionV68(doc,ids).map(e=>e.id);
 doc.selectedId=selectionIds.includes(doc.selectedId)?doc.selectedId:selectionIds.at(-1)||'';
}
function handIconV83(){return '<svg class="v67-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V6a1.5 1.5 0 0 1 3 0v5-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v5c0 4-3 6-7 6h-1a6 6 0 0 1-4.5-2L4 15a1.5 1.5 0 0 1 2-2z"/></svg>';}
const button=(attr,label,icon,extra='')=>`<button ${attr} ${extra}>${icon==='hand'?handIconV83():icon?iconV67(icon):''}<span>${label}</span></button>`;
function toast(message){const el=document.querySelector('[data-v67-toast]');if(!el)return;el.textContent=message;el.dataset.show='true';clearTimeout(toast.timer);toast.timer=setTimeout(()=>{el.dataset.show='false';},4000);}
function store(){doc=syncMarkFacesV74(doc);doc.savedAt=new Date().toISOString();localStorage.setItem(MARK_DOCUMENT_KEY_V67,JSON.stringify(doc));}
function markTargetsV83(rows,exclude){
 const {width:w,height:h}=doc.artboard;
 const guides=markGuidesV83(doc).map(g=>({id:g.id,frame:true,axisOnly:g.axis,x:g.axis==='x'?g.value:0,y:g.axis==='y'?g.value:0,w:0,h:0}));
 return guides.concat(rows.filter(e=>!exclude.includes(e.id)).map(e=>({id:e.id,...markRotatedBoundsV99(e)})),[{frame:true,x:0,y:0,w,h},{frame:true,x:8,y:8,w:w-16,h:h-16}]);
}
function setSmartGuidesV83(value){
 smartV77=Boolean(value);localStorage.setItem('boxstudio-mark-smart-guides-v77',smartV77?'1':'0');
 if(host?.isConnected){const tool=host.querySelector('[data-mark-smart-toggle]');if(tool)tool.setAttribute('aria-pressed',String(smartV77));const c=host.querySelector('[data-v77-nudge] [data-smart]');if(c)c.checked=smartV77;}
}
function copyMarkObjectsV83(event){
 return safely(()=>{
  markClipboardV83=captureMarkClipboardV83(doc,selectionIds);
  if(event?.clipboardData){try{event.clipboardData.setData(MARK_CLIPBOARD_MIME_V83,markClipboardV83);}catch{}event.clipboardData.setData('text/plain',markClipboardV83);event.preventDefault();}
  renderToolbar();toast('已复制 '+selectionIds.length+' 个对象，可粘贴到另一面或项目。');
 });
}
function pasteMarkObjectsV83(value=markClipboardV83){
 return safely(()=>{if(!value)throw new Error('请先复制 BoxStudio 唛头对象。');const n=pasteMarkClipboardV83(doc,value,{makeId:uid});inspectorTab='object';commit(n.state,{selection:n.ids});toast('已粘贴 '+n.ids.length+' 个可编辑对象。');});
}
function canReorderV83(ids,direction){
 const chosen=new Set(ids),rows=doc.elements;return rows.some((e,i)=>chosen.has(e.id)&&(direction==='up'?i<rows.length-1&&!chosen.has(rows[i+1].id):i>0&&!chosen.has(rows[i-1].id)));
}
function setRulersV83(value){
 rulersVisibleV83=Boolean(value);localStorage.setItem('boxstudio-mark-rulers-v83',rulersVisibleV83?'1':'0');
 if(!host?.isConnected)return;
 host.querySelector('[data-mark-rulers-toggle]').setAttribute('aria-pressed',String(rulersVisibleV83));host.querySelector('[data-mark-stage-frame]').dataset.rulers=String(rulersVisibleV83);renderBoard();
}
function drawReferencesV83(){
 const svg=host?.querySelector('[data-mark-board] svg');if(!svg)return;svg.querySelector('[data-mark-reference-lines]')?.remove();
 if(!rulersVisibleV83)return;
 const w=doc.artboard.width,h=doc.artboard.height;
 const rows=markGuidesV83(doc).filter(g=>drag?.kind!=='guide'||drag.id!==g.id);
 if(drag?.kind==='guide'&&drag.valid)rows.push({id:drag.id,axis:drag.axis,value:drag.value,ghost:true});
 const lines=rows.map(g=>{
  const x1=g.axis==='x'?g.value:0,x2=g.axis==='x'?g.value:w,y1=g.axis==='y'?g.value:0,y2=g.axis==='y'?g.value:h,
   attrs=' x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" vector-effect="non-scaling-stroke"';
  return '<g><line class="v83-reference-line"'+attrs+'/>'+(g.ghost?'':'<line data-mark-guide-id="'+esc(g.id)+'" class="v83-reference-hit"'+attrs+'/>')+'</g>';
 });
 svg.insertAdjacentHTML('beforeend','<g class="ui-only" data-mark-reference-lines aria-hidden="true">'+lines.join('')+'</g>');
}
function paintRulersV83(){
 if(!host?.isConnected||!rulersVisibleV83)return;
 const frame=host.querySelector('[data-mark-stage-frame]'),docSvg=host.querySelector('[data-mark-board] svg');if(!frame||!docSvg)return;
 const f=frame.getBoundingClientRect(),r=docSvg.getBoundingClientRect(),ww=doc.artboard.width,hh=doc.artboard.height;
 for(const axis of ['x','y']){
  const bar=host.querySelector('[data-mark-ruler="'+axis+'"]'),b=bar.getBoundingClientRect(),horizontal=axis==='x',scale=horizontal?r.width/ww:r.height/hh,offset=horizontal?r.left-b.left:r.top-b.top;
  const size=horizontal?b.width:b.height;if(!size||!scale)continue;
  bar.setAttribute('viewBox','0 0 '+b.width+' '+b.height);
  const nodes=[];
  for(const t of rulerTicksV83(horizontal?ww:hh,scale)){
   const p=offset+t.value*scale;if(p<0||p>size)continue;
   nodes.push(horizontal?'<path d="M'+p+' 23v-'+(t.major?8:3)+'"/>':'<path d="M23 '+p+'h-'+(t.major?8:3)+'"/>');
   if(t.major)nodes.push(horizontal?'<text x="'+(p+2)+'" y="10">'+t.value+'</text>':'<text transform="translate(9 '+(p-2)+') rotate(-90)">'+t.value+'</text>');
  }
  bar.innerHTML=nodes.join('');
 }
}
function openGuidesV83(){
 const d=dialogShell('当前画板参考线','<p>参考线仅供对齐，不会打印或出现在导出文件。拖动标尺可创建，或在此输入精确毫米位置。隐藏标尺不改变吸附设置，可用智能吸附开关控制。</p><form data-guide-add class="v83-guide-form"><label>方向<select name="axis"><option value="x">垂直线 · X</option><option value="y">水平线 · Y</option></select></label><label>位置 · mm<input name="value" type="number" step=".001" min="0" required value="10"></label><button type="submit" class="primary">添加参考线</button></form><div data-guide-list></div><p data-guide-status role="status"></p>');
 const msg=e=>{d.querySelector('[data-guide-status]').textContent=String(e.message||e);};
 const show=()=>{
  const rows=markGuidesV83(doc);d.querySelector('[data-guide-list]').innerHTML=rows.map(g=>'<form class="v83-guide-row" data-guide-id="'+esc(g.id)+'"><label>'+ (g.axis==='x'?'X · 垂直':'Y · 水平')+'<input name="value" type="number" step=".001" min="0" value="'+g.value+'" required></label><button type="submit">应用</button><button type="button" data-guide-remove>移除</button></form>').join('')||'<p>当前画板尚无参考线。</p>';
  d.querySelectorAll('[data-guide-id]').forEach(form=>{const g=rows.find(g=>g.id===form.dataset.guideId);form.onsubmit=e=>{e.preventDefault();try{commit(updateMarkGuideV83(doc,{...g,value:Number(form.elements.value.value)}));show();msg('参考线已更新。');}catch(e){msg(e);}};form.querySelector('[data-guide-remove]').onclick=()=>{try{commit(updateMarkGuideV83(doc,{id:g.id,remove:true}));show();msg('已移除参考线。');}catch(e){msg(e);}};});
 };
 d.querySelector('[data-guide-add]').onsubmit=e=>{e.preventDefault();try{const f=new FormData(e.target);commit(updateMarkGuideV83(doc,{id:'guide-'+uid(),axis:f.get('axis'),value:Number(f.get('value'))}));setRulersV83(true);show();msg('已添加参考线。');}catch(e){msg(e);}};show();return d;
}
function startGuideV83(e,source,axis,id='guide-'+uid(),value=null){
 if(drag||e.button!==0)return;e.preventDefault();source.setPointerCapture?.(e.pointerId);
 drag={kind:'guide',id,axis,source,pointerId:e.pointerId,value,valid:Number.isFinite(value),moved:false,startValue:value};
 host.querySelector('[data-mark-stage]').focus({preventScroll:true});moveGuideV83(e);
}
function moveGuideV83(e){
 if(drag?.kind!=='guide'||e.pointerId!==drag.pointerId)return;
 const p=point(e),q=drag.axis==='x'?p.x:p.y,max=drag.axis==='x'?doc.artboard.width:doc.artboard.height;
 const inside=p.x>=0&&p.x<=doc.artboard.width&&p.y>=0&&p.y<=doc.artboard.height;
 drag.valid=inside;drag.value=Math.round(q*(e.shiftKey?1:1000))/(e.shiftKey?1:1000);
 drag.value=Math.max(0,Math.min(max,drag.value));drag.moved=true;drawReferencesV83();
 showGesture(inside?(drag.axis.toUpperCase()+' · '+formatMm(drag.value)):'拖到画板内创建参考线');
}
function finishGuideV83(e){
 if(drag?.kind!=='guide'||e.pointerId!==drag.pointerId)return;
 const d=drag;drag=null;try{if(d.source.hasPointerCapture?.(d.pointerId))d.source.releasePointerCapture(d.pointerId);}catch{}showGesture();
 if(d.valid&&d.moved&&d.value!==d.startValue)safely(()=>commit(updateMarkGuideV83(doc,{id:d.id,axis:d.axis,value:d.value})));else renderBoard();
}
function formatMm(n){return Number(n.toFixed(3))+' mm';}
function markAutoNoticeV114(e){return '已在安全空位添加 · X '+formatMm(e.x)+' / Y '+formatMm(e.y)+' · 占位间隔 ≥ 3 mm';}
function showGesture(value=''){const t=host?.querySelector('[data-mark-gesture]');if(t)t.textContent=value;}
function updateViewTool(){if(!host?.isConnected)return;const stage=host.querySelector('[data-mark-stage]');stage.dataset.viewTool=spacePan||viewTool==='pan'?'pan':'select';for(const b of host.querySelectorAll('[data-mark-view-tool]'))b.setAttribute('aria-pressed',String(b.dataset.markViewTool===viewTool));}
function setViewTool(tool){viewTool=tool;spacePan=false;cancelDrag();updateViewTool();}
function zoomAt(next,clientX,clientY){
 if(!host?.isConnected||drag)return;const stage=host.querySelector('[data-mark-stage]'),svg=stage.querySelector('svg'),frame=stage.getBoundingClientRect(),x=Number.isFinite(clientX)?clientX:frame.left+frame.width/2,y=Number.isFinite(clientY)?clientY:frame.top+frame.height/2;
 const pt=point({clientX:x,clientY:y}),target=Math.min(3,Math.max(.12,next));if(Math.abs(target-zoom)<1e-6)return;
 zoom=target;fitModeV94=false;renderBoard();const r=stage.querySelector('svg').getBoundingClientRect();stage.scrollLeft+=r.left+pt.x/doc.artboard.width*r.width-x;stage.scrollTop+=r.top+pt.y/doc.artboard.height*r.height-y;renderToolbar();
}
function openShortcutHelp(){
 const rows=[['V / H','选择 / 手形工具'],['空格 + 拖动','临时平移画布（松开恢复）'],['Ctrl / Cmd + 滚轮','围绕光标缩放'],['+ / − / 0','放大 / 缩小 / 适合窗口'],['Shift / Ctrl / Cmd + 点击','添加或移除多选对象'],['Shift + 拖动','沿水平或垂直轴移动'],['Alt + 拖动','临时关闭边缘与网格吸附'],['Shift + 角点拖动','等比例缩放；图片及编码默认保持比例'],['旋转柄 + 拖动 / Shift','围绕对象中心旋转；Shift 吸附15°，越界不提交'],['R / [ / ]','选中支持对象时定位角度；[ / ] 微调±1°，Shift ±15°'],['方向键 / Shift + 方向键','精确移动 1 / 10 px（96 dpi）'],['Ctrl / Cmd + A / D','选择全部未锁定对象 / 重复'],['Ctrl / Cmd + H','查找与替换文字 / 毫米字号'],['Ctrl / Cmd + C / V','复制 / 粘贴唛头对象'],['Ctrl / Cmd + [ / ]','下移 / 上移一层'],['拖动标尺','建立非打印参考线；Shift 吸附整数毫米'],['Ctrl / Cmd + Z / Y','撤销 / 重做（Shift + Ctrl / Cmd + Z 也可）'],['Delete / Esc','删除选中对象 / 取消拖动或清空选择'],['Ctrl / Cmd + S','保存项目']];
 return dialogShell('画布操作与快捷键','<p>这些工具均可免费使用；平移、缩放、选择和吸附预设不会增加设计的撤销记录。</p><dl class="v83-shortcuts">'+rows.map(([k,v])=>'<dt><kbd>'+esc(k)+'</kbd></dt><dd>'+esc(v)+'</dd>').join('')+'</dl>');
}
function markPlacementV82(b,rows,exclude,dx,dy,skip=false,lockedAxis=null){
 const {width:w,height:h}=doc.artboard,targets=markTargetsV83(rows,exclude);
 return solvePlacementV82(b,targets,dx,dy,{enabled:smartV77&&!skip,grid:snap&&!skip?10:0,tolerance:6*PX_MM_V77/zoom,lockedAxis,limits:{x:[-b.x,Math.max(-b.x,w-b.x-b.w)],y:[-b.y,Math.max(-b.y,h-b.y-b.h)]}});
}
function rotateSelectionCandidateV99(original,id,angle){
 const el=original.elements.find(e=>e.id===id);
 if(!el||el.locked||el.hidden||!markRotationEligibleV99(el))throw new Error('请选择单个可见、未锁定且支持原生旋转的对象。');
 const placed=rotateMarkElementV99(el,angle,original.artboard);
 // Record patch ensures actual native font readiness and supported print behavior.
 const next=patchStandaloneElementV67(original,id,{r:placed.r});
 const checked=next.elements.find(e=>e.id===id);
 if(!markBoundsInsideV99(markSafeBoundsV99(checked),next.artboard))throw new Error('旋转后的画布占位超出画布，请调整位置或尺寸。');
 return next;
}
function rotateSelectedV99(angle){
 const e=selected();if(selectionIds.length!==1||!e||e.locked||!markRotationEligibleV99(e))throw new Error('请选择单个可见、未锁定且支持原生旋转的对象。');
 const r=normalizeMarkAngleV99(angle);if(r===normalizeMarkAngleV99(Number(e.r||0)))return;
 cancelDrag();commit(rotateSelectionCandidateV99(doc,e.id,r));toast('对象角度 '+markAngleLabelV99(r));
}
const rotationFontWarmV99=new WeakSet();
function warmRotationFontsV99(snapshot=doc){
 const managed=Boolean(masterMarkFixedVariablesV100(snapshot)),rows=snapshot.elements.filter(e=>(e.r||managed||e.textStyleV76?.colorLinkV104||e.textRunsV77?.some(r=>r.colorLinkV104))&&['text','notice'].includes(e.type)&&e.fontIdV74);
 if(!rows.length||rotationFontWarmV99.has(snapshot))return;
 const missing=rows.some(e=>!getFontV74(e.fontIdV74,fontWeightV79(e),e.textStyleV76)||(e.textRunsV77||[]).some(r=>!getFontV74(r.fontId,fontWeightV79(r),r)));
 if(!missing)return;rotationFontWarmV99.add(snapshot);
 prepareFontsV74(snapshot).then(()=>{if(doc===snapshot&&host?.isConnected&&!drag){renderBoard();renderToolbar();}}).catch(error=>{if(doc===snapshot&&host?.isConnected)toast(error.message);}).finally(()=>rotationFontWarmV99.delete(snapshot));
}
function commit(next,{selection:ids,snapInsertion=false}={}){
 if(snapInsertion){
  const el=next.elements.find(e=>e.id===next.selectedId);
  if(el&&!el.locked&&!doc.elements.some(e=>e.id===el.id)&&!['barcode-qr-group','generated-code'].includes(el.type)){
   const d=markPlacementV82(el,visibleMarkElementsV67(doc),[],0,0);
   if(markOutlineStrokeV100(el)){const b=markSafeBoundsV99(el),{width,height}=next.artboard;d.dx=Math.max(-b.x,Math.min(width-b.right,d.dx));d.dy=Math.max(-b.y,Math.min(height-b.bottom,d.dy));}
   el.x+=d.dx;el.y+=d.dy;
  }
 }
 next=syncMarkFacesV74(next);
 validateMarkDocumentV67(next);
 if(JSON.stringify(next)===JSON.stringify(doc)){render();return clone(doc);}
 const previous=doc,previousIds=selectionIds;
 doc=clone(next);normalizeSelection(ids??(next.projectId!==previous.projectId||next.selectedId!==previous.selectedId?[next.selectedId]:selectionIds));
 try{store();}catch(e){doc=previous;selectionIds=previousIds;render();throw new Error('本地空间不足，未保存这次修改。请下载项目 JSON 后减少图片。');}
 history=history.slice(0,index+1);history.push(clone(doc));index++;render();warmRotationFontsV99();return clone(doc);
}
function safely(fn){try{return fn();}catch(error){toast(error.message);const err=host?.querySelector('[data-mark-error]');if(err)err.textContent=error.message;return null;}}
function faceViewKeyV89(s){return JSON.stringify([s.projectId,s.activeMarkFaceV74||'front',s.artboard.width,s.artboard.height]);}
function rememberFaceViewV89(){const stage=host?.isConnected&&host.querySelector('[data-mark-stage]');if(!stage)return;faceViewsV89.set(faceViewKeyV89(doc),{zoom,fitted:fitModeV94,x:stage.scrollLeft,y:stage.scrollTop});if(faceViewsV89.size>30)faceViewsV89.delete(faceViewsV89.keys().next().value);}
function restoreFaceViewV89(){const stage=host?.isConnected&&host.querySelector('[data-mark-stage]');if(!stage)return;const v=faceViewsV89.get(faceViewKeyV89(doc));if(!v||v.fitted){fit();return;}fitModeV94=false;zoom=v.zoom;renderBoard();stage.scrollLeft=v.x;stage.scrollTop=v.y;renderToolbar();}
function navigateMarkFaceV89(face){
 if(face===doc.activeMarkFaceV74)return clone(doc);cancelDrag();rememberFaceViewV89();const previous=doc,previousIds=selectionIds;doc=syncMarkFacesV74(switchMarkFaceV74(doc,face,setMarkArtboardV67));normalizeSelection([doc.selectedId]);
 try{store();render();restoreFaceViewV89();warmRotationFontsV99();return clone(doc);}catch(e){doc=previous;selectionIds=previousIds;render();restoreFaceViewV89();throw Error('无法保存当前导航状态，请先下载项目备份。');}
}
function historyStep(delta){const next=index+delta;if(next<0||next>=history.length)return;cancelDrag();rememberFaceViewV89();const previous=doc,previousIds=selectionIds,oldKey=faceViewKeyV89(doc);doc=clone(history[next]);
 // The active face is navigation, not a design change. If the project is the
 // same, restore the real two-face document while keeping the viewed face.
 if(doc.projectId===previous.projectId&&doc.activeMarkFaceV74!==previous.activeMarkFaceV74)doc=switchMarkFaceV74(doc,previous.activeMarkFaceV74,setMarkArtboardV67);
 normalizeSelection(doc.projectId===previous.projectId&&markSelectionV68(doc,selectionIds).length?selectionIds:[doc.selectedId]);try{store();index=next;render();if(oldKey!==faceViewKeyV89(doc))restoreFaceViewV89();warmRotationFontsV99();}catch(e){doc=previous;selectionIds=previousIds;render();restoreFaceViewV89();toast('无法保存撤销结果，请先下载备份。');}}
function markSymbolTargetV95(){const face=MARK_FACES_V74.find(f=>f.id===doc.activeMarkFaceV74);return (face?.label||'当前唛头')+' · '+doc.artboard.width+' × '+doc.artboard.height+' mm';}
function openMarkSymbolsV95(options={}){
 cancelDrag();return openSymbolGalleryV95({...options,
  onOperations:anchor=>openStampsV110(anchor),targetLabel:markSymbolTargetV95(),getContext:()=>faceViewKeyV89(doc),
  onInsert:(id,params)=>insert(id,null,params,false,{strict:true}),
  onInsertPersonal:record=>{const next=addPersonalHandlingV96(doc,record,{panelId:'label'}).state;next.schema=doc.schema;inspectorTab='object';commit(next);toast('已插入本机私有图标');return true;},
  onClose:issued=>{if(issued)requestAnimationFrame(()=>host?.querySelector('[data-mark-stage]')?.focus({preventScroll:true}));}
 });
}
function openStampsV110(anchor,mode='insert'){cancelDrag();return openOperationStampsV110({anchor,mode,state:()=>doc,selection:()=>[...selectionIds],commit:(next,ids)=>{inspectorTab='object';commit(next,{selection:ids});toast('作业图章已更新；一次撤销恢复。');}});}
function openMarkMotifsV92(){cancelDrag();return openMotifLibraryV92({mode:'marks',getState:()=>syncMarkFacesV74(doc),getSelection:()=>[...selectionIds],commit:(next,options)=>{inspectorTab='object';return commit(next,options);},status:toast});}
function openReusableBlocksV89(){cancelDrag();return openMarkBlocksV89({getState:()=>syncMarkFacesV74(doc),getSelection:()=>[...selectionIds],commit:(next,options)=>{inspectorTab='object';return commit(next,options);},toast});}
function getLibrary(){const values=JSON.parse(localStorage.getItem(LIBRARY)||'{}');if(!values||typeof values!=='object'||Array.isArray(values))throw new Error('唛头项目索引无效。');return values;}
function saveProject(copy=false){const items=getLibrary(),next=clone(doc);if(copy)next.projectId=`mark-${uid()}`;next.savedAt=new Date().toISOString();items[next.projectId]=next;localStorage.setItem(LIBRARY,JSON.stringify(items));if(copy)commit(next);toast('唛头项目已保存');return next;}
function preserve(){saveProject();}
function closeDialog(dialog){dialog.boxstudioRestore?.();dialog.boxstudioRestore=null;dialog.close();dialog.remove();}
function dialogShell(title,content){const d=document.createElement('dialog');d.className='v67-dialog';d.innerHTML=`<header><div><span class="v67-eyebrow">SHIPPING MARK STUDIO</span><h2>${title}</h2></div>${button('data-close','', 'close','aria-label="关闭窗口"')}</header>${content}`;document.body.append(d);d.querySelector('[data-close]').onclick=()=>closeDialog(d);d.addEventListener('cancel',e=>{e.preventDefault();closeDialog(d);});d.showModal();return d;}
function openProjects(){
 const items=safely(getLibrary);if(!items)return;
 const d=dialogShell('我的唛头项目',`<form data-rename><label>项目名称<input name="projectName" value="${esc(doc.projectName)}" maxlength="160" required></label><button type="submit">重命名</button></form><div class="v67-dialog-actions">${button('data-save','保存项目','save')}${button('data-copy','另存副本','copy')}${button('data-v107-versions','本机版本簿','folder')}${button('data-v81-package','完整项目包 · ZIP','folder')}${button('data-json','下载 JSON','download')}${button('data-import','打开 JSON','folder')}<input type="file" data-file accept=".json,application/json" hidden></div><p role="status" data-result>自动保存在当前浏览器。换设备请使用完整项目包；JSON 不含校验原文件。</p><section class="v67-project-list">${Object.values(items).length?Object.values(items).sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt))).map(x=>`<article><div>${iconV67('label')}<span><b>${esc(x.projectName)}</b><small>${x.artboard.width} × ${x.artboard.height} mm · ${x.elements.length} 个对象</small></span></div><button data-open="${esc(x.projectId)}">打开</button></article>`).join(''):'<div class="v67-empty">'+iconV67('folder',32)+'<b>保存第一个唛头项目</b><p>模板、变量和排版会一起保留。</p></div>'}</section>`);
 d.dataset.v67MarkProjects='true';
 const fail=e=>d.querySelector('[data-result]').textContent=e.message;
 d.querySelector('[data-rename]').onsubmit=e=>{e.preventDefault();try{const next=clone(doc);next.projectName=new FormData(e.target).get('projectName').trim();if(!next.projectName)throw new Error('请填写项目名称。');commit(next);d.querySelector('[data-result]').textContent='名称已更新。';}catch(e){fail(e);}};
 for(const [attr,copy]of[['data-save',false],['data-copy',true]])d.querySelector(`[${attr}]`).onclick=()=>{try{saveProject(copy);closeDialog(d);openProjects();}catch(e){fail(e);}};
 d.querySelector('[data-v107-versions]').onclick=async()=>{const {openProjectVersionsV107}=await import('./projectVersionsUiV107.js');closeDialog(d);openProjectVersionsV107('marks');};
 d.querySelector('[data-v81-package]').onclick=async()=>{const {openProjectPackageV81}=await import('./projectPackageUiV81.js');closeDialog(d);openProjectPackageV81();};
 d.querySelector('[data-json]').onclick=()=>downloadText('boxstudio-mark.json',JSON.stringify(doc,null,2),'application/json');
 d.querySelector('[data-import]').onclick=()=>d.querySelector('[data-file]').click();
 d.querySelector('[data-file]').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>8*1024*1024)throw new Error('唛头项目文件不能超过 8 MB。');const next=parseMarkDocumentV67(await file.text());preserve();commit(next);fit();closeDialog(d);toast('独立唛头项目已打开');}catch(e){fail(e);}};
 d.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{try{const next=parseMarkDocumentV67(JSON.stringify(items[b.dataset.open]));preserve();commit(next);fit();closeDialog(d);}catch(e){fail(e);}});
}
async function exportPng(dpi){await prepareFontsV74(doc);if(dpi<300&&doc.elements.some(e=>e.type==='barcode-qr-group'&&!e.hidden))throw new Error('含条码 / QR 的 PNG 至少需要 300 DPI。');const w=Math.round(doc.artboard.width/25.4*dpi),h=Math.round(doc.artboard.height/25.4*dpi);if(w*h>40e6)throw new Error('此尺寸的 PNG 超过 4000 万像素，请使用 300 DPI 或矢量 SVG。');const url=URL.createObjectURL(new Blob([buildMarkSvgV67(doc)],{type:'image/svg+xml'}));try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;canvas.getContext('2d').drawImage(img,0,0,w,h);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw new Error('PNG 生成失败。');downloadBytes(`boxstudio-${doc.activeMarkFaceV74==='side'?'side-':''}mark-${dpi}dpi.png`,withPngDpiV70(new Uint8Array(await blob.arrayBuffer()),dpi),'image/png');return{width:w,height:h};}finally{URL.revokeObjectURL(url);}}
function openExport(){
 const p=markPreflightV67(doc),pdf=markPreflightV67(doc,{pdf:true}),master=Boolean(masterMarkFixedVariablesV100(doc)),d=dialogShell('导出唛头',`<p class="v74-export-face">当前画板：${doc.activeMarkFaceV74==='side'?'侧唛':'正唛'} · JSON 包含两面</p><div class="v67-export-meta"><b>${doc.artboard.width} × ${doc.artboard.height} mm</b><span>${visibleMarkElementsV67(doc).length} 个可见对象</span></div>${markGateHtmlV100(p,pdf,{master})}<div class="v67-export-options">${button('data-export="pdf"','PDF · 1:1 印刷','file')}${button('data-export="svg"','SVG · 矢量编辑','dieline')}${button('data-export="png"','PNG · 高清图片','image')}${button('data-export="json"','JSON · 项目备份','folder')}${button('data-export="both"','正唛 + 侧唛 · ZIP','folder')}</div><label class="v67-dpi">PNG 分辨率<select data-dpi><option>300</option><option>600</option></select><span>DPI</span></label><details><summary>自定义 TTF 字体</summary><p>内置中英文字体可在对象属性中选择，并自动用于矢量导出。也可加载含所需字符的 TTF 字体后，PDF 文字将转为矢量轮廓。字体仅在本次浏览器会话使用。</p><input data-font type="file" accept=".ttf"><small data-font-name>${esc(userTtfInfo()?.name||'未加载 TTF 字体')}</small></details><p role="status" data-result></p>`);
 d.dataset.v67Export='true';
 for(const b of d.querySelectorAll('[data-export]'))if(b.dataset.export!=='json'){b.setAttribute('aria-describedby','v100-gate-summary');b.dataset.v100Gate=String(['pdf','both'].includes(b.dataset.export)?!pdf.ok:!p.ok);}
 for(const issue of d.querySelectorAll('[data-v100-issue-jump]'))issue.onclick=()=>safely(()=>{
  const face=issue.dataset.v100IssueFace,element=issue.dataset.v100IssueElement;closeDialog(d);
  if(['front','side'].includes(face)&&face!==doc.activeMarkFaceV74)navigateMarkFaceV89(face);
  if(element&&visibleMarkElementsV67(doc).some(e=>e.id===element)){select(element);host.querySelector('[data-mark-inspector]')?.scrollIntoView({block:'nearest'});toast('已定位实际检查对象。');}
  else{inspectorTab='data';renderInspector();host.querySelector('[data-mark-inspector]')?.scrollIntoView({block:'nearest'});}
 });
 d.querySelector('[data-font]').onchange=async e=>{try{const file=e.target.files[0];if(file.size>20*1024*1024)throw new Error('字体不能超过 20 MB。');loadUserTtf(await file.arrayBuffer(),file.name);d.querySelector('[data-font-name]').textContent=file.name;d.querySelector('[data-result]').textContent='字体已加载。';}catch(e){d.querySelector('[data-result]').textContent=e.message;}};
 d.querySelectorAll('[data-export]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await prepareFontsV74(doc);const type=b.dataset.export;if(type!=='json'){const report=markPreflightV67(doc,{pdf:type==='pdf'});if(!report.ok)throw new Error(report.errors.map(x=>x.message).join('\n'));}if(type==='both'){const files=[];for(const face of MARK_FACES_V74){const state=switchMarkFaceV74(doc,face.id,setMarkArtboardV67);await prepareFontsV74(state);const report=markPreflightV67(state,{pdf:true});if(!report.ok)throw new Error(face.label+'：'+report.errors.map(x=>x.message).join('；'));files.push({name:face.id+'-mark.svg',bytes:buildMarkSvgV67(state)},{name:face.id+'-mark.pdf',bytes:buildMarkPdfV67(state)});}if(MARK_FACES_V74.some(face=>doc.markFacesV74[face.id].elements.some(e=>e.patternIdV76)))files.push({name:'pattern-attribution.txt',bytes:'Hero Patterns by Steve Schoger\nhttps://heropatterns.com/\nCC BY 4.0: https://creativecommons.org/licenses/by/4.0/\nBoxStudio adapts colors, repetition and print curves. Keep this credit when sharing.\n'});files.push({name:'mark-project.json',bytes:JSON.stringify(syncMarkFacesV74(doc),null,2)});downloadBytes('boxstudio-front-and-side-marks.zip',zipStoredV74(files),'application/zip');}if(type==='pdf')downloadBytes(doc.activeMarkFaceV74==='side'?'boxstudio-side-mark-1to1.pdf':'boxstudio-mark-1to1.pdf',buildMarkPdfV67(doc),'application/pdf');if(type==='svg')downloadText(doc.activeMarkFaceV74==='side'?'boxstudio-side-mark.svg':'boxstudio-mark.svg',buildMarkSvgV67(doc),'image/svg+xml');if(type==='json')downloadText('boxstudio-mark.json',JSON.stringify(doc,null,2),'application/json');if(type==='png')await exportPng(Number(d.querySelector('[data-dpi]').value));d.querySelector('[data-result]').textContent='文件已生成并下载。';}catch(e){d.querySelector('[data-result]').textContent=e.message;}finally{b.disabled=false;}});
}
function fieldsHtml(){const fixed=masterMarkFixedVariablesV100(doc)||{};return [...MARK_FIELDS_V66,...Object.keys(doc.variables).filter(k=>!MARK_FIELDS_V66.some(([name])=>name===k)&&['customer','orderNo','batch','color','size','quantity','storage','warehouse','port','series'].includes(k)).map(k=>[k,({customer:'客户名称',orderNo:'订单编号',batch:'生产批次',color:'颜色',size:'尺码',quantity:'产品数量',storage:'储存信息',warehouse:'库位',port:'目的港',series:'产品系列'})[k]])].map(([key,label])=>{const units=key==='weightUnit'?['KG','LBS']:key==='dimensionUnit'?['MM','CM','INCH']:null,managed=Object.hasOwn(fixed,key);return`<label><span>${label}${managed?'<span class="v100-fixed-label" title="所选生产模板规则固定">固定</span>':''}</span>${units?`<select name="${key}" ${managed?'disabled data-v100-master-fixed="'+key+'"':''}>${units.map(v=>`<option ${v===doc.variables[key]?'selected':''}>${v}</option>`).join('')}</select>`:`<input name="${key}" value="${esc(doc.variables[key])}" ${managed?'readonly aria-readonly="true" data-v100-master-fixed="'+key+'"':''} ${['nw','gw','length','width','height','packageIndex','packageCount'].includes(key)?'inputmode="decimal"':''}>`}</label>`;}).join('');}
function selectionActionsHtml(list){
 const locked=list.some(e=>e.locked),allLocked=list.every(e=>e.locked);
 return `<div class="v67-object-actions">${list.length&&list.every(e=>e.type==='icon')?button('data-v110-replace-stamp','原位换图','mark',locked?'disabled':'title="仅替换所选图标，保留版位"'):''}${button('data-object="duplicate"','重复','copy','title="在当前画板重复 (Ctrl/Cmd+D)"')}${button('data-object="delete"','删除','trash',locked?'disabled':'')}${button('data-object="lock"',allLocked?'解锁':'锁定',allLocked?'unlock':'lock')}</div>`;
}
function openMarkArrayV93(){cancelDrag();return openRepeatGridV93({state:()=>doc,ids:()=>[...selectionIds],commit:(next,opts)=>{inspectorTab='object';commit(next,{selection:opts.selection});toast(opts.tip);}});}
function openMarkSpacingV91(){const rotated=selection().some(e=>Number(e.r||0)!==0),d=openPrecisionSpacingV91({state:()=>doc,ids:()=>[...selectionIds],commit:next=>{commit(next,{selection:[...selectionIds]});toast('已应用精确净间距；一次撤销恢复。');}});if(rotated)d?.querySelector('.v91-help')?.append(' 唛头角度对象使用轴向声明外接框测量；安全范围校验采用保守完整图文占位。');return d;}
function layoutHtml(list){
 const blocked=list.some(e=>e.locked),target=list.length>1||alignTarget==='board'?alignTarget:'safe';
 const directions=[['left','左对齐','alignLeft'],['center','水平居中','alignCenter'],['right','右对齐','alignRight'],['top','顶对齐','alignTop'],['middle','垂直居中','alignMiddle'],['bottom','底对齐','alignBottom']];
 return `<section class="v68-layout" aria-label="对齐与分布"><div class="v67-section-head"><b>对齐与分布</b><small>${list.length} 个对象</small></div><label>对齐范围<select data-mark-align-target><option value="selection" ${target==='selection'?'selected':''} ${list.length<2?'disabled':''}>所选对象范围</option><option value="key" ${target==='key'?'selected':''} ${list.length<2?'disabled':''}>关键对象（当前选中项）</option><option value="board" ${target==='board'?'selected':''}>整个画布</option><option value="safe" ${target==='safe'?'selected':''}>画布安全区 · 8 mm</option></select></label>${target==='key'?'<label>固定关键对象<select data-mark-key-object>'+list.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===doc.selectedId?'selected':'')+'>'+esc(objectLabel(e))+'</option>').join('')+'</select></label><small>紫色边框表示不参与移动的参考对象。</small>':''}<div class="v68-align-buttons" role="group" aria-label="对齐操作">${directions.map(([direction,label,icon])=>button(`data-mark-align="${direction}"`,'',icon,`aria-label="${label}" title="${label}" ${blocked?'disabled':''}`)).join('')}</div><div class="v68-distribute-buttons">${button('data-mark-distribute="x"','水平等间距','distributeX',blocked||list.length<3?'disabled':'')}${button('data-mark-distribute="y"','垂直等间距','distributeY',blocked||list.length<3?'disabled':'')}</div>${button('data-v91-mark-inspector','精确间距 · 实时预览','distributeX',list.length<2?'disabled':'')}${button('data-v93-mark-inspector','精确阵列复制','grid',!list.length?'disabled':'')}<small>拖动时对齐边缘、中心和等间距。按住 Alt 暂停吸附。分布保留两端。</small>${list.some(e=>Number(e.r||0))?'<small class="v99-transform-note">旋转对象对齐/间距按轴向声明外接框，不等于墨迹。安全范围与阵列采用保守完整图文占位。</small>':''}<label class="v67-check v68-snap"><input data-mark-snap type="checkbox" ${snap?'checked':''}>拖动时吸附 10 mm 网格</label>${blocked?'<p class="v68-locked-note">所选对象包含锁定图层，解锁后可修改排版。绑定的运输数据仍会同步。</p>':''}</section>`;
}
function selectionPropertiesHtml(list){
 const b=markBoundsV68(list),locked=list.filter(e=>e.locked).length;
 return `<section class="v68-selection-summary"><div class="v67-section-head"><b>已选择 ${list.length} 个对象</b><small>${locked?`${locked} 个已锁定`:'整体排版'}</small></div><dl><div><dt>X / Y</dt><dd>${b.x.toFixed(1)} / ${b.y.toFixed(1)} mm</dd></div><div><dt>整体宽 / 高</dt><dd>${b.w.toFixed(1)} / ${b.h.toFixed(1)} mm</dd></div></dl><p>拖动任一选中对象可整体移动；空白处拖动可框选。</p></section><form data-mark-move><fieldset ${locked?'disabled':''}><div class="v67-fields"><label>水平移动 · mm<input name="dx" type="number" value="0" step="0.5" required></label><label>垂直移动 · mm<input name="dy" type="number" value="0" step="0.5" required></label></div><button type="submit">移动所选对象</button></fieldset></form>${selectionActionsHtml(list)}${layoutHtml(list)}`;
}
const symbolNameV96=e=>e.icon==='personal-v96'?(e.personalHandlingV96?.name||e.name||'我的唛头图标'):(handlingSymbolV72(e.icon)?.label||preview37RecordV109(e.icon)?.label||e.name||'运输标识');
function symbolFieldsV72(e){if(e.type!=='icon')return'';const p=handlingParamsV72(e),labels={stackLimit:'堆码层数上限 · 含底箱',stackHeight:'最大堆码高度 · m',stackWeight:'上部堆码重量上限 · kg',temperatureMin:'最低温度 · °C',temperatureMax:'最高温度 · °C'};return`<div class="v72-symbol-fields">${Object.entries(p).map(([key,value])=>`<label>${labels[key]}<input name="${key}" type="number" step="${key==='stackHeight'?.1:1}" value="${value}" required></label>`).join('')}</div>${Object.keys(p).length?'<p class="v72-symbol-note">填写实际确认的储运限制。图形中的数值会同步到 SVG、PDF 和 3D。</p>':''}`;}
function codeFieldsV72(e){return e.type!=='generated-code'?'':`<label>编码类型<select name="codeType">${CODE_TYPES_V72.map(t=>`<option value="${t.id}" ${t.id===e.codeType?'selected':''}>${t.label}</option>`).join('')}</select></label><label>编码内容<textarea name="codeValue" rows="4" maxlength="2048">${esc(e.codeValue)}</textarea></label><label class="v67-check"><input name="codeShowText" type="checkbox" ${e.codeShowText!==false?'checked':''}>显示条码下方文字</label><p class="v72-symbol-note">可直接修改内容。模块和静区随尺寸重算，过密的编码不能应用。</p>`;}
function propertiesHtml(){const e=selected(),list=selection();if(list.length>1)return selectionPropertiesHtml(list);if(!e)return`<div class="v67-empty">${iconV67('select',32)}<b>选择一个对象</b><p>在画布或图层中选择后，调整位置、尺寸和内容。</p></div>`;return`<form data-mark-properties><fieldset ${e.locked?'disabled':''}><div class="v67-section-head"><b>${esc(e.type==='barcode-qr-group'?'条码 + QR 组合':e.type==='text'?'变量文字':e.type==='icon'?symbolNameV96(e):e.type==='generated-code'?codeTypeV72(e.codeType).label:e.type==='notice'?'多包裹提示':e.type==='image'?'图片':e.patternIdV76?'包装底纹':'矩形')}</b><small>局部原始框 · 物理单位 · 精确输入</small></div>${markInspectorTransformV100(e,{linked:proportionLinkedV100})}${e.type==='barcode-qr-group'?`<p class="v67-lock-note">禁止拆分 · 条码与二维码整体等比例缩放</p><label>整体规格<select name="preset" data-barcode-size><option value="250x80" ${e.w===250?'selected':''}>25 × 8 cm · 优先规格</option><option value="200x64" ${e.w===200?'selected':''}>20 × 6.4 cm · 空间不足时</option></select></label><label>条码类型<select name="barcodeType">${['CODE39','EAN13','UPCA','ITF14','GS1_128'].map(t=>`<option ${t===e.barcodeType?'selected':''}>${t}</option>`).join('')}</select></label><label>条码内容<input name="barcodeValue" value="${esc(e.barcodeValue)}"></label><label>QR 内容<input name="qrValue" value="${esc(e.qrValue)}"></label>`:''}${e.assetIdV74?`<label>素材颜色<input type="color" name="fillColor" value="${e.fillColor||'#111111'}"></label>`:''}${symbolFieldsV72(e)}${e.icon==='personal-v96'?'<button type="button" data-v97-project-mark-paint>原生图元颜色 / 节点 / 层序编辑</button>':''}${codeFieldsV72(e)}${['text','notice'].includes(e.type)?`<label>字体 · 免费商用<select name="fontIdV74">${fontOptionsV74(e.fontIdV74)}</select></label><label>文字内容<textarea name="template" rows="4">${esc(e.template)}</textarea></label><div class="v67-fields"><label>字号 · mm<input name="fontSize" type="number" min="1" max="80" step="0.5" value="${e.fontSize}"></label><label class="v67-check"><input name="bold" type="checkbox" ${e.bold?'checked':''}>加粗</label></div><small>使用 {{sku}}、{{crn}} 等变量绑定运输数据。</small>`:''}<p role="alert" data-property-error></p><button class="primary" type="submit">应用对象属性</button></fieldset></form>${selectionActionsHtml(list)}${layoutHtml(list)}`;}
function renderInspector(){if(!host)return;const right=host.querySelector('[data-mark-inspector]');right.innerHTML=`<div class="v67-inspector-tabs" role="tablist" aria-label="唛头检查器"><button role="tab" data-inspector="data" aria-selected="${inspectorTab==='data'}">唛头数据</button><button role="tab" data-inspector="object" aria-selected="${inspectorTab==='object'}">对象属性</button></div><div class="v67-inspector-content">${inspectorTab==='data'?`<div class="v67-section-head"><b>运输与包装信息</b><small>所有绑定位置同步更新</small></div>${masterMarkBadgeV100(masterMarkFixedVariablesV100(doc))}<form data-mark-data><div class="v67-fields">${fieldsHtml()}</div><p role="alert" data-data-error></p><button type="submit" class="primary">应用唛头数据</button></form>`:propertiesHtml()}<details class="v67-artboard-options"><summary>画布尺寸</summary><form data-artboard><div class="v67-fields"><label>宽度 · mm<input name="width" type="number" min="40" max="1500" value="${doc.artboard.width}" required></label><label>高度 · mm<input name="height" type="number" min="30" max="1500" value="${doc.artboard.height}" required></label></div><button type="submit">应用画布尺寸</button><p role="alert" data-size-error></p></form></details><p role="alert" data-mark-error>${esc(startupError)}</p></div>`;
 right.querySelector('[data-v110-replace-stamp]')?.addEventListener('click',e=>openStampsV110(e.currentTarget,'replace'));
 right.querySelectorAll('[data-inspector]').forEach(b=>b.onclick=()=>{inspectorTab=b.dataset.inspector;renderInspector();});
 const data=right.querySelector('[data-mark-data]');if(data)data.onsubmit=e=>{e.preventDefault();try{const patch=Object.fromEntries(new FormData(data)),next=applyMarkDataV66(doc,patch,{syncDimensions:false});for(const [key,value]of Object.entries(patch))if(['customer','orderNo','batch','color','size','quantity','storage','warehouse','port','series'].includes(key))next.variables[key]=String(value).trim();commit(next);toast('唛头数据已同步');}catch(e){data.querySelector('[data-data-error]').textContent=e.message;}};
 const props=right.querySelector('[data-mark-properties]');if(props)bindMarkInspectorV100(props,selected(),doc.artboard,{linked:proportionLinkedV100,onProportion:value=>{proportionLinkedV100=value;}});if(props)props.onsubmit=async e=>{e.preventDefault();try{
  const source=selected(),id=source?.id,face=faceViewKeyV89(doc),signature=JSON.stringify(source);if(!source||source.locked||selectionIds.length!==1)throw new Error('请选择单个未锁定对象。');
  const patch=Object.fromEntries(new FormData(props));if('outlineWidthV100'in patch){if(!String(patch.outlineWidthV100).trim())throw new Error('请输入实体描边毫米数。');patch.outlineStrokeV100=makeMarkOutlineStrokeV100(Number(patch.outlineWidthV100));delete patch.outlineWidthV100;}if(source.type==='barcode-qr-group'){delete patch.w;delete patch.h;}if(source.type==='generated-code')patch.codeShowText=props.elements.codeShowText.checked;if(['text','notice'].includes(source.type)){patch.bold=props.elements.bold.checked;
   // A rotation/size apply must not reset an unchanged rich font's weight or
   // clear runs. Only send fields whose actual values changed.
   if(patch.bold===Boolean(source.bold))delete patch.bold;
   if(patch.fontIdV74===(source.fontIdV74||'system'))delete patch.fontIdV74;
   if(patch.template===source.template)delete patch.template;
   if(Number(patch.fontSize)===source.fontSize)delete patch.fontSize;
  }
  if('r'in patch){if(!markRotationEligibleV99(source)||patch.r.trim()==='')throw new Error('此对象不支持该旋转角度。');patch.r=normalizeMarkAngleV99(Number(patch.r));if(patch.r===0&&(source.r===undefined||source.r===null))delete patch.r;}
  if(patch.fontIdV74||'bold'in patch){const fontId=patch.fontIdV74||source.fontIdV74;if(fontId)await loadFontV74(fontId,'bold'in patch?patch.bold:source.bold,source.textStyleV76);}
  if('r'in patch&&patch.r&&['text','notice'].includes(source.type))await prepareFontsV74({elements:[{...source,...(patch.fontIdV74?{fontIdV74:patch.fontIdV74}:{}),...('bold'in patch?{bold:patch.bold,fontWeightV79:patch.bold?700:400}:{}),...('fontIdV74'in patch&&!('bold'in patch)?{fontWeightV79:source.bold?700:400}:{})}]});
  if(id!==doc.selectedId||face!==faceViewKeyV89(doc)||signature!==JSON.stringify(selected())||selectionIds.length!==1)throw new Error('对象或画板已改变，请重新选择。');
  const next=patchStandaloneElementV67(doc,id,patch),result=next.elements.find(e=>e.id===id);
  if('r'in patch&&patch.r!==normalizeMarkAngleV99(Number(source.r||0))&&!markBoundsInsideV99(markSafeBoundsV99(result),next.artboard))throw new Error('旋转后的画布占位超出画布，请调整位置或尺寸。');
  commit(next);toast('对象属性已更新');
 }catch(e){props.querySelector('[data-property-error]').textContent=e.message;}};
 if(props)for(const b of props.querySelectorAll('[data-v99-angle-button]'))b.onclick=()=>{
  const input=props.elements.r;if(!input||input.disabled)return;
  if(b.dataset.v99AngleButton==='reset')input.value='0';else{if(!input.value.trim()||!Number.isFinite(Number(input.value))){input.reportValidity();return;}input.value=normalizeMarkAngleV99(Number(input.value)+Number(b.dataset.v99AngleButton));}
  props.requestSubmit();
 };
 right.querySelector('[data-v97-project-mark-paint]')?.addEventListener('click',e=>safely(()=>openProjectPersonalPaintV97({getState:()=>clone(doc),getSelection:()=>[...selectionIds],commit:next=>commit(next),anchor:e.currentTarget})));
 right.querySelectorAll('[data-object]').forEach(b=>b.onclick=()=>objectAction(b.dataset.object));
 const move=right.querySelector('[data-mark-move]');if(move)move.onsubmit=e=>{e.preventDefault();safely(()=>{const f=new FormData(move);commit(moveMarkSelectionV68(doc,selectionIds,Number(f.get('dx')),Number(f.get('dy'))));toast('所选对象已整体移动');});};
 right.querySelector('[data-mark-align-target]')?.addEventListener('change',e=>{alignTarget=e.target.value;renderBoard();renderInspector();});
 right.querySelector('[data-mark-key-object]')?.addEventListener('change',e=>{doc.selectedId=e.target.value;renderBoard();renderToolbar();});
 right.querySelectorAll('[data-mark-align]').forEach(b=>b.onclick=()=>safely(()=>{const t=right.querySelector('[data-mark-align-target]').value;commit(t==='key'?alignToKeyV82(doc,selectionIds,b.dataset.markAlign,doc.selectedId):alignMarkSelectionV68(doc,selectionIds,b.dataset.markAlign,{target:t==='board'?'safe':t,margin:t==='board'?0:8}));toast('对象已对齐');}));
 right.querySelector('[data-v91-mark-inspector]')?.addEventListener('click',openMarkSpacingV91);right.querySelector('[data-v93-mark-inspector]')?.addEventListener('click',openMarkArrayV93);
 right.querySelectorAll('[data-mark-distribute]').forEach(b=>b.onclick=()=>safely(()=>{commit(distributeMarkSelectionV68(doc,selectionIds,b.dataset.markDistribute));toast('对象已等间距分布');}));
 right.querySelector('[data-mark-snap]')?.addEventListener('change',e=>{snap=e.target.checked;host.querySelector('[data-mark-grid]').checked=grid=snap||grid;renderBoard();});
 right.querySelector('[data-artboard]').onsubmit=e=>{e.preventDefault();try{const f=new FormData(e.target);commit(setMarkArtboardV67(doc,f.get('width'),f.get('height')));fit();}catch(error){right.querySelector('[data-size-error]').textContent=error.message;}};
}
function objectLabel(e){return e.patternIdV76?e.name||e.patternIdV76:e.assetIdV74?e.name||e.assetIdV74:e.type==='text'?e.template.split('\n')[0].replace(/{{(\w+)}}/g,'$1'):e.type==='barcode-qr-group'?'条码 + QR':e.type==='notice'?'多包裹提示':e.type==='generated-code'?codeTypeV72(e.codeType)?.label:e.type==='icon'?symbolNameV96(e):e.type==='image'?e.name:'矩形';}
function renderLibrary(){
 if(!host)return;
 const left=host.querySelector('[data-mark-library]')||document.querySelector('[data-mark-library]');if(!left)return;
 let content='';
 if(libraryTab==='templates'&&doc.activeMarkFaceV74==='side')content=`<p class="v67-layer-hint">仅替换侧唛排版，保留正唛与运输数据。可以撤销。</p><button class="v67-template" data-side-template="standard">${iconV67('label',30)}<span><b>标准侧唛</b><small>箱号 · 重量 · 尺寸 · 搬运标识</small></span></button><button class="v67-template" data-side-template="blank">${iconV67('file',30)}<span><b>空白侧唛</b><small>独立设计，按需要添加文字与编码</small></span></button>`;else if(libraryTab==='templates')content=MARK_TEMPLATES_V67.map(t=>`<button class="v67-template" data-mark-template="${t.id}">${iconV67(t.id==='blank'?'file':'label',30)}<span><b>${t.label}</b><small>${t.hint}</small></span>${iconV67('arrow',16)}</button>`).join('');
 else if(libraryTab==='layers'){
  content='<p class="v67-layer-hint">上方图层显示在下方图层之上。</p>'+[...doc.elements].reverse().map(e=>`<div class="v67-layer ${selectionIds.includes(e.id)?'active':''}"><button data-layer="${esc(e.id)}" aria-pressed="${selectionIds.includes(e.id)}">${iconV67(e.type==='barcode-qr-group'?'barcode':e.type==='image'?'image':e.type==='icon'?'mark':'text',16)}<span>${esc(objectLabel(e))}</span></button><button data-hide="${esc(e.id)}" aria-label="${e.hidden?'显示':'隐藏'} ${esc(objectLabel(e))}" aria-pressed="${Boolean(e.hidden)}">${iconV67(e.hidden?'eyeOff':'eye',16)}</button><button data-layer-lock="${esc(e.id)}" aria-label="${e.locked?'解锁':'锁定'} ${esc(objectLabel(e))}" aria-pressed="${Boolean(e.locked)}">${iconV67(e.locked?'lock':'unlock',16)}</button></div>`).join('');
  content+=doc.elements.length?`<div class="v67-layer-actions">${button('data-object="up"','上移','arrow',!selection().length||selection().some(e=>e.locked)?'disabled':'')}${button('data-object="down"','下移','arrow',!selection().length||selection().some(e=>e.locked)?'disabled':'')}</div>`:'<p class="v67-empty">画布尚无对象。</p>';
 }else if(libraryTab==='symbols')content=`<button type="button" class="v72-open-codes" data-v102-library-strip>${iconV67('layers',20)}<span>编排标识组 · 横排 / 网格</span></button><div data-v73-symbol-library></div>`;else content=`<button class="v72-open-codes" data-v72-generator>${iconV67('barcode',24)}<span>条码 / 二维码生成器</span></button>`+V58_MARK_GROUPS.map(g=>`<section class="v67-components"><h3>${g.label}</h3><div>${g.items.map(id=>`<button data-mark-insert="${id}" draggable="true">${V58_MARK_PRESETS[id].kind==='icon'?`<svg viewBox="0 0 40 40" width="24" height="24" aria-hidden="true">${handlingSvgV72({icon:id,w:40,h:40})}</svg>`:iconV67(id==='barcodeQr'?'barcode':id==='variable'?'var':'text',22)}<span>${V58_MARK_PRESETS[id].label}</span></button>`).join('')}</div></section>`).join('')+`<section class="v67-components"><h3>自由设计</h3><div>${button('data-mark-custom="text"','自定义文字','text')}${button('data-mark-custom="shape"','矩形边框','shape')}${button('data-mark-image','Logo / 图片','image')}</div></section>`;
 left.innerHTML=`<div class="v67-library-head"><span class="v67-eyebrow">MARK LIBRARY</span><h2>设计你的唛头</h2><p>从组件开始，或使用现成模板。单击自动找空位；拖动可自由吸附。</p><button class="v72-open-codes v89-block-launch" data-mark-blocks-library>${iconV67('layers',19)}<span>复用组件块 · 正唛 / 侧唛</span></button><button class="v72-open-codes" data-v92-mark-motifs>${iconV67('shape',19)}<span>原创矢量插画 · 独立部件</span></button></div><div class="v67-library-tabs" role="tablist" aria-label="唛头素材"><button role="tab" data-library-tab="components" aria-selected="${libraryTab==='components'}">组件</button><button role="tab" data-library-tab="templates" aria-selected="${libraryTab==='templates'}">模板</button><button role="tab" data-library-tab="symbols" aria-selected="${libraryTab==='symbols'}">标识</button><button role="tab" data-library-tab="layers" aria-selected="${libraryTab==='layers'}">图层</button></div><div class="v67-library-content">${content}</div>`;
 left.querySelector('[data-v92-mark-motifs]')?.addEventListener('click',()=>{const owner=left.closest('dialog[open]');if(owner)closeDialog(owner);openMarkMotifsV92();});
 left.querySelector('[data-v102-library-strip]')?.addEventListener('click',()=>{const owner=left.closest('dialog[open]');if(owner)closeDialog(owner);openReusableBlocksV89()?.querySelector('[data-v102-strip]')?.click();});
 left.querySelector('[data-mark-blocks-library]')?.addEventListener('click',()=>{const owner=left.closest('dialog[open]');if(owner)closeDialog(owner);openReusableBlocksV89();});
 left.querySelector('[data-v72-generator]')?.addEventListener('click',()=>openCodeGeneratorV72({variables:clone(doc.variables),onInsert:config=>{inspectorTab='object';commit(insertGeneratedCodeV72(doc,config));toast('编码已插入，可继续修改内容。');}}));
 if(libraryTab==='symbols')mountSymbolLibraryV73(left.querySelector('[data-v73-symbol-library]'),{search:symbolSearch,category:symbolCategory,collection:symbolCollection,
  getTargetLabel:markSymbolTargetV95,
  onFilter:f=>{symbolSearch=f.search;symbolCategory=f.category;symbolCollection=f.collection;},
  onInsert:(id,params)=>{const owner=left.closest('dialog[open]'),result=insert(id,null,params,false,{strict:true});if(owner?.isConnected)closeDialog(owner);return result;},
  openGallery:options=>{const owner=left.closest('dialog[open]');if(owner)closeDialog(owner);openMarkSymbolsV95({...options,anchor:host?.querySelector('[data-v95-mark-symbol-gallery]')||options.anchor});}
 });
 left.querySelectorAll('[data-library-tab]').forEach(b=>b.onclick=()=>{libraryTab=b.dataset.libraryTab;renderLibrary();});left.querySelectorAll('[data-mark-insert]').forEach(b=>{b.onclick=()=>insert(b.dataset.markInsert);b.ondragstart=e=>e.dataTransfer.setData('application/boxstudio-mark',b.dataset.markInsert);});
 left.querySelectorAll('[data-side-template]').forEach(b=>b.onclick=()=>safely(()=>{const next=clone(doc),side=createSideMarkFaceV74();next.elements=b.dataset.sideTemplate==='blank'?[]:side.elements;next.selectedId=next.elements[0]?.id||'';commit(setMarkArtboardV67(next,220,220));fit();toast('侧唛排版已更新');}));
 left.querySelectorAll('[data-mark-template]').forEach(b=>b.onclick=()=>safely(()=>{preserve();commit(createMarkDocumentV67(b.dataset.markTemplate));fit();toast('已创建新唛头，原项目已保存');}));
 left.querySelectorAll('[data-layer]').forEach(b=>b.onclick=e=>select(b.dataset.layer,{additive:e.shiftKey||e.ctrlKey||e.metaKey||multiSelect}));left.querySelectorAll('[data-hide]').forEach(b=>b.onclick=()=>safely(()=>{const next=clone(doc),e=next.elements.find(e=>e.id===b.dataset.hide);e.hidden=!e.hidden;commit(next);}));
 left.querySelectorAll('[data-layer-lock]').forEach(b=>b.onclick=()=>safely(()=>{const e=doc.elements.find(x=>x.id===b.dataset.layerLock);commit(lockMarkSelectionV68(doc,[e.id],!e.locked));toast(e.locked?'图层已解锁':'图层已锁定');}));
 left.querySelectorAll('[data-object]').forEach(b=>b.onclick=()=>objectAction(b.dataset.object));left.querySelector('[data-mark-image]')?.addEventListener('click',()=>host.querySelector('[data-mark-image-file]').click());left.querySelectorAll('[data-mark-custom]').forEach(b=>b.onclick=()=>safely(()=>{let next;if(b.dataset.markCustom==='text'){next=insertStandaloneMarkV67(doc,'variable');next.elements.find(e=>e.id===next.selectedId).template='Your text';}else{next=clone(doc);const w=Math.min(80,doc.artboard.width-16),h=Math.min(40,doc.artboard.height-16),e={id:`shape-${uid()}`,type:'shape',group:'marks',panelId:'label',x:Math.min(16,(doc.artboard.width-w)/2),y:Math.min(16,(doc.artboard.height-h)/2),w,h,r:0,outlineStrokeV100:makeMarkOutlineStrokeV100()};next.elements.push(e);next.selectedId=e.id;}inspectorTab='object';const automaticText=b.dataset.markCustom==='text';commit(next,{snapInsertion:!automaticText});if(automaticText)toast(markAutoNoticeV114(next.elements.find(e=>e.id===next.selectedId)));}));
}
function insert(id,point,params,skip=false,{strict=false}={}){
 const action=()=>{let next=insertStandaloneMarkV67(doc,id);const e=next.elements.find(e=>e.id===next.selectedId);if(params)Object.assign(e,params);if(id==='dimensions')e.template=e.template.replaceAll('×','x');if(point){e.x=Math.max(0,Math.min(doc.artboard.width-e.w,point.x));e.y=Math.max(0,Math.min(doc.artboard.height-e.h,point.y));}inspectorTab='object';
 // Click uses the already proven safe position. Drag is a deliberate
 // manual move and retains the original smart-guide / Alt behavior.
 commit(next,{snapInsertion:Boolean(point)&&!skip});if(point&&handlingSymbolV72(id))rememberSymbolV95(id);toast(point?'已添加唛头组件':markAutoNoticeV114(e));return true;};
 return strict?action():safely(action);
}
function select(id,{additive=false}={}){
 cancelDrag();
 const ids=additive?(selectionIds.includes(id)?selectionIds.filter(x=>x!==id):[...selectionIds,id]):id?[id]:[];
 doc.selectedId=id;normalizeSelection(ids);inspectorTab='object';render();
}
function objectAction(action){safely(()=>{
 const list=selection();if(!list.length)throw new Error('请先选择一个对象。');
 if(action==='duplicate'){const result=duplicateMarkSelectionV68(doc,selectionIds);commit(result.state,{selection:result.ids});}
 else if(action==='delete')commit(deleteMarkSelectionV68(doc,selectionIds),{selection:[]});
 else if(action==='lock')commit(lockMarkSelectionV68(doc,selectionIds,!list.every(e=>e.locked)));
 else if(action==='center'){const b=markBoundsV68(list);commit(moveMarkSelectionV68(doc,selectionIds,(doc.artboard.width-b.w)/2-b.x,0));}
 else if(action==='up'||action==='down')commit(reorderMarkSelectionV68(doc,selectionIds,action));
 });}

function renderToolbar(){if(!host)return;host.querySelector('[data-mark-undo]').disabled=index<=0;host.querySelector('[data-mark-redo]').disabled=index>=history.length-1;const list=selection(),locked=list.some(e=>e.locked);host.querySelector('[data-mark-copy]').disabled=!list.length;host.querySelector('[data-mark-clipboard-copy]').disabled=!list.length;host.querySelector('[data-mark-clipboard-paste]').disabled=!markClipboardV83;host.querySelector('[data-mark-layer-up]').disabled=!list.length||locked||!canReorderV83(selectionIds,'up');host.querySelector('[data-mark-layer-down]').disabled=!list.length||locked||!canReorderV83(selectionIds,'down');host.querySelector('[data-mark-delete]').disabled=!list.length||locked;host.querySelector('[data-v93-mark-array]').disabled=!list.length;host.querySelector('[data-v91-mark-spacing]').disabled=list.length<2;host.querySelector('[data-mark-multiselect]').setAttribute('aria-pressed',String(multiSelect));host.querySelector('[data-mark-selection-count]').textContent=list.length?`已选 ${list.length} 个对象${locked?' · 已锁定':''}`:'独立唛头画布';host.querySelector('[data-mark-size]').textContent=`${doc.artboard.width} × ${doc.artboard.height} mm`;host.querySelector('[data-mark-zoom-label]').textContent=`${Math.round(zoom*100)}%`;const p=markPreflightV67(doc);const n=host.querySelector('[data-mark-preflight]');n.textContent=p.errors.length?`${p.errors.length} 项阻止`:p.warnings.length?`${p.warnings.length} 项提示`:'检查通过';n.className=p.errors.length?'error':p.warnings.length?'warn':'ok';n.dataset.v100ProductionState=p.errors.length?'blocked':p.warnings.length?'warning':'ready';n.title='查看实际印前问题、定位画板或备份项目；导出时再次核验';n.setAttribute('aria-label','查看印前检查：'+n.textContent);const title=document.querySelector('[data-v66-project-title]');if(title&&title.textContent!==doc.projectName)title.textContent=doc.projectName;const saved=document.querySelector('.save-state');if(saved&&saved.textContent!=='已自动保存')saved.textContent='已自动保存';}
function renderBoard(document=doc){if(!host)return;const board=host.querySelector('[data-mark-board]');board.innerHTML=buildMarkSvgV67(document,{ui:true,grid,selectedIds:selectionIds,resizeHandles:true,handleSize:(matchMedia('(pointer:coarse)').matches?24:14)/(96/25.4*zoom)});const svg=board.querySelector('svg');svg.style.width=`${doc.artboard.width*96/25.4*zoom}px`;svg.style.height=`${doc.artboard.height*96/25.4*zoom}px`;
 const chosen=selectionIds.length===1?document.elements.find(e=>e.id===selectionIds[0]):null;
 updateViewTool();if(alignTarget==='key'&&selectionIds.length>1){const e=selected();if(e)svg.querySelector('[data-mark-object="'+CSS.escape(e.id)+'"]')?.insertAdjacentHTML('beforeend','<rect class="ui-only v83-key-frame" data-mark-key-frame="" pointer-events="none" x="-2" y="-2" width="'+(e.w+4)+'" height="'+(e.h+4)+'"/>');}drawReferencesV83();paintRulersV83();
 if(chosen&&!chosen.locked&&markRotationEligibleV99(chosen)&&svg.querySelector('[data-mark-object="'+CSS.escape(chosen.id)+'"]')){
  const overlay=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');overlay.setAttribute('class','ui-only');overlay.dataset.v99RotationOwner=chosen.id;overlay.setAttribute('transform',markObjectTransformV99(chosen));overlay.innerHTML=markRotateHandleSvgV99(chosen,document.artboard,96/25.4*zoom,{coarse:matchMedia('(pointer:coarse)').matches,side:drag?.kind==='rotate'?drag.side:undefined});svg.append(overlay);svg.setAttribute('role','group');svg.setAttribute('aria-label','独立唛头画布 · 可用旋转柄');
 }
}
function fit({automatic=false}={}){
 if(!host?.isConnected||automatic&&(!fitModeV94||drag))return false;
 const stage=host.querySelector('[data-mark-stage]');if(!stage)return false;
 const next=fitZoomV94({baseWidth:doc.artboard.width*96/25.4,baseHeight:doc.artboard.height*96/25.4,...fitBoundsV94(stage),min:12,max:200,integer:false});
 if(next===null)return false;fitModeV94=true;
 if(Math.abs(zoom-next/100)>1e-6||!stage.querySelector('svg')){zoom=next/100;renderBoard();}else paintRulersV83();
 stage.scrollLeft=0;stage.scrollTop=0;renderToolbar();return zoom;
}
function renderFaces(){if(!host?.isConnected)return;const nav=host.querySelector('[data-mark-faces]');if(!nav)return;nav.innerHTML=MARK_FACES_V74.map(f=>`<button data-mark-face="${f.id}" aria-pressed="${doc.activeMarkFaceV74===f.id}"><b>${f.label}</b><small>${doc.markFacesV74[f.id].artboard.width} × ${doc.markFacesV74[f.id].artboard.height} mm</small></button>`).join('')+'<span title="仅切换视图，不增加撤销记录">运输数据同步 · 两面独立排版</span>';nav.querySelectorAll('[data-mark-face]').forEach(b=>b.onclick=()=>safely(()=>{navigateMarkFaceV89(b.dataset.markFace);host.querySelector('[data-mark-face="'+b.dataset.markFace+'"]')?.focus({preventScroll:true});}));}
function render(){normalizeSelection();renderFaces();if(!host||!host.isConnected)return;renderBoard();renderInspector();renderLibrary();renderToolbar();}
function releasePointer(stage,id){if(stage?.hasPointerCapture(id))stage.releasePointerCapture(id);}
function cancelDrag(){if(!drag)return;const d=drag;drag=null;const stage=host?.querySelector('[data-mark-stage]');releasePointer(d.source||stage,d.pointerId);stage?.classList.remove('is-dragging','is-panning','is-rotating');showGesture();renderBoard();}
function marqueeBounds(d){const x=Math.min(d.start.x,d.current.x),y=Math.min(d.start.y,d.current.y);return{x,y,w:Math.abs(d.current.x-d.start.x),h:Math.abs(d.current.y-d.start.y)};}
function point(event){const r=host.querySelector('[data-mark-board] svg').getBoundingClientRect();return{x:(event.clientX-r.left)/r.width*doc.artboard.width,y:(event.clientY-r.top)/r.height*doc.artboard.height};}
function mount(page){cancelDrag();if(!document.querySelector('[data-v99-mark-rotation-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./markRotationV99.css',import.meta.url).href;link.dataset.v99MarkRotationCss='true';document.head.append(link);}if(!document.querySelector('[data-v100-mark-inspector-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./markInspectorV100.css',import.meta.url).href;link.dataset.v100MarkInspectorCss='true';document.head.append(link);}host=page;fitModeV94=true;viewTool='select';spacePan=false;page.innerHTML=`<div class="v67-mark-workspace"><aside class="v67-library" data-mark-library></aside><section class="v67-mark-main"><nav class="v74-mark-faces" data-mark-faces aria-label="选择正唛或侧唛"></nav><section class="v88-workbench v88-mark-shelf" data-v88-mark-shelf aria-label="唛头工作台">${shelfHeaderV88([['edit','编辑','layers'],['view','画布','select']],'<span data-mark-size class="v67-size-chip"></span>'+button('data-mark-fit','适合窗口','fit','aria-label="适合窗口" title="适合窗口"')+button('data-mark-blocks','组件块','layers','aria-label="打开唛头组件块" title="保存和放置可复用的多对象组件"'))}<div class="v88-command-track" data-v88-command-track aria-label="可横向浏览的唛头指令"><div class="v67-canvas-toolbar" data-v88-group="edit"><button data-mark-mobile-library aria-label="打开唛头组件" title="打开唛头组件">${iconV67('layers')}<span>组件</span></button>${button('data-v110-open-stamps','作业图章','mark','title="挑选原创作业图章或原位换图"')}${button('data-v95-mark-symbol-gallery','全部标识','mark','aria-label="全部运输与包装标识" title="打开全部运输与包装标识库"')}<div class="v67-tool-group">${button('data-mark-undo','', 'undo','aria-label="撤销"')}${button('data-mark-redo','', 'redo','aria-label="重做"')}</div><span class="v67-divider"></span><div class="v67-tool-group">${button('data-mark-clipboard-copy','', 'copy','aria-label="复制到对象剪贴板" title="复制 (Ctrl/Cmd+C)"')}${button('data-mark-clipboard-paste','', 'file','aria-label="粘贴对象" title="粘贴 (Ctrl/Cmd+V)"')}${button('data-mark-copy','', 'plus','aria-label="重复所选对象" title="重复 (Ctrl/Cmd+D)"')}${button('data-mark-layer-up','↑',null,'aria-label="对象上移一层" title="上移一层 (Ctrl/Cmd+])"')}${button('data-mark-layer-down','↓',null,'aria-label="对象下移一层" title="下移一层 (Ctrl/Cmd+[)"')}${button('data-mark-delete','', 'trash','aria-label="删除所选对象"')}${button('data-mark-multiselect','', 'multi','aria-label="多选模式" title="多选模式：点击对象添加或移除选择" aria-pressed="false"')}${button('data-v104-swatches','文档色样','settings','title="正侧唛内置文字的链接色样与局部覆盖"')}${button('data-v103-replace','查找与替换','search','title="文字 / 字号批量替换（Ctrl/Cmd+H）"')}${button('data-v93-mark-array','精确阵列','grid','title="行列阵列复制 · 保持原件"')}${button('data-v91-mark-spacing','精确间距','distributeX','title="指定净间距 · 关键对象固定 · 实时预览"')}${button('data-v92-mark-motifs-tool','原创插画','shape','title="原创矢量插画 · 可单独编辑部件"')}</div></div><div class="v83-view-tools" data-v88-group="view" aria-label="画布导航工具">${button('data-mark-view-tool="select"','选择','select','aria-label="选择工具（V）" title="选择工具（V）" aria-pressed="true"')}${button('data-mark-view-tool="pan"','手形','hand','aria-label="手形平移工具（H）" title="手形平移工具（H）· 空格临时平移" aria-pressed="false"')}${button('data-mark-smart-toggle','智能吸附','align','title="吸附边缘、中心与等间距；Alt 临时关闭" aria-pressed="'+smartV77+'"')}${button('data-mark-rulers-toggle','标尺','grid','title="显示/隐藏毫米标尺与参考线（智能吸附独立开关）" aria-pressed="'+rulersVisibleV83+'"')}${button('data-mark-guides','参考线','settings','title="管理当前画板参考线"')}${button('data-mark-shortcuts','快捷键','help','title="画布快捷键"')}</div></div></section><div class="v83-stage-frame" data-mark-stage-frame data-rulers="${rulersVisibleV83}"><svg data-mark-ruler="x" role="img" aria-label="水平毫米标尺，向下拖动创建水平参考线"></svg><svg data-mark-ruler="y" role="img" aria-label="垂直毫米标尺，向右拖动创建垂直参考线"></svg><div class="v67-mark-stage" data-mark-stage tabindex="0" aria-label="唛头设计画布 · V 选择 · H 手形 · 空格平移 · Ctrl 加滚轮缩放"><div class="v67-mark-board" data-mark-board></div></div></div><footer class="v67-mark-status"><span><i></i><span data-mark-selection-count aria-live="polite">独立唛头画布</span></span><button data-mark-preflight></button><span class="spacer"></span><label><input data-mark-grid type="checkbox">网格</label><button data-mark-zoom="-1" aria-label="缩小">−</button><span data-mark-zoom-label></span><button data-mark-zoom="1" aria-label="放大">+</button><output data-mark-gesture aria-live="off"></output></footer></section><aside class="v67-mark-inspector" data-mark-inspector></aside></div><input data-mark-image-file type="file" accept="image/png,image/jpeg,image/webp" hidden>`;
 bindCommandShelfV88(page.querySelector('[data-v88-mark-shelf]'),'marks');
 page.querySelector('[data-v104-swatches]').onclick=e=>openMarkSwatchesV104({anchor:e.currentTarget,state:()=>doc,selection:()=>selectionIds,commit});
 page.querySelector('[data-v103-replace]').onclick=e=>openMarkReplaceV103({anchor:e.currentTarget,state:()=>doc,selection:()=>selectionIds,commit,notify:toast});
 page.querySelector('[data-v110-open-stamps]').onclick=e=>openStampsV110(e.currentTarget);page.querySelector('[data-v95-mark-symbol-gallery]').onclick=e=>openMarkSymbolsV95({anchor:e.currentTarget});page.querySelector('[data-mark-blocks]').onclick=openReusableBlocksV89;page.querySelector('[data-v92-mark-motifs-tool]').onclick=openMarkMotifsV92;
 page.querySelector('[data-v91-mark-spacing]').onclick=openMarkSpacingV91;page.querySelector('[data-v93-mark-array]').onclick=openMarkArrayV93;page.querySelector('[data-mark-undo]').onclick=()=>historyStep(-1);page.querySelector('[data-mark-redo]').onclick=()=>historyStep(1);page.querySelector('[data-mark-copy]').onclick=()=>objectAction('duplicate');page.querySelector('[data-mark-clipboard-copy]').onclick=()=>copyMarkObjectsV83();page.querySelector('[data-mark-clipboard-paste]').onclick=()=>pasteMarkObjectsV83();page.querySelector('[data-mark-layer-up]').onclick=()=>objectAction('up');page.querySelector('[data-mark-layer-down]').onclick=()=>objectAction('down');page.querySelector('[data-mark-rulers-toggle]').onclick=()=>setRulersV83(!rulersVisibleV83);page.querySelector('[data-mark-guides]').onclick=openGuidesV83;page.querySelector('[data-mark-delete]').onclick=()=>objectAction('delete');page.querySelector('[data-mark-multiselect]').onclick=()=>{multiSelect=!multiSelect;renderToolbar();toast(multiSelect?'多选模式：点击对象添加或移除选择':'已切换为单选模式');};page.querySelector('[data-mark-fit]').onclick=fit;page.querySelector('[data-mark-grid]').onchange=e=>{grid=e.target.checked;renderBoard();};page.querySelectorAll('[data-mark-zoom]').forEach(b=>b.onclick=()=>zoomAt(zoom+Number(b.dataset.markZoom)*.1));page.querySelectorAll('[data-mark-view-tool]').forEach(b=>b.onclick=()=>setViewTool(b.dataset.markViewTool));page.querySelector('[data-mark-smart-toggle]').onclick=()=>setSmartGuidesV83(!smartV77);page.querySelector('[data-mark-shortcuts]').onclick=openShortcutHelp;page.querySelector('[data-mark-preflight]').onclick=openExport;
 page.querySelector('[data-mark-mobile-library]').onclick=()=>{const library=page.querySelector('[data-mark-library]'),placeholder=document.createComment('library'),d=dialogShell('唛头组件','');library.before(placeholder);d.append(library);const restore=()=>{placeholder.replaceWith(library);};d.boxstudioRestore=restore;d.addEventListener('close',()=>{d.boxstudioRestore?.();d.boxstudioRestore=null;},{once:true});};
 const stage=page.querySelector('[data-mark-stage]');for(const ruler of page.querySelectorAll('[data-mark-ruler]')){ruler.onpointerdown=e=>startGuideV83(e,ruler,ruler.dataset.markRuler==='x'?'y':'x');ruler.onpointermove=moveGuideV83;ruler.onpointerup=finishGuideV83;ruler.onpointercancel=cancelDrag;ruler.onlostpointercapture=()=>{if(drag?.source===ruler)cancelDrag();};}stage.addEventListener('scroll',paintRulersV83,{passive:true});let insertionGhost=null;stage.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);},{passive:false});
 const clearGhost=()=>stage.querySelector('[data-placement-ghost]')?.remove();
 // HTML5 hides transferable text during dragover; cache dimensions from the original dragstart.
 page.addEventListener('dragstart',ev=>{const btn=ev.target.closest('[data-mark-insert],[data-symbol]');insertionGhost=null;if(!btn)return;try{const n=insertStandaloneMarkV67(doc,btn.dataset.markInsert||btn.dataset.symbol);insertionGhost=n.elements.find(e=>e.id===n.selectedId);}catch{}});
 page.addEventListener('dragend',()=>{insertionGhost=null;clearGhost();});
 stage.ondragleave=e=>{if(!stage.contains(e.relatedTarget))clearGhost();};
 stage.ondragover=e=>{if(!e.dataTransfer.types.includes('application/boxstudio-mark'))return;e.preventDefault();clearGhost();if(!insertionGhost||['barcode-qr-group','generated-code'].includes(insertionGhost.type))return;const p=point(e),b={...insertionGhost,x:p.x,y:p.y},d=markPlacementV82(b,visibleMarkElementsV67(doc),[],0,0,e.altKey);stage.querySelector('svg').insertAdjacentHTML('beforeend','<g data-placement-ghost="" class="ui-only" pointer-events="none"><rect x="'+(b.x+d.dx)+'" y="'+(b.y+d.dy)+'" width="'+b.w+'" height="'+b.h+'" fill="#8562ff" fill-opacity=".12" stroke="#8655cd"/>'+placementGuidesV82(d.guides,doc.artboard.width,doc.artboard.height)+'</g>');};
 stage.ondrop=e=>{e.preventDefault();clearGhost();const id=e.dataTransfer.getData('application/boxstudio-mark');if(id)insert(id,point(e),null,e.altKey);insertionGhost=null;};
 stage.onpointerdown=e=>{
  if((e.button!==0&&e.button!==1)||drag)return;
  if(viewTool==='pan'||spacePan||e.button===1){
   e.preventDefault();stage.focus({preventScroll:true});
   fitModeV94=false;drag={kind:'pan',pointerId:e.pointerId,x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop,moved:false};
   if(e.isTrusted)stage.setPointerCapture(e.pointerId);stage.classList.add('is-panning');return;
  }
  const guide=e.target.closest('[data-mark-guide-id]');if(guide){const g=markGuidesV83(doc).find(v=>v.id===guide.dataset.markGuideId);if(g)startGuideV83(e,stage,g.axis,g.id,g.value);return;}
  const rotate=e.target.closest('[data-v99-mark-rotate]'),handle=e.target.closest('[data-mark-resize]'),g=e.target.closest('[data-mark-object]'),additive=e.shiftKey||e.ctrlKey||e.metaKey||multiSelect;
  stage.focus({preventScroll:true});
  if(rotate){
   e.preventDefault();const id=rotate.closest('[data-v99-rotation-owner]')?.dataset.v99RotationOwner||g?.dataset.markObject,src=selected();
   if(selectionIds.length!==1||selectionIds[0]!==id||!src||src.locked||!markRotationEligibleV99(src))return;
   drag={kind:'rotate',pointerId:e.pointerId,start:point(e),id,side:rotate.dataset.v99RotateSide,original:clone(doc),candidate:null,invalid:false,moved:false};
   stage.classList.add('is-rotating');
  }else if(handle&&g){
   e.preventDefault();const id=g.dataset.markObject;
   if(selectionIds.length!==1||selectionIds[0]!==id||selected()?.locked)return;
   drag={kind:'resize',pointerId:e.pointerId,start:point(e),id,corner:handle.dataset.markResize,original:clone(doc),candidate:null,moved:false};
  }else if(!g){
   if(!e.target.closest('[data-mark-board] svg')){if(!additive)select('');return;}
   e.preventDefault();const start=point(e);
   drag={kind:'marquee',start,current:start,pointerId:e.pointerId,originalIds:[...selectionIds],additive,moved:false};
  }else{
   e.preventDefault();const id=g.dataset.markObject,wasSelected=selectionIds.includes(id);
   if(!wasSelected){doc.selectedId=id;normalizeSelection(additive?[...selectionIds,id]:[id]);}
   inspectorTab='object';render();
   const list=selection();if(list.some(x=>x.locked)){if(wasSelected&&additive)select(id,{additive:true});else toast('所选图层已锁定，请先解锁后移动');return;}
   drag={kind:'move',start:point(e),pointerId:e.pointerId,ids:[...selectionIds],origins:list.map(x=>({id:x.id,x:x.x,y:x.y,w:x.w,h:x.h,r:x.r})),moved:false,pendingToggle:wasSelected&&additive?id:'',pendingCollapse:wasSelected&&!additive&&list.length>1?id:'',dx:0,dy:0};
  }
  if(e.isTrusted)stage.setPointerCapture(e.pointerId);
 };
 stage.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.pointerId)return;
  if(drag.kind==='guide'){moveGuideV83(e);return;}
  if(drag.kind==='pan'){stage.scrollLeft=drag.left+drag.x-e.clientX;stage.scrollTop=drag.top+drag.y-e.clientY;drag.moved=true;return;}
  const p=point(e);
  if(drag.kind==='rotate'){
   try{
    const src=drag.original.elements.find(el=>el.id===drag.id),angle=markAngleFromPointerV99(src,drag.start,p,{snap:e.shiftKey?15:0});
    drag.candidate=rotateSelectionCandidateV99(drag.original,drag.id,angle);drag.invalid=false;
    drag.moved=normalizeMarkAngleV99(Number(src.r||0))!==normalizeMarkAngleV99(Number(drag.candidate.elements.find(el=>el.id===drag.id).r||0));
    renderBoard(drag.candidate);showGesture('θ '+markAngleLabelV99(angle)+(e.shiftKey?' · 15° 吸附':''));
   }catch(error){drag.invalid=true;showGesture('旋转无效 · '+error.message);}
  }else if(drag.kind==='resize'){
   try{
    const src=drag.original.elements.find(el=>el.id===drag.id),dx=p.x-drag.start.x,dy=p.y-drag.start.y,aspect=e.shiftKey||['image','icon','generated-code','barcode-qr-group'].includes(src.type);
    drag.candidate=resizeStandaloneMarkV69(drag.original,drag.id,drag.corner,dx,dy,{preserveAspect:aspect});
    let guides=[];
    if(!Number(src.r||0)&&src.type!=='barcode-qr-group'&&!e.altKey&&(smartV77||snap)){
     const candidate=drag.candidate.elements.find(el=>el.id===drag.id),desired=snapResizeV83(src,candidate,markTargetsV83(visibleMarkElementsV67(doc),[drag.id]),drag.corner,{tolerance:6*PX_MM_V77/zoom,enabled:smartV77,grid:snap?10:0,proportional:aspect});
     drag.candidate=resizeStandaloneMarkV69(drag.original,drag.id,drag.corner,desired.dx,desired.dy,{preserveAspect:aspect});
     guides=reachedResizeGuidesV83(drag.candidate.elements.find(el=>el.id===drag.id),drag.corner,desired.guides);
    }
    const placed=drag.candidate.elements.find(el=>el.id===drag.id);drag.moved=JSON.stringify(drag.candidate.elements)!==JSON.stringify(doc.elements);renderBoard(drag.candidate);stage.querySelector('svg').insertAdjacentHTML('beforeend',placementGuidesV82(guides,doc.artboard.width,doc.artboard.height));showGesture(formatMm(placed.w)+' × '+formatMm(placed.h)+(Number(src.r||0)?' · 局部角点，无轴向吸附':''));
   }catch(error){cancelDrag();toast(error.message);return;}
  }else if(drag.kind==='marquee'){
   drag.current=p;drag.moved=Math.abs(p.x-drag.start.x)+Math.abs(p.y-drag.start.y)>.5;
   const r=marqueeBounds(drag),svg=host.querySelector('[data-mark-board] svg');
   let rect=svg.querySelector('.v68-marquee');if(!rect){rect=document.createElementNS('http://www.w3.org/2000/svg','rect');rect.setAttribute('class','ui-only v68-marquee');rect.setAttribute('aria-hidden','true');svg.append(rect);}
   for(const [k,v]of Object.entries({x:r.x,y:r.y,width:r.w,height:r.h}))rect.setAttribute(k,v);
  }else{
   try{
    const b=markBoundsV68(selection()),dx=p.x-drag.start.x,dy=p.y-drag.start.y,axis=e.shiftKey?(Math.abs(dx)>=Math.abs(dy)?'y':'x'):null,candidate=markPlacementV82(b,visibleMarkElementsV67(doc),drag.ids,axis==='x'?0:dx,axis==='y'?0:dy,e.altKey,axis),delta=boundedMarkMoveV68(doc,drag.ids,candidate.dx,candidate.dy);const svg=host.querySelector('[data-mark-board] svg');svg.querySelector('.v77-smart-guides')?.remove();svg.insertAdjacentHTML('beforeend',placementGuidesV82(candidate.guides.filter(g=>Math.abs((g.axis==='x'?delta.dx:delta.dy)-(g.axis==='x'?candidate.dx:candidate.dy))<=.001),doc.artboard.width,doc.artboard.height));
    drag.dx=delta.dx;drag.dy=delta.dy;drag.moved=delta.dx!==0||delta.dy!==0;showGesture('Δ X '+formatMm(delta.dx)+' · Δ Y '+formatMm(delta.dy));
    for(const origin of drag.origins){const tr=markObjectTransformV99({...origin,x:origin.x+delta.dx,y:origin.y+delta.dy});host.querySelector(`[data-mark-object="${CSS.escape(origin.id)}"]`)?.setAttribute('transform',tr);host.querySelector(`[data-v99-rotation-owner="${CSS.escape(origin.id)}"]`)?.setAttribute('transform',tr);}
   }catch(error){cancelDrag();toast(error.message);return;}
  }
  stage.classList.toggle('is-dragging',drag.moved);
 };
 stage.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.pointerId)return;if(drag.kind==='guide'){finishGuideV83(e);return;}const d=drag;drag=null;releasePointer(stage,d.pointerId);stage.classList.remove('is-dragging','is-panning','is-rotating');showGesture();
  if(d.kind==='pan')return;
  if(d.kind==='rotate'){
   if(d.invalid){renderBoard();toast('旋转无效，已恢复拖动前角度。');}
   else if(d.moved&&d.candidate)safely(()=>commit(d.candidate));else renderBoard();
  }else if(d.kind==='resize'){if(d.moved)safely(()=>commit(d.candidate));renderBoard();}
  else if(d.kind==='marquee'){
   const r=marqueeBounds(d),ids=d.moved?visibleMarkElementsV67(doc).filter(x=>{if(x.locked)return false;const b=markRotatedBoundsV99(x);return b.x>=r.x&&b.y>=r.y&&b.right<=r.x+r.w&&b.bottom<=r.y+r.h;}).map(x=>x.id):[];
   normalizeSelection(d.additive?[...d.originalIds,...ids]:ids);inspectorTab='object';render();
  }else if(d.moved){safely(()=>commit(moveMarkSelectionV68(doc,d.ids,d.dx,d.dy)));renderBoard();}
  else if(d.pendingToggle)select(d.pendingToggle,{additive:true});
  else if(d.pendingCollapse)select(d.pendingCollapse);
  else render();
 };
 stage.onpointercancel=cancelDrag;stage.onlostpointercapture=()=>{if(drag)cancelDrag();};

 page.querySelector('[data-mark-image-file]').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;toast('正在处理图片…');const asset=await processArtworkFileV60(file),next=clone(doc),el=createImageElementV60(asset,{id:'label',w:doc.artboard.width,h:doc.artboard.height},{id:`image-${uid()}`,panelId:'label'});el.group='marks';next.elements.push(el);next.selectedId=el.id;inspectorTab='object';commit(next,{snapInsertion:true});toast('图片已嵌入唛头项目');}catch(error){toast(error.message);}finally{e.target.value='';}};
 render();requestAnimationFrame(()=>fit({automatic:true}));
 const fitObserver=new ResizeObserver(()=>{if(!stage.isConnected){fitObserver.disconnect();return;}requestAnimationFrame(()=>{if(stage.isConnected)fit({automatic:true});});});fitObserver.observe(stage);
 const startupSnapshot=doc;prepareFontsV74(startupSnapshot).then(()=>{if(doc===startupSnapshot&&host===page&&!drag)render();}).catch(e=>{if(doc===startupSnapshot&&host===page)toast(e.message);});
}
window.addEventListener('resize',()=>{if(host?.isConnected)fit({automatic:true});});
window.addEventListener('keydown',e=>{
 if(window.BoxStudioEditor?.getState().page!=='mark-studio'||document.querySelector('dialog[open]'))return;
 const input=e.target?.closest?.('input,textarea,select,[contenteditable="true"]'),key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
 if(mod&&key==='s'){e.preventDefault();safely(()=>saveProject());return;}
 if(input)return;
 if(mod&&!e.altKey&&key==='h'){e.preventDefault();host.querySelector('[data-v103-replace]')?.click();return;}
 if(!mod&&!e.altKey&&selectionIds.length===1&&selected()&&!selected().locked&&markRotationEligibleV99(selected())){
  const fromHandle=e.target?.closest?.('[data-v99-mark-rotate]'),delta=['[','{'].includes(e.key)?-1:[']','}'].includes(e.key)?1:fromHandle?({ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key]||0):0;
  if(delta){e.preventDefault();safely(()=>rotateSelectedV99(Number(selected().r||0)+delta*(e.shiftKey?15:1)));if(fromHandle)host.querySelector('[data-v99-mark-rotate]')?.focus({preventScroll:true});return;}
  if(key==='r'||fromHandle&&e.key==='Enter'){e.preventDefault();inspectorTab='object';renderInspector();const angle=host.querySelector('[data-v99-angle-input]');if(angle?.getClientRects().length){angle.focus({preventScroll:false});angle.select();}else toast('请先展开对象属性检查器。');return;}
 }
 if(!mod&&!e.altKey){
  if(key===' '&&!e.target?.closest?.('button,a')){e.preventDefault();spacePan=true;updateViewTool();return;}
  if(key==='h'||key==='v'){e.preventDefault();setViewTool(key==='h'?'pan':'select');return;}
  if(key==='?'||key==='f1'){e.preventDefault();openShortcutHelp();return;}
  if(['+','=','-','_','0'].includes(key)){e.preventDefault();if(key==='0')fit();else zoomAt(zoom+(key==='-'||key==='_'?-.1:.1));return;}
 }
 // Focus mode owns Escape so cancellation and panel restoration run once.
 if(key==='escape'){if(document.body.dataset.v69Focus==='true'||e.defaultPrevented)return;e.preventDefault();if(drag)cancelDrag();else select('');return;}
 if(mod&&key==='z'){e.preventDefault();historyStep(e.shiftKey?1:-1);return;}
 if(mod&&key==='y'){e.preventDefault();historyStep(1);return;}
 if(mod&&key==='a'){e.preventDefault();cancelDrag();normalizeSelection(visibleMarkElementsV67(doc).filter(x=>!x.locked).map(x=>x.id));inspectorTab='object';render();return;}
 if(mod&&key==='d'){e.preventDefault();objectAction('duplicate');return;}
 if(mod&&['[',']'].includes(key)){e.preventDefault();objectAction(key===']'?'up':'down');return;}
 if(['Delete','Backspace'].includes(e.key)&&selectionIds.length){e.preventDefault();objectAction('delete');return;}
 const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(delta&&!mod&&selectionIds.length){e.preventDefault();cancelDrag();const step=(e.shiftKey?10:1)*PX_MM_V77;safely(()=>commit(moveMarkSelectionV68(doc,selectionIds,delta[0]*step,delta[1]*step)));}
});

function clipboardContextV83(event){return host?.isConnected&&window.BoxStudioEditor?.getState().page==='mark-studio'&&!document.querySelector('dialog[open]')&&!event.target?.closest?.('input,textarea,select,[contenteditable],a')&&!window.getSelection()?.toString();}
window.addEventListener('copy',e=>{if(clipboardContextV83(e)&&selectionIds.length)copyMarkObjectsV83(e);});
window.addEventListener('paste',e=>{
 if(!clipboardContextV83(e))return;
 let value=e.clipboardData?.getData(MARK_CLIPBOARD_MIME_V83)||e.clipboardData?.getData('text/plain')||'';
 // Only accept the application envelope; do not override ordinary clipboard text or images.
 if(value.length>12*1024*1024)return;
 try{if(JSON.parse(value)?.schema!=='boxstudio-mark-objects-v83')return;}catch{return;}
 e.preventDefault();pasteMarkObjectsV83(value);
});
window.addEventListener('keyup',e=>{if(e.key===' '){spacePan=false;updateViewTool();}});
window.addEventListener('blur',()=>{spacePan=false;updateViewTool();});
export const standaloneMarkUiV67={setSmartGuides:setSmartGuidesV83,getSmartGuides:()=>smartV77,getState:()=>syncMarkFacesV74(doc),switchFace:face=>navigateMarkFaceV89(face),openBlocks:openReusableBlocksV89,openMotifs:openMarkMotifsV92,refresh:render,getSelection:()=>[...selectionIds],getHistory:()=>({index,length:history.length}),select:ids=>{cancelDrag();normalizeSelection(ids);inspectorTab='object';render();},mount,cancelGesture:()=>{if(!drag)return false;cancelDrag();return true;},saveProject,openProjects,openExport,commit,undo:()=>historyStep(-1),redo:()=>historyStep(1),fit,exportPng};
