import {markHasPhysicalBoundsV100} from './markOutlineV100.js';
// Alignment geometry is always expressed in document millimetres. Preview marks never enter artwork.
import {markRotatedBoundsV99,markSafeBoundsV99,markBoundsInsideV99,validateMarkRotationV99} from './markTransformV99.js';
const axes=['x','y'], siz={x:'w',y:'h'}, oth={x:'y',y:'x'};
const round=n=>Math.round(n*10000)/10000;
const finiteRect=r=>r&&[r.x,r.y,r.w,r.h].every(Number.isFinite)&&r.w>=0&&r.h>=0;
export function visualRectV82(e){
 if(!finiteRect(e))return null;
 if(e.panelId==='label'&&e.r&&e.w>0&&e.h>0){const {x,y,w,h}=markRotatedBoundsV99(e);return{id:e.id,x,y,w,h,frame:!!e.frame};}
 const a=(Number.isFinite(e.r)?e.r:0)*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),w=c*e.w+s*e.h,h=s*e.w+c*e.h;
 return {id:e.id,x:e.x+(e.w-w)/2,y:e.y+(e.h-h)/2,w,h,frame:!!e.frame};
}
export function unionV82(rects){
 const rs=rects.filter(finiteRect);if(!rs.length)return null;
 const x=Math.min(...rs.map(r=>r.x)),y=Math.min(...rs.map(r=>r.y));
 return{x,y,w:Math.max(...rs.map(r=>r.x+r.w))-x,h:Math.max(...rs.map(r=>r.y+r.h))-y};
}
export function solvePlacementV82(bounds,targets,dx,dy,opts={}){
 if(!finiteRect(bounds)||![dx,dy].every(Number.isFinite))throw new Error('无效的排版坐标');
 const {tolerance=2,enabled=true,grid=0,limits={},lockedAxis=null}=opts;
 if(!Number.isFinite(tolerance)||tolerance<0||!Number.isFinite(grid)||grid<0)throw new Error('无效的吸附设置');
 const ts=targets.filter(finiteRect),off={x:dx,y:dy},raw={x:dx,y:dy},guides=[];
 for(const axis of axes){
  if(axis===lockedAxis){off[axis]=0;continue;}
  const z=siz[axis],v=oth[axis],q=siz[v],start=bounds[axis]+raw[axis],end=start+bounds[z],mid=(start+end)/2;
  const across=bounds[v]+raw[v],crossEnd=across+bounds[q],level=(crossEnd+across)/2;
  let winner=null;
  const consider=(delta,guide,rank)=>{
   if(Math.abs(delta)>tolerance+1e-8)return;
   if(!winner||Math.abs(delta)<Math.abs(winner.delta)-1e-8||(Math.abs(Math.abs(delta)-Math.abs(winner.delta))<1e-8&&rank<winner.rank))winner={delta,guide,rank};
  };
  if(enabled){
   for(const t of ts.filter(t=>!t.axisOnly||t.axisOnly===axis))for(const target of [t[axis],t[axis]+t[z]/2,t[axis]+t[z]])for(const anchor of [start,mid,end])consider(target-anchor,{axis,kind:'align',value:target},0);
   // Compare only the nearest nonoverlapping neighbours in the same row/column.
   const near=ts.filter(t=>!t.frame&&Math.min(crossEnd,t[v]+t[q])-Math.max(across,t[v])>0);
   const left=near.filter(t=>t[axis]+t[z]<=start+tolerance).sort((a,b)=>(b[axis]+b[z])-(a[axis]+a[z]));
   const right=near.filter(t=>t[axis]>=end-tolerance).sort((a,b)=>a[axis]-b[axis]);
   const a=left[0],b=right[0],aEnd=a&&a[axis]+a[z],bStart=b&&b[axis];
   const gapGuide=(delta,gap,ranges)=>{if(gap>=0)consider(delta,{axis,kind:'spacing',gap,level,ranges},1);};
   if(a&&b){const gap=(bStart-aEnd-bounds[z])/2;gapGuide(aEnd+gap-start,gap,[[aEnd,aEnd+gap],[bStart-gap,bStart]]);}
   const l2=a&&left.find(t=>t!==a&&t[axis]+t[z]<=a[axis]),r2=b&&right.find(t=>t!==b&&t[axis]>=bStart+b[z]);
   if(l2){const far=l2[axis]+l2[z],gap=a[axis]-far;gapGuide(aEnd+gap-start,gap,[[far,a[axis]],[aEnd,aEnd+gap]]);}
   if(r2){const far=bStart+b[z],gap=r2[axis]-far;gapGuide(bStart-gap-end,gap,[[bStart-gap,bStart],[far,r2[axis]]]);}
  }
  if(winner)off[axis]+=winner.delta;
  else if(grid)off[axis]=Math.round(start/grid)*grid-bounds[axis];
  const [lo,hi]=limits[axis]||[-Infinity,Infinity],clamped=round(Math.max(lo,Math.min(hi,off[axis])));
  if(winner&&Math.abs(clamped-off[axis])<=.001)guides.push(winner.guide);
  off[axis]=clamped;
 }
 return {dx:off.x,dy:off.y,guides};
}
export function placementGuidesV82(guides,width,height){
 const n=v=>Number.isFinite(v)?round(v):0;
 return '<g class="ui-only v77-smart-guides" aria-hidden="true" pointer-events="none" fill="none" stroke="#b52b92" stroke-width=".55">'+guides.map(g=>{
  if(g.kind==='align')return g.axis==='x'?'<line data-align-guide="x" x1="'+n(g.value)+'" x2="'+n(g.value)+'" y1="0" y2="'+n(height)+'" stroke-dasharray="3 2"/>':'<line data-align-guide="y" y1="'+n(g.value)+'" y2="'+n(g.value)+'" x1="0" x2="'+n(width)+'" stroke-dasharray="3 2"/>';
  const v=n(g.level);return g.ranges.map(([from,to])=>{const a=n(from),b=n(to),m=n((a+b)/2);
   const d=g.axis==='x'?'M'+a+' '+v+'H'+b+'M'+a+' '+(v-1.5)+'v3M'+b+' '+(v-1.5)+'v3':'M'+v+' '+a+'V'+b+'M'+(v-1.5)+' '+a+'h3M'+(v-1.5)+' '+b+'h3';
   const x=g.axis==='x'?m:v+2,y=g.axis==='x'?v-1.8:m;
   return '<g data-spacing-guide="'+g.axis+'"><path d="'+d+'"/><text x="'+x+'" y="'+y+'" fill="#902073" stroke="white" stroke-width=".8" paint-order="stroke" font-size="3.4" text-anchor="middle">'+n(g.gap)+' mm</text></g>';
  }).join('');
 }).join('')+'</g>';
}

