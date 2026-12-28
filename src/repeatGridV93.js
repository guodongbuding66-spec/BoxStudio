import {markHasPhysicalBoundsV100} from './markOutlineV100.js';
// Non-destructive print-mm array. Pure planning; only the editor commits the result.
import {unitsV85,sameFaceV85,isLockedV85} from './boxGroupsV85.js';
import {visualRectV82,unionV82} from './snapPlacementV82.js';
import {orderedElements} from './objectOrder.js';
import {scopePanelsV84,scopeLabelV84,validateClipboardObjectV84} from './boxEditingV84.js';
import {pathInsidePanelV86,PATH_TYPE_V86} from './artworkPathV86.js';
import {compoundInsidePanelV87,COMPOUND_TYPE_V87} from './compoundPathV87.js';
import {markSelectionV68} from './standaloneLayoutV68.js';
import {markSafeBoundsV99,validateMarkRotationV99} from './markTransformV99.js';
import {syncMarkFacesV74} from './markFacesV74.js';
import {validateMarkDocumentV67} from './standaloneMarksV67.js';
import {artworkPrimitivesV74} from './artworkLibraryV74.js';
import {pointInPolygonV85,segmentInsidePolygonV85} from './contourNestingV85.js';
import {windowBoundsDistanceV90} from './windowInkV90.js';
const clone=structuredClone,round=n=>Math.round(n*1e8)/1e8||0,eps=.00025,fail=s=>{throw Error(s);};
export const GRID_PX_MM_V93=25.4/96;
const rect=(x,y,w,h)=>({x,y,w,h}),finite=b=>b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>=0&&b.h>=0;
const inside=(b,f)=>b.x>=f.x-eps&&b.y>=f.y-eps&&b.x+b.w<=f.x+f.w+eps&&b.y+b.h<=f.y+f.h+eps;
const overlap=(a,b)=>a.x<b.x+b.w-eps&&a.x+a.w>b.x+eps&&a.y<b.y+b.h-eps&&a.y+a.h>b.y+eps;
const pad=(b,n)=>rect(b.x-n,b.y-n,b.w+n*2,b.h+n*2);
const shifted=(b,x,y)=>rect(round(b.x+x),round(b.y+y),b.w,b.h);
const points=b=>[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}];
function enclosed(poly,b){if(!poly?.length)return true;const p=poly.map(q=>Array.isArray(q)?{x:q[0],y:q[1]}:q),q=points(b);return q.every(v=>pointInPolygonV85(v,p))&&q.every((v,i)=>segmentInsidePolygonV85(v,q[(i+1)%q.length],p));}
const allowedBox=new Set(['text','shape','line','image','icon',PATH_TYPE_V86,COMPOUND_TYPE_V87]),allowedMark=new Set(['text','shape','image','icon']);
const names=e=>String(e.label||e.name||e.template?.split('\n')[0]||e.icon||e.type||'对象').slice(0,65);
// Visual AABB includes the declared frame plus conservative legacy stroke/asset
// control bounds. Native path frames already include their physical strokes.
export function repeatBoundsV93(e,{box=false}={}){
 if(!e||![e.x,e.y,e.w,e.h,e.r??0].every(Number.isFinite)||e.w<=0||e.h<0||e.type!=='line'&&e.h<=0)return null;const v=visualRectV82(e);if(!v)return null;
 if(!box&&markHasPhysicalBoundsV100(e)){validateMarkRotationV99(e);return markSafeBoundsV99(e);}
 if(e.type==='icon')return pad(v,2);
 if(e.type==='line')return pad(v,box?1:.3);
 if(e.type==='shape'&&!e.assetIdV74&&!e.patternIdV76&&!e.v61PanelFill)return pad(v,box?1:.3);
 if(e.assetIdV74){
  const parts=artworkPrimitivesV74(e),r=(e.r||0)*Math.PI/180,c=Math.cos(r),s=Math.sin(r),out=[v];
  for(const part of parts){const raw=part.ops.flatMap(([op,...args])=>Array.from({length:args.length/2},(_,i)=>({x:args[i*2],y:args[i*2+1]})));if(!raw.length)continue;
   const transformed=raw.map(q=>({x:e.x+e.w/2+c*(q.x-e.w/2)-s*(q.y-e.h/2),y:e.y+e.h/2+s*(q.x-e.w/2)+c*(q.y-e.h/2)})),xx=transformed.map(q=>q.x),yy=transformed.map(q=>q.y);
   out.push(pad(rect(Math.min(...xx),Math.min(...yy),Math.max(...xx)-Math.min(...xx),Math.max(...yy)-Math.min(...yy)),part.stroke/2));
  }return unionV82(out);
 }
 return v;
}
function targetDescriptor(s,g,id){
 if(g){const p=g.panelMap[id];if(!p||!scopePanelsV84(g).some(q=>q.id===id))fail('请选择实际印刷面。');const margin=Math.max(4,Number(g.structure?.safe??s.structure?.safe??0));
  return{id,name:scopeLabelV84(p),w:p.w,h:p.h,x:p.x,y:p.y,margin,poly:p.points||null,safePoly:g.safePolygons?.find(q=>q.panelId===id)?.points||null,window:g.physicalWindowV89?.panelId===id?g.physicalWindowV89:null};
 }
 const page=s.markFacesV74[id];if(!page?.artboard)fail('当前唛头面不存在。');return{id,name:id==='front'?'正唛':'侧唛',w:page.artboard.width,h:page.artboard.height,x:0,y:0,margin:8,poly:null,safePoly:null,window:null};
}
function validCell(cell,t,safe=true){
 const m=safe?t.margin:0,f=rect(m,m,t.w-2*m,t.h-2*m);
 if(!finite(f)||!inside(cell,f))return false;
 const abs=shifted(cell,t.x,t.y);
 if(!enclosed(t.poly,pad(abs,m))||safe&&!enclosed(t.safePoly,abs))return false;
 if(t.window){if(t.window.status!=='valid')return false;const d=windowBoundsDistanceV90({minX:abs.x,minY:abs.y,maxX:abs.x+abs.w,maxY:abs.y+abs.h},t.window.bounds);if(d===null||d<Math.max(2,m)-eps)return false;}
 return true;
}
function occupied(s,g,t){
 const out=[],box=!!g,list=box?s.elements:s.markFacesV74[t.id].elements;
 for(const e of list){if(e.v61PanelFill)continue;let b;
  if(box&&e.type==='cross-panel-artwork'){b=repeatBoundsV93(e,{box});if(!finite(b))fail('现有跨面图稿尺寸无效，请先修正。');b=shifted(b,-t.x,-t.y);if(!overlap(b,rect(0,0,t.w,t.h)))continue;}
  else{if(box&&e.panelId!==t.id)continue;b=repeatBoundsV93(e,{box});}
  if(!finite(b))fail('目标面存在无效图文边界，请先修正。');
  out.push({...b,id:e.id,name:names(e),hidden:!!(e.hidden||s.hiddenGroups?.[e.group]),locked:!!(e.locked||s.lockedGroups?.[e.group])});
 }
 return out;
}
export function repeatContextV93(state,ids,{geometry:g=null,isolate=null}={}){
 if(isolate)fail('请先退出组内编辑；阵列只复制完整选区。');
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)fail('请先选择一个或多个可见普通图文。');
 const s=g?state:syncMarkFacesV74(state);let rows,face,source;
 if(g){rows=unitsV85(s,g,ids);face=sameFaceV85(rows);if(!face||!rows.length||ids.some(id=>!rows.some(r=>r.ids.includes(id))))fail('请选中同一实际印刷面的完整对象或组。');const chosen=new Set(rows.flatMap(r=>r.ids));source=orderedElements(s.elements).filter(e=>chosen.has(e.id));}
 else{face=s.activeMarkFaceV74||'front';source=markSelectionV68(s,ids);if(source.length!==ids.length||source.some(e=>e.locked))fail('选区含隐藏或锁定的唛头对象。');source.forEach(validateMarkRotationV99);}
 if(source.some(e=>!(g?allowedBox:allowedMark).has(e.type)||e.v61PanelFill))fail('固定编码、运输提示、任意导入SVG、整版连续或结构背景不支持批量复制；请选择原生普通图文。');
 for(const e of source)validateClipboardObjectV84(e,s);
 const descriptor=targetDescriptor(s,g,face),parts=source.map(e=>repeatBoundsV93(e,{box:!!g}));if(parts.some(q=>!finite(q)))fail('原选择存在无效图文边界，请先修正。');const bounds=unionV82(parts);
 if(!finite(bounds)||bounds.w<=0||bounds.h<=0||!validCell(bounds,descriptor,false))fail('原选择已越出当前实体印刷面、异形边界或开窗范围；请先修正。');
 const targets=(g?scopePanelsV84(g).map(p=>p.id):['front','side']).map(id=>targetDescriptor(s,g,id));
 return{state:s,geometry:g,face,descriptor,bounds,source,ids:source.map(e=>e.id),targets,mode:g?'box':'marks'};
}
function chooseAuto(t,extent,occ,cellsAt){
 const m=t.margin,maxX=t.w-m-extent.w,maxY=t.h-m-extent.h;if(maxX<m-eps||maxY<m-eps)return null;
 const xs=[m,maxX,...occ.map(o=>o.x+o.w)],ys=[m,maxY,...occ.map(o=>o.y+o.h)];
 if(t.poly||t.window)for(let i=0;i<=12;i++){xs.push(m+(maxX-m)*i/12);ys.push(m+(maxY-m)*i/12);}
 if(t.window?.bounds){const w=t.window.bounds;xs.push(w.x+w.w-t.x+Math.max(2,m));ys.push(w.y+w.h-t.y+Math.max(2,m));}
 const unique=(ns,max)=>[...new Set(ns.filter(n=>n>=m-eps&&n<=max+eps).map(n=>round(n)))].sort((a,b)=>a-b);let n=0;
 for(const y of unique(ys,maxY))for(const x of unique(xs,maxX)){if(++n>16000)return null;
  const b=rect(x,y,extent.w,extent.h);if(occ.some(o=>overlap(b,o))||!validCell(b,t,true))continue;
  if(cellsAt(x,y).every(c=>validCell(c,t,true)))return{x,y};
 }return null;
}
export function repeatPlanV93(context,{rows=2,cols=2,gapX=6,gapY=6,unit='mm',mode='anchor',direction='se',target=context.face,position='auto',x=8,y=8,makeId=()=>globalThis.crypto.randomUUID()}={}){
 const {state:s,geometry:g,source,bounds:b,face}=context;
 if(![rows,cols].every(n=>Number.isInteger(n)&&n>=1&&n<=12)||rows*cols>100||!['mm','px'].includes(unit)||!['anchor','copy'].includes(mode)||!['se','sw','ne','nw'].includes(direction)||!['auto','center','exact'].includes(position)||![gapX,gapY].every(v=>Number.isFinite(v)&&v>=0))fail('行列需为 1–12 且合计不超过100单元；间距为有效非负数。');
 if(mode==='anchor'&&(target!==face||rows*cols<2))fail('锚定原件须同一面且至少两个单元（含原件）。');
 const count=rows*cols-(mode==='anchor'?1:0),factor=unit==='px'?GRID_PX_MM_V93:1,gx=gapX*factor,gy=gapY*factor;
 const t=context.targets.find(q=>q.id===target);if(!t)fail('目标面失效。');if(t.window?.status==='invalid'||g?.physicalWindowV89?.status==='invalid')fail('真实开窗结构无效，请先修正。');
 if(g&&source.some(e=>s.hiddenGroups?.marks||s.hiddenGroups?.[e.group]||isLockedV85(s,e)))fail('当前原件或图层已锁定/隐藏。');
 const existing=g?s.elements:s.markFacesV74[t.id].elements;
 if(existing.length+count*source.length>500)fail('该项目/唛头面最多 500 个对象；整个阵列取消。');
 if(JSON.stringify(source).length*count>12*1024*1024)fail('新增复制素材超出 12MB；请减少阵列数量或图片。');
 const occ=occupied(s,g,t),stepX=b.w+gx,stepY=b.h+gy,extent=rect(0,0,b.w+(cols-1)*stepX,b.h+(rows-1)*stepY),f=rect(t.margin,t.margin,t.w-2*t.margin,t.h-2*t.margin);
 if(!finite(f)||extent.w>f.w+eps||extent.h>f.h+eps)fail('阵列整体不能容纳于当前安全区；原尺寸不变，不自动缩放或裁切。');
 const cellsAt=(originX,originY)=>{const cells=[];for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)cells.push({...rect(round(originX+col*stepX),round(originY+row*stepY),b.w,b.h),row:row+1,col:col+1,original:false});return cells;};
 let cells,origin;
 if(mode==='anchor'){
  const sx=direction.includes('w')?-1:1,sy=direction.includes('n')?-1:1;
  cells=[];for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)cells.push({...rect(round(b.x+col*stepX*sx),round(b.y+row*stepY*sy),b.w,b.h),row:row+1,col:col+1,original:row===0&&col===0});
  origin={x:Math.min(...cells.map(q=>q.x)),y:Math.min(...cells.map(q=>q.y))};
 }else{
  if(position==='exact'){if(![x,y].every(Number.isFinite))fail('请填入有效的阵列左上坐标。');origin={x:x*factor,y:y*factor};}
  else if(position==='center')origin={x:(t.w-extent.w)/2,y:(t.h-extent.h)/2};
  else origin=chooseAuto(t,extent,occ,cellsAt);
  if(!origin)fail('没有连片且满足安全区的可用位置；可减少行列、调整净距或指定位置。');cells=cellsAt(origin.x,origin.y);
 }
 for(const c of cells.filter(q=>!q.original)){
  if(!validCell(c,t,true))fail('第 '+c.row+' 行 / '+c.col+' 列超出印刷面、异形面安全区或真实开窗安全距离，未创建任何副本。');
  const hit=occ.find(o=>overlap(c,o));if(hit)fail('第 '+c.row+' 行 / '+c.col+' 列与已有 '+hit.name+(hit.hidden?'（隐藏）':'')+(hit.locked?'（锁定）':'')+' 占位相交；未创建任何副本。');
 }
 const next=clone(s),all=g?s.elements:Object.values(s.markFacesV74).flatMap(p=>p.elements),used=new Set(all.flatMap(e=>[e.id,e.boxGroupV85,...(e.compoundOperandsV87||[]).map(o=>o.sourceId)]).filter(Boolean));
 function fresh(prefix){for(let i=0;i<10;i++){const id=prefix+makeId();if(/^[a-zA-Z0-9_-]{1,150}$/.test(id)&&!used.has(id)){used.add(id);return id;}}fail('无法生成独立副本/组/复合操作数标识。');}
 const copies=[],byCell=[],newIds=[], z=Math.max(-1,...existing.map((e,i)=>Number.isFinite(Number(e.zIndex))?Number(e.zIndex):i));
 for(const c of cells){if(c.original){byCell.push({...c,ids:source.map(e=>e.id)});continue;}const groups=new Map(),ids=[];
  for(const old of source){const e={...clone(old),id:fresh(g?'grid-art-':'grid-mark-'),x:round(old.x+c.x-b.x),y:round(old.y+c.y-b.y),locked:false,hidden:false};
   delete e.brandMasterV86;delete e.brandRoleV86;delete e.brandTypeRoleV86;
   if(g){e.panelId=target;e.zIndex=z+copies.length+1;if(e.boxGroupV85){if(!groups.has(e.boxGroupV85))groups.set(e.boxGroupV85,fresh('grp-'));e.boxGroupV85=groups.get(e.boxGroupV85);}
    // When all selected leaves are ungrouped, a cell stays a complete new group.
    else if(source.length>1&&source.every(q=>!q.boxGroupV85)){if(!groups.has('cell'))groups.set('cell',fresh('grp-'));e.boxGroupV85=groups.get('cell');}
    if(e.compoundOperandsV87)e.compoundOperandsV87=e.compoundOperandsV87.map(o=>({...o,sourceId:fresh('grid-operand-')}));
    if(e.type===PATH_TYPE_V86&&!pathInsidePanelV86(e,g)||e.type===COMPOUND_TYPE_V87&&!compoundInsidePanelV87(e,g))fail('原生路径/复合控制点不能安全落在目标面，整个阵列取消。');
   }else{delete e.zIndex;e.panelId='label';}
   copies.push(e);ids.push(e.id);newIds.push(e.id);
  }byCell.push({...c,ids});
 }
 if(g){next.elements.push(...copies);next.selectedId=newIds[0];next.crossPanelEdit={...(next.crossPanelEdit||{}),selection:[]};}
 else{const page=next.markFacesV74[t.id];page.elements.push(...copies);page.selectedId=newIds.at(-1);if(t.id===face){next.elements=clone(page.elements);next.selectedId=page.selectedId;}validateMarkDocumentV67(next);}
 return{state:next,mode:context.mode,target:t,source:face,sourceBounds:b,occupied:occ,cells:byCell,newIds,selectedIds:g||t.id===face?newIds:context.ids,extent:{...extent,x:round(origin.x),y:round(origin.y)},gapX:gx,gapY:gy,stepX,stepY,rows,cols,copies:copies.length};
}

// Same conservative physical gates for R23 rotation; no behavior change to the grid.
export {validCell as safeRepeatCellV104,occupied as repeatObstaclesV104,overlap as repeatOverlapV104};
