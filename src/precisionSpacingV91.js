import {markHasPhysicalBoundsV100} from './markOutlineV100.js';
// Shared physical-mm distribution solver. A preview is a plan, never a state mutation.
import {unitsV85,sameFaceV85,isLockedV85,absRectV85} from './boxGroupsV85.js';
import {visualRectV82,unionV82} from './snapPlacementV82.js';
import {markSelectionV68} from './standaloneLayoutV68.js';
import {markSafeBoundsV99,validateMarkRotationV99} from './markTransformV99.js';
import {validateMarkDocumentV67} from './standaloneMarksV67.js';
import {pointInPolygonV85,segmentInsidePolygonV85} from './contourNestingV85.js';
import {scopePanelsV84,scopeLabelV84} from './boxEditingV84.js';
import {windowBoundsDistanceV90} from './windowInkV90.js';
const round=n=>Math.round(n*10000)/10000||0;
const eps=.00025,fail=s=>{throw Error(s);};
const rect=(x,y,w,h)=>({x,y,w,h});
const finiteRect=b=>b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>=0&&b.h>=0;
const inside=(b,f)=>b.x>=f.x-eps&&b.y>=f.y-eps&&b.x+b.w<=f.x+f.w+eps&&b.y+b.h<=f.y+f.h+eps;
const inset=(f,m)=>rect(f.x+m,f.y+m,f.w-2*m,f.h-2*m);
const boundPoints=r=>[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}];
const encloses=(poly,b)=>{if(!poly?.length)return true;const ps=poly.map(q=>Array.isArray(q)?{x:q[0],y:q[1]}:q),r=boundPoints(b);return r.every(q=>pointInPolygonV85(q,ps))&&r.every((q,i)=>segmentInsidePolygonV85(q,r[(i+1)%r.length],ps));};
const label=e=>String(e.label||e.name||e.template?.split('\n')[0]||e.icon||({shape:'矩形',line:'线条',image:'图片',text:'文字',notice:'变量提示','generated-code':'独立编码','barcode-qr-group':'条码 + QR','artwork-path':'矢量路径','compound-path':'复合路径'})[e.type]||e.type||'对象').slice(0,72);
export const cssPxMmV91=25.4/96;
export function spacingContextV91(s,ids,{geometry:g=null,isolate=null}={}){
 if(!Array.isArray(ids)||new Set(ids).size!==ids.length)fail('选择无效。');
 let units,frame,margin,face,polygon=null,safePolygon=null,window=null;
 if(g){
  units=unitsV85(s,g,ids,{isolate,allowLocked:true});
  face=sameFaceV85(units);const p=g.panelMap[face];
  if(!face||!p||!scopePanelsV84(g).some(q=>q.id===face))fail('请选择同一实际印刷面的两个以上独立对象或组。');
  frame=rect(p.x,p.y,p.w,p.h);margin=Number(g.structure?.safe??s.structure?.safe??0);
  polygon=p.points?.length>=3?p.points:null;safePolygon=g.safePolygons?.find(q=>q.panelId===face)?.points||null;
  window=g.physicalWindowV89?.panelId===face?g.physicalWindowV89:null;
  if(window&&window.status!=='valid')fail('当前开窗结构有误，请先修正。');
  units=units.map(r=>({...r,label:(r.group?'组 · '+r.items.length+' 项 · ':'')+label(r.items[0]),locked:r.items.some(e=>isLockedV85(s,e))}));
 }else{
  frame=rect(0,0,s.artboard.width,s.artboard.height);margin=8;face=s.activeMarkFaceV74||'front';
  units=markSelectionV68(s,ids).map(e=>({key:e.id,ids:[e.id],items:[e],bounds:visualRectV82(e),label:label(e),locked:!!e.locked}));
  units.forEach(r=>validateMarkRotationV99(r.items[0]));
 }
 if(units.length<2||units.length>500||ids.some(id=>!units.some(r=>r.ids.includes(id))))fail('请选择两个以上完整、可见独立对象或组。');
 if(!finiteRect(frame)||frame.w<=0||frame.h<=0||!Number.isFinite(margin)||margin<0||units.some(r=>!finiteRect(r.bounds)))fail('当前画板或对象尺寸无效。');
 return {state:s,geometry:g,isolate,units,frame,margin,face,faceLabel:g?scopeLabelV84(g.panelMap[face]):face==='side'?'侧唛':'正唛',polygon,safePolygon,window};
}
export function spacingPlanV91(context,{axis='x',mode='fixed',range='selection',anchor='key',keyId,amount=6,unit='mm'}={}){
 const {state:s,geometry:g,units,frame,margin,polygon,safePolygon,window}=context;
 if(!['x','y'].includes(axis)||!['fixed','auto'].includes(mode)||!['selection','frame','safe'].includes(range)||!['start','center','end','key'].includes(anchor)||!['mm','px'].includes(unit))fail('间距选项无效。');
 const size=axis==='x'?'w':'h',other=axis==='x'?'y':'x';
 const rows=[...units].sort((a,b)=>a.bounds[axis]-b.bounds[axis]||a.bounds[other]-b.bounds[other]||String(a.key).localeCompare(String(b.key)));
 const original=unionV82(rows.map(r=>r.bounds)),safe=inset(frame,margin),ref=range==='selection'?original:range==='safe'?safe:frame;
 const rotated=!g&&rows.some(r=>markHasPhysicalBoundsV100(r.items[0]));
 // For auto filling an artboard/safe zone keep the requested distance
 // between declared rotated frames but reserve their actual paint extents
 // at the leading/trailing edges. No such adjustment to old r=0 layouts.
 let effective=ref;
 if(rotated&&range!=='selection'){
  const first=rows[0],last=rows.at(-1),a=markSafeBoundsV99(first.items[0]),b=markSafeBoundsV99(last.items[0]);
  const lead=Math.max(0,first.bounds[axis]-a[axis]),trail=Math.max(0,b[axis]+b[size]-last.bounds[axis]-last.bounds[size]);
  effective={...ref,[axis]:ref[axis]+lead,[size]:ref[size]-lead-trail};
 }
 if(!finiteRect(ref)||ref.w<=0||ref.h<=0)fail('所选范围没有可用空间。');
 const total=rows.reduce((n,r)=>n+r.bounds[size],0),gap=mode==='auto'?(effective[size]-total)/(rows.length-1):amount*(unit==='px'?cssPxMmV91:1);
 if(!Number.isFinite(gap)||gap< -eps||mode==='fixed'&&(!Number.isFinite(amount)||amount<0))fail('间距无效或空间不足；不允许负间距重叠。');
 const distance=Math.max(0,gap),extent=total+distance*(rows.length-1);let start=effective[axis],key=rows.find(r=>r.key===keyId||r.ids.includes(keyId));
 if(mode==='fixed'){
  if(anchor==='center')start+=(effective[size]-extent)/2;
  else if(anchor==='end')start+=effective[size]-extent;
  else if(anchor==='key'){
   if(!key)fail('请选择要保持不动的关键对象或组。');
   start=key.bounds[axis];for(const row of rows){if(row===key)break;start-=row.bounds[size]+distance;}
  }
 }
 const limit=range==='safe'?safe:frame,updates=new Map(),entry=[];let cursor=start;
 for(const row of rows){
  const delta=rotated?cursor-row.bounds[axis]:round(cursor-row.bounds[axis]);cursor+=row.bounds[size]+distance;
  if(row.locked&&Math.abs(delta)>eps)fail('锁定对象或组不能移动；请固定它作为关键对象，或解锁后重试。');
  const leaves=[];
  for(const item of row.items){
   const old=g?absRectV85(item,g):visualRectV82(item);
   const next={...item,[axis]:Math.abs(delta)<=(rotated?1e-10:eps)?item[axis]:rotated?item[axis]+delta:round(item[axis]+delta)},b=g?absRectV85(next,g):visualRectV82(next);
   if(!inside(!g&&markHasPhysicalBoundsV100(next)?markSafeBoundsV99(next):b,limit)||!encloses(polygon,b)||range==='safe'&&!encloses(safePolygon,b))fail('拟排布超出印刷面、异形边界或安全区。未裁剪或压缩任何对象。');
   // Conservatively reserve the rectangle around a native rounded window plus clearance.
   if(window){const d=windowBoundsDistanceV90({minX:b.x,minY:b.y,maxX:b.x+b.w,maxY:b.y+b.h},window.bounds);if(d===null||d<Math.max(2,margin)-eps)fail('拟排布进入真实开窗或周围安全边距。');}
   leaves.push({old,b,id:item.id});
   if(next[axis]!==item[axis])updates.set(item.id,next[axis]);
  }
  const after=unionV82(leaves.map(e=>e.b));entry.push({key:row.key,label:row.label,locked:row.locked,keyAnchor:mode==='fixed'&&anchor==='key'&&row===key,before:row.bounds,after,delta:after[axis]-row.bounds[axis],leaves});
 }
 if(range!=='selection'&&entry.some(e=>e.after[axis]<ref[axis]-eps||e.after[axis]+e.after[size]>ref[axis]+ref[size]+eps))fail('拟排布超过指定参考范围。');
 const metrics=entry.slice(1).map((e,i)=>({before:e.before[axis]-entry[i].before[axis]-entry[i].before[size],after:e.after[axis]-entry[i].after[axis]-entry[i].after[size]}));
 if(metrics.some(m=>m.after< -eps||Math.abs(m.after-distance)>eps))fail('指定间距无法在现有精度内表示。');
 const next=structuredClone(s);
 for(const item of next.elements)if(updates.has(item.id))item[axis]=updates.get(item.id);
 if(!g)validateMarkDocumentV67(next);
 return {state:next,changed:updates.size,axis,frame,safe,reference:ref,range,entry,gaps:metrics,gap:distance,faceLabel:context.faceLabel,margin,window};
}
