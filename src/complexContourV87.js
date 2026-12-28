// Conservative structure-only multi-ring / curved nesting. CUT geometry only; holes
// remain RESERVED material for packing. A curve is not replaced by an unbounded polyline.
// Every chord has a convex-hull deviation bound and monotone projection. Disjoint hulls
// and separated adjacent joint hulls prove simple closed rings before any placement.
import {svgArcCenterV43,nativeArcForDxfV43} from './curvedGeometryV43.js';
import {polygonBoundsV85,polygonDistanceV85,pointInPolygonV85,segmentInsidePolygonV85} from './contourNestingV85.js';
export const CURVE_TOLERANCE_V87=.025;
const EPS=1e-8,TOPO=.00001,MAX_EDGES=96,MAX_LOOPS=8,MAX_PIECES=512,MAX_COPIES=36,MAX_CHECKS=2500000,MAX_GENERATED=180000;
const round=v=>Math.round(v*1000)/1000,ceil=v=>Math.ceil(v*1000-EPS)/1000,floor=v=>Math.floor(v*1000+EPS)/1000;
const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y}),sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),mul=(a,s)=>({x:a.x*s,y:a.y*s}),mid=(a,b)=>mul(add(a,b),.5);
const dot=(a,b)=>a.x*b.x+a.y*b.y,det=(a,b)=>a.x*b.y-a.y*b.x,len=a=>Math.hypot(a.x,a.y),dist=(a,b)=>len(sub(a,b)),unit=a=>mul(a,1/Math.max(EPS,len(a)));
const TYPES=new Set(['CUT','CREASE','PERF','GLUE']);
const pointValid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=1e6&&Math.abs(p.y)<=1e6;
const bounds=polygonBoundsV85;
function boxGap(a,b){return Math.hypot(Math.max(0,a.minX-b.maxX,b.minX-a.maxX),Math.max(0,a.minY-b.maxY,b.minY-a.maxY));}
function pointSeg(p,a,b){const z=sub(b,a),L=dot(z,z),t=L>EPS*EPS?Math.max(0,Math.min(1,dot(sub(p,a),z)/L)):0;return dist(p,add(a,mul(z,t)));}
const X=(a,b,c)=>det(sub(b,a),sub(c,a));
function hull(points){
 const ps=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y),clean=ps.filter((p,i)=>!i||dist(p,ps[i-1])>EPS);
 if(clean.length<3)return clean;
 const chain=a=>{const out=[];for(const p of a){while(out.length>=2&&X(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}return out;};
 return [...chain(clean).slice(0,-1),...chain(clean.slice().reverse()).slice(0,-1)];
}
function monotone(controls){const a=controls[0],b=controls.at(-1),axis=unit(sub(b,a));if(dist(a,b)<EPS)return false;const t=controls.map(p=>dot(sub(p,a),axis));return t.every((v,i)=>!i||v>=t[i-1]-EPS);}
function splitCubic(p){const a=mid(p[0],p[1]),b=mid(p[1],p[2]),c=mid(p[2],p[3]),d=mid(a,b),e=mid(b,c),f=mid(d,e);return[[p[0],a,d,f],[f,e,c,p[3]]];}
function piece(controls,tolerance,out,budget,depth=0,subdivide=null){
 if(controls.some(p=>!pointValid(p)))throw Error('曲线控制几何无效。');
 const a=controls[0],b=controls.at(-1),err=Math.max(...controls.map(p=>pointSeg(p,a,b)));
 if(err<=tolerance+EPS&&monotone(controls)){
  const h=hull(controls);if(h.length<2||--budget.remaining<0)throw Error('曲线包络细分超出 512 段安全上限。');
  out.push({a,b,hull:h,bounds:bounds(h),error:err});return;
 }
 if(depth>=20||!subdivide)throw Error('曲线在公差内无法证明单调弦包络。');
 subdivide(depth+1);
}
function cubicPieces(p,tol,out,budget,depth=0){piece(p,tol,out,budget,depth,d=>{for(const a of splitCubic(p))cubicPieces(a,tol,out,budget,d);});}
function arcPoint(c,t,scale=1){const x=c.rx*Math.cos(t)*scale,y=c.ry*Math.sin(t)*scale;return{x:c.cx+Math.cos(c.phi)*x-Math.sin(c.phi)*y,y:c.cy+Math.sin(c.phi)*x+Math.cos(c.phi)*y};}
function arcPieces(c,t0,t1,a,b,tol,out,budget,depth=0){
 const h=(t1-t0)/2;
 if(Math.abs(h)>Math.PI/4+EPS){const tm=(t0+t1)/2,p=arcPoint(c,tm);arcPieces(c,t0,tm,a,p,tol,out,budget,depth+1);arcPieces(c,tm,t1,p,b,tol,out,budget,depth+1);return;}
 // Exact rational quadratic arc: positive weight cos(half angle), tangent
 // intersection as control. Convex-hull distance to chord is a rigorous bound.
 const control=arcPoint(c,(t0+t1)/2,1/Math.cos(h));
 piece([a,control,b],tol,out,budget,depth,d=>{const tm=(t0+t1)/2,p=arcPoint(c,tm);arcPieces(c,t0,tm,a,p,tol,out,budget,d);arcPieces(c,tm,t1,p,b,tol,out,budget,d);});
}
function rawEdge(e,map,reverse=false){
 let a=map.get(e.a),b=map.get(e.b);if(!pointValid(a)||!pointValid(b)||dist(a,b)<EPS)throw Error('裁切边端点缺失/重合。');
 if(reverse)[a,b]=[b,a];const kind=e.curve||'line';
 if(kind==='line')return{kind,a,b};
 if(kind==='cubic'){const [c1,c2]=reverse?[e.c2,e.c1]:[e.c1,e.c2];if(!pointValid(c1)||!pointValid(c2))throw Error('三阶曲线控制点缺失。');return{kind,a,b,c1,c2};}
 if(kind==='arc'){const z=e.arc;if(!z||![z.rx,z.ry,z.rotation].every(Number.isFinite)||z.rx<=0||z.ry<=0)throw Error('圆弧半径/轴角无效。');const arc={type:'A',x1:a.x,y1:a.y,x2:b.x,y2:b.y,...z,sweep:reverse?!Boolean(z.sweep):Boolean(z.sweep)};const center=svgArcCenterV43(arc);if(!center||Math.abs(center.delta)<1e-8||dist(arcPoint(center,center.theta1),a)>.001||dist(arcPoint(center,center.theta1+center.delta),b)>.001)throw Error('椭圆弧中心/端点数值不稳定。');return{kind,a,b,arc,center};}
 throw Error('不支持的加工曲线类型。');
}
function flatten(raw,tol,budget){const out=[];if(raw.kind==='line')piece([raw.a,raw.b],tol,out,budget);else if(raw.kind==='cubic')cubicPieces([raw.a,raw.c1,raw.c2,raw.b],tol,out,budget);else arcPieces(raw.center,raw.center.theta1,raw.center.theta1+raw.center.delta,raw.a,raw.b,tol,out,budget);return out;}
function exactArea(raw){const {a,b}=raw;if(raw.kind==='line')return det(a,b)/2;if(raw.kind==='arc'){const c=raw.center;return(c.rx*c.ry*c.delta+c.cx*(b.y-a.y)-c.cy*(b.x-a.x))/2;}
 // 3-node Gauss-Legendre integrates the degree-five signed-area integrand exactly.
 const p=[a,raw.c1,raw.c2,b],delta=[sub(p[1],p[0]),sub(p[2],p[1]),sub(p[3],p[2])];let out=0;
 for(const [t,w] of [[.5-Math.sqrt(.6)/2,5/18],[.5,4/9],[.5+Math.sqrt(.6)/2,5/18]]){const u=1-t,cur=add(add(mul(p[0],u**3),mul(p[1],3*u*u*t)),add(mul(p[2],3*u*t*t),mul(p[3],t**3))),d=mul(add(add(mul(delta[0],u*u),mul(delta[1],2*u*t)),mul(delta[2],t*t)),3);out+=w*det(cur,d)/2;}return out;
}
// For the exact SVG unit-circle arc versus the standard cubic used by PDF /
// elliptical DXF, bound r² on each de Casteljau interval via Bernstein coefficients.
// Its control points stay in the <=90° wedge, hence radial projection covers the full arc.
function cubicArcError(step){
 const a={x:1,y:0},b={x:Math.cos(step),y:Math.sin(step)},alpha=4/3*Math.tan(step/4),p=[a,{x:1,y:alpha},add(b,mul({x:Math.sin(step),y:-Math.cos(step)},alpha)),b];
 let list=[p];for(let k=0;k<5;k++)list=list.flatMap(splitCubic);
 const c3=[1,3,3,1],c6=[1,6,15,20,15,6,1];let lo=Infinity,hi=-Infinity;
 for(const z of list){const coeff=Array(7).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)coeff[i+j]+=dot(z[i],z[j])*c3[i]*c3[j]/c6[i+j];lo=Math.min(lo,...coeff);hi=Math.max(hi,...coeff);}
 return Math.max(Math.abs(Math.sqrt(Math.max(0,lo))-1),Math.abs(Math.sqrt(hi)-1));
}
function formatError(raw){if(raw.kind!=='arc')return .002;const c=raw.center,count=Math.max(1,Math.ceil(Math.abs(c.delta)/(Math.PI/2))),radial=cubicArcError(c.delta/count)*Math.max(c.rx,c.ry),dxf=nativeArcForDxfV43(raw.arc);const native=dxf?Math.abs(c.rx-c.ry)+.0015+dxf.r*Math.PI/360000:radial+.002;return Math.max(radial+.002,native);}
function joinProved(a,b){
 if(dist(a.b,b.a)>TOPO)return false;const joint=a.b,u=a.hull.filter(p=>dist(p,joint)>EPS).map(p=>unit(sub(p,joint))),v=b.hull.filter(p=>dist(p,joint)>EPS).map(p=>unit(sub(p,joint)));
 if(!u.length||!v.length)return false;const mean=rows=>rows.reduce(add,{x:0,y:0}),axis=unit(sub(mean(u),mean(v)));
 return u.every(p=>dot(p,axis)>EPS)&&v.every(p=>dot(p,axis)<-EPS);
}
function proveTopology(loops){
 const pieces=loops.flatMap((loop,i)=>loop.pieces.map((p,j)=>({p,i,j,n:loop.pieces.length})));
 for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){const A=pieces[i],B=pieces[j],a=A.p,b=B.p;
  if(A.i===B.i&&B.j===A.j+1){if(!joinProved(a,b))throw Error('相邻曲线控制凸包不能证明只有端点相接。');continue;}
  if(A.i===B.i&&A.j===0&&B.j===A.n-1){if(!joinProved(b,a))throw Error('闭合接头控制凸包不能证明安全。');continue;}
  const clearance=TOPO+(a.formatError||0)+(b.formatError||0);if(boxGap(a.bounds,b.bounds)>clearance)continue;
  if(polygonDistanceV85(a.hull,b.hull)<=clearance)throw Error('非相邻加工凸包相交或过近；可能自交、相切或拓扑不确定。');
 }
}
function pointBoundaryDistance(p,poly){let min=Infinity;for(let i=0;i<poly.length;i++)min=Math.min(min,pointSeg(p,poly[i],poly[(i+1)%poly.length]));return min;}
function isInHole(piece,holes,tol){return holes.some(h=>pointInPolygonV85(piece.a,h.points)||pointInPolygonV85(piece.b,h.points)||polygonDistanceV85([piece.a,piece.b],h.points)<=tol);}
export function analyzeComplexContourV87(doc,{tolerance=CURVE_TOLERANCE_V87,includeSource=true}={}){
 const fail=reason=>({eligible:false,reason,toleranceMm:tolerance,holesReserved:true});
 try{
  if(!Number.isFinite(tolerance)||tolerance<.01||tolerance>.1)throw Error('曲线公差须在 0.01–0.1 mm。');
  const edges=(doc?.edges||[]).filter(e=>TYPES.has(e.lineType)),cuts=edges.filter(e=>e.lineType==='CUT'),map=new Map((doc.nodes||[]).map(p=>[p.id,p]));
  if(cuts.length<2||cuts.length>MAX_EDGES||edges.length>192)throw Error('复杂裁切分析上限：2–96 条 CUT、全部加工线 ≤192。');
  const adj=new Map();for(const [i,e] of cuts.entries()){if(e.a===e.b)throw Error('CUT 边端点重合。');for(const id of [e.a,e.b]){if(!map.has(id))throw Error('CUT 节点缺失。');const v=adj.get(id)||[];v.push(i);adj.set(id,v);}}
  if([...adj.values()].some(v=>v.length!==2))throw Error('CUT 未构成独立闭合环（开口/分叉/重复边）。');
  const visited=new Set(),loops=[],budget={remaining:MAX_PIECES};let conversion=0,curves=0;
  for(let first=0;first<cuts.length;first++){
   if(visited.has(first))continue;if(loops.length>=MAX_LOOPS)throw Error('复杂闭合环最多 8 个。');
   const start=cuts[first].a,pieces=[],anchorPoints=[];let at=start,i=first,area=0,edgeCount=0;do{if(visited.has(i))throw Error('CUT 拓扑环重复。');visited.add(i);const e=cuts[i],rev=e.b===at,raw=rawEdge(e,map,rev);if(e.a!==at&&e.b!==at)throw Error('CUT 环断开。');anchorPoints.push(raw.a);const ferr=formatError(raw);pieces.push(...flatten(raw,tolerance,budget).map(p=>({...p,formatError:ferr})));area+=exactArea(raw);conversion=Math.max(conversion,ferr);curves+=raw.kind!=='line'?1:0;edgeCount++;at=rev?e.a:e.b;if(at===start)break;i=adj.get(at).find(z=>z!==i);}while(edgeCount<=cuts.length);
   if(at!==start||pieces.length<3||Math.abs(area)<1)throw Error('CUT 未形成有效闭合面积。');const points=pieces.map(p=>p.a);loops.push({id:loops.length+1,pieces,points,anchorPoints,areaMm2:Math.abs(area),bounds:bounds(points),edgeCount});
  }
  proveTopology(loops);
  // The outer skin and each hole are classified only from the structural CUT rings.
  for(const a of loops){let depth=0;for(const b of loops){if(a===b)continue;const p=a.points[0];if(pointBoundaryDistance(p,b.points)<=tolerance+.002)throw Error('闭合环包含关系在曲线公差内不确定。');if(pointInPolygonV85(p,b.points))depth++;}a.depth=depth;a.kind=depth%2?'hole':depth?'island':'outer';}
  const outers=loops.filter(l=>l.depth===0),holes=loops.filter(l=>l.depth%2);if(!outers.length)throw Error('没有可验证外壳。');
  for(const e of edges.filter(e=>e.lineType!=='CUT')){const raw=rawEdge(e,map),pieces=flatten(raw,tolerance,budget);conversion=Math.max(conversion,formatError(raw));if(!outers.some(o=>pieces.every(p=>segmentInsidePolygonV85(p.a,p.b,o.points)))||pieces.some(p=>isInHole(p,holes,tolerance)))throw Error('加工线越出可验证外壳或穿入结构孔；不可安全互锁。');}
  // Serializer precision is included above; reject large conversion deviations
  // rather than implying a tight native curve registration that cannot be proved.
  if(!Number.isFinite(conversion)||conversion>.25)throw Error('PDF/DXF 圆弧转换偏差上界超过 0.25 mm，回退矩形。');
  const publicLoops=loops.map(({pieces,...l})=>l),outerPolygons=outers.map(l=>l.points),materialAreaMm2=loops.reduce((s,l)=>s+(l.depth%2?-1:1)*l.areaMm2,0),outerAreaMm2=outers.reduce((s,l)=>s+l.areaMm2,0);
  if(materialAreaMm2<=0)throw Error('闭合环净材料面积无效。');
  const result={eligible:true,loops:publicLoops,outerPolygons,holesReserved:true,outerCount:outers.length,holeCount:holes.length,islandCount:loops.filter(l=>l.kind==='island').length,nativeCurves:curves,pieceCount:MAX_PIECES-budget.remaining,toleranceMm:tolerance,formatErrorMm:Math.ceil(conversion*1e6)/1e6,uncertaintyMm:Math.ceil((tolerance+conversion+.004)*1e6)/1e6,areaMm2:materialAreaMm2,outerAreaMm2,bounds:bounds(outerPolygons.flat())};
  if(includeSource){const used=new Set(edges.flatMap(e=>[e.a,e.b]));Object.defineProperty(result,'sourceDoc',{value:{nodes:structuredClone(doc.nodes.filter(n=>used.has(n.id))),edges:structuredClone(edges)},enumerable:false});}return result;
 }catch(e){return fail(e.message);}
}
function transformed(p,m){return{x:round(m[0]*p.x+m[2]*p.y+m[4]),y:round(m[1]*p.x+m[3]*p.y+m[5])};}
function rotateDoc(doc,m,rotation){return{nodes:doc.nodes.map(n=>({id:n.id,...transformed(n,m)})),edges:doc.edges.map(e=>({...e,...(e.curve==='cubic'?{c1:transformed(e.c1,m),c2:transformed(e.c2,m)}:{}),...(e.curve==='arc'?{arc:{...e.arc,rx:round(e.arc.rx),ry:round(e.arc.ry),rotation:round(((e.arc.rotation+rotation)%360+360)%360)}}:{})}))};}
function normalizeDoc(doc){
 const origin=doc.nodes[0],shift=p=>({x:round(p.x-origin.x),y:round(p.y-origin.y)}),clean={nodes:doc.nodes.map(n=>({id:n.id,...shift(n)})),edges:doc.edges.map(e=>({...e,...(e.curve==='cubic'?{c1:shift(e.c1),c2:shift(e.c2)}:{})}))};return{origin,clean,key:JSON.stringify(clean)};
}
function shapeForDoc(doc,tol,cache){
 const {origin,clean,key}=normalizeDoc(doc);let analysis=cache.get(key);if(!analysis){analysis=analyzeComplexContourV87(clean,{tolerance:tol,includeSource:false});cache.set(key,analysis);}if(!analysis.eligible)throw Error('实际出图轮廓未能验证：'+analysis.reason);
 const world=pts=>pts.map(p=>add(p,origin)),polys=analysis.outerPolygons.map(world),loops=analysis.loops.map(l=>({...l,points:world(l.points)}));
 return{analysis,polys,loops,bounds:bounds(polys.flat()),error:analysis.uncertaintyMm};
}
const allowed=s=>s.orientation==='original'?[0]:s.orientation==='rotate'?[90]:[0,90];
function verifyShapes(shapes,usable,s,pad){
 const required=2*pad+s.gap;let lower=Infinity,checkedPairs=0,error=0;
 for(const a of shapes){error=Math.max(error,a.error);const b=a.bounds,margin=pad+a.error;if(b.minX<usable.x+margin-EPS||b.minY<usable.y+margin-EPS||b.maxX>usable.x+usable.width-margin+EPS||b.maxY>usable.y+usable.height-margin+EPS)throw Error('实际曲线包络越出有效纸张/咬口。');}
 for(let i=0;i<shapes.length;i++)for(let j=i+1;j<shapes.length;j++){
  const a=shapes[i],b=shapes[j],err=a.error+b.error;checkedPairs++;for(const x of a.polys)for(const y of b.polys){const box=boxGap(bounds(x),bounds(y)),d=box>=required+err?box:polygonDistanceV85(x,y),safe=d-err;if(safe<required-EPS)throw Error('实际外壳可能碰撞/刀隙不足（孔洞保留不可套料）。');lower=Math.min(lower,safe);}
 }
 return{verified:true,checkedPairs,minCutDistanceMm:Number.isFinite(lower)?floor(lower):null,requiredCutDistanceMm:round(required),distanceIsLowerBound:true,curveToleranceMm:CURVE_TOLERANCE_V87,maxPerCopyUncertaintyMm:error,holesReserved:true};
}
export function verifyComplexLayoutV87(analysis,placements,usable,s,pad,{actualDoc=null}={}){
 if(!analysis?.eligible||!analysis.sourceDoc)throw Error('缺少可验证复杂源刀线。');
 if(!Array.isArray(placements)||!placements.length||new Set(placements.map(p=>p.number)).size!==placements.length)throw Error('复杂轮廓副本标识无效。');
 if(actualDoc&&(actualDoc.nodes.length!==analysis.sourceDoc.nodes.length*placements.length||actualDoc.edges.length!==analysis.sourceDoc.edges.length*placements.length))throw Error('实际输出刀线含遗漏或额外节点/边。');
 const cache=new Map(),shapes=[];for(const p of placements){
  const expected=p.rotation===90?[0,1,-1,0]:[1,0,0,1];if(!allowed(s).includes(p.rotation)||!Array.isArray(p.matrix)||p.matrix.length!==6||!p.matrix.every(Number.isFinite)||expected.some((v,i)=>v!==p.matrix[i]))throw Error('复杂轮廓违反纸纹或刚性矩阵。');
  const rotated=rotateDoc(analysis.sourceDoc,p.matrix,p.rotation);
  let source=rotated;
  if(actualDoc){const prefix='copy-'+p.number+'-',nodes=actualDoc.nodes.filter(n=>n.id.startsWith(prefix)).map(n=>({...n,id:n.id.slice(prefix.length)})),edges=actualDoc.edges.filter(e=>e.id.startsWith(prefix)).map(e=>({...e,id:e.id.slice(prefix.length),a:e.a.slice(prefix.length),b:e.b.slice(prefix.length)}));source={nodes,edges};const coord=(a,b)=>Math.abs(a.x-b.x)<EPS&&Math.abs(a.y-b.y)<EPS,byId=new Map(nodes.map(n=>[n.id,n])),byEdge=new Map(edges.map(e=>[e.id,e]));if(nodes.length!==rotated.nodes.length||edges.length!==rotated.edges.length||rotated.nodes.some(n=>!byId.has(n.id)||!coord(n,byId.get(n.id)))||rotated.edges.some(e=>{const a=byEdge.get(e.id);return !a||a.a!==e.a||a.b!==e.b||a.lineType!==e.lineType||(a.curve||'line')!==(e.curve||'line')||(e.curve==='cubic'&&(!coord(a.c1,e.c1)||!coord(a.c2,e.c2)))||(e.curve==='arc'&&(!a.arc||['rx','ry','rotation'].some(k=>Math.abs(a.arc[k]-e.arc[k])>EPS)||Boolean(a.arc.sweep)!==Boolean(e.arc.sweep)||Boolean(a.arc.largeArc)!==Boolean(e.arc.largeArc)));}))throw Error('实际输出刀线与声明的旋转/平移不一致。');}
  shapes.push(shapeForDoc(source,analysis.toleranceMm,cache));
 }
 return{shapes,verification:{...verifyShapes(shapes,usable,s,pad),roundedCandidateGeometry:!actualDoc,actualExportGeometry:Boolean(actualDoc)}};
}
// Distance checks for the finite search: bounding boxes first, then exact polygon
// distance with a deterministic pair-work budget. No placement relies on a preview.
const segmentBox=(a,b)=>({minX:Math.min(a.x,b.x),minY:Math.min(a.y,b.y),maxX:Math.max(a.x,b.x),maxY:Math.max(a.y,b.y)});
const boxGap2=(a,b)=>Math.max(0,a.minX-b.maxX,b.minX-a.maxX)**2+Math.max(0,a.minY-b.maxY,b.minY-a.maxY)**2;
const on=(p,a,b)=>pointSeg(p,a,b)<=EPS;
function segmentMeet(a,b,c,d){const p=X(a,b,c),q=X(a,b,d),r=X(c,d,a),t=X(c,d,b);if(((p>EPS&&q< -EPS)||(q>EPS&&p< -EPS))&&((r>EPS&&t< -EPS)||(t>EPS&&r< -EPS)))return true;return(Math.abs(p)<=EPS&&on(c,a,b))||(Math.abs(q)<=EPS&&on(d,a,b))||(Math.abs(r)<=EPS&&on(a,c,d))||(Math.abs(t)<=EPS&&on(b,c,d));}
function segmentGap(a,b,c,d){return segmentMeet(a,b,c,d)?0:Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));}
const polygonRecord=points=>({points,bounds:bounds(points),segments:points.map((a,i)=>({a,b:points[(i+1)%points.length],bounds:segmentBox(a,points[(i+1)%points.length])}))});
function canPlace(candidate,placed,clear,budget){
 const c2=clear*clear;
 for(const p of placed){if(boxGap2(candidate.bounds,p.bounds)>=c2)continue;
  for(const a of candidate.records)for(const b of p.records){
   if(boxGap2(a.bounds,b.bounds)>=c2)continue;if(pointInPolygonV85(a.points[0],b.points)||pointInPolygonV85(b.points[0],a.points))return false;
   for(const x of a.segments)for(const y of b.segments){if(--budget.checks<0){budget.exhausted=true;return false;}if(boxGap2(x.bounds,y.bounds)>=c2)continue;if(segmentGap(x.a,x.b,y.a,y.b)<clear-EPS)return false;}
  }
 }return true;
}
function oriented(analysis,rotation){
 const turn=p=>rotation===90?{x:-p.y,y:p.x}:{...p},raw=analysis.outerPolygons.map(poly=>poly.map(turn)),b=bounds(raw.flat()),localize=p=>({x:p.x-b.minX,y:p.y-b.minY});
 const local=raw.map(poly=>poly.map(localize)),corners=analysis.loops.filter(l=>l.depth===0).flatMap(l=>l.anchorPoints||[]).map(turn).map(localize),important=corners.length<=12?corners:Array.from({length:12},(_,i)=>corners[Math.floor(i*corners.length/12)]);
 return{rotation,bounds:b,width:b.width,height:b.height,local,anchorLocal:[...important,...anchors(local).slice(0,8)]};
}
function anchors(polys){const pts=polys.flat(),b=bounds(pts),ext=[pts.reduce((a,p)=>p.x<a.x?p:a),pts.reduce((a,p)=>p.x>a.x?p:a),pts.reduce((a,p)=>p.y<a.y?p:a),pts.reduce((a,p)=>p.y>a.y?p:a)];if(pts.length<=12)return pts;return[...ext,...Array.from({length:12},(_,i)=>pts[Math.floor(i*pts.length/12)])];}
function order(a,b,axis){const sign=axis.endsWith('reverse')?-1:1;return axis.startsWith('rows')?a.y-b.y||sign*(a.x-b.x):a.x-b.x||sign*(a.y-b.y);}
function candidates(shape,placed,region,clear,axis,budget){
 const minX=region.minX,minY=region.minY,maxX=region.maxX-shape.width,maxY=region.maxY-shape.height;if(minX>maxX+EPS||minY>maxY+EPS)return[];
 const map=new Map(),put=(x,y)=>{x=round(x);y=round(y);if(x<minX-EPS||y<minY-EPS||x>maxX+EPS||y>maxY+EPS||budget.exhausted)return;const key=x+':'+y;if(map.has(key))return;if(--budget.generated<0){budget.exhausted=true;return;}map.set(key,{x,y,shape});};
 const xs=[ceil(minX),floor(maxX)],ys=[ceil(minY),floor(maxY)];for(const x of xs)for(const y of ys)put(x,y);
 const local=shape.anchorLocal;for(const p of placed.slice(-12)){
  const b=p.bounds,xx=[b.minX,b.maxX-shape.width,ceil(b.maxX+clear),floor(b.minX-shape.width-clear)],yy=[b.minY,b.maxY-shape.height,ceil(b.maxY+clear),floor(b.minY-shape.height-clear)];
  for(const x of xx)for(const y of [...ys,...yy])put(x,y);for(const y of yy)for(const x of xs)put(x,y);
  for(const a of p.anchorWorld)for(const z of local){const x=a.x-z.x,y=a.y-z.y;for(const [dx,dy] of [[clear,0],[-clear,0],[0,clear],[0,-clear],[clear,clear],[clear,-clear],[-clear,clear],[-clear,-clear]])put(x+dx,y+dy);for(const k of xs){put(k,y+clear);put(k,y-clear);}for(const k of ys){put(x+clear,k);put(x-clear,k);}}
 }
 return [...map.values()].sort((a,b)=>order(a,b,axis)).slice(0,1000);
}
export function nestComplexV87(analysis,env,usable,s,pad,rectCount,exportLimit){
 const no=reason=>({used:false,reason:'复杂轮廓：'+reason+' 保留矩形。'});
 if(!analysis?.eligible||!analysis.sourceDoc)return no(analysis?.reason||'没有安全复杂轮廓。');
 const max=Math.min(MAX_COPIES,exportLimit,Math.floor(usable.width*usable.height/analysis.outerAreaMm2));if(rectCount>=max)return no('已达面积/搜索上限（最多 36 联）。');
 const error=analysis.uncertaintyMm+.006,clear=2*(pad+error)+s.gap,region={minX:ceil(usable.x+pad+error),minY:ceil(usable.y+pad+error),maxX:floor(usable.x+usable.width-pad-error),maxY:floor(usable.y+usable.height-pad-error)};
 const shapes=allowed(s).map(r=>oriented(analysis,r)),budget={checks:MAX_CHECKS,generated:MAX_GENERATED,exhausted:false};let winner=[];
 search:for(const axis of (s.orientation==='rotate'?['rows-reverse','columns-reverse','rows','columns']:['rows','columns','rows-reverse','columns-reverse'])){
  const placed=[];while(placed.length<max&&!budget.exhausted){
   const list=shapes.flatMap(shape=>candidates(shape,placed,region,clear,axis,budget)).sort((a,b)=>order(a,b,axis)||a.shape.rotation-b.shape.rotation);let chosen=null;
   for(const c of list){if(budget.exhausted)break;const polys=c.shape.local.map(poly=>poly.map(p=>({x:p.x+c.x,y:p.y+c.y}))),v={...c,polys,bounds:bounds(polys.flat()),records:polys.map(polygonRecord),anchorWorld:c.shape.anchorLocal.map(p=>({x:p.x+c.x,y:p.y+c.y}))};if(canPlace(v,placed,clear,budget)){chosen=v;break;}}
   if(!chosen)break;placed.push(chosen);
  }
  if(placed.length>winner.length)winner=placed;if(winner.length===max||budget.exhausted)break search;
 }
 if(winner.length<=rectCount)return no(budget.exhausted?'达到保守几何搜索预算，未找到更多联。':'有限搜索未找到更多联。');
 const placements=winner.map((p,i)=>{
  const rot=p.shape.rotation,tx=round(p.x-p.shape.bounds.minX),ty=round(p.y-p.shape.bounds.minY),matrix=rot===90?[0,1,-1,0,tx,ty]:[1,0,0,1,tx,ty];
  const x=round(rot===90?tx-env.maxY:tx+env.minX),y=round(rot===90?ty+env.minX:ty+env.minY),w=rot===90?env.height:env.width,h=rot===90?env.width:env.height;
  return{number:i+1,rotation:rot,x,y,w,h,matrix};
 });
 try{
  const {shapes:checked,verification}=verifyComplexLayoutV87(analysis,placements,usable,s,pad);
  for(const [i,p] of placements.entries()){p.contours=checked[i].polys;p.holes=checked[i].loops.filter(l=>l.kind==='hole').map(l=>l.points);}
  return{used:true,kind:'complex',placements,verification,added:placements.length-rectCount,budgetExhausted:budget.exhausted,searchCapped:winner.length===max,search:{segmentPairs:MAX_CHECKS-Math.max(0,budget.checks),generated:MAX_GENERATED-Math.max(0,budget.generated),maxCopies:MAX_COPIES},analysis:{rings:analysis.loops.length,outerCount:analysis.outerCount,holeCount:analysis.holeCount,nativeCurves:analysis.nativeCurves,toleranceMm:analysis.toleranceMm,formatErrorMm:analysis.formatErrorMm,holesReserved:true}};
 }catch(e){return no('舍入后独立验证未通过：'+e.message);}
}
