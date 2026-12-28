// Independent printed artwork, not CAD cut/crease geometry. The editable node model
// is normalized within its physical object box; all consumers use the same cubics.
import {pointInPolygon} from './geometry.js';
export const PATH_TYPE_V86='artwork-path-v86';
export const MAX_PATH_NODES_V86=128;
export const PATH_PAINT_V86=Object.freeze({fill:'#4179c0',stroke:'#163c63',strokeWidth:.7});
const fail=message=>{throw new Error(message);};
const round=n=>Math.round(n*1e8)/1e8||0;
const fmt=n=>Number(Number(n).toFixed(5));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const pvalid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const equal=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-7;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const clone=structuredClone;
const validColor=v=>typeof v==='string'&&(/^(?:#[0-9a-f]{6}|none)$/i.test(v));
const paint=el=>el.pathPaintV86;
export function pathPaintV86(value={},closed=true){
 const p={...PATH_PAINT_V86,...value};if(!validColor(p.fill)||!validColor(p.stroke)||!Number.isFinite(p.strokeWidth)||p.strokeWidth<.05||p.strokeWidth>20)fail('填充/描边必须为 6 位颜色或无；笔宽 0.05–20 mm。');
 p.fill=p.fill.toLowerCase();p.stroke=p.stroke.toLowerCase();p.strokeWidth=round(p.strokeWidth);
 if(p.stroke==='none'&&(!closed||p.fill==='none'))fail('开放路径需要描边；闭合路径至少保留填充或描边。');return p;
}
export function isArtworkPathV86(e){return e?.type===PATH_TYPE_V86;}
export function visibleArtworkPathV86(e,state){return isArtworkPathV86(e)&&!e.hidden&&!state.hiddenGroups?.marks&&!state.hiddenGroups?.[e.group];}
function validateNodes(nodes,closed){
 if(!Array.isArray(nodes)||nodes.length<(closed?3:2)||nodes.length>MAX_PATH_NODES_V86||nodes.some(n=>!n||!['corner','smooth'].includes(n.kind)||![n.p,n.in,n.out].every(pvalid)))fail('路径需要有效节点：开放至少2个，闭合至少3个，最多128个。');
 const segs=closed?nodes.length:nodes.length-1;
 for(let i=0;i<segs;i++){const a=nodes[i],b=nodes[(i+1)%nodes.length];if(equal(a.p,b.p))fail('相邻锚点不可重合。');}
 return nodes;
}
export function validateArtworkPathV86(e){
 if(!isArtworkPathV86(e)||typeof e.pathClosedV86!=='boolean'||!e.pathPaintV86||![e.x,e.y,e.w,e.h,e.r??0].every(Number.isFinite)||e.w<3.9999||e.h<3.9999||e.w>1e5||e.h>1e5)fail('印刷路径对象尺寸或数据格式无效。');
 const p=pathPaintV86(e.pathPaintV86,e.pathClosedV86),nodes=validateNodes(e.pathNodesV86,e.pathClosedV86),pad=p.stroke==='none'?0:p.strokeWidth/2;
 for(const n of nodes)for(const q of [n.p,n.in,n.out])if(q[0]<-1e-7||q[0]>1+1e-7||q[1]<-1e-7||q[1]>1+1e-7||q[0]*e.w<pad-.0002||(1-q[0])*e.w<pad-.0002||q[1]*e.h<pad-.0002||(1-q[1])*e.h<pad-.0002)fail('路径控制点或描边超出对象物理边界。');
 return e;
}
function rotateLocal(q,e){const a=(e.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=q[0]-e.w/2,y=q[1]-e.h/2;return[e.x+e.w/2+c*x-s*y,e.y+e.h/2+s*x+c*y];}
function objectPoint(q,e){return[q[0]*e.w,q[1]*e.h];}
function panelPoint(q,e){return rotateLocal(objectPoint(q,e),e);}
function boxCorners(e,p){return[[0,0],[e.w,0],[e.w,e.h],[0,e.h]].map(q=>add(rotateLocal(q,e),[p.x,p.y]));}
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
function segmentInside(a,b,polygon){
 const d=sub(b,a),ts=[0,1];
 for(let i=0;i<polygon.length;i++){
  const c=polygon[i],v=sub(polygon[(i+1)%polygon.length],c),det=cross(d,v),offset=sub(c,a);if(Math.abs(det)<1e-10)continue;
  const t=cross(offset,v)/det,u=cross(offset,d)/det;if(t>0&&t<1&&u>=-1e-8&&u<=1+1e-8)ts.push(t);
 }
 ts.sort((a,b)=>a-b);return ts.slice(1).every((t,i)=>{const q=mix(a,b,(t+ts[i])/2);return pointInPolygon(q[0],q[1],polygon);});
}
export function pathInsidePanelV86(e,g){
 try{validateArtworkPathV86(e);}catch{return false;}
 const p=g?.panelMap?.[e.panelId];if(!p||p.kind==='glue'||/^glue/i.test(p.id))return false;
 const corners=boxCorners(e,p),poly=p.points?.length>=3?p.points:[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]];
 if(!corners.every(q=>pointInPolygon(q[0],q[1],poly)))return false;
 return corners.every((a,i)=>segmentInside(a,corners[(i+1)%corners.length],poly));
}
export function assertArtworkPathV86(e,g){validateArtworkPathV86(e);if(!pathInsidePanelV86(e,g))fail('路径控制点外接框或描边会越出原印刷面；未改变任何对象。');return e;}
export function pathNodesPanelV86(e){validateArtworkPathV86(e);return e.pathNodesV86.map(n=>({kind:n.kind,p:panelPoint(n.p,e),in:panelPoint(n.in,e),out:panelPoint(n.out,e)}));}
export function pathCornerV86(p){if(!pvalid(p))fail('节点坐标无效。');return{p:[...p],in:[...p],out:[...p],kind:'corner'};}
export function packArtworkPathV86(base,nodes,{closed=base.pathClosedV86??false,style=base.pathPaintV86||PATH_PAINT_V86}={}){
 if(typeof closed!=='boolean')fail('闭合状态无效。');validateNodes(nodes,closed);const p=pathPaintV86(style,closed);
 const pts=nodes.flatMap(n=>[n.p,n.in,n.out]),xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),pad=(p.stroke==='none'?0:p.strokeWidth/2)+.002,
  lo=[Math.min(...xs)-pad,Math.min(...ys)-pad],hi=[Math.max(...xs)+pad,Math.max(...ys)+pad],w=Math.max(4,hi[0]-lo[0]),h=Math.max(4,hi[1]-lo[1]),x=round((lo[0]+hi[0]-w)/2),y=round((lo[1]+hi[1]-h)/2),norm=q=>[round((q[0]-x)/w),round((q[1]-y)/h)];
 const e={...clone(base),type:PATH_TYPE_V86,x,y,w:round(w),h:round(h),r:0,pathClosedV86:closed,pathPaintV86:p,pathNodesV86:nodes.map(n=>({kind:n.kind,p:norm(n.p),in:norm(n.in),out:norm(n.out)}))};return validateArtworkPathV86(e);
}
// Refit the editable box in its existing oriented frame, then map the new
// center back to panel space. Node and paint edits never silently reset rotation.
export function repackArtworkPathV86(base,nodes,options={}){
 const r=base.r||0;if(Math.abs(r)<1e-9)return packArtworkPathV86(base,nodes,options);
 const center=[base.x+base.w/2,base.y+base.h/2],rotate=(q,angle)=>{const t=angle*Math.PI/180,c=Math.cos(t),sn=Math.sin(t),x=q[0]-center[0],y=q[1]-center[1];return[center[0]+c*x-sn*y,center[1]+sn*x+c*y];};
 const local=nodes.map(n=>({kind:n.kind,p:rotate(n.p,-r),in:rotate(n.in,-r),out:rotate(n.out,-r)})),next=packArtworkPathV86(base,local,options),xy=rotate([next.x+next.w/2,next.y+next.h/2],r);
 next.x=round(xy[0]-next.w/2);next.y=round(xy[1]-next.h/2);next.r=r;return validateArtworkPathV86(next);
}
function editable(s,g,id){
 const e=s.elements.find(e=>e.id===id);if(!visibleArtworkPathV86(e,s))fail('请选择一个可见的独立印刷路径。');if(e.locked||s.lockedGroups?.[e.group])fail('路径或所属图层已锁定，请先解锁。');validateArtworkPathV86(e);if(!g.panelMap[e.panelId])fail('路径印刷面不存在。');return e;
}
function put(s,g,e){assertArtworkPathV86(e,g);const n=clone(s);n.elements=n.elements.map(x=>x.id===e.id?e:x);n.selectedId=e.id;return n;}
export function createArtworkPathV86(s,g,panelId,nodes,{closed=false,style=PATH_PAINT_V86,id=globalThis.crypto.randomUUID()}={}){
 if(s.elements.length>=500)fail('项目最多500个图文对象。');if(s.elements.some(x=>x.id===id))fail('路径标识已存在。');
 const item=packArtworkPathV86({id,type:PATH_TYPE_V86,panelId,group:'marks',label:'钢笔路径'},nodes,{closed,style});assertArtworkPathV86(item,g);
 const next=clone(s);next.elements.push(item);next.selectedId=item.id;return next;
}
export function setArtworkPathPaintV86(s,g,id,style){const e=editable(s,g,id);return put(s,g,repackArtworkPathV86(e,pathNodesPanelV86(e),{style:{...paint(e),...style}}));}
export function setArtworkPathClosedV86(s,g,id,closed){const e=editable(s,g,id);return put(s,g,repackArtworkPathV86(e,pathNodesPanelV86(e),{closed}));}
function indexIn(nodes,index){if(!Number.isInteger(index)||index<0||index>=nodes.length)fail('请选择有效节点。');}
export function moveArtworkPathPointV86(s,g,id,index,part,target,{independent=false}={}){
 const e=editable(s,g,id),nodes=pathNodesPanelV86(e);indexIn(nodes,index);if(!pvalid(target)||!['p','in','out'].includes(part))fail('控制点坐标无效。');
 const n=nodes[index];if(part==='p'){const delta=sub(target,n.p);n.p=[...target];n.in=add(n.in,delta);n.out=add(n.out,delta);}
 else{n[part]=[...target];if(n.kind==='smooth'&&!independent){const other=part==='in'?'out':'in';n[other]=sub(mul(n.p,2),target);}if(independent)n.kind='corner';}
 return put(s,g,repackArtworkPathV86(e,nodes));
}
export function editArtworkPathNodeV86(s,g,id,index,node){
 const e=editable(s,g,id),nodes=pathNodesPanelV86(e);indexIn(nodes,index);nodes[index]=clone(node);return put(s,g,repackArtworkPathV86(e,nodes));
}
export function setArtworkPathNodeKindV86(s,g,id,index,kind){
 const e=editable(s,g,id),nodes=pathNodesPanelV86(e);indexIn(nodes,index);if(!['corner','smooth'].includes(kind))fail('无效节点类型。');const n=nodes[index];
 if(kind==='corner'){n.kind='corner';n.in=[...n.p];n.out=[...n.p];}
 else{const a=index>0?nodes[index-1].p:e.pathClosedV86?nodes.at(-1).p:null,b=index<nodes.length-1?nodes[index+1].p:e.pathClosedV86?nodes[0].p:null,dir=a&&b?sub(b,a):a?sub(n.p,a):sub(b,n.p),length=Math.hypot(...dir),la=a?Math.hypot(...sub(n.p,a)):Infinity,lb=b?Math.hypot(...sub(n.p,b)):Infinity,m=Math.min(la,lb)/3;if(length<1e-7||!Number.isFinite(m)||m<1e-7)fail('无法从重合节点生成平滑切线。');const d=mul(dir,m/length);n.kind='smooth';n.in=sub(n.p,d);n.out=add(n.p,d);}
 return put(s,g,repackArtworkPathV86(e,nodes));
}
export function insertArtworkPathNodeV86(s,g,id,index,t=.5){
 const e=editable(s,g,id),nodes=pathNodesPanelV86(e);indexIn(nodes,index);if(!e.pathClosedV86&&index===nodes.length-1)fail('开放路径最后一个节点没有后续线段。');if(nodes.length>=MAX_PATH_NODES_V86||!Number.isFinite(t)||t<=.001||t>=.999)fail('路径节点上限或插入位置无效。');
 const a=nodes[index],b=nodes[(index+1)%nodes.length];let inserted;
 if(equal(a.p,a.out)&&equal(b.p,b.in))inserted=pathCornerV86(mix(a.p,b.p,t));
 else {const p01=mix(a.p,a.out,t),p12=mix(a.out,b.in,t),p23=mix(b.in,b.p,t),p012=mix(p01,p12,t),p123=mix(p12,p23,t),mid=mix(p012,p123,t);a.out=p01;b.in=p23;inserted={p:mid,in:p012,out:p123,kind:'smooth'};}
 nodes.splice(index+1,0,inserted);return put(s,g,repackArtworkPathV86(e,nodes));
}
export function removeArtworkPathNodeV86(s,g,id,index){
 const e=editable(s,g,id),nodes=pathNodesPanelV86(e);indexIn(nodes,index);if(nodes.length<=(e.pathClosedV86?3:2))fail('不能少于闭合3节点或开放2节点。');nodes.splice(index,1);return put(s,g,repackArtworkPathV86(e,nodes));
}
export function transformArtworkPathV86(s,g,id,{x,y,r,scale=1}={}){
 const e=editable(s,g,id);if(![x??e.x,y??e.y,r??e.r,scale].every(Number.isFinite)||scale<=0||scale>100)fail('路径变换数值无效。');
 const n=clone(e);n.x=round(x??e.x);n.y=round(y??e.y);n.r=round((((r??e.r??0)%360)+540)%360-180);n.w=round(n.w*scale);n.h=round(n.h*scale);n.pathPaintV86={...n.pathPaintV86,strokeWidth:round(n.pathPaintV86.strokeWidth*scale)};return put(s,g,n);
}
// Independent commands, used verbatim in SVG, PDF and Canvas; no polyline approximation.
function commandsFromNodes(nodes,closed){
 const ops=[{op:'M',p:nodes[0].p}];for(let i=0;i<(closed?nodes.length:nodes.length-1);i++){const a=nodes[i],b=nodes[(i+1)%nodes.length];
  if(equal(a.p,a.out)&&equal(b.p,b.in)) {if(!closed||i<nodes.length-1)ops.push({op:'L',p:b.p});}
  else ops.push({op:'C',c1:a.out,c2:b.in,p:b.p});
 }if(closed)ops.push({op:'Z'});return ops;
}
export function artworkPathCommandsV86(e,g,{absolute=true,space=absolute?'document':'panel'}={}){
 validateArtworkPathV86(e);const p=g?.panelMap?.[e.panelId];if(space==='document'&&!p)fail('路径所绑定的面板不存在。');
 const convert=q=>space==='object'?objectPoint(q,e):space==='panel'?panelPoint(q,e):add(panelPoint(q,e),[p.x,p.y]),nodes=e.pathNodesV86.map(n=>({kind:n.kind,p:convert(n.p),in:convert(n.in),out:convert(n.out)}));return commandsFromNodes(nodes,e.pathClosedV86);
}
export function pathCommandsSvgV86(ops){return ops.map(c=>c.op==='Z'?'Z':c.op==='C'?'C '+[...c.c1,...c.c2,...c.p].map(fmt).join(' '):c.op+' '+c.p.map(fmt).join(' ')).join(' ');}
export function draftPathSvgV86(nodes,closed=false){return nodes.length?pathCommandsSvgV86(commandsFromNodes(nodes,closed)):'';}
export function artworkPathSvgV86(e,g,{interactive=false}={}){
 assertArtworkPathV86(e,g);const p=g.panelMap[e.panelId],d=pathCommandsSvgV86(artworkPathCommandsV86(e,g,{space:'object'})),s=pathPaintV86(e.pathPaintV86,e.pathClosedV86),fill=e.pathClosedV86?s.fill:'none',attrs=interactive?' data-element-id="'+esc(e.id)+'" class="element-hit"':'';
 return '<g data-artwork-path-v86="'+esc(e.id)+'" transform="translate('+fmt(p.x+e.x)+' '+fmt(p.y+e.y)+') rotate('+fmt(e.r||0)+' '+fmt(e.w/2)+' '+fmt(e.h/2)+')"'+attrs+'><path data-v86-ink="true" d="'+d+'" fill="'+fill+'" stroke="'+s.stroke+'" stroke-width="'+fmt(s.strokeWidth)+'" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd"/>'+(interactive?'<path class="ui-only" d="'+d+'" fill="none" stroke="transparent" stroke-width="'+fmt(Math.max(2.5,s.strokeWidth))+'" pointer-events="stroke"/>':'')+'</g>';
}
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
export function artworkPathPdfV86(e,g,{colorCommand=null}={}){
 assertArtworkPathV86(e,g);const style=pathPaintV86(e.pathPaintV86,e.pathClosedV86),hasFill=e.pathClosedV86&&style.fill!=='none',hasStroke=style.stroke!=='none',pt=72/25.4,f=n=>Number(n).toFixed(5),coord=q=>f(q[0]*pt)+' '+f((g.height-q[1])*pt),
  color=(c,stroke)=>colorCommand?colorCommand(rgb(c),stroke):rgb(c).map(f).join(' ')+' '+(stroke?'RG':'rg'),ops=artworkPathCommandsV86(e,g),cmd=['q','% BoxStudio V86 native artwork path '+String(e.id||'').replace(/[^a-zA-Z0-9_-]/g,'-')];
 if(hasFill)cmd.push(color(style.fill,false));if(hasStroke)cmd.push(color(style.stroke,true),f(style.strokeWidth*pt)+' w','1 J 1 j [] 0 d');
 for(const c of ops)cmd.push(c.op==='Z'?'h':c.op==='C'?coord(c.c1)+' '+coord(c.c2)+' '+coord(c.p)+' c':coord(c.p)+' '+(c.op==='M'?'m':'l'));
 cmd.push(hasFill&&hasStroke?'B*':hasFill?'f*':'S','Q');return cmd;
}
export function artworkPathPlanV86(e,g){assertArtworkPathV86(e,g);const p=g.panelMap[e.panelId],corners=boxCorners(e,p).map(q=>sub(q,[p.x,p.y])),bounds={minX:Math.min(...corners.map(q=>q[0])),minY:Math.min(...corners.map(q=>q[1])),maxX:Math.max(...corners.map(q=>q[0])),maxY:Math.max(...corners.map(q=>q[1]))};return{bounds,type:'artwork-path-v86',x:e.x,y:e.y,w:e.w,h:e.h,r:e.r||0,path:artworkPathCommandsV86(e,g,{space:'panel'}),closed:e.pathClosedV86,paint:pathPaintV86(e.pathPaintV86,e.pathClosedV86),source:e.id,zIndex:Number(e.zIndex)||0};}
export function paintArtworkPathV86(ctx,command,sx=1,sy=1){const style=command.paint;if(!command.path?.length||!style)return;ctx.save();ctx.scale(sx,sy);ctx.beginPath();for(const c of command.path){if(c.op==='M')ctx.moveTo(...c.p);else if(c.op==='L')ctx.lineTo(...c.p);else if(c.op==='C')ctx.bezierCurveTo(...c.c1,...c.c2,...c.p);else if(c.op==='Z')ctx.closePath();}if(command.closed&&style.fill!=='none'){ctx.fillStyle=style.fill;ctx.fill('evenodd');}if(style.stroke!=='none'){ctx.strokeStyle=style.stroke;ctx.lineWidth=style.strokeWidth;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}ctx.restore();}
export function pathProductionIssuesV86(s,g){const paths=s.elements.filter(e=>visibleArtworkPathV86(e,s)),issues=[];for(const e of paths)try{assertArtworkPathV86(e,g);}catch(error){issues.push({id:e.id,message:error.message});}return{paths,closed:paths.filter(e=>e.pathClosedV86===true).length,open:paths.filter(e=>e.pathClosedV86===false).length,issues};}
export function assertPathsProductionV86(s,g){const r=pathProductionIssuesV86(s,g);if(r.issues.length)fail('原生印刷路径预检失败：'+r.issues.map(e=>e.id+' · '+e.message).join('；'));return r;}
