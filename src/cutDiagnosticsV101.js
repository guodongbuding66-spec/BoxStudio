// Geometry witnesses for pairs already rejected by the V38 straight-CUT predicate.
// No new manufacturing tolerance, geometry mutation, persisted state or export layer.
const diff=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const at=(p,d,t)=>({x:p.x+t*d.x,y:p.y+t*d.y});
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function projection(p,a,b){const d=diff(b,a),len=dot(d,d);return at(a,d,len?Math.max(0,Math.min(1,dot(diff(p,a),d)/len)):0);}
export function cutContactV101(a,b,c,d){
 const r=diff(b,a),s=diff(d,c),q=diff(c,a),den=cross(r,s);
 if(den!==0){
  const t=cross(q,s)/den,u=cross(q,r)/den;
  if(t>=0&&t<=1&&u>=0&&u<=1)return{contactKind:t>0&&t<1&&u>0&&u<1?'crossing':'touch',pointMm:at(a,r,t)};
 }else if(cross(q,r)===0&&dot(r,r)>0){
  const l=dot(r,r),u=dot(q,r)/l,v=dot(diff(d,a),r)/l,lo=Math.max(0,Math.min(u,v)),hi=Math.min(1,Math.max(u,v));
  if(hi>=lo){const p=at(a,r,lo),e=at(a,r,hi);return hi===lo?{contactKind:'touch',pointMm:p}:{contactKind:'overlap',pointMm:mid(p,e),spanMm:[p,e]};}
 }
 const pairs=[[a,projection(a,c,d)],[b,projection(b,c,d)],[projection(c,a,b),c],[projection(d,a,b),d]].map(([p,e])=>({p,e,gap:Math.hypot(p.x-e.x,p.y-e.y)})).sort((i,j)=>i.gap-j.gap);
 const {p,e,gap}=pairs[0];return{contactKind:gap===0?'touch':'tolerance',pointMm:mid(p,e),...(gap>0?{gapMm:gap,nearestMm:[{x:p.x,y:p.y},{x:e.x,y:e.y}]}:{})};
}
export function diagnosticViewBoxV101(doc,issue){
 const nodes=new Map(doc.nodes.map(n=>[n.id,n])),edges=doc.edges.filter(e=>issue.edgeIds.includes(e.id));
 const points=edges.flatMap(e=>[nodes.get(e.a),nodes.get(e.b)]).filter(Boolean);
 if(!points.length)return [0,0,doc.width,doc.height];
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys),pad=Math.max(3,Math.max(right-left,bottom-top)*.13);
 return[left-pad,top-pad,right-left+2*pad,bottom-top+2*pad];
}
export const contactLabelsV101={crossing:'刀线相交',touch:'刀线接触',overlap:'刀线重合',tolerance:'容差内邻近'};
export const pointLabelsV101={crossing:'交点',touch:'接触点',overlap:'重合段中点',tolerance:'最近点对中点（非交点）'};
