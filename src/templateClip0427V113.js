// Scope: newly authored straight-edged artwork on revised 0427 flap panels.
// Not an editing/import/general polygon engine or a production approval gate.
import {clipPolygonConvex,triangulateSimple} from './productionAppearance.js';
import {pointInPolygon} from './geometry.js';
const EPS=1e-7,AREA_EPS=1e-8;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],near=(a,b)=>Math.hypot(...sub(a,b))<=EPS;
const signed=p=>p.reduce((s,a,i)=>s+cross(a,p[(i+1)%p.length]),0)/2;
const area=p=>Math.abs(signed(p));
const tol=n=>Math.max(AREA_EPS,Math.abs(n)*1e-10);
const fail=msg=>{throw Error('0427 新建模板图形无法可靠配准：'+msg);};
const edges=p=>p.map((v,i)=>[v,p[(i+1)%p.length]]);
function onSegment(p,a,b){
 const d=sub(b,a),q=sub(p,a),len=Math.hypot(...d);
 return len>EPS&&Math.abs(cross(d,q))<=EPS*len&&dot(q,d)>=-EPS*len&&dot(sub(p,b),d)<=EPS*len;
}
function simplify(input){
 if(!Array.isArray(input)||input.length>96||input.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))fail('多边形坐标无效。');
 const out=[];for(const p of input){if(!out.length||!near(p,out.at(-1)))out.push([...p]);}
 if(out.length>1&&near(out[0],out.at(-1)))out.pop();
 let change=true;while(change&&out.length>3){change=false;for(let i=out.length-1;i>=0;i--)if(onSegment(out[i],out[(i+out.length-1)%out.length],out[(i+1)%out.length])){out.splice(i,1);change=true;}}
 return out;
}
function intersections(a,b,c,d){
 const r=sub(b,a),s=sub(d,c),q=sub(c,a),den=cross(r,s),l=dot(r,r);
 if(Math.abs(den)>1e-12){const t=cross(q,s)/den,u=cross(q,r)/den;return t>=-EPS&&t<=1+EPS&&u>=-EPS&&u<=1+EPS?[Math.max(0,Math.min(1,t))]:[];}
 if(l<=EPS*EPS||Math.abs(cross(q,r))>EPS*Math.sqrt(l))return[];
 const t0=dot(q,r)/l,t1=dot(sub(d,a),r)/l;
 const lo=Math.max(0,Math.min(t0,t1)),hi=Math.min(1,Math.max(t0,t1));
 return hi<lo-EPS?[]:[Math.max(0,Math.min(1,lo)),Math.max(0,Math.min(1,hi))];
}
function simple(p){
 if(p.length<3||area(p)<=AREA_EPS)return false;
 const sides=edges(p);
 for(let i=0;i<sides.length;i++){
  const [a,b]=sides[i],c=p[(i+2)%p.length];
  if(near(a,b)||Math.abs(cross(sub(b,a),sub(c,b)))<=1e-12)return false;
  for(let j=i+2;j<sides.length;j++){if(i===0&&j===sides.length-1)continue;if(intersections(a,b,...sides[j]).length)return false;}
 }
 return true;
}
function convex(p){const sign=Math.sign(signed(p));return p.every((a,i)=>sign*cross(sub(p[(i+1)%p.length],a),sub(p[(i+2)%p.length],p[(i+1)%p.length]))>=-1e-10);}
function contained(poly,container){
 const inside=p=>pointInPolygon(p[0],p[1],container);
 if(!poly.every(inside))return false;
 for(const [a,b] of edges(poly)){
  const t=[0,1,...edges(container).flatMap(([c,d])=>intersections(a,b,c,d))].sort((x,y)=>x-y);
  for(let i=1;i<t.length;i++){if(t[i]-t[i-1]<=1e-12)continue;const k=(t[i]+t[i-1])/2;if(!inside(a.map((v,j)=>v+(b[j]-v)*k)))return false;}
 }
 return true;
}
function disjoint(polys){
 for(let i=0;i<polys.length;i++)for(let j=i+1;j<polys.length;j++){
  const q=clipPolygonConvex(polys[i],polys[j]);if(q.length>=3&&area(q)>tol(Math.min(area(polys[i]),area(polys[j]))))return false;
 }
 return true;
}
function partition(poly){
 if(convex(poly))return[poly];
 const triangles=triangulateSimple(poly).map(simplify);
 // Legacy helper may produce partial/fan output. Prove each triangle and
 // full coverage before use, including no positive overlaps.
 if(triangles.length!==poly.length-2||triangles.some(t=>t.length!==3||!simple(t)||!contained(t,poly))||!disjoint(triangles)||Math.abs(triangles.reduce((n,p)=>n+area(p),0)-area(poly))>tol(area(poly)))fail('凹多边形分片未通过面积或边界核验。');
 return triangles;
}
export function clipNew0427AccentV113(source,boundary){
 const s=simplify(source),b=simplify(boundary);
 if(!simple(s)||!simple(b))fail('源图或面板不是单一有效闭环。');
 if(contained(s,b))return[s];if(contained(b,s))return[b];
 const parts=[];
 for(const x of partition(s))for(const y of partition(b)){
  const q=simplify(clipPolygonConvex(x,y));
  if(q.length<3||area(q)<=AREA_EPS)continue;
  if(!simple(q)||!convex(q)||!contained(q,s)||!contained(q,b))fail('交集超出实际图形或刀线。');
  parts.push(q);
 }
 if(!disjoint(parts)||parts.reduce((n,p)=>n+area(p),0)>Math.min(area(s),area(b))+tol(Math.min(area(s),area(b))))fail('交集出现重叠或面积异常。');
 return parts;
}
export function fitNew0427TemplateV113(state,geo){
 if(state.structure.template!=='fefco-0427'||state.structure.topologyRevisionV101!==1)return state;
 const ids=new Set(state.elements.map(e=>e.id)),next=[];
 for(const e of state.elements){
  const p=geo.panelMap[e.panelId];
  if(!p?.points?.length){next.push(e);continue;} // receiver base unchanged
  if(p.kind!=='flap'||e.type!=='production-polygon')fail('尚未验证此面上的非填色图形，不会静默移位。');
  const b=simplify(p.points.map(([x,y])=>[x-p.x,y-p.y]));
  if(!simple(b))fail('面板的原生刀线不支持此图形。');
  if(e.v61PanelFill){next.push({...e,points:b});continue;}
  const parts=clipNew0427AccentV113(e.points,b);
  for(const [i,points] of parts.entries()){
   const id=i?e.id+'-clip0427-'+i:e.id;if(i&&ids.has(id))fail('生成图形编号冲突。');ids.add(id);
   next.push({...e,id,points});
  }
 }
 return {...state,elements:next};
}
