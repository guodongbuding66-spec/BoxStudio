// Standalone shipping mark geometry: millimetres, SVG y-down clockwise
// angles, fixed local object centre. No state, renderer or DOM mutations.
// A visual frame AABB is not the tight ink silhouette. A separate conservative
// paint envelope is used for board safety, collision and preflight.
import {handlingPrimitivesV73,handlingParamsV72} from './handlingSymbolsV72.js';
import {markOutlineStrokeV100} from './markOutlineV100.js';
import {pathBoundsV87} from './artworkPdfGeometryV87.js';
const finite=n=>typeof n==='number'&&Number.isFinite(n),fail=message=>{throw Object.assign(new Error(message),{code:'MARK_TRANSFORM_BLOCKED_V99'});};
const MAX=1e7,MAX_ANGLE=1e6,ANGLE_FACTOR=1e6,EPS=1e-7;
const p=(x,y)=>({x,y}),numericPoint=q=>{if(!q||!finite(q.x)||!finite(q.y)||Math.abs(q.x)>MAX||Math.abs(q.y)>MAX)fail('唛头毫米坐标无效。');return q;};
const plainOutline=e=>e?.type==='shape'&&!e.assetIdV74&&!e.patternIdV76&&(e.fill===undefined||e.fill===null||e.fill===false||e.fill===''||e.fill==='none');
const styledText=e=>['text','notice'].includes(e?.type)&&typeof e.fontIdV74==='string'&&!!e.fontIdV74&&!!e.textStyleV76&&typeof e.textStyleV76==='object'&&!Array.isArray(e.textStyleV76);
// The model checks actual font readiness/ink containment and validates icon
// data separately. Codes, images, assets/patterns, filled legacy shapes
// and non-none local print finish cannot be silently promoted to rotation.
export function markRotationEligibleV99(e){
 if(!e||e.assetIdV74||e.patternIdV76||e.printFinishV79&&e.printFinishV79.type!=='none')return false;
 return e.type==='icon'||plainOutline(e)||styledText(e);
}
function normalizedRaw(a){let r=a%360;if(r<-180)r+=360;if(r>=180)r-=360;return r===0?0:r;}
export function normalizeMarkAngleV99(value,{snap=0}={}){
 if(!finite(value)||Math.abs(value)>MAX_ANGLE||!finite(snap)||snap<0||snap>360)fail('唛头旋转角度或吸附步长无效。');
 let r=normalizedRaw(value);if(snap)r=Math.round(r/snap)*snap;r=normalizedRaw(Math.round(r*ANGLE_FACTOR)/ANGLE_FACTOR);return r;
}
export function validateMarkRotationV99(e){
 const r=e?.r;if(r===undefined||r===null||r===0)return 0;
 if(!finite(r)||r<-180||r>=180||normalizeMarkAngleV99(r)!==r)fail('唛头旋转角度须为 -180°（含）至 180°（不含）的有效六位小数。');
 if(!markRotationEligibleV99(e))fail('此对象没有经过原生旋转输出验证；保留 0° 原方向。');
 return r;
}
function frame(e){if(!e||![e.x,e.y,e.w,e.h].every(finite)||e.w<=0||e.h<=0||Math.max(Math.abs(e.x),Math.abs(e.y),e.w,e.h)>MAX)fail('唛头对象毫米位置或尺寸无效。');return e;}
const rOf=e=>e.r===undefined||e.r===null?0:normalizeMarkAngleV99(e.r);
function cs(angle){const r=normalizeMarkAngleV99(angle);if(r===0)return[1,0];if(r===90)return[0,1];if(r===-90)return[0,-1];if(r===-180)return[-1,0];const a=r*Math.PI/180;return[Math.cos(a),Math.sin(a)];}
const rot=(x,y,c,s)=>p(c*x-s*y,s*x+c*y);
export function markCenterV99(e){frame(e);return p(e.x+e.w/2,e.y+e.h/2);}
export function markLocalToBoardV99(e,q){frame(e);numericPoint(q);const center=markCenterV99(e),[c,s]=cs(rOf(e)),d=rot(q.x-e.w/2,q.y-e.h/2,c,s);return p(center.x+d.x,center.y+d.y);}
export function markBoardToLocalV99(e,q){frame(e);numericPoint(q);const center=markCenterV99(e),[c,s]=cs(rOf(e)),d=rot(q.x-center.x,q.y-center.y,c,-s);return p(e.w/2+d.x,e.h/2+d.y);}
function cornerRect(e,x0,y0,x1,y1){return {nw:markLocalToBoardV99(e,p(x0,y0)),ne:markLocalToBoardV99(e,p(x1,y0)),se:markLocalToBoardV99(e,p(x1,y1)),sw:markLocalToBoardV99(e,p(x0,y1))};}
export function markRotatedCornersV99(e,{padding=0}={}){frame(e);if(!finite(padding)||padding<0||padding>MAX)fail('唛头边界裕量无效。');return cornerRect(e,-padding,-padding,e.w+padding,e.h+padding);}
function bbox(corners){const v=Object.values(corners),x=Math.min(...v.map(q=>q.x)),y=Math.min(...v.map(q=>q.y)),right=Math.max(...v.map(q=>q.x)),bottom=Math.max(...v.map(q=>q.y));return{x,y,w:right-x,h:bottom-y,right,bottom};}
export function markRotatedBoundsV99(e,{padding=0}={}){
 frame(e);if(!finite(padding)||padding<0||padding>MAX)fail('唛头边界裕量无效。');
 // Exact legacy frame, including decimal arithmetic, never rotating an
 // unrotated object or rounding its edge as an incidental change.
 if(rOf(e)===0&&padding===0)return{x:e.x,y:e.y,w:e.w,h:e.h,right:e.x+e.w,bottom:e.y+e.h};
 return bbox(markRotatedCornersV99(e,{padding}));
}
// Cache only immutable built-in source artwork, keyed by the validated
// parameter tuple. Do not cache mutable user artwork by object identity.
const builtinEnvelopes=new Map();
function iconNormalizedEnvelope(e){
 const key=e.personalHandlingV96===undefined?JSON.stringify([e.icon,handlingParamsV72(e)]):null;
 if(key!==null&&builtinEnvelopes.has(key))return builtinEnvelopes.get(key);
 let minX=0,minY=0,maxX=1,maxY=1;
 for(const part of handlingPrimitivesV73(e)){
  const b=pathBoundsV87(part.ops);if(!b||!Object.values(b).every(finite)||!finite(part.stroke)||part.stroke<0)fail('唛头图标原生路径边界无效。');
  // Round joins/caps fit the radius, square caps need sqrt(2). Use the
  // conservative default PDF miter 10 where no explicit limit exists.
  const miter=part.join==='miter'||!part.join?Math.max(1,finite(part.miter)?part.miter:10):1,
    margin=part.stroke/2*Math.max(part.cap==='square'?Math.SQRT2:1,miter);
  minX=Math.min(minX,b.minX-margin);minY=Math.min(minY,b.minY-margin);maxX=Math.max(maxX,b.maxX+margin);maxY=Math.max(maxY,b.maxY+margin);
 }
 const out={minX,minY,maxX,maxY};
 if(key!==null){if(builtinEnvelopes.size>=256)builtinEnvelopes.delete(builtinEnvelopes.keys().next().value);builtinEnvelopes.set(key,out);}
 return out;
}
function iconInkEnvelope(e,normalized=iconNormalizedEnvelope(e)){
 const size=Math.min(e.w,e.h),ox=(e.w-size)/2,oy=(e.h-size)/2;
 // Native SVG rounds local geometry to five decimal mm. A tiny conservative
 // allowance independent of the icon size covers serialization rounding.
 const pad=.00002;
 return{x0:Math.min(0,ox+normalized.minX*size-pad),y0:Math.min(0,oy+normalized.minY*size-pad),
  x1:Math.max(e.w,ox+normalized.maxX*size+pad),y1:Math.max(e.h,oy+normalized.maxY*size+pad)};
}
function safeBounds(e,normalized){
 frame(e);const outline=markOutlineStrokeV100(e),r=validateMarkRotationV99(e);
 if(outline)return markRotatedBoundsV99(e,{padding:outline.widthMm/2}); // fixed physical width at ALL angles
 if(!r)return markRotatedBoundsV99(e); // unmarked r=0 legacy compatibility only
 if(plainOutline(e))return markRotatedBoundsV99(e,{padding:.3}); // legacy R18 rotated local SVG .6mm stroke
 if(e.type==='icon'){const {x0,y0,x1,y1}=iconInkEnvelope(e,normalized);return bbox(cornerRect(e,x0,y0,x1,y1));}
 // Native styled text has an additional model-level actual glyph/ink frame gate.
 return markRotatedBoundsV99(e);
}
export function markSafeBoundsV99(e){return safeBounds(e);}
export function markBoundsInsideV99(b,artboard,{margin=0,tolerance=EPS}={}){
 if(!b||![b.x,b.y,b.w,b.h].every(finite)||b.w<0||b.h<0||!artboard||![artboard.width,artboard.height,margin,tolerance].every(finite)||artboard.width<=0||artboard.height<=0||margin<0||tolerance<0||margin*2>Math.min(artboard.width,artboard.height))return false;
 return b.x>=margin-tolerance&&b.y>=margin-tolerance&&b.x+b.w<=artboard.width-margin+tolerance&&b.y+b.h<=artboard.height-margin+tolerance;
}
export function markUnionBoundsV99(elements,{safe=false}={}){
 if(!Array.isArray(elements)||!elements.length)return null;const rs=elements.map(e=>safe?markSafeBoundsV99(e):markRotatedBoundsV99(e)),x=Math.min(...rs.map(b=>b.x)),y=Math.min(...rs.map(b=>b.y)),right=Math.max(...rs.map(b=>b.right)),bottom=Math.max(...rs.map(b=>b.bottom));return{x,y,w:right-x,h:bottom-y,right,bottom};
}
export function markAngleFromPointerV99(el,start,current,{snap=0}={}){
 const center=markCenterV99(el);numericPoint(start);numericPoint(current);const a=p(start.x-center.x,start.y-center.y),b=p(current.x-center.x,current.y-center.y);if(Math.hypot(a.x,a.y)<1e-6||Math.hypot(b.x,b.y)<1e-6)fail('旋转手柄距离中心过近。');
 return normalizeMarkAngleV99(rOf(el)+(Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x))*180/Math.PI,{snap});
}
export function rotateMarkElementV99(el,angle,artboard,{snap=0}={}){
 frame(el);if(el.locked||el.hidden)fail('请先解锁并显示对象。');if(!markRotationEligibleV99(el))fail('此对象尚无同源原生旋转输出；保留 0°。');
 const r=normalizeMarkAngleV99(angle,{snap}),next={...structuredClone(el),r};validateMarkRotationV99(next);
 if(!markBoundsInsideV99(markSafeBoundsV99(next),artboard))fail('旋转后对象将超出画板；请先移动到合适位置或缩小。');
 return next; // same physical centre; never auto-relocate or change size
}

