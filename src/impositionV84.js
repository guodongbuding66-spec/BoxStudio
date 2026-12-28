// Structure-only rectangular-envelope and verified straight-contour imposition. Never mutates the source drawing.
// Millimetres; clockwise 90° is a proper rigid rotation in the SVG coordinate system.
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from './dielineCadV38.js';
import {buildDielineSvgV38,buildDielinePdfV38,buildDxfV38} from './productionExportV38.js';
import {cubicPointV43,svgArcCenterV43,curveRecordToCubicsV43} from './curvedGeometryV43.js';
import {analyzeContourV85,nestContourV85,verifyContourLayoutV85} from './contourNestingV85.js';
import {analyzeComplexContourV87,nestComplexV87,verifyComplexLayoutV87} from './complexContourV87.js';
const TYPES=['CUT','CREASE','PERF','GLUE'],EPS=1e-7,TAU=2*Math.PI;
const round=n=>Math.round(n*1000)/1000;
const ceilMm=n=>Math.ceil(n*1000-EPS)/1000;
const floorMm=n=>Math.floor(n*1000+EPS)/1000;
const mod=n=>((n%TAU)+TAU)%TAU;
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const fmt=n=>String(round(n));
const MAX_SOURCE_EDGES=2000,MAX_COPIES=240,MAX_EXPORT_EDGES=60000;
const STROKE_GUARD=.12; // separate from bleed; reserves line half-width and rounding
export const STOCKS_V84=Object.freeze([['787 × 1092 mm',787,1092],['889 × 1194 mm',889,1194],['700 × 1000 mm',700,1000],['1020 × 720 mm',1020,720],['1500 × 2000 mm',1500,2000]]);
export function sourceDielineV84(state){if(state?.structure?.template==='four-panel-sleeve'&&state.structure.sleeveCornerV110!=null)return{doc:dielineDocumentFromStateV38(state),source:'当前参数化倒角封套（不采用 CAD 草稿）'};if(state?.structure?.template==='display-tray'&&state.structure.displayFrontV108!=null)return{doc:dielineDocumentFromStateV38(state),source:'当前参数化低前沿陈列托（不采用 CAD 草稿）'};if(state?.structure?.template==='tapered-glue-tray')return{doc:dielineDocumentFromStateV38(state),source:'当前参数化斜壁托盘（不采用 CAD 草稿）'};if(state?.structure?.windowV89!=null)return{doc:dielineDocumentFromStateV38(state),source:'当前参数化物理开窗（不采用 CAD 草稿）'};const draft=state?.dielineV38;return draft?.schema==='boxstudio-dieline-v38'?{doc:structuredClone(draft),source:'CAD 草稿'}:{doc:dielineDocumentFromStateV38(state),source:'当前参数化 / 导入刀版'};}
function bounds(points){return points.reduce((b,p)=>({minX:Math.min(b.minX,p.x),minY:Math.min(b.minY,p.y),maxX:Math.max(b.maxX,p.x),maxY:Math.max(b.maxY,p.y)}),{minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity});}
const box=b=>({...b,width:round(b.maxX-b.minX),height:round(b.maxY-b.minY)});
function include(b,c){return{minX:Math.min(b.minX,c.minX),minY:Math.min(b.minY,c.minY),maxX:Math.max(b.maxX,c.maxX),maxY:Math.max(b.maxY,c.maxY)};}
function axisRoots(p0,p1,p2,p3){
 const A=p3-3*p2+3*p1-p0,B=2*(p2-2*p1+p0),C=p1-p0;
 if(Math.abs(A)<1e-10)return Math.abs(B)<1e-10?[]:[-C/B];
 const d=B*B-4*A*C;if(d<0)return[];const q=Math.sqrt(Math.max(0,d));return[(-B-q)/(2*A),(-B+q)/(2*A)];
}
function cubicBounds(c){
 const ts=[0,1,...axisRoots(c.x1,c.c1x,c.c2x,c.x2),...axisRoots(c.y1,c.c1y,c.c2y,c.y2)].filter(t=>t>=0&&t<=1);return bounds(ts.map(t=>cubicPointV43(c,t)));
}
function pointOnEllipse(c,t){return{x:c.cx+Math.cos(c.phi)*c.rx*Math.cos(t)-Math.sin(c.phi)*c.ry*Math.sin(t),y:c.cy+Math.sin(c.phi)*c.rx*Math.cos(t)+Math.cos(c.phi)*c.ry*Math.sin(t)};}
function arcBounds(raw){
 const c=svgArcCenterV43(raw);if(!c)throw Error('圆弧端点或半径无效。');
 const xT=Math.atan2(-Math.sin(c.phi)*c.ry,Math.cos(c.phi)*c.rx),yT=Math.atan2(Math.cos(c.phi)*c.ry,Math.sin(c.phi)*c.rx);
 const contains=t=>(c.delta>=0?mod(t-c.theta1):mod(c.theta1-t))<=Math.abs(c.delta)+EPS;
 const b=bounds([{x:raw.x1,y:raw.y1},{x:raw.x2,y:raw.y2},...[xT,xT+Math.PI,yT,yT+Math.PI].filter(contains).map(t=>pointOnEllipse(c,t))]);
 // Existing PDF output converts arcs to cubics. Reserve those extents too.
 const exported=curveRecordToCubicsV43(raw).reduce((v,c)=>include(v,cubicBounds(c)),b);
 return{actual:b,exported,center:c};
}
function sampledLength(f,n=128){let len=0,p=f(0);for(let i=1;i<=n;i++){const q=f(i/n);len+=Math.hypot(q.x-p.x,q.y-p.y);p=q;}return len;}
function rawOf(e,a,b){const r={x1:a.x,y1:a.y,x2:b.x,y2:b.y};if(e.curve==='cubic')return{...r,type:'C',c1x:e.c1.x,c1y:e.c1.y,c2x:e.c2.x,c2y:e.c2.y};if(e.curve==='arc')return{...r,...e.arc,type:'A'};return{...r,type:'L'};}
function validPoint(p){return p&&finite(p.x)&&finite(p.y)&&Math.abs(p.x)<=1e6&&Math.abs(p.y)<=1e6;}
function pathBounds(raw){
 if(raw.type==='C'){const b=cubicBounds(raw);return{actual:b,exported:b};}
 if(raw.type==='A')return arcBounds(raw);
 const b=bounds([{x:raw.x1,y:raw.y1},{x:raw.x2,y:raw.y2}]);return{actual:b,exported:b};
}
export function measureDielineV84(doc){
 if(doc?.schema!=='boxstudio-dieline-v38'||!Array.isArray(doc.nodes)||!Array.isArray(doc.edges))throw Error('无效刀版文档。');
 if(doc.edges.length>MAX_SOURCE_EDGES||doc.nodes.length>MAX_SOURCE_EDGES*2)throw Error('当前刀版超出本机拼版分析上限（2000条源刀线）。');
 if(!finite(doc.width)||!finite(doc.height)||doc.width<=0||doc.height<=0)throw Error('无效刀版画板尺寸。');
 const nodes=new Map();for(const n of doc.nodes){if(!validPoint(n)||!n.id||nodes.has(n.id))throw Error('刀版包含无效或重复节点。');nodes.set(n.id,n);}
 const types=Object.fromEntries(TYPES.map(k=>[k,{count:0,lengthMm:0,curves:0}]));
 const empty=bounds([]);let net=empty,all=empty,output=empty;
 const edgeIds=new Set();
 for(const e of doc.edges){if(!e.id||edgeIds.has(e.id))throw Error('刀版包含无效或重复刀线标识。');edgeIds.add(e.id);if(!TYPES.includes(e.lineType))continue;
  const a=nodes.get(e.a),b=nodes.get(e.b);if(!a||!b||Math.hypot(b.x-a.x,b.y-a.y)<.00001)throw Error('刀版包含断开或零长刀线：'+e.id);
  if(e.curve==='cubic'&&(!validPoint(e.c1)||!validPoint(e.c2)))throw Error('三阶曲线控制点缺失：'+e.id);
  if(e.curve==='arc'&&(!e.arc||![e.arc.rx,e.arc.ry,e.arc.rotation].every(finite)||e.arc.rx<=0||e.arc.ry<=0||e.arc.rx>1e6||e.arc.ry>1e6))throw Error('圆弧参数无效：'+e.id);
  if(![undefined,'line','cubic','arc'].includes(e.curve))throw Error('不支持的刀线曲线：'+e.id);
  const raw=rawOf(e,a,b),{actual:bb,exported:ex,center}=pathBounds(raw);
  let length;if(raw.type==='C')length=sampledLength(t=>cubicPointV43(raw,t));
  else if(raw.type==='A')length=Math.abs(center.ry-center.rx)<.000001?Math.abs(center.delta)*center.rx:sampledLength(t=>pointOnEllipse(center,center.theta1+center.delta*t),256);
  else length=Math.hypot(b.x-a.x,b.y-a.y);
  if(!finite(length)||!Object.values(bb).every(finite)||!Object.values(ex).every(finite))throw Error('刀线几何计算失败。');
  all=include(all,bb);output=include(output,ex);if(e.lineType==='CUT')net=include(net,bb);
  const r=types[e.lineType];r.count++;r.lengthMm+=length;if(raw.type!=='L')r.curves++;
 }
 if(!types.CUT.count||!Object.values(net).every(finite)||net.maxX-net.minX<1||net.maxY-net.minY<1)throw Error('至少需要具有有效二维外接尺寸的裁切线（≥1 mm）。');
 for(const r of Object.values(types))r.lengthMm=round(r.lengthMm);
 const out=validateDielineDocumentV38(doc),contour=analyzeContourV85(doc),complexContour=contour.eligible?null:analyzeComplexContourV87(doc);
 return{cut:box(net),all:box(all),exportBounds:box(output),types,edgeCount:Object.values(types).reduce((n,v)=>n+v.count,0),validation:{errors:out.errors,warnings:out.warnings},contour,complexContour};
}
const field=(raw,name,min,max,integer=false)=>{const value=raw===''||raw==null?NaN:Number(raw);if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value)))throw Error(name+'需在 '+min+'–'+max+(integer?'（整数）':' mm')+'。');return integer?value:round(value);};
export function normalizeStockV84(s){
 if(!['original','rotate','mixed'].includes(s.orientation))throw Error('请选择纸纹 / 旋转方式。');
 const method=s.method??'rectangular';if(!['rectangular','contour'].includes(method))throw Error('拼版算法无效。');
 return{width:field(s.width,'纸张宽',50,5000),height:field(s.height,'纸张高',50,5000),margin:field(s.margin,'四边安全留量',0,300),gripper:field(s.gripper,'上边额外咬口',0,300),bleed:field(s.bleed,'每边出血占位',0,100),gap:field(s.gap,'联间净距',0,100),orientation:s.orientation,method,quantity:field(s.quantity,'目标盒数',1,10000000,true)};
}
function envelope(metrics,s){
 const b=include(metrics.exportBounds,{minX:metrics.cut.minX-s.bleed,minY:metrics.cut.minY-s.bleed,maxX:metrics.cut.maxX+s.bleed,maxY:metrics.cut.maxY+s.bleed});
 return box({minX:floorMm(b.minX-STROKE_GUARD),minY:floorMm(b.minY-STROKE_GUARD),maxX:ceilMm(b.maxX+STROKE_GUARD),maxY:ceilMm(b.maxY+STROKE_GUARD)});
}
export function initialStockV84(metrics,bleed=3){
 const s={width:889,height:1194,margin:10,gripper:12,bleed:Math.min(100,Math.max(0,finite(bleed)?bleed:3)),gap:6,orientation:'original',method:'rectangular',quantity:1000};
 const e=envelope(metrics,s);if(e.width+2*s.margin>s.width||e.height+2*s.margin+s.gripper>s.height){s.width=Math.min(5000,Math.max(s.width,Math.ceil((e.width+2*s.margin)/10)*10));s.height=Math.min(5000,Math.max(s.height,Math.ceil((e.height+2*s.margin+s.gripper)/10)*10));}return s;
}
const cells=(span,unit,gap)=>Math.max(0,Math.floor((span+gap+EPS)/(unit+gap)));
const dims=(env,rot)=>rot?{w:env.height,h:env.width}:{w:env.width,h:env.height};
function bestStripes(env,usable,s,orientation){
 const allow=orientation==='mixed'?[0,90]:orientation==='rotate'?[90]:[0],g=s.gap;let best={count:0,rotated:0,sections:[],axis:'rows',strategy:'无法放入'};
 for(const axis of ['rows','columns']){
  const across=axis==='rows'?usable.width:usable.height,along=axis==='rows'?usable.height:usable.width;
  const d=rot=>{const a=dims(env,rot);return axis==='rows'?{across:a.w,along:a.h}:{across:a.h,along:a.w};};
  for(const r of allow){const a=d(r),ca=cells(across,a.across,g),max=cells(along,a.along,g),other=allow.find(k=>k!==r);
   // Enumerate every stripe count; remaining stripes may use the other permitted direction.
   for(let i=0;i<=max;i++){
    if(!i&&other==null)continue;if(i&&!ca)continue;
    const remaining=along-(i?i*(a.along+g):0),b=other==null?null:d(other);
    const cb=b?cells(across,b.across,g):0,j=cb?cells(remaining,b.along,g):0,cnt=i*ca+j*cb,rotated=(r===90?i*ca:0)+(other===90?j*cb:0);
    if(cnt>best.count||(cnt===best.count&&rotated<best.rotated)){
     const sections=[{rotation:r,stripes:i,cross:ca},{rotation:other,stripes:j,cross:cb}].filter(x=>x.stripes&&x.cross);
     best={count:cnt,rotated,axis,sections,strategy:sections.length===2?(axis==='rows'?'混合横条带':'混合纵条带'):(sections[0].rotation===90?'90° 单方向':'0° 单方向')};
    }
   }
  }
 }
 return best;
}
function materialize(best,env,usable,s,limit){
 const rows=best.axis==='rows',placements=[];let along=0;
 for(const sect of best.sections){const {w,h}=dims(env,sect.rotation),crossUnit=rows?w:h,alongUnit=rows?h:w;
  for(let i=0;i<sect.stripes&&placements.length<limit;i++){
   for(let j=0;j<sect.cross&&placements.length<limit;j++){
    const x=round(usable.x+(rows?j*(crossUnit+s.gap):along)),y=round(usable.y+(rows?along:j*(crossUnit+s.gap)));
    const p={number:placements.length+1,rotation:sect.rotation,x,y,w:round(w),h:round(h)};
    p.matrix=sect.rotation===90?[0,1,-1,0,round(x+env.maxY),round(y-env.minX)]:[1,0,0,1,round(x-env.minX),round(y-env.minY)];placements.push(p);
   }
   along+=alongUnit+s.gap;
  }
  if(placements.length>=limit)break;
 }
 return placements;
}
export function planImpositionV84(metrics,settings){
 const s=normalizeStockV84(settings),usable={x:s.margin,y:s.margin+s.gripper,width:round(s.width-2*s.margin),height:round(s.height-2*s.margin-s.gripper)};
 if(usable.width<=0||usable.height<=0)throw Error('留边与咬口耗尽纸张可用区域。');
 const env=envelope(metrics,s),original=bestStripes(env,usable,s,'original'),rotate=bestStripes(env,usable,s,'rotate'),mixed=bestStripes(env,usable,s,'mixed'),best={original,rotate,mixed}[s.orientation];
 const limit=Math.min(MAX_COPIES,Math.floor(MAX_EXPORT_EDGES/Math.max(1,metrics.edgeCount)));
 let contour=null;
 if(s.method==='contour')contour=metrics.validation.errors.length?{used:false,reason:'源刀版基本检查未通过，保留矩形预览。'}:metrics.contour.eligible?nestContourV85(metrics.contour,usable,s,s.bleed+STROKE_GUARD,best.count,limit):nestComplexV87(metrics.complexContour,env,usable,s,s.bleed+STROKE_GUARD,best.count,limit);
 const isContour=contour?.used===true,placements=isContour?contour.placements:materialize(best,env,usable,s,limit),sheetAreaMm2=s.width*s.height,count=isContour?placements.length:best.count,stockSheets=count?Math.ceil(s.quantity/count):null;
 const nesting=contour?isContour?{method:'contour',kind:contour.kind||'straight',analysis:contour.analysis||null,added:contour.added,verification:contour.verification,budgetExhausted:contour.budgetExhausted,searchCapped:contour.searchCapped,search:contour.search}:{method:'rectangular',fallbackReason:contour.reason}:null;
 return{schema:'boxstudio.imposition-v84',settings:s,usable,env,count,rotated:isContour?placements.filter(x=>x.rotation===90).length:best.rotated,strategy:isContour?(contour.kind==='complex'?'复杂曲线 / 多环互锁':'异形轮廓互锁'):best.strategy,placements,limit,overLimit:count>limit,alternatives:{original:original.count,rotate:rotate.count,mixed:mixed.count},packingMethod:isContour?'contour':'rectangular',rectangularCount:best.count,nesting,envelopeUsage:isContour?null:count*env.width*env.height/sheetAreaMm2,netContourUsage:isContour?count*(contour.kind==='complex'?metrics.complexContour.areaMm2:metrics.contour.areaMm2)/sheetAreaMm2:null,stockSheets,purchaseAreaM2:stockSheets===null?null:stockSheets*sheetAreaMm2/1e6,extraBoxes:stockSheets===null?null:stockSheets*count-s.quantity,strokeGuardMm:STROKE_GUARD};
}
const transform=(p,m)=>({x:round(m[0]*p.x+m[2]*p.y+m[4]),y:round(m[1]*p.x+m[3]*p.y+m[5])});
export function imposedDocumentV84(source,settings,{acceptWarnings=false}={}){
 const metrics=measureDielineV84(source),plan=planImpositionV84(metrics,settings);
 if(metrics.validation.errors.length)throw Error('当前源刀版存在结构错误，请先在 CAD 中修复。');
 if(metrics.validation.warnings.length&&!acceptWarnings)throw Error('请核对并确认源刀版提示。');
 if(!plan.count)throw Error('无可放置的刀版，请调整纸张尺寸与预留。');
 if(plan.overLimit)throw Error('拼版超出本机矢量输出上限。');
 if(plan.packingMethod==='contour'&&plan.nesting.kind!=='complex')verifyContourLayoutV85(metrics.contour,plan.placements,plan.usable,plan.settings,plan.settings.bleed+STROKE_GUARD);
 const out={schema:'boxstudio-dieline-v38',version:1,width:plan.settings.width,height:plan.settings.height,template:'sheet-imposition-v84',nodes:[],edges:[],panels:[],zones:{bleed:[],safe:[],glue:[]},settings:{bleedMm:0,safeMm:0},metadata:{sourceTemplate:source.template}};
 const sourceEdges=source.edges.filter(e=>TYPES.includes(e.lineType)),used=new Set(sourceEdges.flatMap(e=>[e.a,e.b])),sourceNodes=source.nodes.filter(n=>used.has(n.id));
 for(const p of plan.placements){
  const prefix='copy-'+p.number+'-',m=p.matrix,placed=new Map();
  for(const n of sourceNodes){const node={id:prefix+n.id,...transform(n,m)};placed.set(node.id,node);out.nodes.push(node);}
  for(const e of sourceEdges){const edge={id:prefix+e.id,a:prefix+e.a,b:prefix+e.b,lineType:e.lineType,curve:e.curve||'line'};
   if(edge.curve==='cubic'){edge.c1=transform(e.c1,m);edge.c2=transform(e.c2,m);}
   if(edge.curve==='arc'){
    // Transform the ellipse axis by the same rigid rotation; circular axes are equivalent.
    const rx=round(e.arc.rx),ry=round(e.arc.ry);edge.arc={...e.arc,rx,ry,rotation:round(((e.arc.rotation+p.rotation)%360+360)%360)};
   }
   const b=pathBounds(rawOf(edge,placed.get(edge.a),placed.get(edge.b))).exported;
   if(!Object.values(b).every(finite)||b.minX<p.x-EPS||b.minY<p.y-EPS||b.maxX>p.x+p.w+EPS||b.maxY>p.y+p.h+EPS)throw Error('导出曲线舍入后超出预留区域。请检查异常刀线。');
   out.edges.push(edge);
  }
  if(p.x<plan.usable.x-EPS||p.y<plan.usable.y-EPS||p.x+p.w>plan.usable.x+plan.usable.width+EPS||p.y+p.h>plan.usable.y+plan.usable.height+EPS)throw Error('拼版放置超出有效纸张。');
 }
 if(plan.packingMethod==='contour'&&plan.nesting.kind==='complex'){const actual=verifyComplexLayoutV87(metrics.complexContour,plan.placements,plan.usable,plan.settings,plan.settings.bleed+STROKE_GUARD,{actualDoc:out});plan.nesting.verification={...actual.verification,actualExportGeometry:true};}
 return{doc:out,plan,metrics};
}
export function exportImpositionV84(source,settings,format,options){
 const {doc}=imposedDocumentV84(source,settings,options);
 if(format==='svg')return buildDielineSvgV38(doc,{includeZones:false});
 if(format==='pdf')return buildDielinePdfV38(doc);
 if(format==='dxf')return buildDxfV38(doc);
 throw Error('未知拼版下载格式。');
}
export function reportImpositionV84(metrics,plan,source=''){
 const complex=plan.nesting?.kind==='complex',actual=complex&&plan.nesting.verification.actualExportGeometry===true;
 return JSON.stringify({schema:'boxstudio.imposition-report-v84',source,geometry:metrics,imposition:plan,verificationStage:complex?{kind:actual?'actual-export-geometry':'rounded-candidate-preview',label:actual?'独立实际出图几何复验通过（不等同印厂认证或文件哈希）':'舍入候选预览，尚未独立复验实际出图；不是制造验收'}:{kind:'calculation',label:'纸张计算单，不是制造验收'},limitations:[plan.packingMethod==='contour'?(plan.nesting.kind==='complex'?'仅真实结构 CUT，多闭合曲线/多环保守包络有限搜索；结构孔全部保留，不是异形最优套料。':'仅结构刀线，单一简单闭合直线轮廓的有限候选互锁搜索，不是异形最优套料。'):'仅结构刀线，多联外接矩形条带算法，不是异形最优套料。',plan.packingMethod==='contour'?'轮廓面积比为几何切形面积，不含纸张损耗、排废或印刷工艺；输出前再次校验舍入后的真实轮廓净距。':'占用率为外接预留矩形，不是净材料收得率；曲线长度为数值近似。','不含印刷图文、印厂裁切标记、走纸方向保证或损耗；工厂须核对纸纹、咬口、套准、刀模工艺。','基本刀线校验并非生产认证；错误阻止矢量输出。']},null,2);
}
export function previewImpositionV84(doc,plan){
 const svg=buildDielineSvgV38(doc,{includeZones:false}).replace(/^.*?<svg[^>]*>/s,'').replace(/<\/svg>$/,'').replaceAll('id="layer-','id="v84-imposition-layer-');
 const s=plan.settings,u=plan.usable,fs=Math.max(s.width,s.height)/48,count=plan.placements.length;
 const guidePoly=(pts,cls,stroke)=>'<polygon class="'+cls+'" points="'+pts.map(q=>fmt(q.x)+','+fmt(q.y)).join(' ')+'" stroke-width="'+fmt(stroke)+'"/>';
 const copies=plan.placements.map(p=>'<g>'+(p.contours?p.contours.map(poly=>guidePoly(poly,'imposition-complex-contour',2*(s.bleed+plan.strokeGuardMm+(plan.nesting?.verification?.maxPerCopyUncertaintyMm||0)))).join('')+(p.holes||[]).map(poly=>guidePoly(poly,'imposition-reserved-hole',.2)).join(''):p.contour?'<polygon class="imposition-contour" points="'+p.contour.map(q=>fmt(q.x)+','+fmt(q.y)).join(' ')+'" stroke-width="'+fmt(2*(s.bleed+plan.strokeGuardMm))+'"/>':'<rect class="imposition-tile" x="'+fmt(p.x)+'" y="'+fmt(p.y)+'" width="'+fmt(p.w)+'" height="'+fmt(p.h)+'"/>')+'<use href="#v84-imposed-dieline" transform="matrix('+p.matrix.join(' ')+')"/>'+(Math.min(p.w,p.h)>fs*3?'<text x="'+fmt(p.x+fs*.35)+'" y="'+fmt(p.y+fs)+'">'+p.number+(p.rotation?' ↻':'')+'</text>':'')+'</g>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" data-v84-preview-svg="true" viewBox="0 0 '+fmt(s.width)+' '+fmt(s.height)+'" role="img" aria-label="纸张拼版：'+count+' 个刀版"><style>[data-v84-preview-svg] .imposition-tile{fill:#e9f1fe;fill-opacity:.5;stroke:#779ccd;stroke-dasharray:4 3;vector-effect:non-scaling-stroke;stroke-width:1}[data-v84-preview-svg] .imposition-contour{fill:#e9f1fe;fill-opacity:.5;stroke:#779ccd;stroke-opacity:.46;stroke-linejoin:round;stroke-linecap:round}[data-v84-preview-svg] .imposition-complex-contour{fill:#e4eeff;fill-opacity:.65;stroke:#779ccd;stroke-opacity:.48;stroke-linejoin:round}[data-v84-preview-svg] .imposition-reserved-hole{fill:#ffe7cb;fill-opacity:.8;stroke:#9f6023;stroke-linejoin:round}[data-v84-preview-svg] .imposition-guide{fill:none;stroke:#8092a9;stroke-dasharray:6 4;vector-effect:non-scaling-stroke;stroke-width:1}#v84-imposition-layer-CUT path{stroke:#1c2a39;stroke-width:1.3}#v84-imposition-layer-CREASE path{stroke:#b95720;stroke-width:1;stroke-dasharray:4 2}#v84-imposition-layer-GLUE path{stroke:#00837a;stroke-width:1}#v84-imposition-layer-PERF path{stroke:#6942a5;stroke-width:1}[data-v84-preview-svg] text{fill:#46617f;font:600 '+fs+'px sans-serif}</style><defs><g id="v84-imposed-dieline">'+svg+'</g></defs><rect width="100%" height="100%" fill="#fff"/><rect width="100%" height="'+fmt(u.y)+'" fill="#e4eaf0"/><rect class="imposition-guide" x="'+u.x+'" y="'+u.y+'" width="'+u.width+'" height="'+u.height+'"/>'+copies+'</svg>';
}
