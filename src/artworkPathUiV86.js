import {createPrecisionPathNodesUiV103} from './precisionPathNodesUiV103.js';
import {panelForPoint} from './geometry.js';
import {PATH_PAINT_V86,MAX_PATH_NODES_V86,isArtworkPathV86,visibleArtworkPathV86,pathCornerV86,pathNodesPanelV86,draftPathSvgV86,artworkPathSvgV86,createArtworkPathV86,moveArtworkPathPointV86,editArtworkPathNodeV86,setArtworkPathPaintV86,setArtworkPathClosedV86,setArtworkPathNodeKindV86,insertArtworkPathNodeV86,removeArtworkPathNodeV86,transformArtworkPathV86} from './artworkPathV86.js';
import {guidesV85,isLockedV85} from './boxGroupsV85.js';
import {placementGuidesV82} from './snapPlacementV82.js';
import {scopeLabelV84} from './boxEditingV84.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(Number(n).toFixed(4));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,n)=>[a[0]*n,a[1]*n],distance=(a,b)=>Math.hypot(...sub(a,b)),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const point=(svg,e)=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return[q.x,q.y];};
const actualPoint=(p,panel)=>add(p,[panel.x,panel.y]);
const localPoint=(p,panel)=>sub(p,[panel.x,panel.y]);
const midpoint=(a,b)=>{if(distance(a.p,a.out)<1e-6&&distance(b.p,b.in)<1e-6)return mix(a.p,b.p,.5);const p01=mix(a.p,a.out,.5),p12=mix(a.out,b.in,.5),p23=mix(b.in,b.p,.5);return mix(mix(p01,p12,.5),mix(p12,p23,.5),.5);};
export function createArtworkPathUiV86(api){
 let mode='select',project='',pathId=null,index=0,panelId=null,nodes=[],gesture=null;
 const state=()=>api.state(),geo=()=>api.geometry(),find=(s=state())=>s.elements.find(e=>e.id===s.selectedId),path=()=>{const e=find();return isArtworkPathV86(e)?e:null;};
 const canEdit=()=>{const e=path(),s=state();return !!(visibleArtworkPathV86(e,s)&&!isLockedV85(s,e)&&!api.groupActive());};
 const batch=createPrecisionPathNodesUiV103({state,geo,path,index:()=>index,can:canEdit,activate:()=>{if(mode!=='nodes')startNodes();},redraw:()=>draw(document.querySelector('#designSvg')),commit});
 function reset(){batch.clear();mode='select';panelId=null;nodes=[];gesture=null;pathId=null;index=0;}
 function sync(){
  const s=state(),key=(s.projectId||s.projectName||'')+'|'+s.structure.template;
  if(project!==key||!api.active()){reset();project=key;return;}
  const e=path();batch.sync(e);if(mode==='nodes'&&(!canEdit()||e?.id!==pathId)){mode='select';gesture=null;}
  if(e?.id!==pathId){pathId=e?.id||null;index=0;}if(e?.pathNodesV86?.length)index=Math.max(0,Math.min(index,e.pathNodesV86.length-1));
 }
 function status(message){api.status(message);const e=document.querySelector('[data-v86-error]');if(e)e.textContent=message;}
 function updateToolbar(){const row=document.querySelector('.v86-path-toolbar');if(!row)return;
  row.querySelector('[data-v86-pen]').setAttribute('aria-pressed',String(mode==='pen'));row.querySelector('[data-v86-edit]').setAttribute('aria-pressed',String(mode==='nodes'));row.querySelector('[data-v86-edit]').disabled=!canEdit();
  const finish=row.querySelector('[data-v86-finish="open"]'),close=row.querySelector('[data-v86-finish="closed"]'),cancel=row.querySelector('[data-v86-cancel]');for(const e of [finish,close])e.hidden=mode!=='pen';finish.disabled=nodes.length<2;close.disabled=nodes.length<3;cancel.hidden=mode==='select';
  row.querySelector('[data-v86-status]').textContent=mode==='pen'?(panelId?scopeLabelV84(geo().panelMap[panelId])+' · '+nodes.length+' 节点':'先点击实际印刷面')+' · 点击/拖出切线':mode==='nodes'?'节点 '+(index+1)+' · 拖锚点/控制点，菱形插入':'面内真实 Bézier 矢量 · 非刀线';
 }
 function toolbar(){return '<div class="v84-box-tool-row v86-path-toolbar" aria-label="原生印刷路径"><button data-v86-pen aria-pressed="'+String(mode==='pen')+'" title="点击创建锚点，按住拖动生成双侧切线；首点决定实际印刷面">钢笔路径</button><button data-v86-edit aria-pressed="'+String(mode==='nodes')+'" '+(!canEdit()?'disabled':'')+' title="选择未锁定的面内路径后，编辑其锚点与三次 Bézier 控制点">节点编辑</button><button data-v86-finish="open" '+(mode!=='pen'?'hidden':'')+'>完成开放</button><button data-v86-finish="closed" '+(mode!=='pen'?'hidden':'')+'>闭合路径</button><button data-v86-cancel '+(mode==='select'?'hidden':'')+'>'+ (mode==='pen'?'取消钢笔':'退出节点')+'</button><span data-v86-status></span></div>';}
 function startPen(){api.cancelCompound?.();api.clearPicking();mode='pen';nodes=[];panelId=null;gesture=null;status('钢笔：点击创建角点，按住拖动生成平滑切线。首点决定印刷面；闭合至少3节点。');updateToolbar();draw(document.querySelector('#designSvg'));}
 function startNodes(){if(!canEdit()){status('请先选择未锁定的单个面内路径；编组请进入组内编辑。');return;}api.cancelCompound?.();api.clearPicking();mode='nodes';pathId=path().id;index=0;nodes=[];panelId=null;updateToolbar();draw(document.querySelector('#designSvg'));updateFields();}
 function cancel({silent=false}={}){if(mode==='select'&&!gesture)return false;reset();sync();updateToolbar();draw(document.querySelector('#designSvg'));if(!silent)status('已退出路径工具，未提交草稿已取消。');return true;}
 function commit(next,msg){api.commit(next);updateToolbar();status(msg);}
 function safely(fn){try{return fn();}catch(error){status(error.message);return null;}}
 function finish(closed){
  if(mode!=='pen')return false;
  return safely(()=>{const next=createArtworkPathV86(state(),geo(),panelId,nodes,{closed,style:{...PATH_PAINT_V86,fill:closed?PATH_PAINT_V86.fill:'none'},id:'path-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36))});mode='select';panelId=null;nodes=[];gesture=null;pathId=next.selectedId;index=0;commit(next,closed?'已创建闭合印刷路径，可继续编辑节点与填描。':'已创建开放印刷路径；仅描边，不产生隐式闭合。');return true;});
 }
 function snapPoint(raw,panel,svg,e){
  const s=state(),g=geo(),point=[...raw],found=[];if(e.altKey||s.smartGuidesV77===false)return{point,found};const m=svg.getScreenCTM(),tol=m?6/Math.hypot(m.a,m.b):1.2,rs=s.boxGuideSnapV85===false?[]:guidesV85(s,g);
  for(const [axis,k] of [['x',0],['y',1]]){let best=null;for(const q of rs)if(q.axis===axis&&Math.abs(q.value-raw[k])<=tol&&(!best||Math.abs(q.value-raw[k])<Math.abs(best.value-raw[k])))best=q;if(best){point[k]=best.value;found.push({axis,kind:'align',value:point[k]});}}
  return{point,found};
 }
 function draw(svg,s=state(),{extra=null,guides=[]}={}){
  if(!svg)return;svg.dataset.v86Mode=mode;svg.querySelector('[data-v86-path-overlay]')?.remove();svg.querySelector('[data-v86-snap]')?.remove();if(mode==='select')return;const g=geo(),m=svg.getScreenCTM(),size=Math.max(.25,7/(m?Math.hypot(m.a,m.b):1)),items=[];
  const dot=(q,k,i,selected=false)=>'<rect data-v86-node-index="'+i+'" data-v86-point="'+k+'" x="'+(q[0]-size/2)+'" y="'+(q[1]-size/2)+'" width="'+size+'" height="'+size+'" fill="'+(selected?'#2d64de':'white')+'" stroke="#2d64de" stroke-width="1.4" vector-effect="non-scaling-stroke" pointer-events="all" style="cursor:move"/>';
  function handles(node,i,shift,editable=true){const p=actualPoint(node.p,shift);for(const part of ['in','out']){const q=actualPoint(node[part],shift);if(distance(q,p)<size*.3)continue;items.push('<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="#208b98" stroke-width="1.3" vector-effect="non-scaling-stroke"/>','<circle '+(editable?'data-v86-node-index="'+i+'" data-v86-point="'+part+'" pointer-events="all" style="cursor:crosshair"':'')+' cx="'+q[0]+'" cy="'+q[1]+'" r="'+size*.46+'" fill="white" stroke="#208b98" stroke-width="1.4" vector-effect="non-scaling-stroke"/>');}}
  if(mode==='pen'&&panelId&&g.panelMap[panelId]){
   const panel=g.panelMap[panelId],list=[...nodes,...(extra?[extra]:[])],global=list.map(n=>({p:actualPoint(n.p,panel),in:actualPoint(n.in,panel),out:actualPoint(n.out,panel),kind:n.kind}));
   if(global.length>1)items.push('<path data-v86-draft-ink d="'+draftPathSvgV86(global)+'" fill="none" stroke="#2d64de" stroke-width="1.8" vector-effect="non-scaling-stroke"/>');
   list.forEach((node,i)=>{if(i===list.length-1)handles(node,i,panel,false);const q=actualPoint(node.p,panel);items.push('<rect data-v86-pen-anchor="'+i+'" x="'+(q[0]-size/2)+'" y="'+(q[1]-size/2)+'" width="'+size+'" height="'+size+'" rx="'+size*.12+'" fill="'+(i===0?'#2d64de':'white')+'" stroke="#2d64de" stroke-width="1.4" vector-effect="non-scaling-stroke"/>');});
  }else if(mode==='nodes'){
   const e=s.elements.find(e=>e.id===pathId);if(!e||!g.panelMap[e.panelId])return;
   const panel=g.panelMap[e.panelId];let list;try{list=pathNodesPanelV86(e);}catch(error){status(error.message);return;}
   const global=list.map(n=>({p:actualPoint(n.p,panel),in:actualPoint(n.in,panel),out:actualPoint(n.out,panel),kind:n.kind}));
   items.push('<path d="'+draftPathSvgV86(global,e.pathClosedV86)+'" fill="none" stroke="#2d64de" stroke-width="1.5" stroke-dasharray="4 2" vector-effect="non-scaling-stroke"/>');
   items.push(batch.overlay(e,panel,size));if(list[index]&&batch.has(index))handles(list[index],index,panel);for(let i=0;i<(e.pathClosedV86?list.length:list.length-1);i++){
    const q=actualPoint(midpoint(list[i],list[(i+1)%list.length]),panel),r=size*.42;
    items.push('<path data-v86-insert-at="'+i+'" d="M '+q[0]+' '+(q[1]-r)+' L '+(q[0]+r)+' '+q[1]+' '+q[0]+' '+(q[1]+r)+' '+(q[0]-r)+' '+q[1]+' Z" fill="#edf7ff" stroke="#3987b8" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="all" style="cursor:copy"/>');
   }
   list.forEach((node,i)=>items.push(dot(actualPoint(node.p,panel),'p',i,batch.has(i))));
  }
  if(items.length)svg.insertAdjacentHTML('beforeend','<g data-v86-path-overlay class="ui-only" aria-hidden="true" pointer-events="none">'+items.join('')+'</g>');
  if(guides.length)svg.insertAdjacentHTML('beforeend',placementGuidesV82(guides,g.width,g.height).replace('class="ui-only','data-v86-snap class="ui-only'));
 }
 function updateFields(){const form=document.querySelector('[data-v86-node-form]'),e=path();if(!form||!e)return;try{const list=pathNodesPanelV86(e),node=list[index];if(!node)return;form.elements.node.value=String(index);for(const key of ['p','in','out'])for(let i=0;i<2;i++)form.elements[key+(i?'y':'x')].value=fmt(node[key][i]);form.elements.kind.value=node.kind;form.querySelector('[data-v86-node-insert]').disabled=!e.pathClosedV86&&index===list.length-1;form.querySelector('[data-v86-node-delete]').disabled=list.length<=(e.pathClosedV86?3:2);}catch{} }
 function replacePath(svg,s){const e=s.elements.find(e=>e.id===pathId),node=svg.querySelector('[data-artwork-path-v86="'+CSS.escape(pathId)+'"]');if(e&&node)node.outerHTML=artworkPathSvgV86(e,geo(),{interactive:true});}
 function bind(svg){
  const t=document.querySelector('.v86-path-toolbar');if(!t||!svg||!api.active())return;sync();updateToolbar();draw(svg);t.querySelector('[data-v86-pen]').onclick=()=>mode==='pen'?cancel():startPen();t.querySelector('[data-v86-edit]').onclick=()=>mode==='nodes'?cancel():startNodes();t.querySelector('[data-v86-cancel]').onclick=()=>cancel();t.querySelector('[data-v86-finish="open"]').onclick=()=>finish(false);t.querySelector('[data-v86-finish="closed"]').onclick=()=>finish(true);bindProperties();
  if(svg.dataset.v86Bound)return;svg.dataset.v86Bound='true';
  svg.addEventListener('pointerdown',e=>{
   if(!['pen','nodes'].includes(mode)||e.button!==0||api.picking())return;e.preventDefault();e.stopImmediatePropagation();const g=geo(),raw=point(svg,e);
   if(mode==='pen'){
    if(nodes.length>=MAX_PATH_NODES_V86){status('最多128节点，请完成当前路径。');return;}
    if(!panelId){const p=panelForPoint(g,raw[0],raw[1],true);if(!p||p.kind==='glue'||/^glue/i.test(p.id)){status('请选择实际印刷面，而非粘口或刀版外。');return;}panelId=p.id;}
    const p=g.panelMap[panelId],hit=panelForPoint(g,raw[0],raw[1],true);if(!p||hit?.id!==panelId){status('一个独立路径仅在首选的实际印刷面内创建；跨面连续图稿请使用整版连续。');return;}
    const {point:q,found}=snapPoint(raw,p,svg,e),local=localPoint(q,p),scale=Math.hypot(svg.getScreenCTM().a,svg.getScreenCTM().b);
    if(nodes.length>=3&&distance(local,nodes[0].p)*scale<=10){finish(true);return;}
    if(nodes.length&&distance(local,nodes.at(-1).p)*scale<3){status('相邻锚点太近，请拉开距离。');return;}
    gesture={type:'pen',pointer:e.pointerId,start:local,node:pathCornerV86(local),panelId,found,delta:false};try{svg.setPointerCapture(e.pointerId);}catch{}draw(svg,state(),{extra:gesture.node,guides:found});return;
   }
   if(!canEdit()){cancel();return;}
   const insertion=e.target.closest?.('[data-v86-insert-at]');if(insertion){const i=Number(insertion.dataset.v86InsertAt);safely(()=>{const next=insertArtworkPathNodeV86(state(),g,pathId,i,.5);index=i+1;commit(next,'已在原曲线上插入节点；保留原 Bézier 形状。');});return;}
   const hit=e.target.closest?.('[data-v86-node-index]');if(!hit){status('节点模式：点击/拖动方形锚点或圆形切线控制点；退出后选择其他对象。');return;}
   index=Number(hit.dataset.v86NodeIndex);const part=hit.dataset.v86Point;
   batch.select(index,{toggle:part==='p'&&e.shiftKey});if(part==='p'&&e.shiftKey){updateToolbar();updateFields();draw(svg);return;}const original=actualPoint(pathNodesPanelV86(path())[index][part],g.panelMap[path().panelId]);gesture={type:'node',pointer:e.pointerId,start:raw,original,base:structuredClone(state()),id:pathId,index,part,draft:null,moved:false};
   try{svg.setPointerCapture(e.pointerId);}catch{}updateToolbar();updateFields();draw(svg);
  },true);
  svg.addEventListener('pointermove',e=>{
   const d=gesture;if(!d||d.pointer!==e.pointerId)return;e.stopImmediatePropagation();const g=geo(),raw=point(svg,e);
   if(d.type==='pen'){const p=g.panelMap[d.panelId],{point:q,found}=snapPoint(raw,p,svg,e),v=sub(localPoint(q,p),d.start),scale=Math.hypot(svg.getScreenCTM().a,svg.getScreenCTM().b);d.delta=distance(v,[0,0])*scale>=3;d.node=d.delta?{p:[...d.start],in:sub(d.start,v),out:add(d.start,v),kind:'smooth'}:pathCornerV86(d.start);draw(svg,state(),{extra:d.node,guides:found});return;}
   if(distance(raw,d.start)*Math.hypot(svg.getScreenCTM().a,svg.getScreenCTM().b)<2&&!d.moved)return;d.moved=true;
   try{const el=d.base.elements.find(x=>x.id===d.id),p=g.panelMap[el.panelId],desired=add(d.original,sub(raw,d.start)),{point:q,found}=snapPoint(desired,p,svg,e),next=moveArtworkPathPointV86(d.base,g,d.id,d.index,d.part,localPoint(q,p),{independent:e.altKey});d.draft=next;replacePath(svg,next);draw(svg,next,{guides:found});}catch(error){status(error.message);}
  },true);
  const end=e=>{
   const d=gesture;if(!d||d.pointer!==e.pointerId)return;e.stopImmediatePropagation();gesture=null;
   if(e.type==='pointercancel'){if(d.type==='node')api.refresh();else draw(svg);return;}
   if(d.type==='pen'){nodes.push(d.node);updateToolbar();draw(svg);status('已加入 '+nodes.length+' 节点。点击首点闭合，或使用完成按钮。');return;}
   if(d.moved&&d.draft)safely(()=>commit(d.draft,'节点编辑已提交一次，可撤销。'));else{updateFields();draw(svg);}
  };svg.addEventListener('pointerup',end,true);svg.addEventListener('pointercancel',end,true);
 }
 function properties(e,g){
  const locked=isLockedV85(state(),e),p=g.panelMap[e.panelId],s=e.pathPaintV86||PATH_PAINT_V86;let list;
  try{list=pathNodesPanelV86(e);}catch(error){return '<section class="panel-section"><h3>原生路径无效</h3><p>'+esc(error.message)+'</p></section>';}
  index=Math.min(index,list.length-1);const n=list[index],disabled=locked?'disabled':'';
  const pos=['x','y','r'].map((k,i)=>'<label>'+['面内 X · mm','面内 Y · mm','旋转 °'][i]+'<input name="'+k+'" type="number" step="any" value="'+fmt(e[k]||0)+'" required></label>').join('');
  const points=['p','in','out'].flatMap((k,i)=>[0,1].map(j=>'<label>'+['锚点','入控制点','出控制点'][i]+' '+(j?'Y':'X')+' · mm<input name="'+k+(j?'y':'x')+'" type="number" step="any" value="'+fmt(n[k][j])+'" required></label>')).join('');
  return '<section class="panel-section v86-path-properties" data-v86-properties><h3>印刷路径 · '+(e.pathClosedV86?'闭合':'开放')+'</h3><p class="muted tiny">'+esc(p?scopeLabelV84(p):e.panelId)+' · '+list.length+' 节点 · 原生三次 Bézier · '+fmt(e.w)+' × '+fmt(e.h)+' mm</p><div class="v86-actions"><button data-v86-panel-edit '+disabled+'>节点工具</button><button data-v86-lock>'+ (e.locked?'解锁':'锁定')+'</button><button data-v86-remove-path '+disabled+'>删除路径</button></div><form data-v86-transform><fieldset '+disabled+'><legend>毫米位置 / 等比缩放</legend><div class="v86-fields">'+pos+'<label>比例 %<input name="scale" type="number" min=".1" max="10000" step=".1" value="100" required></label></div><button type="submit">应用位置与缩放</button></fieldset></form><form data-v86-paint><fieldset '+disabled+'><legend>印刷填充与描边</legend><div class="v86-fields"><label class="v86-check"><input name="fillEnable" type="checkbox" '+(e.pathClosedV86&&s.fill!=='none'?'checked':'')+' '+(!e.pathClosedV86?'disabled':'')+'>填充 <input name="fill" type="color" value="'+(s.fill==='none'?'#4179c0':esc(s.fill))+'"></label><label class="v86-check"><input name="strokeEnable" type="checkbox" '+(s.stroke!=='none'?'checked':'')+'>描边 <input name="stroke" type="color" value="'+(s.stroke==='none'?'#163c63':esc(s.stroke))+'"></label><label>笔宽 mm<input name="strokeWidth" type="number" min=".05" max="20" step=".05" value="'+s.strokeWidth+'" required></label></div><button type="submit">应用填描</button><button type="button" data-v86-toggle-closed>'+ (e.pathClosedV86?'打开路径':'闭合路径')+'</button></fieldset></form>'+batch.panel(e,disabled)+'<form data-v86-node-form><fieldset '+disabled+'><legend>节点 · 面内绝对坐标</legend><div class="v86-fields"><label>节点序号<select name="node">'+list.map((_,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label><label>切线类型<select name="kind"><option value="corner" '+(n.kind==='corner'?'selected':'')+'>独立</option><option value="smooth" '+(n.kind==='smooth'?'selected':'')+'>对称</option></select></label>'+points+'</div><div class="v86-actions"><button type="submit">应用节点坐标</button><button type="button" data-v86-node-smooth>生成平滑切线</button><button type="button" data-v86-node-corner>转为角点</button><button type="button" data-v86-node-insert '+(!e.pathClosedV86&&index===list.length-1?'disabled':'')+'>在线段中插入</button><button type="button" data-v86-node-delete '+(list.length<=(e.pathClosedV86?3:2)?'disabled':'')+'>删除节点</button></div></fieldset></form><p class="muted tiny">路径不属于刀线。组内编辑可修改单个路径；同印刷面编组、复制、排序用上方图文工具。</p><p role="status" data-v86-error></p></section>';
 }
 function bindProperties(){
  const host=document.querySelector('[data-v86-properties]');if(!host)return;const e=path();if(!e)return;
  batch.bind(host);host.querySelector('[data-v86-panel-edit]').onclick=startNodes;
  host.querySelector('[data-v86-lock]').onclick=()=>safely(()=>{if(state().lockedGroups?.[e.group])throw new Error('所属图层已锁定。');const n=structuredClone(state()),x=n.elements.find(a=>a.id===e.id);x.locked=!x.locked;if(x.locked)cancel({silent:true});commit(n,x.locked?'已锁定路径。':'已解锁路径。');});
  host.querySelector('[data-v86-remove-path]').onclick=()=>safely(()=>{const n=api.deletePath(e.id);cancel({silent:true});commit(n,'已删除印刷路径。');});
  const transform=host.querySelector('[data-v86-transform]');transform.onsubmit=event=>{event.preventDefault();const f=new FormData(transform);safely(()=>commit(transformArtworkPathV86(state(),geo(),e.id,{x:Number(f.get('x')),y:Number(f.get('y')),r:Number(f.get('r')),scale:Number(f.get('scale'))/100}),'路径物理变换已提交。'));};
  const paint=host.querySelector('[data-v86-paint]');paint.onsubmit=event=>{event.preventDefault();const f=paint.elements;safely(()=>commit(setArtworkPathPaintV86(state(),geo(),e.id,{fill:f.fillEnable.checked?f.fill.value:'none',stroke:f.strokeEnable.checked?f.stroke.value:'none',strokeWidth:Number(f.strokeWidth.value)}),'已更新实际印刷填描和毫米笔宽。'));};
  host.querySelector('[data-v86-toggle-closed]').onclick=()=>safely(()=>commit(setArtworkPathClosedV86(state(),geo(),e.id,!e.pathClosedV86),e.pathClosedV86?'路径已打开（不填充）。':'路径已闭合。'));
  const form=host.querySelector('[data-v86-node-form]');form.elements.node.onchange=()=>{index=Number(form.elements.node.value);batch.select(index);if(canEdit()){mode='nodes';pathId=e.id;}updateFields();updateToolbar();draw(document.querySelector('#designSvg'));};
  form.onsubmit=event=>{event.preventDefault();safely(()=>{const f=form.elements,old=pathNodesPanelV86(path())[index],n={kind:f.kind.value,p:[Number(f.px.value),Number(f.py.value)],in:[Number(f.inx.value),Number(f.iny.value)],out:[Number(f.outx.value),Number(f.outy.value)]};
   // A plain anchor coordinate change translates its unchanged handles together.
   const delta=sub(n.p,old.p);for(const part of ['in','out'])if(distance(n[part],old[part])<.00015)n[part]=add(old[part],delta);
   commit(editArtworkPathNodeV86(state(),geo(),e.id,index,n),'精确节点坐标已应用。');});};
  form.querySelector('[data-v86-node-smooth]').onclick=()=>safely(()=>commit(setArtworkPathNodeKindV86(state(),geo(),e.id,index,'smooth'),'已生成平滑相切的双侧控制点。'));
  form.querySelector('[data-v86-node-corner]').onclick=()=>safely(()=>commit(setArtworkPathNodeKindV86(state(),geo(),e.id,index,'corner'),'已转换为角点。'));
  form.querySelector('[data-v86-node-insert]').onclick=()=>safely(()=>{const next=insertArtworkPathNodeV86(state(),geo(),e.id,index);index++;commit(next,'已插入节点并保持曲线形状。');});
  form.querySelector('[data-v86-node-delete]').onclick=()=>safely(()=>{const next=removeArtworkPathNodeV86(state(),geo(),e.id,index);index=Math.max(0,index-1);commit(next,'已删除节点并重新连接相邻节点。');});
 }
 function keyboard(event){if(mode==='select'||!api.active()||event.defaultPrevented||event.target?.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return false;
  if(event.key==='Escape'){event.preventDefault();cancel();return true;}if(mode==='pen'&&event.key==='Enter'){event.preventDefault();finish(event.shiftKey);return true;}if(mode==='pen'&&(event.key==='Backspace'||event.key==='Delete')){event.preventDefault();nodes.pop();if(!nodes.length)panelId=null;updateToolbar();draw(document.querySelector('#designSvg'));return true;}if(mode==='nodes'&&event.key==='Delete'){event.preventDefault();safely(()=>{const next=removeArtworkPathNodeV86(state(),geo(),pathId,index);index=Math.max(0,index-1);commit(next,'已删除节点。');});return true;}return false;}
 return{sync,toolbar,properties,bind,keyboard,cancel,mode:()=>mode};
}
