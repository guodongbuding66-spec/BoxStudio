import {markHasPhysicalBoundsV100} from './markOutlineV100.js';
// Clipboard entries and reference lines belong to the active design, not the rendered print preview.
import {markBoundsV68} from './standaloneLayoutV68.js';
import {markUnionBoundsV99,validateMarkRotationV99} from './markTransformV99.js';
import {validateMarkDocumentV67,visibleMarkElementsV67} from './standaloneMarksV67.js';
export const MARK_CLIPBOARD_MIME_V83='application/x-boxstudio-mark-objects+json';
const schema='boxstudio-mark-objects-v83',MAX_BYTES=12*1024*1024,round=n=>Math.round(n*1000)/1000;
export function captureMarkClipboardV83(doc,ids){
 const elements=visibleMarkElementsV67(doc).filter(e=>ids.includes(e.id));if(!elements.length)throw new Error('请选择要复制的可见对象。');
 const value=JSON.stringify({schema,elements});if(value.length>MAX_BYTES)throw new Error('复制对象超过 12 MB，请缩小选择范围。');
 return value;
}
export function pasteMarkClipboardV83(doc,value,{offset=6,makeId=()=>globalThis.crypto.randomUUID()}={}){
 if(typeof value!=='string'||value.length>MAX_BYTES)throw new Error('剪贴板数据无效或过大。');
 let clip;try{clip=JSON.parse(value);}catch{throw new Error('剪贴板不是 BoxStudio 对象。');}
 if(clip.schema!==schema||!Array.isArray(clip.elements)||!clip.elements.length||doc.elements.length+clip.elements.length>500)throw new Error('剪贴板不是受支持的对象或超出 500 个对象上限。');
 if(!clip.elements.every(e=>e&&[e.x,e.y,e.w,e.h].every(Number.isFinite)&&e.w>0&&e.h>0))throw new Error('剪贴板对象的坐标或尺寸不合法。');
 clip.elements.forEach(validateMarkRotationV99);
 if(!Number.isFinite(offset))throw new Error('粘贴偏移无效。');
 const rotated=clip.elements.some(markHasPhysicalBoundsV100),quantize=rotated?n=>n:round,b=rotated?markUnionBoundsV99(clip.elements,{safe:true}):markBoundsV68(clip.elements),{width,height}=doc.artboard;
 if(b.w>width+(rotated?1e-7:.001)||b.h>height+(rotated?1e-7:.001))throw new Error('所选对象整体大于目标画布，原始尺寸不会被自动压缩。');
 const dx=Math.max(-b.x,Math.min(width-b.right,offset)),dy=Math.max(-b.y,Math.min(height-b.bottom,offset));
 const same=new Set(doc.elements.map(e=>e.id)),next=structuredClone(doc),ids=[];
 for(const raw of clip.elements){
  let id='';for(let i=0;i<10;i++){id='mark-paste-'+makeId();if(!same.has(id))break;id='';}
  if(!id)throw new Error('无法生成不重复的对象编号。');same.add(id);ids.push(id);
  // Variable bindings are deliberately not resolved to literal text; the destination project supplies its data.
  next.elements.push({...raw,id,panelId:'label',group:'marks',x:quantize(raw.x+dx),y:quantize(raw.y+dy),locked:false,hidden:false});
 }
 next.selectedId=ids.at(-1);validateMarkDocumentV67(next);return{state:next,ids};
}
export function markGuidesV83(doc){
 const raw=doc.markGuidesV83?.[doc.activeMarkFaceV74||'front'];
 if(!Array.isArray(raw))return[];
 const ids=new Set(),{width,height}=doc.artboard;
 return raw.slice(0,128).filter(g=>{
  const ok=g&&typeof g.id==='string'&&g.id.length<120&&!ids.has(g.id)&&['x','y'].includes(g.axis)&&Number.isFinite(g.value)&&g.value>=0&&g.value<=(g.axis==='x'?width:height);
  if(ok)ids.add(g.id);return ok;
 }).map(g=>({id:g.id,axis:g.axis,value:round(g.value)}));
}
export function updateMarkGuideV83(doc,{id,axis,value,remove=false}){
 const current=markGuidesV83(doc),face=doc.activeMarkFaceV74||'front';
 if(typeof id!=='string'||!id||id.length>=120)throw new Error('参考线编号无效。');
 let rows;
 if(remove)rows=current.filter(g=>g.id!==id);
 else{
  if(!['x','y'].includes(axis)||!Number.isFinite(value)||value<0||value>(axis==='x'?doc.artboard.width:doc.artboard.height))throw new Error('参考线须在当前画板范围之内。');
  if(!current.some(g=>g.id===id)&&current.length>=128)throw new Error('每个画板最多支持 128 条参考线。');
  rows=current.filter(g=>g.id!==id).concat({id,axis,value:round(value)});
 }
 const next=structuredClone(doc);next.markGuidesV83={...next.markGuidesV83,[face]:rows};return next;
}
export function rulerTicksV83(mm,scale){
 if(!Number.isFinite(mm)||mm<=0||!Number.isFinite(scale)||scale<=0)return[];
 const ideal=45/scale,power=10**Math.floor(Math.log10(ideal)),unit=[1,2,5,10].map(v=>v*power).find(v=>v>=ideal)||power*10,step=unit/5;
 const result=[];
 for(let i=0;i<=Math.floor(mm/step+1e-6)&&i<5000;i++){const value=round(i*step);result.push({value,major:i%5===0});}
 return result;
}
