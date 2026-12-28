// True authored print bleed for the R89 closed rectangular/round-rect window.
// The cut line never changes. Outer bleed is outward, inner bleed extends only
// into the window's die-cut waste; the smaller surviving waste core is unpainted.
// No raster masks, color extension, or inferred outlines.
import {curveRecordToCubicsV43} from './curvedGeometryV43.js';
export const WINDOW_BLEED_SCHEMA_V91='boxstudio.physical-window-bleed-v91';
export const WINDOW_BLEED_MIN_V91=.1;
export const WINDOW_BLEED_MAX_V91=10;
const EPS=1e-7,round=n=>Math.round(n*1000)/1000;
const mm=n=>String(round(n));
const pt=(x,y)=>({x,y});
const pstr=p=>mm(p.x)+' '+mm(p.y);
const fail=text=>{throw Error('真实结构开窗出血：'+text);};
const boundsKeys=['x','y','w','h'];
function validBounds(raw){
 if(!raw||boundsKeys.some(k=>typeof raw[k]!=='number'||!Number.isFinite(raw[k])||Math.abs(raw[k])>1e6)||raw.w<=0||raw.h<=0)fail('内外轮廓毫米坐标无效。');
 return Object.fromEntries(boundsKeys.map(k=>[k,round(raw[k])]));
}
function offsetBounds(raw,offset){return validBounds({x:raw.x-offset,y:raw.y-offset,w:raw.w+2*offset,h:raw.h+2*offset});}
const sameBounds=(a,b)=>!!a&&!!b&&boundsKeys.every(k=>typeof a[k]==='number'&&Number.isFinite(a[k])&&Math.abs(a[k]-b[k])<EPS);
export function roundedRectanglePathV91(bounds,radius=0){
 const b=validBounds(bounds),{x,y,w,h}=b,r=round(radius);
 if(!Number.isFinite(radius)||r<0||r>Math.min(w,h)/2-.0005)fail('圆角偏移产生无效几何。');
 if(!r)return 'M '+[pt(x,y),pt(x+w,y),pt(x+w,y+h),pt(x,y+h)].map(pstr).join(' L ')+' Z';
 const points=[pt(x+r,y),pt(x+w-r,y),pt(x+w,y+r),pt(x+w,y+h-r),pt(x+w-r,y+h),pt(x+r,y+h),pt(x,y+h-r),pt(x,y+r)];
 const list=['M '+pstr(points[0])];
 for(let i=0;i<8;i++){
  const a=points[i],z=points[(i+1)%8];if(i%2===0){list.push('L '+pstr(z));continue;}
  const cs=curveRecordToCubicsV43({type:'A',x1:a.x,y1:a.y,x2:z.x,y2:z.y,rx:r,ry:r,rotation:0,largeArc:0,sweep:1});
  if(!cs.length)fail('偏移圆角无法转换为原生曲线。');
  for(const c of cs)list.push('C '+[pt(c.c1x,c.c1y),pt(c.c2x,c.c2y),pt(c.x2,c.y2)].map(pstr).join(' '));
 }
 return list.join(' ')+' Z';
}
// A rectangular convex outer CUT is already validated in V85. This pure record
// is reconstructed from its actual bounds; the inner offset is a morphological
// erosion of the original round rectangle. For b>=R this yields a sharp box.
export function buildWindowBleedRecordV91(physical,outerBoundsMm,actualBleedMm){
 const b=actualBleedMm;
 if(typeof b!=='number'||!Number.isFinite(b)||b<WINDOW_BLEED_MIN_V91-EPS||b>WINDOW_BLEED_MAX_V91+EPS||Math.abs(b-round(b))>EPS)fail('正出血只接受 0.1–10 mm（最多三位小数）。');
 if(physical?.status!=='valid'||!Number.isFinite(physical.radius)||physical.radius<0)fail('当前物理开窗尚未验证。');
 const hole=validBounds(physical.bounds),outer=validBounds(outerBoundsMm);
 if(physical.radius>Math.min(hole.w,hole.h)/2-.0005)fail('原始孔圆角无效。');
 if(hole.x<=outer.x||hole.y<=outer.y||hole.x+hole.w>=outer.x+outer.w||hole.y+hole.h>=outer.y+outer.h)fail('真实窗口不在已验证外轮廓矩形内部。');
 if(hole.w-2*b<1-EPS||hole.h-2*b<1-EPS)fail('内窗出血将使无墨废料核心塌陷或不足 1 mm；降低出血值。');
 const core=offsetBounds(hole,-b),expanded=offsetBounds(outer,b),innerR=round(Math.max(0,physical.radius-b));
 if(innerR>0&&innerR<.1-EPS)fail('偏移内圆角小于 0.1 mm 的可靠曲线下限；调整出血值或窗口 R。');
 const outerTrimPathD=roundedRectanglePathV91(outer),innerCorePathD=roundedRectanglePathV91(core,innerR),
   outerBleedPathD=roundedRectanglePathV91(expanded,b),outerRingPathD=outerBleedPathD+' '+outerTrimPathD;
 return{schema:WINDOW_BLEED_SCHEMA_V91,status:'verified',actualBleedMm:round(b),outerShape:'axis-aligned-rectangle',outerBoundsMm:outer,outerBleedBoundsMm:expanded,outerBleedRadiusMm:round(b),
  innerCoreBoundsMm:core,innerCoreRadiusMm:innerR,outerTrimPathD,innerCorePathD,outerBleedPathD,outerRingPathD,outerClipId:'v86-bleed',outerRingClipId:'v86-outside-trim',clipRule:'evenodd',
  authoredInkOnly:true,trimGeometryUnchanged:true,coreExcluded:true};
}
// Independent deterministic metadata/clip check suitable for renderer and
// handoff. When the structural document is available, callers must also bind
// outerBoundsMm to its verified CUT rectangle and holePathD to the real CUT ring.
export function validateWindowBleedV91(physical,ink,requestedBleed,{outerBoundsMm=null}={}){
 if(requestedBleed===0){if(ink?.actualBleedMm!==0||ink.bleedV91!=null)fail('0 mm 裁切不应包含正出血配置。');return true;}
 if(!ink||ink.schema!=='boxstudio.physical-window-ink-v90'||ink.status!=='verified'||ink.strictClip!==true||ink.clipRule!=='evenodd'||ink.clipPathId!=='v86-trim'||ink.outerBoundary!=='verified-linear-cut'||ink.panelId!==physical?.panelId||ink.radiusMm!==physical?.radius||ink.actualBleedMm!==requestedBleed||!sameBounds(ink.boundsMm,physical?.bounds)||typeof ink.holePathD!=='string'||!ink.holePathD.endsWith(' Z'))fail('来源开窗报告与请求出血不一致。');
 const actual=ink.bleedV91;if(!actual)fail('缺少已验证内窗/外轮廓偏移记录。');
 const expected=buildWindowBleedRecordV91(physical,outerBoundsMm||actual.outerBoundsMm,requestedBleed);
 for(const [k,v]of Object.entries(expected)){
  if(v&&typeof v==='object'){if(!sameBounds(actual[k],v))fail('偏移坐标复核失败：'+k);}
  else if(actual[k]!==v)fail('偏移路径或参数复核失败：'+k);
 }
 if(ink.clipPathD!==expected.outerTrimPathD+' '+expected.innerCorePathD)fail('实际剪裁没有扣除正确的无墨废料核心。');
 return true;
}
