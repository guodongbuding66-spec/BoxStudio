import {buildWindowBleedRecordV91,validateWindowBleedV91} from './windowBleedV91.js';
export {validateWindowBleedV91} from './windowBleedV91.js';
// V90 physical window ink support. The removed region is a verified structural
// CUT loop, never a painted white patch, artwork compound path, or inferred raster.
import {curveRecordToCubicsV43,svgArcCenterV43} from './curvedGeometryV43.js';
import {dielineDocumentFromGeometryV38} from './dielineCadV38.js';
import {analyzeContourV85,pointInPolygonV85,segmentInsidePolygonV85} from './contourNestingV85.js';
export const WINDOW_INK_SCHEMA_V90='boxstudio.physical-window-ink-v90';
export const WINDOW_CLIP_ID_V90='v86-trim';
const TOL=.0015;
const mm=n=>{if(!Number.isFinite(n))throw Error('开窗裁切坐标无效。');return String(Math.round(n*1000)/1000);};
const point=(x,y)=>({x,y});
const close=(a,b)=>Math.abs(a.x-b.x)<=TOL&&Math.abs(a.y-b.y)<=TOL;
const pp=(p,dx=0,dy=0)=>mm(p.x+dx)+' '+mm(p.y+dy);
const ringPath=(p,dx=0,dy=0)=>'M '+p.map(q=>pp(q,dx,dy)).join(' L ')+' Z';
const box=(x,y,w,h)=>[point(x,y),point(x+w,y),point(x+w,y+h),point(x,y+h)];
const rectBound=b=>box(b.x,b.y,b.w,b.h);
const cutBound=b=>box(b.minX,b.minY,b.maxX-b.minX,b.maxY-b.minY);
function schemaMatch(a,b){return a&&b&&a.status==='valid'&&a.template===b.template&&a.panelId===b.panelId&&a.radius===b.radius&&a.width===b.width&&a.height===b.height&&a.bounds&&Object.keys(b.bounds).every(k=>Math.abs(a.bounds[k]-b.bounds[k])<=TOL);}
function expectedSegments(b,r){
 const{x,y,w,h}=b;if(!r){const p=rectBound(b);return p.map((a,i)=>({a,b:p[(i+1)%p.length],curve:'line'}));}
 const p=[point(x+r,y),point(x+w-r,y),point(x+w,y+r),point(x+w,y+h-r),point(x+w-r,y+h),point(x+r,y+h),point(x,y+h-r),point(x,y+r)];
 return p.map((a,i)=>({a,b:p[(i+1)%p.length],curve:i%2?'arc':'line'}));
}
const fail=message=>{throw Error('真实结构开窗：'+message);};
// The source V38 graph is cross-checked by artworkRegistrationV86. This second
// narrow gate identifies the full independent window ring, verifies exact type,
// tangent endpoints, circular radius, clockwise sweep, and node connectivity.
// We do not infer or repair missing CAD cuts.
export function verifiedWindowKnifeV90(geo,doc=dielineDocumentFromGeometryV38(geo)){
 const w=geo?.physicalWindowV89;if(!w){if(doc?.metadata?.physicalWindowV89)fail('源文件声明开窗但当前参数化结构没有开窗。');return null;}
 if(w.status!=='valid')fail(w.reason||'开窗尺寸无效，请先修正。');
 if(!schemaMatch(doc.metadata?.physicalWindowV89,w))fail('刀版开窗记录与当前实际结构不一致。');
 const b=w.bounds,r=w.radius,p=geo.panelMap?.[w.panelId];
 if(!p||![b.x,b.y,b.w,b.h,r,p.x,p.y,p.w,p.h].every(Number.isFinite)||b.w<=0||b.h<=0||r<0)fail('面板或开窗几何无效。');
 const nodes=new Map((doc.nodes||[]).map(n=>[n.id,n])),inside=q=>q&&q.x>=b.x-TOL&&q.x<=b.x+b.w+TOL&&q.y>=b.y-TOL&&q.y<=b.y+b.h+TOL;
 const cuts=(doc.edges||[]).filter(e=>e.lineType==='CUT'&&inside(nodes.get(e.a))&&inside(nodes.get(e.b)));
 const expected=expectedSegments(b,r);
 if(cuts.length!==expected.length)fail('实际孔刀线不是完整的独立闭合环。');
 const unused=new Set(cuts.map(e=>e.id)),ordered=[];
 for(const segment of expected){
  const candidates=cuts.filter(e=>unused.has(e.id)&&(e.curve||'line')===segment.curve&&((close(nodes.get(e.a),segment.a)&&close(nodes.get(e.b),segment.b))||(close(nodes.get(e.b),segment.a)&&close(nodes.get(e.a),segment.b))));
  if(candidates.length!==1)fail('开窗角点或刀线类型无法与同源结构核对。');
  const e=candidates[0],reverse=!close(nodes.get(e.a),segment.a),aId=reverse?e.b:e.a,bId=reverse?e.a:e.b,a=nodes.get(aId),z=nodes.get(bId);
  if(![a.x,a.y,z.x,z.y].every(Number.isFinite))fail('开窗节点无效。');unused.delete(e.id);
  if(ordered.length&&ordered.at(-1).bId!==aId)fail('开窗刀线存在断点。');
  let native=null;if(segment.curve==='arc'){
   const ar=e.arc||{},sweep=reverse?!ar.sweep:!!ar.sweep;
   if(!Number.isFinite(ar.rx)||!Number.isFinite(ar.ry)||Math.abs(ar.rx-r)>TOL||Math.abs(ar.ry-r)>TOL||ar.largeArc||!sweep||!Number.isFinite(ar.rotation)||Math.abs(((ar.rotation%360)+360)%360)>TOL)fail('开窗实际圆弧半径或方向异常。');
   native={type:'A',x1:a.x,y1:a.y,x2:z.x,y2:z.y,rx:ar.rx,ry:ar.ry,rotation:ar.rotation,largeArc:0,sweep:1};
   const center=svgArcCenterV43(native);if(!center||Math.abs(center.delta-Math.PI/2)>.01)fail('开窗圆弧不是可验证的四分之一圆。');
  }
  ordered.push({id:e.id,aId,bId,a,z,native});
 }
 if(unused.size||ordered.at(-1).bId!==ordered[0].aId||new Set(ordered.map(e=>e.aId)).size!==ordered.length)fail('开窗刀线不闭合或重复。');
 // No non-window line can share the hole's nodes. The engine separately verifies
 // positive frame clearance to all other cut/crease/perf/glue process lines.
 const holeIds=new Set(ordered.map(e=>e.aId)),edgeIds=new Set(ordered.map(e=>e.id));
 if(doc.edges.some(e=>!edgeIds.has(e.id)&&(holeIds.has(e.a)||holeIds.has(e.b))))fail('开窗刀线与其他加工线连通。');
 const holePath=(dx=0,dy=0)=>{
  const parts=['M '+pp(ordered[0].a,dx,dy)];
  for(const e of ordered){
   if(!e.native){parts.push('L '+pp(e.z,dx,dy));continue;}
   const cubics=curveRecordToCubicsV43(e.native);if(!cubics.length)fail('无法构造原生圆弧裁切路径。');
   for(const c of cubics)parts.push('C '+pp(point(c.c1x,c.c1y),dx,dy)+' '+pp(point(c.c2x,c.c2y),dx,dy)+' '+pp(point(c.x2,c.y2),dx,dy));
  }return parts.join(' ')+' Z';
 };
 // The exact outer CUT may itself be closed and linear. Removing only the now-
 // verified hole edges lets the existing conservative V85 validator verify it.
 const outer=analyzeContourV85({...doc,edges:doc.edges.filter(e=>!edgeIds.has(e.id))});
 let outline=null,outerRect=null;if(outer.eligible){const corners=rectBound(b);if(!corners.every(q=>pointInPolygonV85(q,outer.rawPoints))||!corners.every((q,i)=>segmentInsidePolygonV85(q,corners[(i+1)%corners.length],outer.rawPoints)))fail('开窗孔不在经过核验的外轮廓内。');outline=outer.rawPoints;
  const ob=outer.bounds,cornerPoints=cutBound(ob);
  if(outer.rectangular===true&&outer.points.length===4&&cornerPoints.every(c=>outer.points.some(p=>close(c,p)))&&outer.points.every((p,i)=>{const q=outer.points[(i+1)%4];return Math.abs(p.x-q.x)<=TOL||Math.abs(p.y-q.y)<=TOL;}))outerRect={x:ob.minX,y:ob.minY,w:ob.width,h:ob.height};
 }
 return{window:w,panel:p,holePath,outline,outerRect,edgeIds:[...edgeIds],nativeArcCount:ordered.filter(e=>e.native).length};
}
export function buildWindowInkClipV90(geo,doc,metrics,{bleed=0}={}){
 const knife=verifiedWindowKnifeV90(geo,doc);if(!knife)return null;
 const{window:w,outline,outerRect}=knife,b=outline||cutBound(metrics.cut),holePathD=knife.holePath();
 let bleedV91=null;if(bleed!==0){if(!outerRect)fail('当前外部裁切轮廓未验证为闭合轴对齐矩形；只支持实际裁切 0 mm。');bleedV91=buildWindowBleedRecordV91(w,outerRect,bleed);}
 const clipPathD=bleedV91?bleedV91.outerTrimPathD+' '+bleedV91.innerCorePathD:ringPath(b)+' '+holePathD;
 const guard=Math.max(2,Number(geo.structure?.safe)||0);
 if(!Number.isFinite(guard)||guard>1000)fail('关键内容安全边距无效。');
 const report={schema:WINDOW_INK_SCHEMA_V90,status:'verified',panelId:w.panelId,boundsMm:{...w.bounds},radiusMm:w.radius,clipRule:'evenodd',actualBleedMm:bleed,
  criticalContentClearanceMm:guard,knifeLoopEdgeCount:knife.edgeIds.length,clipPathId:WINDOW_CLIP_ID_V90,clipPathD,holePathD,
  outerBoundary:outline?'verified-linear-cut':'mapped-panel-cut-bounds',nativeArcCount:knife.nativeArcCount,strictClip:true,
  // Circular knife is exact SVG/DXF; print clip uses same PDF-native cubic conversion.
  // 0.000273*r is the quarter-circle Bézier radial overshoot, plus generous
  // allowance for endpoint and native serializer rounding (mm).
  curveClipToleranceMm:Math.ceil((Math.max(w.radius,bleed)*.000274+.004)*1000)/1000,...(bleedV91?{bleedV91}:{})};
 if(bleedV91)validateWindowBleedV91(w,report,bleed,{outerBoundsMm:outerRect});
 return{...knife,report,pathMarkup:'<path d="'+clipPathD+'" clip-rule="evenodd" fill-rule="evenodd" data-v90-window-clip="true"/>',...(bleedV91?{
  outerBleedMarkup:'<path d="'+bleedV91.outerBleedPathD+'" data-v91-window-outer-bleed="true"/>',
  outerRingMarkup:'<path d="'+bleedV91.outerRingPathD+'" clip-rule="evenodd" fill-rule="evenodd" data-v91-window-outer-ring="true"/>'}:{})};
}
// Conservative rectangle distance. The bounding rectangle of a round-corner
// hole is a superset of the actual opening; rejecting near corners is intentional.
export function windowBoundsDistanceV90(bounds,winBounds){
 if(!bounds||!winBounds||![bounds.minX,bounds.maxX,bounds.minY,bounds.maxY,winBounds.x,winBounds.y,winBounds.w,winBounds.h].every(Number.isFinite))return null;
 const dx=Math.max(0,winBounds.x-bounds.maxX,bounds.minX-(winBounds.x+winBounds.w)),dy=Math.max(0,winBounds.y-bounds.maxY,bounds.minY-(winBounds.y+winBounds.h));
 return Math.hypot(dx,dy);
}
// Main editor view: keep existing artboard editing semantics, subtract just
// the real native window. This is visual/editor clipping, not a production SVG.
export function windowEditorArtworkV90(geo,markup,{id='v90-editor-window'}={}){
 if(!geo?.physicalWindowV89||geo.physicalWindowV89.status!=='valid')return markup;
 const knife=verifiedWindowKnifeV90(geo),d=ringPath(box(0,0,geo.width,geo.height))+' '+knife.holePath();
 return '<defs><clipPath id="'+id+'" clipPathUnits="userSpaceOnUse"><path data-v90-editor-window="true" d="'+d+'" clip-rule="evenodd" fill-rule="evenodd"/></clipPath></defs><g data-v90-window-preview="true" clip-path="url(#'+id+')">'+markup+'</g>';
}
export function windowPanelTextureClipV90(geo,panelId){
 if(geo?.physicalWindowV89?.status!=='valid'||geo.physicalWindowV89.panelId!==panelId)return null;
 const knife=verifiedWindowKnifeV90(geo),p=knife.panel;
 return ringPath(box(0,0,p.w,p.h))+' '+knife.holePath(-p.x,-p.y);
}