export function alignToKeyV82(state,ids,direction,keyId){
 const rows=state.elements.filter(e=>ids.includes(e.id)&&!e.hidden),k=rows.find(e=>e.id===keyId);
 if(!k||rows.length<2||rows.some(e=>e.locked))throw new Error('关键对象对齐至少需要两个未锁定对象。');
 const axis=['left','center','right'].includes(direction)?'x':'y',z=siz[axis],factor={left:0,center:.5,right:1,top:0,middle:.5,bottom:1}[direction];
 if(factor===undefined)throw new Error('对齐方向无效。');
 const next=structuredClone(state),wanted=new Set(rows.map(e=>e.id)),max=axis==='x'?state.artboard.width:state.artboard.height;
 if(rows.every(e=>e.panelId==='label')&&rows.some(markHasPhysicalBoundsV100)){
  rows.forEach(validateMarkRotationV99);const b=markRotatedBoundsV99(k);
  for(const e of next.elements)if(e.id!==k.id&&wanted.has(e.id)){
   const a=markRotatedBoundsV99(e);e[axis]+=b[axis]+b[z]*factor-a[axis]-a[z]*factor;
   if(!markBoundsInsideV99(markSafeBoundsV99(e),state.artboard))throw new Error('与关键对象对齐后旋转对象将超出画布。');
  }
  return next;
 }
 for(const e of next.elements)if(e.id!==k.id&&wanted.has(e.id)){
  const value=round(k[axis]+(k[z]-e[z])*factor);
  if(value<0||value+e[z]>max+.001)throw new Error('与关键对象对齐后将超出画布。');
  e[axis]=value;
 }
 return next;
}

// Snap the moving corner without drifting its anchored opposite corner.
// The final candidate is still produced by the editor's existing minimum-size,
// artboard bounds and barcode-specific rules. Only keep guides it really reached.
export function snapResizeV83(source,candidate,targets,corner,{tolerance=2,enabled=true,grid=0,proportional=false}={}){
 if(!finiteRect(source)||!finiteRect(candidate)||!['nw','ne','sw','se'].includes(corner))throw new Error('无效缩放位置');
 const west=corner.includes('w'),north=corner.includes('n'),before={x:source.x+(west?0:source.w),y:source.y+(north?0:source.h)},after={x:candidate.x+(west?0:candidate.w),y:candidate.y+(north?0:candidate.h)},sign={x:west?-1:1,y:north?-1:1};
 const off=solvePlacementV82({...after,w:0,h:0},targets.map(t=>({...t,frame:true})),0,0,{tolerance,enabled,grid}),raw={x:off.dx,y:off.dy};
 let x=after.x+raw.x,y=after.y+raw.y;
 if(proportional){
  const anchor={x:source.x+(west?source.w:0),y:source.y+(north?source.h:0)};
  const sizes={x:source.w,y:source.h},current=candidate.w/source.w;
  const choices=axes.filter(a=>Math.abs(raw[a])>1e-8||off.guides.some(g=>g.axis===a)).map(a=>({axis:a,scale:current+raw[a]*sign[a]/sizes[a]})).filter(c=>c.scale>0&&Math.abs(c.scale-current)*Math.hypot(source.w,source.h)<=tolerance*Math.SQRT2+.001);
  choices.sort((a,b)=>Math.abs(a.scale-current)-Math.abs(b.scale-current));
  const scale=choices[0]?.scale??current;x=anchor.x+sign.x*source.w*scale;y=anchor.y+sign.y*source.h*scale;
 }
 return{dx:x-before.x,dy:y-before.y,guides:off.guides};
}
export function reachedResizeGuidesV83(rect,corner,guides){
 const pos={x:rect.x+(corner.includes('w')?0:rect.w),y:rect.y+(corner.includes('n')?0:rect.h)};
 return guides.filter(g=>g.kind==='align'&&Math.abs(pos[g.axis]-g.value)<.002);
}
