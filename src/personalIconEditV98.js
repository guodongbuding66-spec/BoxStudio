// Atomic edits to original native paint primitives in a private icon record.
// Selection is transient: array indexes identify primitives in this particular
// record only. No nested group, new public icon ID, or SVG markup is persisted.
import {validatePersonalHandlingIconV96} from './personalHandlingIconsV96.js';
import {personalPathTopologyV98} from './personalPathNodesV98.js';
const fail=m=>{throw Object.assign(new Error(m),{code:'PERSONAL_ICON_EDIT_BLOCKED_V98'});};
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const keys=(o,allowed)=>plain(o)&&Object.keys(o).every(k=>allowed.includes(k));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function indicesV98(v,len){
 if(!Array.isArray(v)||!v.length||v.length>len||!v.every(i=>Number.isInteger(i)&&i>=0&&i<len)||new Set(v).size!==v.length)fail('请选择有效且不重复的原生图元。');
 return [...v].sort((a,b)=>a-b);
}
function offsetV98(dx,dy){
 if(typeof dx!=='number'||typeof dy!=='number'||![dx,dy].every(Number.isFinite)||Math.abs(dx)>2||Math.abs(dy)>2)fail('图元平移须为有限的归一化位移；不自动缩放或裁切。');
 return [dx,dy];
}
function moved(p,dx,dy){
 return {...p,ops:p.ops.map(([op,...v])=>[op,...v.map((n,i)=>n+(i%2?dy:dx))])};
}
// Keep every M...Z/open contour inside its single paint primitive. This
// transaction intentionally cannot turn one compound fill into separate
// individually painted subpaths, nor remove the hole by changing closure.
function pathSignatureV98(ops){
 // The geometry compiler resolves valid implicit post-Z continuation to an
 // explicit M without changing the compound paint. Compare its canonical
 // logical contours rather than the raw command spelling. Preserve existing
 // empty contours, but never allow a painted subpath to collapse completely.
 const topology=personalPathTopologyV98(ops),visible=new Set(topology.segments.filter(v=>!v.zeroLength).map(v=>v.subpathIndex));
 return topology.subpaths.map(r=>({closed:r.closed,empty:r.empty,visible:visible.has(r.index)}));
}
// Primitives paint in array order, bottom to top. Moving an arbitrary selected
// cohort by one step never changes the internal order of selected or unselected
// members. Absolute front/back uses the same stable partition.
function reordered(primitives,indices,direction){
 if(!['up','down','front','back'].includes(direction))fail('图元顺序方向无效。');
 const selected=new Set(indices),rows=primitives.map((p,i)=>({p,selected:selected.has(i)}));
 if(direction==='front'||direction==='back'){
  const a=rows.filter(r=>r.selected),b=rows.filter(r=>!r.selected);
  return direction==='front'?[...b,...a]:[...a,...b];
 }
 if(direction==='up'){
  for(let i=rows.length-2;i>=0;i--)if(rows[i].selected&&!rows[i+1].selected)[rows[i],rows[i+1]]=[rows[i+1],rows[i]];
 }else{
  for(let i=1;i<rows.length;i++)if(rows[i].selected&&!rows[i-1].selected)[rows[i],rows[i-1]]=[rows[i-1],rows[i]];
 }
 return rows;
}
export function editPersonalIconV98(record,operations){
 const original=validatePersonalHandlingIconV96(record),ops=Array.isArray(operations)?operations:[operations];
 if(!ops.length||ops.length>100)fail('请选择至少一项、最多 100 项原生图元编辑。');
 let primitives=[...original.primitives],selection=[],sourceGeometryChanged=false;
 for(const op of ops){
  if(!plain(op)||typeof op.type!=='string')fail('原生图元编辑指令无效。');
  if(op.type==='translate'){
   if(!keys(op,['type','indices','dx','dy']))fail('图元平移含未知字段。');
   const chosen=indicesV98(op.indices,primitives.length),[dx,dy]=offsetV98(op.dx,op.dy),set=new Set(chosen);
   if(dx||dy)primitives=primitives.map((p,i)=>set.has(i)?moved(p,dx,dy):p);selection=chosen;
  }else if(op.type==='reorder'){
   if(!keys(op,['type','indices','direction']))fail('图元顺序编辑含未知字段。');
   const rows=reordered(primitives,indicesV98(op.indices,primitives.length),op.direction);
   primitives=rows.map(r=>r.p);selection=rows.flatMap((r,i)=>r.selected?[i]:[]);
  }else if(op.type==='duplicate'){
   if(!keys(op,['type','indices','dx','dy']))fail('图元复制含未知字段。');
   const chosen=indicesV98(op.indices,primitives.length),[dx,dy]=offsetV98(op.dx,op.dy),at=chosen.at(-1)+1;
   if(primitives.length+chosen.length>256)fail('复制后原生路径超过 256 个。');
   const copies=chosen.map(i=>moved(primitives[i],dx,dy));primitives=[...primitives.slice(0,at),...copies,...primitives.slice(at)];selection=copies.map((_,i)=>at+i);sourceGeometryChanged=true;
  }else if(op.type==='delete'){
   if(!keys(op,['type','indices','confirmed'])||op.confirmed!==true)fail('删除原生图元须经明确确认。');
   const chosen=indicesV98(op.indices,primitives.length),set=new Set(chosen);if(chosen.length===primitives.length)fail('不能删除最后一个图元；请保留至少一条原生绘制路径。');
   primitives=primitives.filter((_,i)=>!set.has(i));selection=[Math.min(chosen[0],primitives.length-1)];sourceGeometryChanged=true;
  }else if(op.type==='replaceOps'){
   if(!keys(op,['type','index','ops'])||!Number.isInteger(op.index)||op.index<0||op.index>=primitives.length)fail('节点编辑的图元索引无效。');
   const prior=primitives[op.index],oldSig=pathSignatureV98(prior.ops),newSig=pathSignatureV98(op.ops);
   if(!same(oldSig,newSig))fail('节点编辑必须保留所有原有复合子路径数量与闭合状态，不能拆开、移除透明孔或将已有轮廓完全退化。');
   const replacement=op.ops.map(row=>[...row]);if(!same(prior.ops,replacement)){primitives=primitives.map((p,i)=>i===op.index?{...p,ops:replacement}:p);sourceGeometryChanged=true;}selection=[op.index];
  }else fail('未支持的原生图元操作。');
  // Bound work before processing another operation. Never create an unbounded
  // transient layout before the final full validation.
  if(primitives.length>256||primitives.reduce((n,p)=>n+p.ops.length,0)>12000)fail('编辑后图元或节点命令超过容量。');
 }
 let next=validatePersonalHandlingIconV96({...original,primitives});
 // Import-only arc approximation was a source provenance note, not a claim
 // for a different arbitrary edited path. Pure rigid translations/layer moves
 // preserve approximation shape and counts. Any replaced/membership-changed
 // geometry loses that active report, while original filename/note remain.
 if(sourceGeometryChanged&&!same(next.primitives,original.primitives)&&next.geometryV97!==undefined){delete next.geometryV97;next=validatePersonalHandlingIconV96(next);}
 return {record:next,selection,changed:!same(next,original)};
}
export const editPersonalIconPrimitiveOpsV98=(record,index,ops)=>editPersonalIconV98(record,[{type:'replaceOps',index,ops}]).record;
// Explicit shelf "save as new". The stored original is never mutated or
// automatically overwritten. Storage's existing duplicate-ID gate remains.
export function forkPersonalIconV98(record,{name,makeId=uid}={}){
 const r=validatePersonalHandlingIconV96(record),id='local-v96-'+String(makeId());
 if(id===r.id)fail('另存图标须生成独立编号。');
 return validatePersonalHandlingIconV96({...r,id,name:name??r.name});
}