// Resizing a rotated frame is performed in its local axes, then recomputed
// around the true opposite corner in board space. Convex clipping of the
// width/height change along the requested ray preserves that fixed corner.
export function resizeRotatedMarkV99(el,corner,dx,dy,artboard,{preserveAspect=false}={}){
 frame(el);const outline=markOutlineStrokeV100(el),r=validateMarkRotationV99(el);if(!r&&!outline)fail('未旋转旧对象使用原有缩放。');
 if(el.locked||el.hidden||!['nw','ne','se','sw'].includes(corner)||![dx,dy].every(finite)||Math.max(Math.abs(dx),Math.abs(dy))>MAX)fail('旋转缩放对象、方向或距离无效。');
 if(!markBoundsInsideV99(markSafeBoundsV99(el),artboard))fail('请先把对象移动回画布，再缩放。');
 const west=corner.includes('w'),north=corner.includes('n'),opposite=markLocalToBoardV99(el,p(west?el.w:0,north?el.h:0)),[c,s]=cs(r),local=rot(dx,dy,c,-s);
 const wantW=el.w+(west?-local.x:local.x),wantH=el.h+(north?-local.y:local.y),ratio=preserveAspect||el.type==='icon',minW=4,minH=4;
 let w,h;if(ratio){const scale=Math.max(Math.max(minW/el.w,minH/el.h),(wantW*el.w+wantH*el.h)/(el.w*el.w+el.h*el.h));w=el.w*scale;h=el.h*scale;}else{w=Math.max(minW,wantW);h=Math.max(minH,wantH);}
 if(!finite(w)||!finite(h)||Math.max(w,h)>MAX)fail('旋转缩放尺寸超出范围。');
 const candidate=t=>{const a=el.w+(w-el.w)*t,b=el.h+(h-el.h)*t,d=rot(west?a/2:-a/2,north?b/2:-b/2,c,s),center=p(opposite.x-d.x,opposite.y-d.y);return {...el,x:center.x-a/2,y:center.y-b/2,w:a,h:b};};
 // If clipping is needed, the feasible widths/heights on this ray form an
 // interval: each rotated frame corner (and proportional icon envelope)
 // has affine coordinates in t. Binary search retains the last safe point.
 // Use the exact same immutable source envelope for all candidate sizes in
 // this one resize transaction. The underlying artwork never changes here.
 const normalized=el.type==='icon'?iconNormalizedEnvelope(el):undefined;
 const valid=q=>markBoundsInsideV99(safeBounds(q,normalized),artboard);
 let next=candidate(1);if(!valid(next)){
  let lo=0,hi=1;if(!valid(candidate(0)))fail('现有边界处的对象无法安全缩放；请先略微移入画板。');
  for(let i=0;i<56;i++){const mid=(lo+hi)/2;if(valid(candidate(mid)))lo=mid;else hi=mid;}next=candidate(lo);
 }
 if(next.w<Math.min(el.w,minW)-EPS||next.h<Math.min(el.h,minH)-EPS)fail('旋转缩放无法保持可用对象尺寸。');
 return structuredClone(next);
}
