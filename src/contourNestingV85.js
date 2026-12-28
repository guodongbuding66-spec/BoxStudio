// Bounded, deterministic contour packing for one simple closed straight-line CUT polygon.
// No curve flattening or inferred contours. Other process lines must lie inside the polygon.
// Geometry is millimetres; every exported layout is independently verified after rounding.
const EPS=1e-8,SAFETY=.004,MAX_VERTICES=32,MAX_NEST_COPIES=60,MAX_ATTEMPTS=28000,MAX_SEGMENT_CHECKS=1800000,MAX_GENERATED=350000;
const TYPES=new Set(['CUT','CREASE','PERF','GLUE']);
const round=n=>Math.round(n*1000)/1000,ceil=n=>Math.ceil(n*1000-EPS)/1000,floor=n=>Math.floor(n*1000+EPS)/1000;
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function polygonBoundsV85(points){const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};for(const p of points){b.minX=Math.min(b.minX,p.x);b.minY=Math.min(b.minY,p.y);b.maxX=Math.max(b.maxX,p.x);b.maxY=Math.max(b.maxY,p.y);}return{...b,width:b.maxX-b.minX,height:b.maxY-b.minY};}
export function polygonAreaV85(poly){let area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a.x*b.y-b.x*a.y;}return Math.abs(area)/2;}
function pointSegment2(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;if(len<EPS*EPS)return sq(p,a);const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/len,0,1);return(p.x-a.x-dx*t)**2+(p.y-a.y-dy*t)**2;}
const sign=x=>x>EPS?1:x<-EPS?-1:0;
const onSegment=(p,a,b)=>pointSegment2(p,a,b)<=EPS*EPS;
function segmentsMeet(a,b,c,d){const abC=sign(cross(a,b,c)),abD=sign(cross(a,b,d)),cdA=sign(cross(c,d,a)),cdB=sign(cross(c,d,b));if(abC*abD<0&&cdA*cdB<0)return true;return(!abC&&onSegment(c,a,b))||(!abD&&onSegment(d,a,b))||(!cdA&&onSegment(a,c,d))||(!cdB&&onSegment(b,c,d));}
function segmentDistance2(a,b,c,d){if(segmentsMeet(a,b,c,d))return 0;return Math.min(pointSegment2(a,c,d),pointSegment2(b,c,d),pointSegment2(c,a,b),pointSegment2(d,a,b));}
export function pointInPolygonV85(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i];if(onSegment(p,a,b))return true;if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
function segmentInside(a,b,poly){
 // Partition the segment at every boundary intersection, including collinear portions.
 // Checking each interval midpoint prevents an apparently internal crease from bridging a concave notch.
 if(!pointInPolygonV85(a,poly)||!pointInPolygonV85(b,poly))return false;
 const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy,ts=[0,1];if(L<EPS*EPS)return false;
 for(let i=0;i<poly.length;i++){const c=poly[i],d=poly[(i+1)%poly.length],ex=d.x-c.x,ey=d.y-c.y,sx=c.x-a.x,sy=c.y-a.y,den=dx*ey-dy*ex;
  if(Math.abs(den)>EPS){const t=(sx*ey-sy*ex)/den,u=(sx*dy-sy*dx)/den;if(t>=-EPS&&t<=1+EPS&&u>=-EPS&&u<=1+EPS)ts.push(clamp(t,0,1));}
  else if(Math.abs(dx*sy-dy*sx)<EPS){for(const p of [c,d]){const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/L;if(t>=-EPS&&t<=1+EPS)ts.push(clamp(t,0,1));}}
 }
 ts.sort((a,b)=>a-b);for(let i=1;i<ts.length;i++){if(ts[i]-ts[i-1]<EPS)continue;const t=(ts[i]+ts[i-1])/2;if(!pointInPolygonV85({x:a.x+t*dx,y:a.y+t*dy},poly))return false;}return true;
}
function simplify(poly){let p=poly.slice(),changed=true;while(changed&&p.length>3){changed=false;for(let i=p.length-1;i>=0;i--){const a=p[(i-1+p.length)%p.length],b=p[i],c=p[(i+1)%p.length];if(Math.abs(cross(a,b,c))<EPS&&onSegment(b,a,c)){p.splice(i,1);changed=true;}}}return p;}
export function analyzeContourV85(doc){
 const fail=reason=>({eligible:false,reason});
 const edges=(doc?.edges||[]).filter(e=>TYPES.has(e.lineType)),cuts=edges.filter(e=>e.lineType==='CUT');
 if(edges.some(e=>e.curve&&e.curve!=='line'))return fail('存在圆弧或 Bézier 加工线；为保证间距不离散猜测，回退矩形。');
 if(cuts.length<3||cuts.length>96||edges.length>512)return fail('裁切线数量不在异形分析范围（3–96，全部加工线 ≤512）。');
 const nodes=new Map((doc.nodes||[]).map(n=>[n.id,n])),adj=new Map();
 for(const e of cuts){if(e.a===e.b||!nodes.has(e.a)||!nodes.has(e.b))return fail('裁切轮廓断开或包含零长线。');for(const [a,b]of[[e.a,e.b],[e.b,e.a]]){const list=adj.get(a)||[];if(list.includes(b))return fail('裁切轮廓有重复刀线。');list.push(b);adj.set(a,list);}}
 if([...adj.values()].some(list=>list.length!==2))return fail('裁切线未形成唯一闭合环。');
 const first=cuts[0].a,ids=[],visited=new Set();let prev=null,cur=first;
 do{if(visited.has(cur))return fail('裁切环含重复或分叉。');ids.push(cur);visited.add(cur);const next=adj.get(cur).find(v=>v!==prev);prev=cur;cur=next;if(!cur)return fail('裁切环断开。');}while(cur!==first);
 if(ids.length!==adj.size||ids.length!==cuts.length)return fail('存在多个裁切轮廓、孔洞或独立裁切线；回退矩形。');
 const raw=ids.map(id=>({x:nodes.get(id).x,y:nodes.get(id).y}));if(raw.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return fail('轮廓坐标无效。');
 const poly=simplify(raw);
 if(poly.length<3||poly.length>MAX_VERTICES)return fail('去除共线点后轮廓顶点不在 3–32 的安全计算范围。');
 // Reject self-intersection, touching non-adjacent edges and adjacent backtracking.
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],c=poly[(i+2)%poly.length];
  if(sq(a,b)<EPS*EPS||Math.abs(cross(a,b,c))<EPS)return fail('轮廓存在重复点或折返共线边。');
  for(let j=i+2;j<poly.length;j++){if(i===0&&j===poly.length-1)continue;if(segmentsMeet(a,b,poly[j],poly[(j+1)%poly.length]))return fail('裁切轮廓自交或非相邻边相接。');}
 }
 const area=polygonAreaV85(poly),b=polygonBoundsV85(poly);if(area<1||b.width<1||b.height<1)return fail('轮廓面积或尺寸过小。');
 const processSegments=[];for(const e of edges){if(e.lineType==='CUT')continue;const a=nodes.get(e.a),b=nodes.get(e.b);if(!a||!b||!segmentInside(a,b,poly))return fail('有加工线越出裁切轮廓，无法保证相邻刀版净距。');processSegments.push([{x:a.x,y:a.y},{x:b.x,y:b.y}]);}
 let positive=false,negative=false;for(let i=0;i<poly.length;i++){const v=cross(poly[i],poly[(i+1)%poly.length],poly[(i+2)%poly.length]);positive||=v>EPS;negative||=v<-EPS;}
 return{eligible:true,points:poly,rawPoints:raw,processSegments,areaMm2:area,bounds:b,shape:positive&&negative?'concave':'convex',rectangular:Math.abs(area-b.width*b.height)<1e-6};
}
function bboxDistance2(a,b){const dx=Math.max(0,a.minX-b.maxX,b.minX-a.maxX),dy=Math.max(0,a.minY-b.maxY,b.minY-a.maxY);return dx*dx+dy*dy;}
export function polygonDistanceV85(a,b){
 const ab=polygonBoundsV85(a),bb=polygonBoundsV85(b);
 if(!bboxDistance2(ab,bb)&&(pointInPolygonV85(a[0],b)||pointInPolygonV85(b[0],a)))return 0;
 let min=Infinity;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){min=Math.min(min,segmentDistance2(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]));if(min===0)return 0;}return Math.sqrt(min);
}
function separated(a,bb,b,clearance,budget){if(bboxDistance2(polygonBoundsV85(a),bb)>=clearance*clearance)return true;if(pointInPolygonV85(a[0],b)||pointInPolygonV85(b[0],a))return false;const limit=clearance*clearance;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){if(--budget.segments<0){budget.exhausted=true;return false;}if(segmentDistance2(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length])<limit-EPS)return false;}return true;}
function orient(contour,rotation){const rotated=contour.points.map(p=>rotation===90?{x:-p.y,y:p.x}:{...p}),b=polygonBoundsV85(rotated);return{rotation,bounds:b,width:b.width,height:b.height,local:rotated.map(p=>({x:p.x-b.minX,y:p.y-b.minY}))};}
function translated(shape,x,y){return shape.local.map(p=>({x:p.x+x,y:p.y+y}));}
function anchors(points){if(points.length<=12)return points;return Array.from({length:12},(_,i)=>points[Math.floor(i*points.length/12)]);}
function candidateOrder(a,b,axis){const reverse=axis.endsWith("-reverse")?-1:1;return axis.startsWith("rows")?(a.y-b.y||reverse*(a.x-b.x)):(a.x-b.x||reverse*(a.y-b.y));}
function generateCandidates(shape,placed,region,clearance,axis,budget){
 const xMin=region.minX,yMin=region.minY,xMax=region.maxX-shape.width,yMax=region.maxY-shape.height;if(xMin>xMax+EPS||yMin>yMax+EPS)return[];
 const candidates=new Map(),add=(x,y)=>{x=round(x);y=round(y);if(x<xMin-EPS||x>xMax+EPS||y<yMin-EPS||y>yMax+EPS)return;const key=x+':'+y;if(!candidates.has(key)){if(--budget.generated<0){budget.exhausted=true;return;}candidates.set(key,{x,y,shape});}};
 const xx=[ceil(xMin),floor(xMax)],yy=[ceil(yMin),floor(yMax)];for(const x of xx)for(const y of yy)add(x,y);
 // All rectangle-neighbour positions. Then actual vertex contacts only near the most recent/extreme 16 placements.
 for(const p of placed){
  const b=p.bounds,xs=[ceil(b.maxX+clearance),floor(b.minX-shape.width-clearance),b.minX,b.maxX-shape.width],ys=[ceil(b.maxY+clearance),floor(b.minY-shape.height-clearance),b.minY,b.maxY-shape.height];
  for(const x of xs){for(const y of [...yy,...ys])add(x,y);}for(const y of ys)for(const x of xx)add(x,y);
 }
 const near=placed.length<=16?placed:[...placed.slice(0,4),...placed.slice(-12)];
 const local=anchors(shape.local);
 for(const p of near)for(const a of anchors(p.points))for(const b of local){
  const x=a.x-b.x,y=a.y-b.y;
  for(const [dx,dy]of[[clearance,0],[-clearance,0],[0,clearance],[0,-clearance],[clearance,clearance],[-clearance,clearance],[clearance,-clearance],[-clearance,-clearance]])add(x+dx,y+dy);
  for(const sx of xx){add(sx,y+clearance);add(sx,y-clearance);}for(const sy of yy){add(x+clearance,sy);add(x-clearance,sy);}
 }
 return [...candidates.values()].sort((a,b)=>candidateOrder(a,b,axis)).slice(0,1400);
}
function choose(shapes,placed,region,clearance,axis,budget,seed){
 const list=shapes.flatMap(shape=>generateCandidates(shape,placed,region,clearance,axis,budget));
 list.sort((a,b)=>candidateOrder(a,b,axis)||(a.shape.rotation===seed?-1:1)-(b.shape.rotation===seed?-1:1));
 for(const c of list){
  if(budget.exhausted||--budget.remaining<0){budget.exhausted=true;return null;}
  const b={minX:c.x,minY:c.y,maxX:c.x+c.shape.width,maxY:c.y+c.shape.height},points=translated(c.shape,c.x,c.y);
  if(placed.every(p=>bboxDistance2(b,p.bounds)>=clearance*clearance||separated(points,p.bounds,p.points,clearance,budget)))return{...c,bounds:b,points};
 }
 return null;
}
const allowed=s=>s.orientation==='original'?[0]:s.orientation==='rotate'?[90]:[0,90];
function transformed(p,m){return{x:round(m[0]*p.x+m[2]*p.y+m[4]),y:round(m[1]*p.x+m[3]*p.y+m[5])};}
export function verifyContourLayoutV85(contour,placements,usable,s,pad){
 if(!contour?.eligible||!Array.isArray(placements))throw Error('异形轮廓不可验证。');
 const clearance=2*pad+s.gap,polys=[],bounds=[];
 for(const p of placements){
  if(!allowed(s).includes(p.rotation)||!Array.isArray(p.matrix)||p.matrix.length!==6||!p.matrix.every(Number.isFinite))throw Error('异形拼版旋转方式无效。');
  const expected=p.rotation===90?[0,1,-1,0]:[1,0,0,1];if(expected.some((v,i)=>p.matrix[i]!==v))throw Error('异形拼版不是刚性旋转平移。');
  // Each point is rounded identically to the vector exporter before measurement.
  const poly=(contour.rawPoints||contour.points).map(q=>transformed(q,p.matrix)),b=polygonBoundsV85(poly);
  for(let i=0;i<poly.length;i++){
   const a=poly[i],z=poly[(i+1)%poly.length];if(sq(a,z)<EPS*EPS)throw Error('舍入后裁切边退化。');
   for(let j=i+2;j<poly.length;j++){if(i===0&&j===poly.length-1)continue;if(segmentsMeet(a,z,poly[j],poly[(j+1)%poly.length]))throw Error('舍入后裁切轮廓不再简单。');}
  }
  for(const [a,z] of contour.processSegments||[])if(!segmentInside(transformed(a,p.matrix),transformed(z,p.matrix),poly))throw Error('舍入后加工线越出裁切轮廓。');
  if(b.minX<usable.x+pad-EPS||b.minY<usable.y+pad-EPS||b.maxX>usable.x+usable.width-pad+EPS||b.maxY>usable.y+usable.height-pad+EPS)throw Error('异形轮廓出血预留越出有效纸张。');
  polys.push(poly);bounds.push(b);
 }
 let min=Infinity,pairs=0;
 for(let i=0;i<polys.length;i++)for(let j=i+1;j<polys.length;j++){
  pairs++;const lower=bboxDistance2(bounds[i],bounds[j]);if(lower>=min*min)continue;
  const d=polygonDistanceV85(polys[i],polys[j]);if(d<clearance-EPS)throw Error('异形轮廓碰撞或实际净距不足。');min=Math.min(min,d);
 }
 return{polygons:polys,verified:true,checkedPairs:pairs,minCutDistanceMm:Number.isFinite(min)?Math.floor(min*1000)/1000:null,requiredCutDistanceMm:round(clearance)};
}
export function nestContourV85(contour,usable,s,pad,rectCount,exportLimit){
 const no=reason=>({used:false,reason});
 if(!contour?.eligible)return no(contour?.reason||'轮廓不可验证。');
 if(contour.rectangular)return no('当前为矩形裁切轮廓；保留成熟矩形条带方式。');
 const areaUpper=Math.floor(usable.width*usable.height/contour.areaMm2),maxCount=Math.min(MAX_NEST_COPIES,exportLimit,areaUpper);
 if(rectCount>=maxCount)return no('已达到面积上界或本机异形搜索上限（最多 60 联）；保留矩形。');
 const region={minX:ceil(usable.x+pad+SAFETY),minY:ceil(usable.y+pad+SAFETY),maxX:floor(usable.x+usable.width-pad-SAFETY),maxY:floor(usable.y+usable.height-pad-SAFETY)};
 if(region.minX>=region.maxX||region.minY>=region.maxY)return no('纸张留量过大，异形安全区域为空。');
 const clearance=2*pad+s.gap+SAFETY,shapes=allowed(s).map(rot=>orient(contour,rot)),budget={remaining:MAX_ATTEMPTS,segments:MAX_SEGMENT_CHECKS,generated:MAX_GENERATED,exhausted:false};let winner=[];
 search:for(const axis of ['rows','columns','rows-reverse','columns-reverse'])for(const seed of allowed(s)){
  const placed=[];while(placed.length<maxCount&&!budget.exhausted){const p=choose(shapes,placed,region,clearance,axis,budget,seed);if(!p)break;placed.push(p);}
  const rotations=p=>p.filter(x=>x.shape.rotation===90).length;
  if(placed.length>winner.length||(placed.length===winner.length&&rotations(placed)<rotations(winner)))winner=placed;
  if(winner.length===maxCount||budget.exhausted)break search;
 }
 if(winner.length<=rectCount)return no(budget.exhausted?'达到异形搜索预算，未找到更多联数；保留矩形。':'异形有限搜索未找到更多联数；保留矩形。');
 const placements=winner.map((p,i)=>{
  const rot=p.shape.rotation,tx=round(p.x-p.shape.bounds.minX),ty=round(p.y-p.shape.bounds.minY),matrix=rot===90?[0,1,-1,0,tx,ty]:[1,0,0,1,tx,ty];
  const poly=(contour.rawPoints||contour.points).map(q=>transformed(q,matrix)),b=polygonBoundsV85(poly),x=floor(b.minX-pad),y=floor(b.minY-pad),right=ceil(b.maxX+pad),bottom=ceil(b.maxY+pad);
  return{number:i+1,rotation:rot,x,y,w:round(right-x),h:round(bottom-y),matrix,contour:poly};
 });
 try{const {polygons,...verification}=verifyContourLayoutV85(contour,placements,usable,s,pad);return{used:true,placements,verification,budgetExhausted:budget.exhausted,searchCapped:winner.length===maxCount&&maxCount<areaUpper,search:{candidateAttempts:Math.min(MAX_ATTEMPTS,MAX_ATTEMPTS-budget.remaining),segmentChecks:Math.min(MAX_SEGMENT_CHECKS,MAX_SEGMENT_CHECKS-budget.segments),generatedCandidates:Math.min(MAX_GENERATED,MAX_GENERATED-budget.generated),copyLimit:maxCount,limits:{candidateAttempts:MAX_ATTEMPTS,segmentChecks:MAX_SEGMENT_CHECKS,generatedCandidates:MAX_GENERATED,maxCopies:MAX_NEST_COPIES}},added:placements.length-rectCount};}catch(e){return no('最终轮廓校验未通过：'+e.message+' 已回退矩形。');}
}

// Shared exact segment-in-polygon check for production artwork clipping gates.
export const segmentInsidePolygonV85=segmentInside;
