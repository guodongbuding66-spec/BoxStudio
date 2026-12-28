// New 0427, one original straight CUT shell and its four physical receiver slots.
// All production geometry is extracted from the CURRENT native CUT graph; the
// socket parameters identify it and can never manufacture missing cut edges.
import {receiverBleedV104,receiverOuterClearanceV104} from './receiverBleedV104.js';
import {analyzeComplexContourV87} from './complexContourV87.js';
import {pointInPolygonV85} from './contourNestingV85.js';
const fail=s=>{throw Error('0427 四个真实插孔：'+s);};
const mm=a=>{if(!Number.isFinite(a))fail('坐标无效。');return Math.round(a*1000)/1000;};
const freezePoint=v=>({x:mm(v.x),y:mm(v.y)}),pkey=p=>mm(p.x)+','+mm(p.y);
const lineKey=(a,b)=>[pkey(a),pkey(b)].sort().join('|');
const rectPoints=({x,y,w,h})=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}].map(freezePoint);
const path=(p,dx=0,dy=0)=>'M '+p.map(v=>mm(v.x+dx)+' '+mm(v.y+dy)).join(' L ')+' Z';
const sameKeys=(a,b)=>a.length===b.length&&a.map(pkey).sort().join('|')===b.map(pkey).sort().join('|');
const boundsValid=b=>b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0;
const rectBound=b=>({x:mm(b.minX),y:mm(b.minY),w:mm(b.maxX-b.minX),h:mm(b.maxY-b.minY)});
const order=arr=>arr.slice().sort((a,b)=>a.boundsMm.x-b.boundsMm.x||a.boundsMm.y-b.boundsMm.y);
const slotIds=['left-1','left-2','right-1','right-2'];
const sameBounds=(a,b)=>boundsValid(a)&&boundsValid(b)&&['x','y','w','h'].every(k=>Math.abs(a[k]-b[k])<=.0011);
export const receiver0427V102=g=>g?.template==='fefco-0427'&&g.structure?.topologyRevisionV101===1;
// Deterministic start vertex and traversal, independent of CUT record order.
function canonicalRing(points){const p=points.map(freezePoint),idx=p.reduce((best,v,i)=>v.x<p[best].x||v.x===p[best].x&&v.y<p[best].y?i:best,0),forward=p.slice(idx).concat(p.slice(0,idx)),reverse=[forward[0],...forward.slice(1).reverse()];return pkey(forward[1]).localeCompare(pkey(reverse[1]),'en')<0?forward:reverse;}
function extract(doc){
 if(doc?.template!=='fefco-0427'||doc.edges?.some(e=>e.lineType==='CUT'&&(e.curve||'line')!=='line'))fail('仅支持已注册直线版，曲线刀版暂不生成带插孔的印刷图文。');
 const a=analyzeComplexContourV87(doc,{includeSource:false});
 if(!a.eligible||a.nativeCurves!==0||a.outerCount!==1||a.holeCount!==4||a.islandCount!==0||a.loops.length!==5)fail('源刀线必须恰好有一个外环和四个互不连通的矩形孔；不补绘开放或额外刀线。'+(a.reason||''));
 const nodes=new Map(doc.nodes.map(n=>[n.id,n])),cuts=doc.edges.filter(e=>e.lineType==='CUT'),bySegment=new Map(cuts.map(e=>[lineKey(nodes.get(e.a),nodes.get(e.b)),e]));
 if(bySegment.size!==cuts.length||new Set(doc.edges.map(e=>e.id)).size!==doc.edges.length||nodes.size!==doc.nodes.length)fail('刀线或编号重复。');
 const outer=a.loops.find(l=>l.kind==='outer'),outerPointsMm=canonicalRing(outer.anchorPoints);
 const slots=order(a.loops.filter(l=>l.kind==='hole').map(l=>{
   const b=rectBound(l.bounds),r=rectPoints(b);
   if(!boundsValid(b)||l.edgeCount!==4||!sameKeys(r,l.anchorPoints))fail('插孔不是四条轴对齐直线的闭合环。');
   const edges=r.map((p,i)=>bySegment.get(lineKey(p,r[(i+1)%4])));
   if(edges.some(e=>!e)||new Set(edges.map(e=>e.id)).size!==4)fail('插孔缺失四边或与源刀线不一致。');
   const holeNodes=new Set(edges.flatMap(e=>[e.a,e.b]));
   if(doc.edges.some(e=>!edges.includes(e)&&(holeNodes.has(e.a)||holeNodes.has(e.b))))fail('插孔与其它压线/加工线连接。');
   return{boundsMm:b,pathD:path(r),edgeIds:edges.map(e=>e.id)};
 })).map((s,i)=>({...s,id:slotIds[i]}));
 return{outerPointsMm,outerPathD:path(outerPointsMm),slots};
}
export function assertReceiverRecordShapeV102(r){
 if(!r||r.schema!=='boxstudio.receiver-ink-v102'||r.status!=='verified'||r.template!=='fefco-0427'||r.revision!==1||r.panelId!=='base'||r.clipRule!=='evenodd'||r.strictClip!==true||!(r.actualBleedMm===0||Number.isFinite(r.actualBleedMm)&&r.actualBleedMm>0)||r.clipPathId!=='v86-trim'||!Number.isFinite(r.criticalContentClearanceMm)||r.criticalContentClearanceMm<2||r.criticalContentClearanceMm>1000||r.formatToleranceMm!==.005)fail('裁切记录的结构、单位、留边或出血策略不符。');
 if(!Array.isArray(r.outerPointsMm)||r.outerPointsMm.length<4||r.outerPointsMm.length>96||new Set(r.outerPointsMm.map(pkey)).size!==r.outerPointsMm.length||r.outerPathD!==path(r.outerPointsMm)||!Array.isArray(r.slots)||r.slots.length!==4)fail('外轮廓和四孔数不符。');
 for(const [i,s] of r.slots.entries())if(s.id!==slotIds[i]||!boundsValid(s.boundsMm)||s.pathD!==path(rectPoints(s.boundsMm))||!Array.isArray(s.edgeIds)||s.edgeIds.length!==4||s.edgeIds.some(e=>typeof e!=='string')||!rectPoints(s.boundsMm).every(p=>pointInPolygonV85(p,r.outerPointsMm)))fail('孔路径、编号或坐标不符。');
 const b=r.actualBleedMm?receiverBleedV104(r,r.actualBleedMm):null;
 if(b?JSON.stringify(r.bleedV104)!==JSON.stringify(b):r.bleedV104!=null)fail('实际正出血偏移环或四孔核心与源刀线不符。');
 if(new Set(r.slots.flatMap(s=>s.edgeIds)).size!==16||r.clipPathD!==[r.outerPathD,...(b?b.cores:r.slots).map(s=>s.pathD)].join(' '))fail('四个插孔必须由 16 条不同的实际刀边组成。');
 return r;
}
export function assertReceiverRecordDocV102(r,doc){
 assertReceiverRecordShapeV102(r);const d=extract(doc);
 if(d.outerPathD!==r.outerPathD||d.slots.some((s,i)=>s.pathD!==r.slots[i].pathD||s.edgeIds.join()!==r.slots[i].edgeIds.join()))fail('报告与实际源 CUT 图不一致。');
 return r;
}
export function verifiedReceiverInkV102(geo,doc,{bleed=0}={}){
 if(!receiver0427V102(geo))return null;
 if(geo.corrugatedV101?.revision!==1||geo.corrugatedV101.invalidReason)fail('插孔结构未通过工程参数核验。');
 if(geo.physicalWindowV89||geo.structure?.windowV89||doc.metadata?.physicalWindowV89)fail('额外的用户开窗与四个真实插孔组合尚未核验，请仅输出结构刀版。');
 const d=extract(doc),base=geo.panelMap?.base,expected=base?.rollSlotsV101;
 if(expected?.length!==4||geo.corrugatedV101.sockets?.length!==4)fail('缺少与底板接收孔对应的结构参数。');
 const sortSlots=rs=>rs.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
 for(const rs of [sortSlots(expected),sortSlots(geo.corrugatedV101.sockets)])for(const [i,s] of d.slots.entries()){
   const b=s.boundsMm;if(!sameBounds(b,rs[i])||b.x<=base.x||b.y<=base.y||b.x+b.w>=base.x+base.w||b.y+b.h>=base.y+base.h)fail('实际孔与底板或配对锁舌坐标不一致。');
 }
 const r={schema:'boxstudio.receiver-ink-v102',status:'verified',template:'fefco-0427',revision:1,panelId:'base',strictClip:true,clipRule:'evenodd',actualBleedMm:0,criticalContentClearanceMm:Math.max(2,Number(geo.structure.safe)||0),formatToleranceMm:.005,clipPathId:'v86-trim',...d,clipPathD:[d.outerPathD,...d.slots.map(s=>s.pathD)].join(' ')};
 if(bleed!==0){r.bleedV104=receiverBleedV104(r,bleed);r.actualBleedMm=bleed;r.clipPathD=[r.outerPathD,...r.bleedV104.cores.map(v=>v.pathD)].join(' ');}
 assertReceiverRecordShapeV102(r);
 return{...(r.bleedV104?{outerBleedMarkup:'<path data-v104-receiver-outer-bleed="true" d="'+r.bleedV104.outerBleedPathD+'"/>',outerRingMarkup:'<path data-v104-receiver-outer-ring="true" clip-rule="evenodd" fill-rule="evenodd" d="'+r.bleedV104.outerRingPathD+'"/>'}:{}),report:r,outline:r.outerPointsMm,pathMarkup:'<path d="'+r.clipPathD+'" clip-rule="evenodd" fill-rule="evenodd" data-v102-receiver-clip="true"/>'};
}
export function receiverClearanceV102(bounds,report,strokeMargin=0){
 if(!bounds||![bounds.minX,bounds.minY,bounds.maxX,bounds.maxY,strokeMargin].every(Number.isFinite)||bounds.minX>bounds.maxX||bounds.minY>bounds.maxY||strokeMargin<0)fail('无法评估关键内容的完整边界。');
 const required=report.criticalContentClearanceMm+strokeMargin+report.formatToleranceMm;
 const perSlot=report.slots.map(s=>{const b=s.boundsMm,dx=Math.max(0,b.x-bounds.maxX,bounds.minX-b.x-b.w),dy=Math.max(0,b.y-bounds.maxY,bounds.minY-b.y-b.h);return{id:s.id,distanceMm:Math.floor(Math.hypot(dx,dy)*1000)/1000};});
 const outer=report.bleedV104?receiverOuterClearanceV104(bounds,report.outerPointsMm):null;
 const minimumMm=Math.min(outer??Infinity,...perSlot.map(s=>s.distanceMm)),requiredMm=Math.ceil((required-1e-10)*1000)/1000;
 return{...(outer!=null?{outerPhysicalCutClearanceMm:outer}:{}),completeBoundsMm:{...bounds},strokeMarginMm:strokeMargin,requiredMm,minimumMm,perSlot,passed:minimumMm>=requiredMm};
}
// Preview is local to already generated socket geometry (never a production gate).
export function receiverPreviewD102(g,panelId=null){
 if(!receiver0427V102(g)||panelId!=null&&panelId!=='base')return null;
 const p=g.panelMap?.base,s=p?.rollSlotsV101;if(s?.length!==4||!s.every(boundsValid))return null;
 const b=panelId?{x:0,y:0,w:p.w,h:p.h}:{x:0,y:0,w:g.width,h:g.height},dx=panelId?-p.x:0,dy=panelId?-p.y:0;
 return [path(rectPoints(b)),...s.map(r=>path(rectPoints(r),dx,dy))].join(' ');
}
export function receiverEditorArtworkV102(g,markup){const d=receiverPreviewD102(g);return !d?markup:'<defs><clipPath id="v102-editor-receiver" clipPathUnits="userSpaceOnUse"><path data-v102-editor-receiver="true" d="'+d+'" clip-rule="evenodd" fill-rule="evenodd"/></clipPath></defs><g clip-path="url(#v102-editor-receiver)">'+markup+'</g>';}
