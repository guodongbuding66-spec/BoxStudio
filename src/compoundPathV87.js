// Live Boolean Artwork. Operands and flattened contours remain native local
// Bézier nodes. All output consumers receive ONE multi-subpath even-odd shape.
import {booleanContoursV87,flattenClosedContourV87,insidePolygonV87,BOOLEAN_TOLERANCE_V87,BOOLEAN_MAX_OPERANDS_V87} from './booleanContoursV87.js';
import {PATH_TYPE_V86,PATH_PAINT_V86,isArtworkPathV86,validateArtworkPathV86,pathNodesPanelV86,pathPaintV86,pathInsidePanelV86,packArtworkPathV86,pathCornerV86,pathCommandsSvgV86,paintArtworkPathV86} from './artworkPathV86.js';
import {orderedElements} from './objectOrder.js';
export const COMPOUND_TYPE_V87='artwork-compound-v87';
export const COMPOUND_OPERATIONS_V87=Object.freeze({union:'联合',subtract:'减去',intersect:'相交',xor:'排除重叠'});
const OPS=Object.keys(COMPOUND_OPERATIONS_V87),MAX_POINTS=6000;
const fail=m=>{throw new Error(m);};
const round=n=>Math.round(n*1e8)/1e8||0,fmt=n=>Number(Number(n).toFixed(5)),clone=structuredClone;
const pvalid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite),sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],same=(a,b)=>Math.hypot(...sub(a,b))<1e-7;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const uid=()=>globalThis.crypto.randomUUID();
const cache=new Map();
export function isCompoundPathV87(e){return e?.type===COMPOUND_TYPE_V87;}
export function visibleCompoundPathV87(e,s){return isCompoundPathV87(e)&&!e.hidden&&!s.hiddenGroups?.marks&&!s.hiddenGroups?.[e.group];}
function bounds(contours){const points=contours.flatMap(c=>c.flatMap(n=>[n.p,n.in,n.out]));if(!points.length)fail('复合路径缺少节点。');return{minX:Math.min(...points.map(p=>p[0])),minY:Math.min(...points.map(p=>p[1])),maxX:Math.max(...points.map(p=>p[0])),maxY:Math.max(...points.map(p=>p[1]))};}
function validateContours(contours,{normalized=false}={}){
 if(!Array.isArray(contours)||!contours.length||contours.length>256)fail('复合路径必须包含有效闭合轮廓。');
 let count=0;for(const c of contours){if(!Array.isArray(c)||c.length<3||c.some(n=>!n||!['corner','smooth'].includes(n.kind)||![n.p,n.in,n.out].every(pvalid)))fail('复合路径存在无效轮廓节点。');count+=c.length;if(count>MAX_POINTS)fail('复合路径超出节点预算。');for(let i=0;i<c.length;i++){const n=c[i];if(same(n.p,c[(i+1)%c.length].p))fail('相邻复合锚点不可重合。');if(normalized&&[n.p,n.in,n.out].some(q=>q.some(v=>v<-.000001||v>1.000001)))fail('复合路径控制点超出局部边界。');}}
 return contours;
}
function sourceOperands(e){
 if(!Array.isArray(e.compoundOperandsV87)||e.compoundOperandsV87.length<2||e.compoundOperandsV87.length>BOOLEAN_MAX_OPERANDS_V87||!OPS.includes(e.compoundOperationV87)||!Number.isInteger(e.compoundBaseV87)||e.compoundBaseV87<0||e.compoundBaseV87>=e.compoundOperandsV87.length)fail('实时布尔操作数/基底/模式无效。');
 const seen=new Set();for(const o of e.compoundOperandsV87){if(!o||typeof o.sourceId!=='string'||o.sourceId.length>200||seen.has(o.sourceId)||!['native','flat'].includes(o.sourceType))fail('复合操作数标识无效或重复。');seen.add(o.sourceId);pathPaintV86(o.paint,true);validateContours(o.contours,{normalized:true});}
 validateContours(e.compoundOperandsV87.flatMap(o=>o.contours),{normalized:true});return e.compoundOperandsV87;
}
function schema(e){
 if(!isCompoundPathV87(e)||!['live','flat'].includes(e.compoundModeV87)||![e.x,e.y,e.w,e.h,e.r??0].every(Number.isFinite)||e.w<3.9999||e.h<3.9999||e.w>1e5||e.h>1e5)fail('复合印刷路径尺寸或模式无效。');
 const style=pathPaintV86(e.compoundPaintV87,true),all=e.compoundModeV87==='live'?sourceOperands(e).flatMap(o=>o.contours):validateContours(e.compoundContoursV87,{normalized:true}),padding=Math.max(style.stroke==='none'?0:style.strokeWidth/2,...(e.compoundModeV87==='live'?e.compoundOperandsV87.map(o=>o.paint.stroke==='none'?0:o.paint.strokeWidth/2):[0]));
 for(const c of all)for(const n of c)for(const q of [n.p,n.in,n.out])if(q[0]*e.w<padding-.00025||(1-q[0])*e.w<padding-.00025||q[1]*e.h<padding-.00025||(1-q[1])*e.h<padding-.00025)fail('复合路径控制点或笔宽超出物理对象边界。');
 return e;
}
function mapContours(contours,fn){return contours.map(c=>c.map(n=>({kind:n.kind,p:fn(n.p),in:fn(n.in),out:fn(n.out)})));}
const local=(p,e)=>[p[0]*e.w,p[1]*e.h];
function localToPanel(q,e){const a=(e.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=q[0]-e.w/2,y=q[1]-e.h/2;return[e.x+e.w/2+c*x-s*y,e.y+e.h/2+s*x+c*y];}
const toPanel=(p,e)=>localToPanel(local(p,e),e);
function cacheResult(key,builder){if(cache.has(key)){const value=cache.get(key);cache.delete(key);cache.set(key,value);return value;}const r=builder();cache.set(key,r);if(cache.size>24)cache.delete(cache.keys().next().value);return r;}
export function compoundResultV87(e){
 schema(e);
 if(e.compoundModeV87==='flat'){return{contours:mapContours(e.compoundContoursV87,p=>local(p,e)),stats:{exact:e.compoundFlatStatsV87?.exact??0,approximated:e.compoundFlatStatsV87?.approximated??0,resultContours:e.compoundContoursV87.length,flattened:true,toleranceMm:e.compoundFlatStatsV87?.toleranceMm??BOOLEAN_TOLERANCE_V87}};}
 const key=JSON.stringify([e.w,e.h,e.compoundOperationV87,e.compoundBaseV87,e.compoundOperandsV87.map(o=>o.contours)]);
 return cacheResult(key,()=>booleanContoursV87(e.compoundOperandsV87.map(o=>({contours:mapContours(o.contours,p=>local(p,e))})),e.compoundOperationV87,{base:e.compoundBaseV87}));
}
export function validateCompoundV87(e){compoundResultV87(e);return e;}
export function compoundInsidePanelV87(e,g){
 try{validateCompoundV87(e);const fake={...e,type:PATH_TYPE_V86,pathClosedV86:true,pathPaintV86:{fill:'#111111',stroke:'none',strokeWidth:.05},pathNodesV86:[[0,0],[1,0],[1,1],[0,1]].map(pathCornerV86)};return pathInsidePanelV86(fake,g);}catch{return false;}
}
export function assertCompoundV87(e,g){validateCompoundV87(e);if(!compoundInsidePanelV87(e,g))fail('复合路径或操作数越出实际印刷面。');return e;}
function normalPack(base,contoursOrOperands,{mode='live',operation='subtract',baseIndex=0,style=PATH_PAINT_V86,flatStats=null}={}){
 const p=pathPaintV86(style,true),isLive=mode==='live',contours=isLive?contoursOrOperands.flatMap(o=>o.contours):contoursOrOperands;
 validateContours(contours);
 const b=bounds(contours),pad=Math.max(p.stroke==='none'?0:p.strokeWidth/2,...(isLive?contoursOrOperands.map(o=>o.paint.stroke==='none'?0:o.paint.strokeWidth/2):[0]))+.002,w=Math.max(4,b.maxX-b.minX+2*pad),h=Math.max(4,b.maxY-b.minY+2*pad),x=round((b.minX+b.maxX-w)/2),y=round((b.minY+b.maxY-h)/2),normalize=q=>[round((q[0]-x)/w),round((q[1]-y)/h)];
 const next={...clone(base),type:COMPOUND_TYPE_V87,x,y,w:round(w),h:round(h),r:0,compoundModeV87:mode,compoundPaintV87:p};
 delete next.pathClosedV86;delete next.pathPaintV86;delete next.pathNodesV86;delete next.compoundOperandsV87;delete next.compoundContoursV87;delete next.compoundOperationV87;delete next.compoundBaseV87;delete next.compoundFlatStatsV87;
 if(isLive){next.compoundOperationV87=operation;next.compoundBaseV87=baseIndex;next.compoundOperandsV87=contoursOrOperands.map(o=>({...clone(o),contours:mapContours(o.contours,normalize)}));}
 else{next.compoundContoursV87=mapContours(contours,normalize);next.compoundFlatStatsV87=flatStats||{exact:contours.length,approximated:0,toleranceMm:BOOLEAN_TOLERANCE_V87};}
 return validateCompoundV87(next);
}
function repack(base,content,opts){
 const r=base.r||0;if(Math.abs(r)<1e-9)return normalPack(base,content,opts);
 const center=[base.x+base.w/2,base.y+base.h/2],rot=(q,a)=>{const rad=a*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),x=q[0]-center[0],y=q[1]-center[1];return[center[0]+c*x-s*y,center[1]+s*x+c*y];},inv=q=>rot(q,-r);
 const moved=opts.mode==='live'?content.map(o=>({...o,contours:mapContours(o.contours,inv)})):mapContours(content,inv),n=normalPack(base,moved,opts),xy=rot([n.x+n.w/2,n.y+n.h/2],r);
 n.x=round(xy[0]-n.w/2);n.y=round(xy[1]-n.h/2);n.r=r;return validateCompoundV87(n);
}
export function compoundOperandsPanelV87(e){schema(e);if(e.compoundModeV87!=='live')fail('已展平副本没有可编辑操作数。');return e.compoundOperandsV87.map(o=>({...clone(o),contours:mapContours(o.contours,p=>toPanel(p,e))}));}
function resultPanel(e){const r=compoundResultV87(e);return mapContours(r.contours,q=>localToPanel(q,e));}
function editable(s,g,id){const e=s.elements.find(x=>x.id===id);if(!visibleCompoundPathV87(e,s))fail('请选择可见的复合印刷路径。');if(e.locked||s.lockedGroups?.[e.group])fail('复合路径或所在图层已锁定。');validateCompoundV87(e);if(!g.panelMap[e.panelId])fail('复合路径绑定面板不存在。');return e;}
function put(s,g,e){assertCompoundV87(e,g);const next=clone(s);next.elements=next.elements.map(x=>x.id===e.id?e:x);next.selectedId=e.id;return next;}
function fresh(s,makeId=uid,used=new Set(s.elements.map(e=>e.id)),prefix='compound-'){for(let i=0;i<10;i++){const k=prefix+makeId();if(/^[A-Za-z0-9_-]{1,150}$/.test(k)&&!used.has(k)){used.add(k);return k;}}fail('无法生成新的复合/操作数标识。');}
function extractOperand(s,g,e){
 if(e.hidden||s.hiddenGroups?.marks||s.hiddenGroups?.[e.group]||e.locked||s.lockedGroups?.[e.group]||e.boxGroupV85)fail('操作数必须可见、解锁并取消现有编组。');
 if(isArtworkPathV86(e)){validateArtworkPathV86(e);if(!e.pathClosedV86)fail('开放路径不能布尔运算；请先闭合，原件保持不变。');if(!pathInsidePanelV86(e,g))fail('原操作数超出印刷面。');return{sourceId:e.id,sourceType:'native',label:e.label||'钢笔路径',paint:pathPaintV86(e.pathPaintV86,true),contours:[pathNodesPanelV86(e)]};}
 if(isCompoundPathV87(e)){if(e.compoundModeV87!=='flat')fail('实时复合路径请先展平副本，再作为二次布尔操作数。');assertCompoundV87(e,g);return{sourceId:e.id,sourceType:'flat',label:e.label||'展平复合路径',paint:pathPaintV86(e.compoundPaintV87,true),contours:resultPanel(e),flatStats:e.compoundFlatStatsV87};}
 fail('仅支持闭合原生印刷路径或展平复合路径（不接收图片、文字、CAD、开放/导入未节点化图形）。');
}
export function createCompoundV87(s,g,ids,{operation='subtract',baseId=null,makeId=uid}={}){
 if(!Array.isArray(ids)||new Set(ids).size<2||new Set(ids).size>BOOLEAN_MAX_OPERANDS_V87)fail('请选择2–12个独立的闭合印刷路径操作数。');
 const selection=new Set(ids),ordered=orderedElements(s.elements),selected=ordered.filter(e=>selection.has(e.id));if(selected.length!==selection.size)fail('选择中有失效对象。');
 if(new Set(selected.map(e=>e.panelId)).size!==1)fail('布尔运算仅在同一实际印刷面内，不能混合不同面。');
 const operands=selected.map(e=>extractOperand(s,g,e)),baseIndex=baseId?selected.findIndex(e=>e.id===baseId):0;if(baseIndex<0)fail('减去模式的基底对象未选择。');
 const item=normalPack({id:fresh(s,makeId),group:'marks',panelId:selected[0].panelId,label:'复合路径 · '+COMPOUND_OPERATIONS_V87[operation]},operands,{mode:'live',operation,baseIndex,style:operands[baseIndex].paint});assertCompoundV87(item,g);
 const next=clone(s),pos=ordered.findIndex(e=>e.id===selected[baseIndex].id),out=[];for(let i=0;i<ordered.length;i++){if(i===pos)out.push(item);if(!selection.has(ordered[i].id))out.push(clone(ordered[i]));}out.forEach((e,i)=>e.zIndex=i);next.elements=out;next.selectedId=item.id;return next;
}
export function changeCompoundOperationV87(s,g,id,operation,baseIndex=null){const e=editable(s,g,id);if(e.compoundModeV87!=='live')fail('展平副本不能改变布尔模式。');const next={...clone(e),compoundOperationV87:operation,compoundBaseV87:baseIndex??e.compoundBaseV87,label:'复合路径 · '+COMPOUND_OPERATIONS_V87[operation]};return put(s,g,next);}
export function moveCompoundOperandV87(s,g,id,index,dx,dy){
 const e=editable(s,g,id),operands=compoundOperandsPanelV87(e);if(!Number.isInteger(index)||!operands[index]||![dx,dy].every(Number.isFinite))fail('操作数或毫米位移无效。');
 operands[index].contours=mapContours(operands[index].contours,p=>add(p,[dx,dy]));
 return put(s,g,repack(e,operands,{mode:'live',operation:e.compoundOperationV87,baseIndex:e.compoundBaseV87,style:e.compoundPaintV87}));
}
export function setCompoundPaintV87(s,g,id,paint){
 const e=editable(s,g,id),style=pathPaintV86({...e.compoundPaintV87,...paint},true),live=e.compoundModeV87==='live';
 return put(s,g,repack(e,live?compoundOperandsPanelV87(e):resultPanel(e),{mode:e.compoundModeV87,operation:e.compoundOperationV87,baseIndex:e.compoundBaseV87,style,flatStats:e.compoundFlatStatsV87}));
}
export function scaleCompoundPaintV87(e,factor){
 e.compoundPaintV87={...e.compoundPaintV87,strokeWidth:round(e.compoundPaintV87.strokeWidth*factor)};
 if(e.compoundModeV87==='live')e.compoundOperandsV87=e.compoundOperandsV87.map(o=>({...o,paint:{...o.paint,strokeWidth:round(o.paint.strokeWidth*factor)}}));return e;
}
export function transformCompoundV87(s,g,id,{x,y,r,scale=1}={}){
 const e=editable(s,g,id);if(![x??e.x,y??e.y,r??e.r,scale].every(Number.isFinite)||scale<=0||scale>100)fail('复合路径物理变换无效。');
 const n=clone(e);n.x=round(x??e.x);n.y=round(y??e.y);n.r=round((((r??e.r??0)%360)+540)%360-180);n.w=round(n.w*scale);n.h=round(n.h*scale);scaleCompoundPaintV87(n,scale);return put(s,g,n);
}
export function flattenCompoundDuplicateV87(s,g,id,{makeId=uid}={}){
 const e=editable(s,g,id);if(e.compoundModeV87!=='live')fail('当前已是展平复合路径。');if(s.elements.length>=500)fail('项目图文对象最多500个。');
 const result=compoundResultV87(e),base={...clone(e),id:fresh(s,makeId),label:'展平副本 · '+COMPOUND_OPERATIONS_V87[e.compoundOperationV87]};delete base.boxGroupV85;delete base.zIndex;
 const flattened=normalPack(base,resultPanel(e),{mode:'flat',style:e.compoundPaintV87,flatStats:result.stats});assertCompoundV87(flattened,g);const next=clone(s),order=orderedElements(next.elements),i=order.findIndex(x=>x.id===id);order.splice(i+1,0,flattened);order.forEach((v,k)=>v.zIndex=k);next.elements=order;next.selectedId=flattened.id;return next;
}
export function restoreCompoundOperandsV87(s,g,id,{makeId=uid}={}){
 const e=editable(s,g,id),ops=compoundOperandsPanelV87(e);if(s.elements.length-1+ops.length>500)fail('还原后将超出500个图文对象。');
 const used=new Set(s.elements.filter(x=>x.id!==id).map(x=>x.id)),restored=[];
 for(const o of ops){let newId=o.sourceId;if(!/^[A-Za-z0-9_-]{1,200}$/.test(newId)||used.has(newId))newId=fresh(s,makeId,used,'path-');else used.add(newId);
  const base={id:newId,group:'marks',panelId:e.panelId,label:o.label,locked:false,...(e.boxGroupV85?{boxGroupV85:e.boxGroupV85}:{})};
  let item;if(o.sourceType==='native'){item=packArtworkPathV86(base,o.contours[0],{closed:true,style:o.paint});if(!pathInsidePanelV86(item,g))fail('还原后路径超出面板。');}else{item=normalPack(base,o.contours,{mode:'flat',style:o.paint,flatStats:o.flatStats});assertCompoundV87(item,g);}restored.push(item);
 }
 const next=clone(s),order=orderedElements(next.elements),i=order.findIndex(x=>x.id===id);order.splice(i,1,...restored);order.forEach((x,i)=>x.zIndex=i);next.elements=order;next.selectedId=restored[0].id;return next;
}
function commands(contours,convert=q=>q){const out=[];for(const c of contours){out.push({op:'M',p:convert(c[0].p)});for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];if(same(a.p,a.out)&&same(b.p,b.in)){if(i<c.length-1)out.push({op:'L',p:convert(b.p)});}else out.push({op:'C',c1:convert(a.out),c2:convert(b.in),p:convert(b.p)});}out.push({op:'Z'});}return out;}
export function compoundPathCommandsV87(e,g,{space='document'}={}){const result=compoundResultV87(e),p=g?.panelMap?.[e.panelId];if(space==='document'&&!p)fail('复合路径绑定面不存在。');return commands(result.contours,q=>space==='object'?q:space==='panel'?localToPanel(q,e):add(localToPanel(q,e),[p.x,p.y]));}
export function compoundOperandSvgD87(o,panel){return pathCommandsSvgV86(commands(o.contours,q=>add(q,[panel.x,panel.y])));}
export function compoundPathSvgV87(e,g,{interactive=false}={}){
 assertCompoundV87(e,g);const p=g.panelMap[e.panelId],d=pathCommandsSvgV86(compoundPathCommandsV87(e,g,{space:'object'})),s=pathPaintV86(e.compoundPaintV87,true),attrs=interactive?' data-element-id="'+esc(e.id)+'" class="element-hit"':'';
 return '<g data-artwork-compound-v87="'+esc(e.id)+'" transform="translate('+fmt(p.x+e.x)+' '+fmt(p.y+e.y)+') rotate('+fmt(e.r||0)+' '+fmt(e.w/2)+' '+fmt(e.h/2)+')"'+attrs+'><path data-v87-ink="true" d="'+d+'" fill="'+s.fill+'" fill-rule="evenodd" stroke="'+s.stroke+'" stroke-width="'+fmt(s.strokeWidth)+'" stroke-linecap="round" stroke-linejoin="round"/>'+(interactive?'<path class="ui-only" d="'+d+'" fill="none" stroke="transparent" stroke-width="'+fmt(Math.max(2.5,s.strokeWidth))+'" pointer-events="stroke"/>':'')+'</g>';
}
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
export function compoundPathPdfV87(e,g,{colorCommand=null}={}){
 assertCompoundV87(e,g);const s=pathPaintV86(e.compoundPaintV87,true),fill=s.fill!=='none',stroke=s.stroke!=='none',f=n=>Number(n).toFixed(5),pt=72/25.4,coord=q=>f(q[0]*pt)+' '+f((g.height-q[1])*pt),color=(c,st)=>colorCommand?colorCommand(rgb(c),st):rgb(c).map(f).join(' ')+' '+(st?'RG':'rg'),cmd=['q','% BoxStudio V87 compound artwork '+String(e.id||'').replace(/[^a-zA-Z0-9_-]/g,'-')];
 if(fill)cmd.push(color(s.fill,false));if(stroke)cmd.push(color(s.stroke,true),f(s.strokeWidth*pt)+' w','1 J 1 j [] 0 d');for(const c of compoundPathCommandsV87(e,g))cmd.push(c.op==='Z'?'h':c.op==='C'?coord(c.c1)+' '+coord(c.c2)+' '+coord(c.p)+' c':coord(c.p)+' '+(c.op==='M'?'m':'l'));cmd.push(fill&&stroke?'B*':fill?'f*':'S','Q');return cmd;
}
export function compoundPathPlanV87(e,g){assertCompoundV87(e,g);const q=[[0,0],[e.w,0],[e.w,e.h],[0,e.h]].map(p=>localToPanel(p,e)),b={minX:Math.min(...q.map(p=>p[0])),minY:Math.min(...q.map(p=>p[1])),maxX:Math.max(...q.map(p=>p[0])),maxY:Math.max(...q.map(p=>p[1]))};return{type:COMPOUND_TYPE_V87,bounds:b,x:e.x,y:e.y,w:e.w,h:e.h,r:e.r||0,path:compoundPathCommandsV87(e,g,{space:'panel'}),closed:true,paint:pathPaintV86(e.compoundPaintV87,true),source:e.id,zIndex:Number(e.zIndex)||0};}
export function paintCompoundPathV87(ctx,command,sx=1,sy=1){return paintArtworkPathV86(ctx,command,sx,sy);}
export function compoundContainsPanelPointV87(e,p){return resultPanel(e).reduce((inside,c)=>inside!==insidePolygonV87(p,flattenClosedContourV87(c)),false);}
export function compoundProductionIssuesV87(s,g){const paths=s.elements.filter(e=>visibleCompoundPathV87(e,s)),issues=[];let exact=0,approx=0;for(const e of paths)try{assertCompoundV87(e,g);const r=compoundResultV87(e);exact+=r.stats.exact;approx+=r.stats.approximated;}catch(error){issues.push({id:e.id,message:error.message});}return{paths,issues,exact,approx,live:paths.filter(e=>e.compoundModeV87==='live').length,flat:paths.filter(e=>e.compoundModeV87==='flat').length};}
export function assertCompoundsProductionV87(s,g){const r=compoundProductionIssuesV87(s,g);if(r.issues.length)fail('复合印刷路径预检失败：'+r.issues.map(e=>e.id+' · '+e.message).join('；'));return r;}
// Accessible starter geometry: exact rectangle and authored four-cubic ellipse.
export function rectangleNodesV87(x,y,w,h){if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)fail('矩形位置与尺寸无效。');return[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(pathCornerV86);}
export function ellipseNodesV87(cx,cy,rx,ry=rx){if(![cx,cy,rx,ry].every(Number.isFinite)||rx<=0||ry<=0)fail('椭圆半径或中心无效。');const k=.5522847498307936,dx=rx*k,dy=ry*k;return[{kind:'smooth',p:[cx+rx,cy],in:[cx+rx,cy-dy],out:[cx+rx,cy+dy]},{kind:'smooth',p:[cx,cy+ry],in:[cx+dx,cy+ry],out:[cx-dx,cy+ry]},{kind:'smooth',p:[cx-rx,cy],in:[cx-rx,cy+dy],out:[cx-rx,cy-dy]},{kind:'smooth',p:[cx,cy-ry],in:[cx-dx,cy-ry],out:[cx+dx,cy-ry]}];}
