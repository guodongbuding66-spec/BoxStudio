// Original code. All millimetre paths derive from verified CUT, never from preview geometry.
import {pointInPolygonV85,segmentInsidePolygonV85} from './contourNestingV85.js';
const bad=m=>{throw Error('0427 四插孔实际出血：'+m+' 可减小出血或选择 0 mm 实际裁切。');}, q=x=>Math.round(x*1000)/1000, sub=(p,k)=>({x:p.x-k.x,y:p.y-k.y}),add=(p,k,t)=>({x:p.x+k.x*t,y:p.y+k.y*t}),cross=(a,b)=>a.x*b.y-a.y*b.x,dot=(a,b)=>a.x*b.x+a.y*b.y,len=v=>Math.hypot(v.x,v.y),unit=v=>{const n=len(v);if(!(n>.001))bad('外环包含过短刀边。');return{x:v.x/n,y:v.y/n};},turn=(a,b,c)=>cross(sub(b,a),sub(c,a)),round=p=>({x:q(p.x),y:q(p.y)}),pstr=p=>q(p.x)+' '+q(p.y),path=p=>'M '+p.map(pstr).join(' L ')+' Z';
const rect=r=>[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}];
const area=p=>p.reduce((s,v,i)=>s+cross(v,p[(i+1)%p.length]),0)/2;
const pointSeg=(a,b,p)=>{const u=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),u)/dot(u,u)));return len(sub(p,add(a,u,t)));};
function distSeg(a,b,c,d){const k=turn(a,b,c),l=turn(a,b,d),m=turn(c,d,a),n=turn(c,d,b);if(k*l<0&&m*n<0)return 0;return Math.min(pointSeg(a,b,c),pointSeg(a,b,d),pointSeg(c,d,a),pointSeg(c,d,b));}
export function receiverOuterClearanceV104(bounds,points){
 const ps=rect({x:bounds.minX,y:bounds.minY,w:bounds.maxX-bounds.minX,h:bounds.maxY-bounds.minY});
 if(!ps.every(p=>pointInPolygonV85(p,points)))return 0;
 const e=ps.map((p,i)=>[p,ps[(i+1)%ps.length]]).filter(([a,b])=>len(sub(a,b))>1e-7);
 if(!e.length)return 0;
 let d=Infinity;for(const[a,b]of e)for(let j=0;j<points.length;j++)d=Math.min(d,distSeg(a,b,points[j],points[(j+1)%points.length]));
 return Math.floor(d*1000)/1000;
}
function offset(raw,b){
 // Remove only truly collinear interposed vertices before offsetting. Keep CUT intact.
 let p=raw.slice();for(let changed=true;changed&&p.length>3;){changed=false;for(let i=0;i<p.length;i++){const a=p[(i-1+p.length)%p.length],v=p[i],c=p[(i+1)%p.length];if(Math.abs(turn(a,v,c))<1e-8&&dot(sub(v,a),sub(c,v))>0){p.splice(i,1);changed=true;break;}}}
 const sign=Math.sign(area(p)),N=p.length,dirs=p.map((v,i)=>unit(sub(p[(i+1)%N],v))),norm=dirs.map(d=>({x:sign*d.y,y:-sign*d.x})),joins=[];
 for(let i=0;i<N;i++){const j=(i+N-1)%N,u=dirs[j],v=dirs[i],a=norm[j],c=norm[i],s=cross(u,v),d=dot(u,v),o=p[i];if(Math.abs(s)<1e-9)bad('外环有反向或不确定刀边。');
  if(sign*s<0){const first=add(o,a,b),second=add(o,c,b),t=cross(sub(second,first),v)/s,m=add(first,u,t);
   if(!Number.isFinite(t)||len(sub(m,o))>b*100)bad('凹角偏移过深。');joins.push([m]);
  }else{const ang=Math.atan2(s,d),t0=Math.atan2(a.y,a.x),steps=Math.max(1,Math.ceil(Math.abs(ang)/(2*Math.acos(1-.0008/b))));joins.push(Array.from({length:steps+1},(_,k)=>({x:o.x+b*Math.cos(t0+ang*k/steps),y:o.y+b*Math.sin(t0+ang*k/steps)})));}
 }
 for(let i=0;i<N;i++){const v=sub(joins[(i+1)%N][0],joins[i].at(-1));if(dot(v,dirs[i])<=.004)bad('出血吞并了窄边；请减小出血。');}
 const out=joins.flat().map(round);if(out.length>1800||area(out)*sign<=Math.abs(area(p)))bad('外轮廓偏移拓扑改变。');
 for(let i=0;i<out.length;i++){const a=out[i],d=out[(i+1)%out.length];if(len(sub(d,a))<.001)bad('偏移舍入产生重复边。');for(let j=i+2;j<out.length;j++){if(!i&&j===out.length-1)continue;if(distSeg(a,d,out[j],out[(j+1)%out.length])<.0002)bad('偏移轮廓自交或无法分辨。');}}
 if(!p.every((v,i)=>pointInPolygonV85(v,out)&&segmentInsidePolygonV85(v,p[(i+1)%N],out)))bad('被偏移外环未包含全部实际外框。');
 return out;
}
export function receiverBleedV104(r,b){
 if(!Number.isFinite(b)||q(b)!==b||b<.1||b>3)bad('仅支持 0.1–3 mm（0.001 mm 精度），且孔的无墨核心短边至少 1 mm。');
 const cores=r.slots.map(s=>{const o=s.boundsMm,boundsMm={x:q(o.x+b),y:q(o.y+b),w:q(o.w-2*b),h:q(o.h-2*b)};if(Math.min(boundsMm.w,boundsMm.h)<1)bad('插孔 '+s.id+' 的无墨核心不足 1 mm。');return{id:s.id,boundsMm,pathD:path(rect(boundsMm))};});
 const points=offset(r.outerPointsMm,b),outerBleedPathD=path(points);
 return{schema:'boxstudio.receiver-bleed-v104',actualBleedMm:b,outerBleedPathD,outerRingPathD:outerBleedPathD+' '+r.outerPathD,outerOffsetAlgorithm:'straight-parallel-inward-chord-round-join-v1',outerFormatToleranceMm:.002,minCoreMm:1,cores,authoredInkOnly:true,physicalCutUnchanged:true};
}
