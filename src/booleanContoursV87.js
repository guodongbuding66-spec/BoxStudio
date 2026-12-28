// Bounded planar Boolean operations on simple closed Bézier contours.
// Non-intersecting/nested contours retain their ORIGINAL cubic nodes. Crossing
// contours are resolved by an adaptive chord approximation (0.005 mm in the
// object's physical coordinate system), a segment arrangement, and face tests.
export const BOOLEAN_TOLERANCE_V87=.005;
export const BOOLEAN_MAX_OPERANDS_V87=12;
const MAX_SEGMENTS=1800,MAX_RESULT_EDGES=6000,EPS=1e-8,KEY_SCALE=1e6;
const fail=msg=>{throw new Error(msg);};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,t)=>[a[0]*t,a[1]*t],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(...a),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const same=(a,b)=>len(sub(a,b))<EPS,pvalid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite),clamp=t=>Math.max(0,Math.min(1,t));
const key=q=>Math.round(q[0]*KEY_SCALE)+':'+Math.round(q[1]*KEY_SCALE);
const corner=p=>({kind:'corner',p:[...p],in:[...p],out:[...p]});
function pointSegmentDistance(q,a,b){const d=sub(b,a),l=dot(d,d);return len(sub(q,mix(a,b,l?clamp(dot(sub(q,a),d)/l):0)));}
function flattenCubic(a,b,c,d,tol,pts,depth=0){if(Math.max(pointSegmentDistance(b,a,d),pointSegmentDistance(c,a,d))<=tol){if(!same(pts.at(-1),d))pts.push(d);return;}if(depth>=18)fail('曲线过小/复杂，无法在布尔容差内验证。');const ab=mix(a,b,.5),bc=mix(b,c,.5),cd=mix(c,d,.5),abc=mix(ab,bc,.5),bcd=mix(bc,cd,.5),mid=mix(abc,bcd,.5);flattenCubic(a,ab,abc,mid,tol,pts,depth+1);flattenCubic(mid,bcd,cd,d,tol,pts,depth+1);if(pts.length>MAX_SEGMENTS)fail('布尔曲线路径超过安全求交预算。');}
export function flattenClosedContourV87(nodes,tolerance=BOOLEAN_TOLERANCE_V87){
 if(!Array.isArray(nodes)||nodes.length<3||nodes.length>MAX_RESULT_EDGES||nodes.some(n=>!n||![n.p,n.in,n.out].every(pvalid))||!Number.isFinite(tolerance)||tolerance<=0)fail('布尔运算需要有效的闭合轮廓。');
 const pts=[[...nodes[0].p]];for(let i=0;i<nodes.length;i++){const a=nodes[i],b=nodes[(i+1)%nodes.length];if(same(a.p,b.p))fail('布尔轮廓存在重合相邻锚点。');if(same(a.p,a.out)&&same(b.p,b.in)){if(!same(pts.at(-1),b.p))pts.push(b.p);}else flattenCubic(a.p,a.out,b.in,b.p,tolerance,pts);}
 if(same(pts[0],pts.at(-1)))pts.pop();if(pts.length<3||Math.abs(area(pts))<1e-6)fail('布尔轮廓没有可计算的有效面积。');return pts;
}
function area(ps){return ps.reduce((s,p,i)=>s+cross(p,ps[(i+1)%ps.length]),0)/2;}
export function insidePolygonV87(q,ps){let inside=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function box(a,b){return[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];}
function overlaps(a,b){return a[0]<=b[2]+EPS&&a[2]>=b[0]-EPS&&a[1]<=b[3]+EPS&&a[3]>=b[1]-EPS;}
// Return parameter pairs including collinear overlap endpoints. This allows
// exact coincident/partially overlapping straight cut edges to be deduplicated.
function intersections(a,b){
 if(!overlaps(a.box,b.box))return[];const v=sub(a.b,a.a),w=sub(b.b,b.a),r=sub(b.a,a.a),lv=len(v),lw=len(w),det=cross(v,w);
 if(!lv||!lw)return[];
 if(Math.abs(det)>1e-10*lv*lw){const t=cross(r,w)/det,u=cross(r,v)/det;if(t>=-EPS&&t<=1+EPS&&u>=-EPS&&u<=1+EPS)return[[clamp(t),clamp(u)]];return[];}
 if(Math.abs(cross(r,v))/lv>EPS)return[];
 const l=dot(v,v),m=dot(w,w),t0=dot(r,v)/l,t1=dot(sub(b.b,a.a),v)/l,lo=Math.max(0,Math.min(t0,t1)),hi=Math.min(1,Math.max(t0,t1));if(lo>hi+EPS)return[];
 const values=Math.abs(hi-lo)*lv<EPS?[clamp((lo+hi)/2)]:[clamp(lo),clamp(hi)];return values.map(t=>[t,clamp(dot(sub(mix(a.a,a.b,t),b.a),w)/m)]);
}
function truth(op,inside,base){if(op==='union')return inside.some(Boolean);if(op==='intersect')return inside.every(Boolean);if(op==='subtract')return inside[base]&&!inside.some((v,i)=>i!==base&&v);if(op==='xor')return inside.reduce((n,v)=>n+Number(v),0)%2===1;fail('不支持的布尔运算。');}
function simplify(ps){let list=ps.filter((p,i)=>!same(p,ps[(i+ps.length-1)%ps.length]));if(list.length<=3)return list;let changed=true;while(changed&&list.length>3){changed=false;const out=[];for(let i=0;i<list.length;i++){const a=list[(i+list.length-1)%list.length],b=list[i],c=list[(i+1)%list.length];if(pointSegmentDistance(b,a,c)<1e-7&&dot(sub(b,a),sub(c,b))>=0){changed=true;continue;}out.push(b);}if(out.length<3)break;list=out;}return list;}
export function booleanContoursV87(operands,op,{base=0,tolerance=BOOLEAN_TOLERANCE_V87}={}){
 if(!['union','subtract','intersect','xor'].includes(op)||!Array.isArray(operands)||operands.length<2||operands.length>BOOLEAN_MAX_OPERANDS_V87||!Number.isInteger(base)||base<0||base>=operands.length)fail('需要2–12个有效闭合操作数及布尔模式。');
 const contours=[],edges=[];
 for(let oi=0;oi<operands.length;oi++){const list=operands[oi]?.contours;if(!Array.isArray(list)||!list.length||list.length>128)fail('操作数缺少闭合轮廓。');for(const nodes of list){const pts=flattenClosedContourV87(nodes,tolerance),ci=contours.length,c={oi,nodes,pts,crossing:false,curved:nodes.some(n=>!same(n.p,n.in)||!same(n.p,n.out)),edges:[]};contours.push(c);for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],edge={ci,i,a,b,box:box(a,b),ts:[0,1]};if(len(sub(b,a))<EPS)fail('布尔轮廓存在零长度线段。');c.edges.push(edge);edges.push(edge);if(edges.length>MAX_SEGMENTS)fail('布尔路径超过1800段安全预算，请简化曲线或减少操作数。');}}}
 // Reject self-intersections (including overlapping non-adjacent boundaries).
 // Nested/disjoint contours within a flattened operand are valid even-odd holes.
 const nearPairs=new Set(),hitPairs=new Set(),margin=tolerance*2;
 for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){const a=edges[i],b=edges[j],ca=contours[a.ci],cb=contours[b.ci],pair=a.ci<b.ci?a.ci+':'+b.ci:b.ci+':'+a.ci,hits=intersections(a,b);
  if(!hits.length){if(a.ci!==b.ci&&(ca.curved||cb.curved)&&!hitPairs.has(pair)&&a.box[0]<=b.box[2]+margin&&a.box[2]+margin>=b.box[0]&&a.box[1]<=b.box[3]+margin&&a.box[3]+margin>=b.box[1]&&Math.min(pointSegmentDistance(a.a,b.a,b.b),pointSegmentDistance(a.b,b.a,b.b),pointSegmentDistance(b.a,a.a,a.b),pointSegmentDistance(b.b,a.a,a.b))<margin)nearPairs.add(pair);continue;}if(a.ci!==b.ci)hitPairs.add(pair);
  if(a.ci===b.ci){const adjacent=b.i===a.i+1||a.i===0&&b.i===ca.pts.length-1;if(adjacent&&hits.length===1)continue;fail('操作数有自交、重叠回折或不简单的轮廓；未改变原件。');}
  if(ca.oi===cb.oi){const endpointOnly=hits.length===1&&hits[0].every(t=>t<EPS||t>1-EPS);if(endpointOnly)continue;fail('同一操作数的子轮廓交叉或重叠；请先整理为简单复合轮廓。');}
  ca.crossing=cb.crossing=true;for(const[t,u] of hits){a.ts.push(t);b.ts.push(u);}
 }
 for(const pair of nearPairs)if(!hitPairs.has(pair))fail('曲线间隙小于两倍布尔容差，无法可靠判定不相交；请拉开间隙。');
 const inside=q=>{const v=Array(operands.length).fill(false);for(const c of contours)if(insidePolygonV87(q,c.pts))v[c.oi]=!v[c.oi];return truth(op,v,base);};
 function sides(a,b){const v=sub(b,a),length=len(v);if(length<EPS)return[false,false];const m=mix(a,b,.5),normal=[-v[1]/length,v[0]/length];let step=Math.min(.002,length*.12);for(const e of edges){if(m[0]<e.box[0]-step||m[0]>e.box[2]+step||m[1]<e.box[1]-step||m[1]>e.box[3]+step)continue;const d=pointSegmentDistance(m,e.a,e.b);if(d>EPS&&d<step*4)step=Math.min(step,d/4);}
  if(step<EPS*2)fail('相交线段间隙过小，无法可靠分类；请放大间隙再运算。');return[inside(add(m,mul(normal,step))),inside(sub(m,mul(normal,step)))];}
 const exact=[],approx=[],undirected=new Map(),vertices=new Map();
 function vertex(p){const k=key(p);if(!vertices.has(k))vertices.set(k,p);return k;}
 for(const c of contours){
  if(!c.crossing){const probe=c.edges.reduce((a,b)=>len(sub(a.a,a.b))>=len(sub(b.a,b.b))?a:b),[left,right]=sides(probe.a,probe.b);if(left!==right)exact.push(structuredClone(c.nodes));continue;}
  for(const e of c.edges){const ts=[...e.ts].sort((a,b)=>a-b).filter((t,i,a)=>!i||Math.abs(t-a[i-1])*len(sub(e.b,e.a))>EPS);
   for(let i=1;i<ts.length;i++){const a=mix(e.a,e.b,ts[i-1]),b=mix(e.a,e.b,ts[i]),ka=vertex(a),kb=vertex(b);if(ka===kb)continue;const k=ka<kb?ka+'|'+kb:kb+'|'+ka;if(!undirected.has(k))undirected.set(k,{a:ka,b:kb});if(undirected.size>MAX_RESULT_EDGES)fail('布尔求交结果超过安全边数。');}
  }
 }
 const directed=[];for(const e of undirected.values()){const a=vertices.get(e.a),b=vertices.get(e.b),[l,r]=sides(a,b);if(l!==r)directed.push(l?{a:e.a,b:e.b}:{a:e.b,b:e.a});}
 const outgoing=new Map();for(const e of directed){if(!outgoing.has(e.a))outgoing.set(e.a,[]);outgoing.get(e.a).push(e);}
 const used=new Set();for(const first of directed){if(used.has(first))continue;let e=first,points=[],iterations=0;
  do{if(used.has(e))fail('布尔边连接出现不确定分支；请调整接触或重叠轮廓。');used.add(e);points.push(vertices.get(e.a));if(e.b===first.a)break;const at=vertices.get(e.b),previous=vertices.get(e.a),choices=(outgoing.get(e.b)||[]).filter(next=>!used.has(next));if(!choices.length)fail('布尔边未形成闭合环，原件保持不变。');
   const rev=Math.atan2(previous[1]-at[1],previous[0]-at[0]),angle=next=>{const q=vertices.get(next.b),a=Math.atan2(q[1]-at[1],q[0]-at[0]);return((rev-a)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);};choices.sort((a,b)=>angle(a)-angle(b));e=choices[0];if(++iterations>MAX_RESULT_EDGES)fail('布尔闭环追踪超出安全预算。');
  }while(true);
  points=simplify(points);if(points.length<3||Math.abs(area(points))<1e-6)continue;approx.push(points.map(corner));
 }
 const result=[...exact,...approx];if(!result.length)fail('该布尔运算没有印刷面积结果；所有原操作数保持不变。');
 return{contours:result,stats:{exact:exact.length,approximated:approx.length,operandCount:operands.length,inputSegments:edges.length,resultContours:result.length,toleranceMm:tolerance}};
}
