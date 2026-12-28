import {pointInPolygon} from './geometry.js';
// The recommendation is a conservative editor placement frame, not a cutting or
// print certification. Polygon edges are sampled and the import preflight still applies.
export function innerFrameV83(p,geo,{minMargin=4}={}){
 const margin=Math.max(minMargin,Number(geo?.structure?.safe||0));
 if(!p.points)return{x:margin,y:margin,w:p.w-2*margin,h:p.h-2*margin};
 const poly=geo?.safePolygons?.find(n=>n.panelId===p.id)?.points||p.points;let best=null,ratio=p.w/p.h;
 for(let iy=1;iy<=9;iy++)for(let ix=1;ix<=9;ix++){
   const x=p.x+p.w*ix/10,y=p.y+p.h*iy/10;let lo=0,hi=p.h;
   for(let i=0;i<17;i++){
    const h=(lo+hi)/2,w=h*ratio,inside=Array.from({length:9},(_,a)=>a).every(a=>Array.from({length:9},(_,b)=>b).every(b=>pointInPolygon(x-w/2+w*a/8,y-h/2+h*b/8,poly)));
    if(inside)lo=h;else hi=h;
   }
   if(!best||lo>best.h)best={x:x-lo*ratio/2-p.x,y:y-lo/2-p.y,w:lo*ratio,h:lo};
 }
 return best||{x:0,y:0,w:0,h:0};
}
