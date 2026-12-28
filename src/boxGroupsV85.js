import {resolvePastedBoxInkV105} from './boxInkStylesV105.js';
import {COMPOUND_TYPE_V87,isCompoundPathV87,compoundInsidePanelV87,scaleCompoundPaintV87} from './compoundPathV87.js';
import {PATH_TYPE_V86,isArtworkPathV86,pathInsidePanelV86} from './artworkPathV86.js';
// Ordinary paper-artwork selection. Groups remain editable native leaf objects:
// the metadata never introduces extra print commands or alters panel reassignment.
import {elementInsidePanel,resolveElementRect} from './geometry.js';
import {visualRectV82,unionV82,solvePlacementV82} from './snapPlacementV82.js';
import {normalizeZOrder} from './objectOrder.js';
import {isPackageNoticeVisible} from './variables.js';
import {validateClipboardObjectV84,scopePanelsV84} from './boxEditingV84.js';
import {validateRichRunsV77} from './richTextLayoutV77.js';
import {textStyleV76} from './textLayoutV76.js';
const types=new Set(['text','notice','shape','line','icon','image','svg-symbol',PATH_TYPE_V86,COMPOUND_TYPE_V87]);
const round=n=>Math.round(n*10000)/10000||0;
const fail=msg=>{throw new Error(msg);};
const clone=structuredClone;
export const BOX_GROUP_CLIP_V85='boxstudio-multi-artwork-v85',BOX_GROUP_MIME_V85='application/x-boxstudio-multi-artwork+json';
export const MAX_BUNDLE_V85=12*1024*1024;
export function groupableV85(s,e,g){
 return !!(e&&types.has(e.type)&&g.panelMap[e.panelId]&&!e.v61PanelFill&&!e.hidden&&!s.hiddenGroups?.[e.group]&&(e.type!=='notice'||isPackageNoticeVisible(s.variables))&&[e.x,e.y,e.w,e.h,e.r??0].every(Number.isFinite)&&e.w>0&&e.h>=0);
}
export function groupMembersV85(s,id){const k=s.elements.find(e=>e.id===id)?.boxGroupV85;return k?s.elements.filter(e=>e.boxGroupV85===k):[];}
export function isLockedV85(s,e){return !!(e?.locked||s.lockedGroups?.[e?.group]);}
export function normalizeSelectionV85(s,g,ids,{isolate=null}={}){
 const chosen=new Set();for(const id of ids||[]){const el=s.elements.find(e=>e.id===id);if(!groupableV85(s,el,g)||isolate&&el.boxGroupV85!==isolate)continue;chosen.add(id);if(el.boxGroupV85&&!isolate)for(const item of groupMembersV85(s,id))if(groupableV85(s,item,g))chosen.add(item.id);}
 return [...chosen];
}
export function unitsV85(s,g,ids,{isolate=null,mutating=true,allowLocked=false}={}){
 const normalized=normalizeSelectionV85(s,g,ids,{isolate}),selected=new Set(normalized),rows=[],seen=new Set();
 for(const id of normalized){const e=s.elements.find(e=>e.id===id),group=e.boxGroupV85&&!isolate?e.boxGroupV85:null,key=group||id;if(seen.has(key))continue;seen.add(key);
  const members=group?groupMembersV85(s,id):[e];
  if(mutating&&members.some(x=>!selected.has(x.id)))fail('组内含隐藏或失效对象；请先恢复可见性。');
  if(mutating&&!allowLocked&&members.some(x=>isLockedV85(s,x)))fail('所选对象或所属图层已锁定。请先解锁。');
  const items=members.filter(x=>selected.has(x.id)),bounds=unionV82(items.map(x=>absRectV85(x,g)));
  if(bounds)rows.push({key,group,items,ids:items.map(x=>x.id),bounds});
 }
 return rows;
}
export function absRectV85(e,g){const p=g.panelMap[e.panelId];return p?visualRectV82({...e,x:p.x+e.x,y:p.y+e.y}):null;}
export function selectionBoundsV85(s,g,ids){return unionV82(ids.map(id=>s.elements.find(e=>e.id===id)).filter(e=>groupableV85(s,e,g)).map(e=>absRectV85(e,g)));}
export function sameFaceV85(rows){const panels=new Set(rows.flatMap(x=>x.items.map(e=>e.panelId)));return panels.size===1?[...panels][0]:null;}
function insideV85(e,g){
 if(isArtworkPathV86(e))return pathInsidePanelV86(e,g);if(isCompoundPathV87(e))return compoundInsidePanelV87(e,g);
 const r=visualRectV82(e),p=g.panelMap[e.panelId];if(!r||!p)return false;
 // A conservative bound prevents rotated content crossing knife or polygon edges.
 if(r.x<-.002||r.y<-.002||r.x+r.w>p.w+.002||r.y+r.h>p.h+.002)return false;
 if(p.points?.length>=3)return elementInsidePanel({...e,x:Math.max(0,r.x),y:Math.max(0,r.y),w:r.w,h:r.h,r:0},g);
 return true;
}
function applyV85(s,g,rows,patch){
 const next=clone(s),updates=new Map();for(const row of rows)for(const e of row.items){const n=patch(clone(e),row);if(![n.x,n.y,n.w,n.h,n.r??0].every(Number.isFinite)||n.w<=0||n.h<0||!insideV85(n,g))fail('操作将使对象超出原印刷面或异形刀版边界；未改变任何对象。');updates.set(n.id,n);}
 next.elements=next.elements.map(e=>updates.get(e.id)||e);return next;
}
function freshV85(prefix,s,makeId,used=new Set(s.elements.flatMap(e=>[e.id,e.boxGroupV85]).filter(Boolean))){for(let i=0;i<10;i++){const v=prefix+makeId();if(/^[A-Za-z0-9_-]{1,150}$/.test(v)&&!used.has(v)){used.add(v);return v;}}fail('无法创建新的独立对象/组标识。');}
const uid=()=>globalThis.crypto.randomUUID();
export function groupSelectionV85(s,g,ids,{makeId=uid}={}){
 const rows=unitsV85(s,g,ids);if(rows.length<2||rows.some(r=>r.group))fail('请选择同一面的两个以上未编组对象；已有组请先取消编组。');
 if(!sameFaceV85(rows))fail('普通图文只能在同一印刷面编组。跨面连续图稿请使用“整版连续”。');
 const wanted=new Set(rows.flatMap(r=>r.ids)),next=clone(s),id=freshV85('grp-',s,makeId);for(const e of next.elements)if(wanted.has(e.id))e.boxGroupV85=id;return next;
}
export function ungroupSelectionV85(s,g,ids){const rows=unitsV85(s,g,ids);if(!rows.some(r=>r.group))fail('请选择一个完整组。');const keys=new Set(rows.map(r=>r.group).filter(Boolean)),next=clone(s);for(const e of next.elements)if(keys.has(e.boxGroupV85))delete e.boxGroupV85;return next;}
export function lockSelectionV85(s,g,ids,locked,{isolate=null}={}){
 const rows=unitsV85(s,g,ids,{isolate,allowLocked:true});if(!rows.length)fail('请先选择图文。');if(rows.some(r=>r.items.some(e=>s.lockedGroups?.[e.group])))fail('所属图层已锁定。');
 const set=new Set(rows.flatMap(r=>r.ids)),next=clone(s);for(const e of next.elements)if(set.has(e.id))e.locked=!!locked;return next;
}
export function deleteSelectionV85(s,g,ids,{isolate=null}={}){
 const rows=unitsV85(s,g,ids,{isolate});if(!rows.length)fail('请先选择图文。');const set=new Set(rows.flatMap(r=>r.ids)),next=clone(s);next.elements=next.elements.filter(e=>!set.has(e.id));
 const frequency=new Map();for(const e of next.elements)if(e.boxGroupV85)frequency.set(e.boxGroupV85,(frequency.get(e.boxGroupV85)||0)+1);for(const e of next.elements)if(e.boxGroupV85&&frequency.get(e.boxGroupV85)<2)delete e.boxGroupV85;
 next.selectedId=null;return next;
}
export function translateSelectionV85(s,g,ids,dx,dy,opts={}){
 if(![dx,dy].every(Number.isFinite))fail('移动量无效。');const rows=unitsV85(s,g,ids,opts);if(!rows.length)fail('请先选择图文。');
 return applyV85(s,g,rows,e=>({...e,x:round(e.x+dx),y:round(e.y+dy)}));
}
export function transformSelectionV85(s,g,ids,{scale=1,angle=0,dx=0,dy=0,anchor='center',isolate=null}={}){
 const rows=unitsV85(s,g,ids,{isolate});if(!rows.length)fail('请先选择图文。');
 if(![scale,angle,dx,dy].every(Number.isFinite)||scale<=0||scale>100||Math.abs(angle)>3600)fail('变换参数无效。');
 const panel=sameFaceV85(rows);if(!panel&&(scale!==1||angle!==0))fail('非相邻印刷面的普通对象不能统一缩放或旋转；可按相同距离移动各面对象。');
 if(scale===1&&angle===0)return translateSelectionV85(s,g,ids,dx,dy,{isolate});
 const b=unionV82(rows.map(r=>r.bounds)),ax=b.x+(anchor==='top-left'?0:b.w/2),ay=b.y+(anchor==='top-left'?0:b.h/2),radian=angle*Math.PI/180,c=Math.cos(radian),sn=Math.sin(radian),p=g.panelMap[panel];
 return applyV85(s,g,rows,e=>{
  const x=(p.x+e.x+e.w/2-ax)*scale,y=(p.y+e.y+e.h/2-ay)*scale;
  e.w=round(e.w*scale);e.h=round(e.h*scale);if(e.w<4||e.type!=='line'&&e.h<4)fail('缩放后对象小于 4 mm；请增大比例。');
  e.x=round(ax+c*x-sn*y+dx-p.x-e.w/2);e.y=round(ay+sn*x+c*y+dy-p.y-e.h/2);e.r=round((((e.r||0)+angle)%360+540)%360-180);
  if(isArtworkPathV86(e))e.pathPaintV86={...e.pathPaintV86,strokeWidth:round(e.pathPaintV86.strokeWidth*scale)};if(isCompoundPathV87(e))scaleCompoundPaintV87(e,scale);
  if(['text','notice'].includes(e.type)){e.fontSize=round((e.fontSize||5)*scale);if(e.fontSize<1||e.fontSize>80)fail('缩放后的字号超出 1–80 mm。');if(e.textRunsV77?.length){e.textRunsV77=e.textRunsV77.map(r=>({...r,fontSize:round(r.fontSize*scale)}));validateRichRunsV77(e.textRunsV77,e.template);}if(e.textStyleV76){e.textStyleV76={...e.textStyleV76,letterSpacing:round((e.textStyleV76.letterSpacing||0)*scale)};textStyleV76(e.textStyleV76);}}
  return e;
 });
}
const factors={left:['x',0],center:['x',.5],right:['x',1],top:['y',0],middle:['y',.5],bottom:['y',1]};
export function alignSelectionV85(s,g,ids,direction,{target='selection',keyId=s.selectedId,isolate=null}={}){
 const rows=unitsV85(s,g,ids,{isolate});if(!rows.length||!factors[direction])fail('请选择有效的对齐对象和方向。');
 const [axis,factor]=factors[direction],size=axis==='x'?'w':'h',key=rows.find(r=>r.ids.includes(keyId)),all=unionV82(rows.map(r=>r.bounds));let targetFor=row=>all;
 if(target==='key'){if(rows.length<2||!key)fail('关键对象对齐需要至少两个独立对象或组。');targetFor=()=>key.bounds;}
 else if(target==='face'){targetFor=row=>{const face=sameFaceV85([row]);if(!face)fail('组跨面，无法以单面边界对齐。');return g.panelMap[face];};}
 else if(target==='selection'){if(rows.length<2)fail('按选择范围对齐需要两个以上独立对象或组。');if(!sameFaceV85(rows))fail('跨面对象请选择“各自印刷面”对齐。');}
 else fail('对齐目标无效。');
 if(target==='key'&&!sameFaceV85(rows))fail('关键对象对齐仅适合同一印刷面。');
 return applyV85(s,g,rows,(e,row)=>{const ref=targetFor(row),delta=ref[axis]+ref[size]*factor-row.bounds[axis]-row.bounds[size]*factor;e[axis]=round(e[axis]+delta);return e;});
}
export function distributeSelectionV85(s,g,ids,axis,{gap=null,isolate=null}={}){
 const rows=unitsV85(s,g,ids,{isolate}),size=axis==='x'?'w':'h';if(!['x','y'].includes(axis)||rows.length<3)fail('等距分布需要三个以上独立对象或组。');if(!sameFaceV85(rows))fail('等距分布只能在同一印刷面内进行。');
 rows.sort((a,b)=>a.bounds[axis]-b.bounds[axis]);const first=rows[0].bounds[axis],end=Math.max(...rows.map(r=>r.bounds[axis]+r.bounds[size])),total=rows.reduce((a,r)=>a+r.bounds[size],0);const actual=gap===null?(end-first-total)/(rows.length-1):gap;
 if(!Number.isFinite(actual)||actual<-.0001)fail('可用空间不足，无法建立非负等间距；请增大跨度或指定间距。');
 const offsets=new Map();let cursor=first;for(const row of rows){offsets.set(row.key,cursor-row.bounds[axis]);cursor+=row.bounds[size]+Math.max(0,actual);}
 return applyV85(s,g,rows,(e,row)=>{e[axis]=round(e[axis]+offsets.get(row.key));return e;});
}
export function orderSelectionV85(s,g,ids,direction,{isolate=null}={}){
 const units=unitsV85(s,g,ids,{isolate});if(!units.length)fail('请先选择图文。');const wanted=new Set(units.flatMap(r=>r.ids)),next=normalizeZOrder(s),list=next.elements;
 // Move the selected block(s) past one unselected leaf without changing internal order.
 let moved=false;if(direction==='up'){for(let i=list.length-2;i>=0;i--)if(wanted.has(list[i].id)&&!wanted.has(list[i+1].id)){[list[i],list[i+1]]=[list[i+1],list[i]];moved=true;}}
 else if(direction==='down'){for(let i=1;i<list.length;i++)if(wanted.has(list[i].id)&&!wanted.has(list[i-1].id)){[list[i],list[i-1]]=[list[i-1],list[i]];moved=true;}}
 else fail('图层方向无效。');if(!moved)return null;list.forEach((e,i)=>e.zIndex=i);return next;
}
export function captureSelectionV85(s,g,ids,{isolate=null}={}){
 const rows=unitsV85(s,g,ids,{isolate,allowLocked:true});if(!rows.length||!sameFaceV85(rows))fail('组合剪贴板仅支持同一面的普通图文；不同面请分别复制。');
 const set=new Set(rows.flatMap(r=>r.ids)),items=normalizeZOrder(s).elements.filter(e=>set.has(e.id)).map(e=>{if(isolate)delete e.boxGroupV85;return e;});
 const value=JSON.stringify({schema:BOX_GROUP_CLIP_V85,objects:items});if(value.length>MAX_BUNDLE_V85)fail('组合超过 12 MB。');return value;
}
export function pasteSelectionV85(s,g,value,targetIds,{makeId=uid,offset=0}={}){
 if(typeof value!=='string'||value.length>MAX_BUNDLE_V85||!Number.isFinite(offset))fail('组合剪贴板无效。');let clip;try{clip=JSON.parse(value)}catch{fail('组合剪贴板不是有效 JSON。')}
 const items=clip?.objects,targets=[...new Set(targetIds||[])],allowed=new Set(scopePanelsV84(g).map(p=>p.id));
 if(clip?.schema!==BOX_GROUP_CLIP_V85||!Array.isArray(items)||!items.length||items.length>500||!targets.length||!targets.every(id=>allowed.has(id))||s.elements.length+items.length*targets.length>500)fail('组合内容或目标印刷面无效，最多 500 个对象。');
 const source=items[0].panelId;if(!items.every(e=>e&&types.has(e.type)&&e.panelId===source&&!e.v61PanelFill&&[e.x,e.y,e.w,e.h,e.r??0].every(Number.isFinite)&&e.w>0&&e.h>=0&&(!e.boxGroupV85||typeof e.boxGroupV85==='string'&&/^grp-[A-Za-z0-9_-]{1,145}$/.test(e.boxGroupV85))))fail('组合中有不受支持的对象或混合印刷面。');
 for(const e of items){resolvePastedBoxInkV105(e,s);validateClipboardObjectV84(e,s);}const b=unionV82(items.map(visualRectV82)),used=new Set(s.elements.flatMap(e=>[e.id,e.boxGroupV85]).filter(Boolean)),next=clone(s),ids=[];
 for(const panelId of targets){
  const p=g.panelMap[panelId],lx=-b.x,hx=p.w-b.x-b.w,ly=-b.y,hy=p.h-b.y-b.h;if(lx>hx+.002||ly>hy+.002)fail('目标面无法容纳原组合的毫米尺寸；未粘贴或缩放。');
  const limit=(n,a,z)=>Math.max(a,Math.min(z,n)),delta=panelId===source?offset:0,tries=[[limit(delta,lx,hx),limit(delta,ly,hy)],[(lx+hx)/2,(ly+hy)/2]];
  if(p.points?.length>=3)for(const a of [.2,.4,.6,.8])for(const d of [.2,.4,.6,.8])tries.push([lx+(hx-lx)*a,ly+(hy-ly)*d]);
  const placed=tries.map(([dx,dy])=>items.map(e=>({...clone(e),panelId,x:round(e.x+dx),y:round(e.y+dy),hidden:false,locked:false}))).find(list=>list.every(e=>insideV85(e,g)));if(!placed)fail('异形面边界无法容纳整个组；未产生部分副本。');
  const groups=new Map();for(const e of placed){if(e.boxGroupV85){if(!groups.has(e.boxGroupV85))groups.set(e.boxGroupV85,freshV85('grp-',s,makeId,used));e.boxGroupV85=groups.get(e.boxGroupV85);}e.id=freshV85('box-art-',s,makeId,used);delete e.zIndex;next.elements.push(e);ids.push(e.id);}
 }
 next.selectedId=ids[0];return{state:next,ids};
}
export function guidesV85(s,g){return (Array.isArray(s.boxGuidesV85)?s.boxGuidesV85:[]).filter(q=>q&&typeof q.id==='string'&&/^guide-[A-Za-z0-9_-]{1,145}$/.test(q.id)&&['x','y'].includes(q.axis)&&Number.isFinite(q.value)&&q.value>=0&&q.value<=(q.axis==='x'?g.width:g.height)).slice(0,80);}
export function editGuideV85(s,g,{axis,value,id,remove=false,makeId=uid}={}){
 const rows=guidesV85(s,g),next=clone(s);if(remove){next.boxGuidesV85=rows.filter(q=>q.id!==id);return next;}
 if(!['x','y'].includes(axis)||!Number.isFinite(value)||value<0||value>(axis==='x'?g.width:g.height))fail('参考线必须位于展开刀版内，单位 mm。');
 if(rows.some(q=>q.axis===axis&&Math.abs(q.value-value)<.00005&&q.id!==id))fail('该位置已存在参考线。');
 if(!id&&rows.length>=80)fail('最多 80 条参考线。');
 const q={id:id||freshV85('guide-',s,makeId,new Set(rows.map(q=>q.id))),axis,value:round(value)};next.boxGuidesV85=[...rows.filter(x=>x.id!==q.id),q];return next;
}
export function guideTargetsV85(s,g){return s.boxGuideSnapV85===false?[]:guidesV85(s,g).map(q=>({id:q.id,x:q.axis==='x'?q.value:0,y:q.axis==='y'?q.value:0,w:0,h:0,frame:true,axisOnly:q.axis}));}
export function multiPlacementV85(s,g,ids,dx,dy,tolerance,{skip=false,isolate=null}={}){
 const rows=unitsV85(s,g,ids,{isolate}),members=rows.flatMap(r=>r.items),wanted=new Set(members.map(e=>e.id)),b=unionV82(rows.map(r=>r.bounds)),limits={x:[-Infinity,Infinity],y:[-Infinity,Infinity]};
 for(const e of members){const r=absRectV85(e,g),p=g.panelMap[e.panelId];limits.x=[Math.max(limits.x[0],p.x-r.x),Math.min(limits.x[1],p.x+p.w-r.x-r.w)];limits.y=[Math.max(limits.y[0],p.y-r.y),Math.min(limits.y[1],p.y+p.h-r.y-r.h)];}
 if(!b||limits.x[0]>limits.x[1]||limits.y[0]>limits.y[1])fail('所选对象当前超出面板边界。');
 return solvePlacementV82(b,[...s.elements.filter(e=>!wanted.has(e.id)&&groupableV85(s,e,g)).map(e=>absRectV85(e,g)),...Object.values(g.panelMap).map(p=>({...p,frame:true})),...guideTargetsV85(s,g)],dx,dy,{tolerance,enabled:s.smartGuidesV77!==false&&!skip,limits});
}
