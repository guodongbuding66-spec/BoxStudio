import {resolvePastedBoxInkV105} from './boxInkStylesV105.js';
import {COMPOUND_TYPE_V87,isCompoundPathV87,validateCompoundV87,compoundInsidePanelV87} from './compoundPathV87.js';
import {PATH_TYPE_V86,isArtworkPathV86,validateArtworkPathV86,pathInsidePanelV86} from './artworkPathV86.js';
// Explicit 2D artwork placement scopes. The print/geometry data remains in millimetres.
import {elementInsidePanel,panelForPoint} from './geometry.js';
import {visualRectV82} from './snapPlacementV82.js';
import {moveElementZ,orderedElements} from './objectOrder.js';
import {parseSvgMark,validateSvgMark} from './svgMark.js';
import {barcodeSizeV70} from './barcodeGroupV70.js';
import {validateGeneratedCodeV72} from './codeGeneratorV72.js';
import {validateRichRunsV77} from './richTextLayoutV77.js';
import {artworkPrimitivesV74} from './artworkLibraryV74.js';
import {patternSettingsV76} from './patternLibraryV76.js';
import {handlingParamsV72} from './handlingSymbolsV72.js';
import {textStyleV76} from './textLayoutV76.js';
import {fontFaceKeyV79,fontWeightV79} from './fontCatalogV79.js';
import {createCrossPanelArtwork} from './crossPanelArtwork.js';
import {buildNativeSvgV20Layer} from './nativeSvgV20.js';
const round=n=>Math.round(n*1000)/1000;
const repeatTypes=new Set(['text','notice','icon','shape','line','image','svg-symbol',PATH_TYPE_V86,COMPOUND_TYPE_V87]);
const copyTypes=new Set([...repeatTypes,'barcode-qr-group','generated-code']);
export const BOX_CLIP_MIME_V84='application/x-boxstudio-box-object+json';
export const BOX_CLIP_SCHEMA_V84='boxstudio-box-object-v84';
const MAX_CLIP=12*1024*1024;
export function scopePanelsV84(g){return Object.values(g.panelMap||{}).filter(p=>p&&p.id&&Number.isFinite(p.w)&&Number.isFinite(p.h)&&p.w>0&&p.h>0&&p.kind!=='glue'&&!/^glue/i.test(p.id));}
export function scopeLabelV84(p){return ({front:'正面',back:'背面',left:'左侧',right:'右侧',base:'底面',top:'顶面',bottom:'底面',lid:'盒盖',glue:'粘口'})[p.id]||p.label||p.id;}
export function normalizeBoxScopeV84(g,scope={},fallback){
 const panels=scopePanelsV84(g),valid=new Set(panels.map(p=>p.id));
 const mode=['single','multi','whole'].includes(scope.mode)?scope.mode:'single';
 let ids=[...new Set(Array.isArray(scope.ids)?scope.ids:[])].filter(id=>valid.has(id));
 if(!ids.length){const first=[fallback,'front','base',panels[0]?.id].find(id=>valid.has(id));ids=first?[first]:[];}
 if(mode==='single')ids=ids.slice(0,1);
 return {mode,ids};
}
export function boxScopeFaceAtV84(g,x,y){const p=panelForPoint(g,x,y,true);return p&&scopePanelsV84(g).some(e=>e.id===p.id)?p.id:null;}
export function scopeOverlayV84(g,scope,{show=false}={}){
 if(!show)return '';
 const active=new Set(scope.ids);
 return '<g data-box-scope-overlay class="ui-only" aria-hidden="true" pointer-events="none">'+scopePanelsV84(g).filter(p=>active.has(p.id)||scope.mode==='whole').map(p=>{
  const attrs=' fill="#4073db" fill-opacity=".07" stroke="#4073db" stroke-width="1.5" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"';
  return p.points?.length>=3?'<polygon points="'+p.points.map(q=>q[0]+','+q[1]).join(' ')+'"'+attrs+'/>':'<rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'"'+attrs+'/>';
 }).join('')+'</g>';
}
function placeInsideV84(source,g,p,{offset=0}={}){
 const b=visualRectV82(source);
 if(!b||source.w<=0||source.h<0||b.w>p.w+.0001||b.h>p.h+.0001)throw new Error(scopeLabelV84(p)+'无法容纳原始对象尺寸/旋转；请先缩小对象或更换目标面。');
 const bx=b.x-source.x,by=b.y-source.y,
  minX=-bx,maxX=p.w-bx-b.w,minY=-by,maxY=p.h-by-b.h;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const xx=clamp(source.x+offset,minX,maxX),yy=clamp(source.y+offset,minY,maxY);
 // First preserve local millimetre offset; use a safe centered or sampled placement on irregular faces.
 const tries=[[xx,yy],[(minX+maxX)/2,(minY+maxY)/2]];
 if(p.points?.length>=3)for(const fy of [.2,.4,.6,.8])for(const fx of [.2,.4,.6,.8])tries.push([minX+(maxX-minX)*fx,minY+(maxY-minY)*fy]);
 for(const [x,y] of tries){
  const el={...structuredClone(source),panelId:p.id,x:round(x),y:round(y)};
  const v=visualRectV82(el),rect={...el,x:v.x,y:v.y,w:v.w,h:v.h,r:0};
  if(isArtworkPathV86(el)?pathInsidePanelV86(el,g):isCompoundPathV87(el)?compoundInsidePanelV87(el,g):elementInsidePanel(rect,g))return el;
 }
 throw new Error(scopeLabelV84(p)+'的异形边界无法安全容纳该对象；原尺寸不变，请手动调整。');
}
function newUniqueV84(used,makeId){
 for(let i=0;i<10;i++){const id='box-art-'+makeId();if(!used.has(id)){used.add(id);return id;}}
 throw new Error('无法生成独立对象编号。');
}
function validateTargetsV84(source,g,targetIds){
 if(!Array.isArray(targetIds)||!targetIds.length)throw new Error('请先选择目标印刷面。');
 const ids=[...new Set(targetIds)],allowed=new Set(scopePanelsV84(g).map(p=>p.id));
 if(!ids.every(id=>allowed.has(id)))throw new Error('当前刀版不再包含所选印刷面。');
 if(ids.length>1&&!repeatTypes.has(source.type))throw new Error('条码/复杂编码仅支持单面精确插入；不会自动复制、拆分或缩放。');
 if(!copyTypes.has(source.type)||source.v61PanelFill)throw new Error('该结构或背景对象不能按印刷面复制。');
 return ids;
}
export function repeatBoxInsertV84(next,g,id,targetIds,{makeId=()=>globalThis.crypto.randomUUID()}={}){
 const i=next.elements.findIndex(e=>e.id===id);if(i<0)throw new Error('没有找到新插入的图文。');
 const src=next.elements[i],ids=validateTargetsV84(src,g,targetIds);
 if(next.elements.length+ids.length-1>500)throw new Error('图文对象超过 500 个，请减少目标面。');
 const used=new Set(next.elements.map(e=>e.id)),copies=ids.map((panelId,n)=>{
  const e=placeInsideV84(src,g,g.panelMap[panelId]);
  if(n)e.id=newUniqueV84(used,makeId);delete e.zIndex;delete e.boxGroupV85;return e;
 });
 const result=structuredClone(next);result.elements.splice(i,1,...copies);result.selectedId=copies[0].id;return result;
}
export function captureBoxClipboardV84(state,id){
 const el=state.elements.find(e=>e.id===id);
 if(!el||!copyTypes.has(el.type)||el.hidden||state.hiddenGroups?.[el.group]||el.v61PanelFill)throw new Error('请选择可见、可复制的普通图文对象。');
 const value=JSON.stringify({schema:BOX_CLIP_SCHEMA_V84,object:el});
 if(value.length>MAX_CLIP)throw new Error('对象超过剪贴板 12 MB 限制。');return value;
}
export function validateClipboardObjectV84(e,state){
 if(isArtworkPathV86(e))validateArtworkPathV86(e);if(isCompoundPathV87(e))validateCompoundV87(e);
 // The clipboard may come from another tab or program. Never accept URL-backed images or markup attributes.
 const safeColor=v=>typeof v==='string'&&(/^(none|transparent|[a-z]{1,24}|#[0-9a-f]{3,8})$/i.test(v)||/^rgba?\([0-9.,% \t]+\)$/i.test(v));
 for(const key of ['fill','fillColor','backgroundV76'])if(e[key]!=null&&!safeColor(e[key]))throw new Error('剪贴板对象包含无效颜色。');
 if(e.type==='image'){
  if(typeof e.src!=='string'||!/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(e.src)||e.src.length>4e6)throw new Error('仅接受嵌入项目的 PNG/JPEG/WebP 图片。');
  if(e.pdfSrc&&!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(e.pdfSrc))throw new Error('图片印刷数据无效。');
 }
 if(e.type==='text'||e.type==='notice'){
  if(typeof e.template!=='string'||e.template.length>10000||!Number.isFinite(e.fontSize)||e.fontSize<=0||e.fontSize>200)throw new Error('文字对象内容或字号无效。');
  if(e.textRunsV77)validateRichRunsV77(e.textRunsV77,e.template);if(e.textStyleV76)textStyleV76(e.textStyleV76);if(e.fontIdV74)fontFaceKeyV79(e.fontIdV74,fontWeightV79(e),e.textStyleV76);
 }
 if(e.assetIdV74)artworkPrimitivesV74(e);if(e.patternIdV76)patternSettingsV76(e);if(e.type==='icon')handlingParamsV72(e);
 if(e.type==='barcode-qr-group'&&!barcodeSizeV70(e.w,e.h))throw new Error('条码组合必须保持原生固定尺寸。');
 if(e.type==='generated-code')validateGeneratedCodeV72(e,state.variables);
 if(e.type==='svg-symbol'){
  if(!validateSvgMark(e.svgMark).ok||e.svgMark.lines.length>6000||e.svgMark.lines.some(l=>![l.x1,l.y1,l.x2,l.y2].every(Number.isFinite)))throw new Error('剪贴板 SVG 几何无效。');
  const appearance=JSON.stringify(e.svgMark.appearance||{});if(/<|javascript:|url\(\s*https?:/i.test(appearance))throw new Error('剪贴板 SVG 包含不受支持的外部内容。');
 }
}
export function pasteBoxClipboardV84(state,g,value,targetIds,{makeId=()=>globalThis.crypto.randomUUID(),offset=0}={}){
 if(typeof value!=='string'||value.length>MAX_CLIP)throw new Error('剪贴板数据无效或过大。');
 let clip;try{clip=JSON.parse(value);}catch{throw new Error('剪贴板不包含纸盒对象。');}
 const e=clip?.object;if(clip?.schema!==BOX_CLIP_SCHEMA_V84||!e||!copyTypes.has(e.type)||e.v61PanelFill||![e.x,e.y,e.w,e.h,e.r??0].every(Number.isFinite)||e.w<=0||e.h<0)throw new Error('剪贴板对象格式不受支持。');
 resolvePastedBoxInkV105(e,state);validateClipboardObjectV84(e,state);const ids=validateTargetsV84(e,g,targetIds);
 if(state.elements.length+ids.length>500)throw new Error('图文对象超过 500 个，请减少目标面。');
 if(e.type==='barcode-qr-group'&&state.elements.some(x=>x.type==='barcode-qr-group'&&ids.includes(x.panelId)))throw new Error('目标面已有条码 + QR 固定组合，请勿重复插入。');
 const used=new Set(state.elements.map(x=>x.id)),next=structuredClone(state),copies=ids.map(panelId=>{
  const copy=placeInsideV84({...e,locked:false,hidden:false},g,g.panelMap[panelId],{offset:panelId===e.panelId?offset:0});
  copy.id=newUniqueV84(used,makeId);delete copy.zIndex;delete copy.boxGroupV85;return copy;
 });
 next.elements.push(...copies);next.selectedId=copies[0].id;return next;
}
export function reorderBoxSelectionV84(state,id,direction){
 const e=state.elements.find(e=>e.id===id);
 if(!e||e.locked||e.hidden||state.hiddenGroups?.[e.group]||e.v61PanelFill)throw new Error('请选择未锁定的可见图文。');
 const list=orderedElements(state.elements),i=list.findIndex(e=>e.id===id);
 if(direction==='up'&&i<list.length-1)return moveElementZ(state,id,'forward');
 if(direction==='down'&&i>0)return moveElementZ(state,id,'backward');
 return null;
}
export function continuousVectorV84(state,g,text,{name='整版连续矢量',fill=false,exactArtboard=false,makeId=()=>globalThis.crypto.randomUUID()}={}){
 if(typeof text!=='string'||text.length>2*1024*1024||/<!DOCTYPE|<!ENTITY/i.test(text))throw new Error('跨面 SVG 无效或超过 2 MB。');
 const clean=text.replace(/^\s*<\?xml[^?]*\?>\s*/i,'');if(exactArtboard&&fill)throw new Error('毫米原版 1:1 仅用于已绘 SVG 输入。');const mark=parseSvgMark(clean,{name,maxSegments:6000,...(exactArtboard?{preserveViewBox:{width:g.width,height:g.height}}:{})});
 const scale=exactArtboard?1:Math.min(g.width/mark.width,g.height/mark.height),w=fill||exactArtboard?g.width:mark.width*scale,h=fill||exactArtboard?g.height:mark.height*scale,id=newUniqueV84(new Set(state.elements.map(e=>e.id)),makeId);
 if(state.elements.length>=500||w<=0||h<=0)throw new Error('无法创建整版矢量对象。');
 const item=createCrossPanelArtwork(mark,{id,x:round((g.width-w)/2),y:round((g.height-h)/2),width:w,height:h,label:name});
 item.boxWholeV84=true;const next=structuredClone(state);next.elements.push(item);next.selectedId=id;next.crossPanelEdit={...next.crossPanelEdit,selection:[id]};return next;
}
export function continuousColorV84(state,g,color,opts={}){
 if(!/^#[0-9a-f]{6}$/i.test(color))throw new Error('请选择有效颜色。');
 const next=continuousVectorV84(state,g,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="0" y="0" width="100" height="100" fill="'+color+'" stroke="none"/></svg>',{...opts,name:'整版连续色块 '+color,fill:true});
 const item=next.elements.pop();item.zIndex=Math.min(0,...next.elements.map((e,i)=>Number.isFinite(e.zIndex)?e.zIndex:i))-1;next.elements.unshift(item);return next;
}


// Use the same clipped appearance as the production native SVG, not a schematic wireframe.
// Marked non-printing because the native production serializer emits this appearance independently.
export function crossPreviewMarkupV84(el,g){
 if(!el||el.hidden||el.type!=='cross-panel-artwork')return '';
 const key=String(el.id).replace(/[^a-zA-Z0-9_-]/g,'-'),raw=String(el.id).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),layer=buildNativeSvgV20Layer({elements:[el]},g);
 return '<g class="ui-only" data-box-cross-preview="'+raw+'" pointer-events="none">'+layer.defs+layer.body.replace('id="boxstudio-v20-native-appearance"','id="v84-cross-preview-'+key+'"')+'</g>';
}
export function refreshCrossPreviewV84(svg,state,g){
 const layer=svg?.querySelector('#artwork-layer');if(!layer)return;
 const items=(state.elements||[]).filter(el=>el.type==='cross-panel-artwork'&&!el.hidden&&!state.hiddenGroups?.[el.group]);
 const ids=new Set(items.map(el=>el.id));
 for(const node of layer.querySelectorAll('[data-box-cross-preview]'))if(!ids.has(node.dataset.boxCrossPreview))node.remove();
 for(const el of items){const html=crossPreviewMarkupV84(el,g),existing=layer.querySelector('[data-box-cross-preview="'+CSS.escape(el.id)+'"]');if(existing)existing.outerHTML=html;else if(el.boxWholeV84&&el.label?.startsWith('整版连续色块'))layer.insertAdjacentHTML('afterbegin',html);else layer.insertAdjacentHTML('beforeend',html);}
}
