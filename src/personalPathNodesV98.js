// Original normalized M/L/C/Z node topology. Geometry only: no record,
// persistence, paint, DOM, or UI side effects. The record-level transaction
// must still validate the entire actual ink/stroke envelope before commit.
import {pathBoundsV87} from './artworkPdfGeometryV87.js';
export const PERSONAL_PATH_MAX_OPS_V98=12000;
export const PERSONAL_PATH_COORD_LIMIT_V98=20;
const ZERO=2e-10,INK_TOL=1e-7,GRID=1e10;
const fail=message=>{throw Object.assign(new Error(message),{code:'PERSONAL_PATH_NODES_BLOCKED_V98'});};
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const idA=i=>'a:'+i,idS=i=>'s:'+i,idH=(i,k)=>'h:'+i+':'+k,idP=i=>'p:'+i;
const p=(x,y)=>({x,y}),point=v=>{if(!v||!finite(v.x)||!finite(v.y)||Math.max(Math.abs(v.x),Math.abs(v.y))>PERSONAL_PATH_COORD_LIMIT_V98)fail('节点／控制点坐标无效或超出归一化范围。');return p(v.x,v.y);};
const xy=(o,k=1)=>p(o[k],o[k+1]),endpoint=o=>xy(o,o[0]==='C'?5:1);
const equal=(a,b)=>a.x===b.x&&a.y===b.y,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clone=ops=>ops.map(o=>o.slice()),mix=(a,b,t)=>p(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
const makeC=(a,b,c)=>['C',a.x,a.y,b.x,b.y,c.x,c.y];
const makeL=a=>['L',a.x,a.y],makeM=a=>['M',a.x,a.y];
const arity={M:3,L:3,C:7,Z:1};
function validatedCanonical(raw){
 if(!Array.isArray(raw)||!raw.length||raw.length>PERSONAL_PATH_MAX_OPS_V98)fail('路径为空、无效或超出原生操作预算。');
 const ops=[];let start=null,current=null,afterClose=false,hasDraw=false,canonicalized=false;
 const push=o=>{if(ops.length>=PERSONAL_PATH_MAX_OPS_V98)fail('路径展开后超过原生操作预算。');ops.push(o);};
 for(const input of raw){
  if(!Array.isArray(input)||!Object.hasOwn(arity,input[0])||input.length!==arity[input[0]]||input.slice(1).some(x=>!finite(x)||Math.abs(x)>PERSONAL_PATH_COORD_LIMIT_V98))fail('仅接受有限坐标的原生 M/L/C/Z。');
  const o=input.slice();
  if(o[0]==='M'){current=start=xy(o);afterClose=false;push(o);continue;}
  if(!start)fail('路径必须从 M 锚点开始。');
  // SVG closepath followed by a drawing command begins a new subpath at
  // the prior first point. Make that start explicit for independent editing.
  if(afterClose){
   if(o[0]==='Z')fail('连续重复 Z 的退化子路径不支持节点编辑；请先在源文件整理。');
   push(makeM(current));start=p(current.x,current.y);afterClose=false;canonicalized=true;
  }
  push(o);
  if(o[0]==='Z'){current=p(start.x,start.y);afterClose=true;}
  else{current=endpoint(o);hasDraw=true;}
 }
 if(!hasDraw)fail('路径没有实际线段或曲线。');
 return{ops,canonicalized};
}
const isZero=(start,end,controls=[])=>[end,...controls].every(q=>dist(start,q)<=ZERO);
const betweenStraight=(a,b,c)=>{
 if(dist(a,c)<=ZERO||dist(a,b)<=ZERO||dist(b,c)<=ZERO)return false;
 // The persisted record has exactly ten decimal places. Test exact
 // collinearity and between-ness in that integer grid, not an angular
 // tolerance that could silently delete a small intended corner.
 const values=[a.x,a.y,b.x,b.y,c.x,c.y],grid=values.map(v=>Math.round(v*GRID));
 if(values.some((v,i)=>Math.abs(v-grid[i]/GRID)>4*Number.EPSILON*Math.max(1,Math.abs(v))))return false;
 const [ax,ay,bx,by,cx,cy]=grid.map(BigInt),abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,
   dot=abx*acx+aby*acy,len2=acx*acx+acy*acy;
 return abx*acy-aby*acx===0n&&dot>0n&&dot<len2;
};

function build(raw){
 const {ops,canonicalized}=validatedCanonical(raw),subpaths=[],anchors=[],segments=[],handles=[],am=new Map(),sm=new Map(),hm=new Map(),refs=new Map();
 const groups=[];let group;
 for(let i=0;i<ops.length;i++){
  if(ops[i][0]==='M'){group={start:i,end:i};groups.push(group);}
  else group.end=i;
 }
 const addAnchor=(i,sub,isStart)=>{const q=endpoint(ops[i]),a={id:idA(i),opIndex:i,subpathIndex:sub.index,x:q.x,y:q.y,closed:sub.closed,isStart,aliasOpIndex:null,incomingSegmentId:null,outgoingSegmentId:null,incomingHandleId:null,outgoingHandleId:null,deletable:false};anchors.push(a);am.set(a.id,a);sub.anchorIds.push(a.id);refs.set(a.id,[{opIndex:i,offset:ops[i][0]==='C'?5:1}]);return a;};
 const addHandle=(i,k,sub,segment,a)=>{const q=xy(ops[i],k===1?1:3),h={id:idH(i,k),opIndex:i,subpathIndex:sub.index,segmentId:segment.id,anchorId:a.id,role:k===1?'outgoing':'incoming',controlIndex:k,x:q.x,y:q.y};handles.push(h);hm.set(h.id,h);if(k===1)a.outgoingHandleId=h.id;else a.incomingHandleId=h.id;return{id:h.id,x:q.x,y:q.y};};
 const addSegment=(i,sub,from,to,type)=>{const s={id:idS(i),opIndex:i,subpathIndex:sub.index,kind:type==='L'?'line':type==='C'?'cubic':'close',type,fromAnchorId:from.id,toAnchorId:to.id,start:p(from.x,from.y),end:p(to.x,to.y),controls:[],zeroLength:false,splittable:false};
  if(type==='C')s.controls.push(addHandle(i,1,sub,s,from),addHandle(i,2,sub,s,to));
  s.zeroLength=isZero(s.start,s.end,s.controls);s.splittable=!s.zeroLength;
  // A closepath immediately following an explicit return to the start
  // still carries closed-stroke join semantics but has no additional
  // geometric edge/anchor. Preserve Z without replacing the real C/L join.
  if(!(type==='Z'&&from.id===to.id)){from.outgoingSegmentId=s.id;to.incomingSegmentId=s.id;}
  segments.push(s);sm.set(s.id,s);sub.segmentIds.push(s.id);return s;};
 for(let index=0;index<groups.length;index++){
  const g=groups[index],closed=ops[g.end][0]==='Z',lastDraw=closed?g.end-1:g.end,empty=lastDraw===g.start,
   sub={id:idP(index),index,startOpIndex:g.start,endOpIndex:g.end,closed,empty,anchorIds:[],segmentIds:[]};subpaths.push(sub);
  // Preserve no-segment M/M or M/Z subpaths in source; don't create
  // misleading draggable "ink anchors" for these move-only records.
  if(empty)continue;
  const first=addAnchor(g.start,sub,true);let current=first;
  for(let i=g.start+1;i<=g.end;i++){
   const o=ops[i],type=o[0];
   if(type==='Z'){addSegment(i,sub,current,first,type);continue;}
   const q=endpoint(o);let to;
   // Exact equality only: an open path returning to M is *not* closed;
   // near-equal points in a closed path remain distinct with actual Z edge.
   if(closed&&i===lastDraw&&equal(q,first)){
    to=first;first.aliasOpIndex=i;refs.get(first.id).push({opIndex:i,offset:type==='C'?5:1});
   }else to=addAnchor(i,sub,false);
   addSegment(i,sub,current,to,type);current=to;
  }
 }
 function canDelete(a){
  if(a.isStart||!a.incomingSegmentId||!a.outgoingSegmentId)return false;
  const incoming=sm.get(a.incomingSegmentId),outgoing=sm.get(a.outgoingSegmentId),s=subpaths[a.subpathIndex];
  if(!incoming||!outgoing||incoming.type!=='L'||!['L','Z'].includes(outgoing.type)||incoming.zeroLength||outgoing.zeroLength)return false;
  if(s.anchorIds.length<=(s.closed?3:2))return false;
  return betweenStraight(incoming.start,p(a.x,a.y),outgoing.end);
 }
 for(const a of anchors)a.deletable=canDelete(a);
 return{public:{ops,canonicalized,subpaths,anchors,segments,handles},am,sm,hm,refs};
}
export function personalPathTopologyV98(ops){return build(ops).public;}
const find=(map,id,label)=>{if(typeof id!=='string'||!map.has(id))fail(label+'无效或与当前路径不一致，请重新选中。');return map.get(id);};
function checkResult(ops){
 const next=build(ops),b=pathBoundsV87(next.public.ops);
 if(!b||!Object.values(b).every(finite)||b.minX<-INK_TOL||b.minY<-INK_TOL||b.maxX>1+INK_TOL||b.maxY>1+INK_TOL)fail('节点修改导致真实路径越过图标画板；请缩小移动量。');
 return next;
}
function noNewDegenerate(before,after){
 if(before.public.anchors.length!==after.public.anchors.length||before.public.anchors.some(a=>!after.am.has(a.id)||after.am.get(a.id).aliasOpIndex!==a.aliasOpIndex))fail('节点移动会合并原先独立的闭合锚点；请保持节点结构。');
 for(const s of before.public.segments){
  const q=after.sm.get(s.id);
  if(!q||s.type!==q.type)fail('节点修改意外改变了路径结构。');
  if(!s.zeroLength&&q.zeroLength)fail('节点修改会使原有线段或曲线退化为零长度。');
 }
}
function setPair(o,offset,x,y){const q=point(p(x,y));o[offset]=q.x;o[offset+1]=q.y;}
function shiftHandle(ops,h,dx,dy){const k=h.controlIndex===1?1:3,o=ops[h.opIndex];setPair(o,k,o[k]+dx,o[k+1]+dy);}
export function movePersonalPathAnchorV98(raw,anchorId,target){
 const b=build(raw),a=find(b.am,anchorId,'锚点'),q=point(target);
 if(equal(a,q))return clone(raw);
 const ops=clone(b.public.ops),dx=q.x-a.x,dy=q.y-a.y;
 for(const r of b.refs.get(a.id))setPair(ops[r.opIndex],r.offset,q.x,q.y);
 for(const id of new Set([a.incomingHandleId,a.outgoingHandleId].filter(Boolean)))shiftHandle(ops,b.hm.get(id),dx,dy);
 const next=checkResult(ops);noNewDegenerate(b,next);return next.public.ops;
}
export function movePersonalPathHandleV98(raw,handleId,target){
 const b=build(raw),h=find(b.hm,handleId,'控制柄'),q=point(target);
 if(equal(h,q))return clone(raw);
 const ops=clone(b.public.ops),offset=h.controlIndex===1?1:3;setPair(ops[h.opIndex],offset,q.x,q.y);
 const next=checkResult(ops);noNewDegenerate(b,next);return next.public.ops;
}
function tValue(t,strict=false){if(!finite(t)||t<0||t>1||strict&&(t===0||t===1))fail('分割位置 t 必须为有限值且在有效区间内。');return t;}
function deCasteljau(segment,t){
 const a=segment.start,b=segment.controls[0],c=segment.controls[1],d=segment.end,
   e=mix(a,b,t),f=mix(b,c,t),g=mix(c,d,t),h=mix(e,f,t),i=mix(f,g,t),j=mix(h,i,t);
 return{e,g,h,i,j};
}
export function personalPathSegmentPointV98(raw,segmentId,t=.5){
 tValue(t);const s=find(build(raw).sm,segmentId,'线段');if(t===0)return p(s.start.x,s.start.y);if(t===1)return p(s.end.x,s.end.y);
 return s.type==='C'?deCasteljau(s,t).j:mix(s.start,s.end,t);
}
export function splitPersonalPathSegmentV98(raw,segmentId,t=.5){
 tValue(t,true);const b=build(raw),s=find(b.sm,segmentId,'线段');
 if(!s.splittable)fail('零长度边或显式回到起点后的 Z 不可分割。');
 if(b.public.ops.length+1>PERSONAL_PATH_MAX_OPS_V98)fail('加点将超出原生操作预算。');
 const ops=clone(b.public.ops);
 if(s.type==='C'){
  // Exact de Casteljau subdivision. Original end and closed alias retained.
  const {e,g,h,i,j}=deCasteljau(s,t);
  if(isZero(s.start,j,[e,h])||isZero(j,s.end,[i,g]))fail('分割会产生退化曲线；请选择离端点更远的位置。');
  ops.splice(s.opIndex,1,makeC(e,h,j),makeC(i,g,s.end));
 }else{
  const mid=mix(s.start,s.end,t);if(isZero(s.start,mid)||isZero(mid,s.end))fail('分割会产生退化线段；请选择离端点更远的位置。');
  // Z remains a real closure operation; insert only the new L before it.
  if(s.type==='Z')ops.splice(s.opIndex,0,makeL(mid));
  else ops.splice(s.opIndex,1,makeL(mid),makeL(s.end));
 }
 return checkResult(ops).public.ops;
}
export function deletePersonalPathAnchorV98(raw,anchorId){
 const b=build(raw),a=find(b.am,anchorId,'锚点');
 // Explicitly limited to redundant collinear interior straight nodes. No
 // invisible arbitrary-curve approximation, open endpoint removal, or
 // start/closure topology rewrite. Exact collinearity is checked in the
 // existing ten-decimal storage coordinate grid (integer cross product).
 if(!a.deletable)fail('仅可移除不改形状的共线中间直线节点；起点、端点、角点或曲线节点暂不支持删除。');
 const ops=clone(b.public.ops);ops.splice(a.opIndex,1);
 return checkResult(ops).public.ops;
}
export function personalPathNormalizedToMmV98(value,box){
 const q=point(value),w=box?.w??box?.width,h=box?.h??box?.height;
 if(!finite(w)||!finite(h)||w<=0||h<=0||Math.max(w,h)>1e7)fail('图标实际毫米宽高无效。');
 const size=Math.min(w,h);if(size<1e-8||Number.EPSILON*Math.max(w,h)/size>1e-9)fail('图标实际毫米尺寸／比例过于悬殊，难以可靠转换。');
 const x=(w-size)/2+size*q.x,y=(h-size)/2+size*q.y;if(!finite(x)||!finite(y))fail('图标毫米坐标无效。');
 return p(x,y);
}
export function personalPathMmToNormalizedV98(value,box){
 const w=box?.w??box?.width,h=box?.h??box?.height;
 if(!finite(w)||!finite(h)||w<=0||h<=0||Math.max(w,h)>1e7||Math.min(w,h)<1e-8||Number.EPSILON*Math.max(w,h)/Math.min(w,h)>1e-9||!value||!finite(value.x)||!finite(value.y))fail('图标实际毫米坐标或宽高无效。');
 const size=Math.min(w,h);return point(p((value.x-(w-size)/2)/size,(value.y-(h-size)/2)/size));
}
