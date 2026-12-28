// Native personal icon draft tools. Overlay geometry is never persisted or
// emitted as artwork; all changes use the shared validated record model.
import {personalPathTopologyV98,movePersonalPathAnchorV98,movePersonalPathHandleV98,splitPersonalPathSegmentV98,deletePersonalPathAnchorV98,personalPathSegmentPointV98} from './personalPathNodesV98.js';
import {editPersonalIconV98,editPersonalIconPrimitiveOpsV98} from './personalIconEditV98.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>String(+Number(n).toFixed(6));
const clone=x=>structuredClone(x);
const svgNS='http://www.w3.org/2000/svg';
const createSvg=(tag,attrs)=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
export function vectorTabsV98(){return '<nav class="v98-vector-tabs" role="tablist" aria-label="图元编辑模式"><button type="button" role="tab" data-v98-mode="color" aria-selected="true">填充与描边</button><button type="button" role="tab" data-v98-mode="nodes" aria-selected="false">节点与曲线</button><button type="button" role="tab" data-v98-mode="layers" aria-selected="false">图元组织</button></nav>';}
export function vectorPanelsV98(){return `
 <section data-v98-node-panel hidden role="tabpanel" aria-label="原生节点和曲线编辑"><div class="v98-panel-intro"><b>直接选择</b><small>选取锚点或控制柄，支持拖动、方向键和精确毫米。Shift + 方向键 = 1 mm；方向键 = 0.1 mm。</small></div>
 <label>复合路径 / 子路径<select data-v98-subpath aria-label="选择原生子路径"></select></label>
 <div class="v98-node-summary" data-v98-node-summary aria-live="polite"></div>
 <label>锚点 / 控制柄<select data-v98-point aria-label="选择锚点或方向柄"></select></label>
 <form data-v98-point-form><div class="v98-two"><label>X · mm<input type="number" step="any" required data-v98-point-x aria-label="节点 X 毫米"></label><label>Y · mm<input type="number" step="any" required data-v98-point-y aria-label="节点 Y 毫米"></label></div><button type="submit" data-v98-point-apply>精确移动当前节点</button></form>
 <div class="v98-point-buttons"><button type="button" data-v98-nudge="left" aria-label="节点向左移动0.1毫米" title="← 0.1 mm">←</button><button type="button" data-v98-nudge="up" aria-label="节点向上移动0.1毫米" title="↑ 0.1 mm">↑</button><button type="button" data-v98-nudge="down" aria-label="节点向下移动0.1毫米" title="↓ 0.1 mm">↓</button><button type="button" data-v98-nudge="right" aria-label="节点向右移动0.1毫米" title="→ 0.1 mm">→</button></div>
 <fieldset><legend>增加节点（原曲线保持）</legend><label>线段 / 曲线<select data-v98-segment aria-label="选择要添加节点的线段"></select></label><label>分割参数 t (0–1)<input type="number" min=".01" max=".99" step=".01" value=".5" data-v98-split-t></label><button type="button" data-v98-split>在该位置加点</button></fieldset>
 <button type="button" data-v98-delete-anchor>删除选中锚点</button><small data-v98-delete-note class="v98-model-note">仅在几何模型允许的情况下删除，不移除整个子路径或填充洞。</small>
 <div class="v96-confirm" data-v98-node-delete-confirm hidden><b>确认删除选中锚点？</b><p>仅按允许的安全几何规则移除；不会拆分复合孔洞。</p><div><button type="button" data-v98-node-cancel>取消</button><button type="button" data-v98-node-confirm>确认删点</button></div></div>
 <small class="v98-model-note">坐标以此对象的实际图框左上角为原点。超出图框的控制柄可通过列表和数值操作。原图导入的近似误差说明仅适用于导入时图形；几何改变后不再冒用。</small></section>
 <section data-v98-layer-panel hidden role="tabpanel" aria-label="图元组织"><div class="v98-panel-intro"><b>原生绘制顺序</b><small>上方图元最后绘制（在最前）。复合路径含孔洞始终作为一个整体。勾选多个图元仅影响本次草稿操作。</small></div>
 <div class="v98-layer-summary"><strong data-v98-layer-count aria-live="polite"></strong><button type="button" data-v98-layer-all>全选</button><button type="button" data-v98-layer-clear>清除</button></div>
 <div data-v98-layer-list class="v98-layer-list" role="group" aria-label="可编辑原生图元列表"></div>
 <div class="v98-layer-commands" role="group" aria-label="调整图层顺序"><button type="button" data-v98-order="front" title="选中图元移到最前">置顶</button><button type="button" data-v98-order="up" title="选中图元向前一层">上移</button><button type="button" data-v98-order="down" title="选中图元向后一层">下移</button><button type="button" data-v98-order="back" title="选中图元移到最底">置底</button></div>
 <fieldset><legend>批量精确平移 / 复制</legend><div class="v98-two"><label>偏移 X · mm<input type="number" step="any" value="0.6" data-v98-offset-x aria-label="图元偏移 X 毫米"></label><label>偏移 Y · mm<input type="number" step="any" value="0.6" data-v98-offset-y aria-label="图元偏移 Y 毫米"></label></div><div class="v98-two"><button type="button" data-v98-layer-translate>平移所选</button><button type="button" data-v98-layer-duplicate>复制并偏移</button></div></fieldset>
 <button type="button" data-v98-layer-delete>删除选中图元</button><div class="v96-confirm" data-v98-layer-delete-confirm hidden><b data-v98-layer-delete-label></b><p>删除整条原生图元；至少保留一个。不会把孔洞单独涂填。</p><div><button type="button" data-v98-layer-cancel>取消</button><button type="button" data-v98-layer-confirm>确认删除</button></div></div>
 </section>`;}
export function makePersonalVectorToolsV98({dialog:d,proof,getDraft,getActive,isInvalid,setActive,replaceDraft,refresh,report,width,height}){
 const q=s=>d.querySelector(s),scale=Math.min(width,height),ox=(width-scale)/2,oy=(height-scale)/2;
 let mode='color',subId=null,pointId=null,segmentId=null,activeIndex=-1,selected=new Set([0]),drag=null,topology=null,pendingDelete=null,layerDelete=null;
 const nodePanel=q('[data-v98-node-panel]'),layerPanel=q('[data-v98-layer-panel]'),subSelect=q('[data-v98-subpath]'),pointSelect=q('[data-v98-point]'),segSelect=q('[data-v98-segment]');
 // Confirmation belongs to the persistent footer so no scroll position can place its actionable buttons beneath sticky controls.
 d.querySelector('.v97-paint-footer').append(q('[data-v98-node-delete-confirm]'),q('[data-v98-layer-delete-confirm]'));
 const normalized=(x,y)=>({x:(x-ox)/scale,y:(y-oy)/scale});
 const physical=p=>({x:ox+p.x*scale,y:oy+p.y*scale});
 const pointKey=(type,id)=>type+':'+String(id);
 function pathTopology(){return personalPathTopologyV98(getDraft().primitives[getActive()].ops);}
 function pointsOfSubpath(sub){return [
  ...topology.anchors.filter(a=>a.subpathIndex===sub.index).map(a=>({...a,kind:'anchor',key:pointKey('anchor',a.id)})),
  ...topology.handles.filter(h=>h.subpathIndex===sub.index).map(h=>({...h,kind:'handle',key:pointKey('handle',h.id)}))
 ];}
 function setOptions(el,rows,value,tag){const markup=rows.map((r,i)=>'<option value="'+esc(r.id)+'">'+esc(tag(r,i))+'</option>').join('');if(el.v98Markup!==markup){el.v98Markup=markup;el.innerHTML=markup;}el.value=value??'';el.disabled=!rows.length;}
 function currentSub(){return topology?.subpaths.find(s=>String(s.id)===String(subId));}
 function currentPoint(){const sub=currentSub();return sub&&pointsOfSubpath(sub).find(p=>p.key===pointId);}
 function closeConfirms(){pendingDelete=null;layerDelete=null;q('[data-v98-node-delete-confirm]').hidden=true;q('[data-v98-layer-delete-confirm]').hidden=true;}
 function reselectSub(){const sub=currentSub()||topology.subpaths[0];subId=sub.id;const pts=pointsOfSubpath(sub);if(!pts.some(p=>p.key===pointId))pointId=pts[0]?.key||null;const segs=topology.segments.filter(s=>s.subpathIndex===sub.index);if(!segs.some(s=>s.id===segmentId))segmentId=segs[0]?.id||null;}
 function pointDesc(p,i){return (p.kind==='anchor'?'锚点 '+(i+1):'控制柄 '+(p.role==='outgoing'?'出':'入'))+' · 命令 '+(p.opIndex+1);}
 function segmentDesc(s,i){return '段 '+(i+1)+' · '+(s.type==='C'?'三次 Bézier':s.type==='Z'?'闭合线':'直线')+(s.splittable?'':' · 不可分割');}
 function renderNodes(){
  topology=pathTopology();for(const el of nodePanel.querySelectorAll('button,select,input'))el.disabled=false;if(activeIndex!==getActive()){activeIndex=getActive();subId=pointId=segmentId=null;}reselectSub();
  const sub=currentSub(),pts=pointsOfSubpath(sub),segs=topology.segments.filter(s=>s.subpathIndex===sub.index);
  setOptions(subSelect,topology.subpaths,subId,(s,i)=>'子路径 '+(i+1)+' · '+(s.closed?'闭合':'开放'));setOptions(pointSelect,pts.map(p=>({...p,id:p.key})),pointId,pointDesc);setOptions(segSelect,segs,segmentId,segmentDesc);
  const point=currentPoint(),anchors=pts.filter(p=>p.kind==='anchor');
  q('[data-v98-node-summary]').textContent=topology.subpaths.length+' 条子路径 · 本子路径 '+(sub.closed?'闭合':'开放')+' · '+anchors.length+' 锚点 / '+(pts.length-anchors.length)+' 控制柄'+(anchors.length>160?' · 密集路径仅显示附近节点，可在列表精确选择':'');
  if(point){const pos=physical(point);q('[data-v98-point-x]').value=fmt(pos.x);q('[data-v98-point-y]').value=fmt(pos.y);}
  q('[data-v98-point-apply]').disabled=!point;
  q('[data-v98-delete-anchor]').disabled=!point||point.kind!=='anchor'||!point.deletable;
  q('[data-v98-delete-note]').textContent=point?.deletable?'此节点是冗余共线直线内点，可安全移除。':'仅允许删除冗余共线直线内点；端点、闭合起点和曲线节点不可删除。';
  q('[data-v98-split]').disabled=!segs.find(s=>s.id===segmentId)?.splittable;
  drawNodeOverlay(pts,point,sub);
 }
 function drawNodeOverlay(pts,point,sub){
  const overlay=createSvg('g',{'data-v98-overlay':'nodes','pointer-events':'none','aria-label':'非印刷节点辅助线'});proof.append(overlay);
  const px=Math.max(.01,Math.hypot(proof.getScreenCTM()?.a||1,proof.getScreenCTM()?.b||0)),dot=3.6/px,hit=(matchMedia('(pointer:coarse)').matches?13:8)/px;
  const visibleAnchors=pts.filter(p=>p.kind==='anchor'),dense=visibleAnchors.length>160,near=dense?new Set(visibleAnchors.slice(Math.max(0,visibleAnchors.findIndex(a=>a.id===(point?.anchorId??point?.id))-5),Math.max(0,visibleAnchors.findIndex(a=>a.id===(point?.anchorId??point?.id))-5)+11).map(a=>a.id)):null;
  const anchorsById=new Map(visibleAnchors.map(a=>[a.id,a]));
  const handles=pts.filter(h=>h.kind==='handle'&&(h.anchorId===(point?.anchorId??point?.id)||h.key===pointId));
  for(const h of handles){const a=anchorsById.get(h.anchorId);if(a){const p=physical(a),t=physical(h);overlay.append(createSvg('line',{x1:p.x,y1:p.y,x2:t.x,y2:t.y,stroke:'#315cda','stroke-width':1.2/px,'stroke-dasharray':`${3/px} ${2/px}`}));}}
  function appendNode(p){
   const pos=physical(p),selectedPoint=p.key===pointId,g=createSvg('g',{'data-v98-point-hit':p.key,'pointer-events':'all',tabindex:'0',role:'button','aria-label':(p.kind==='anchor'?'锚点 ':'控制柄 ')+fmt(pos.x)+', '+fmt(pos.y)+' 毫米','aria-pressed':String(selectedPoint),class:'v98-node-hit'});
   const title=createSvg('title',{});title.textContent=(p.kind==='anchor'?'锚点':'方向柄')+' '+fmt(pos.x)+', '+fmt(pos.y)+' mm · 拖动 / 方向键';g.append(title);
   g.append(createSvg('circle',{cx:pos.x,cy:pos.y,r:hit,fill:'transparent',stroke:'none'}));
   const size=selectedPoint?dot*1.25:dot,attrs={fill:selectedPoint?'#315cda':'#fff',stroke:'#315cda','stroke-width':1.5/px,'pointer-events':'none'};
   g.append(p.kind==='anchor'?createSvg('rect',{x:pos.x-size,y:pos.y-size,width:size*2,height:size*2,rx:0.8/px,...attrs}):createSvg('circle',{cx:pos.x,cy:pos.y,r:size,...attrs}));overlay.append(g);
  }
  const seg=topology.segments.find(s=>s.id===segmentId);try{const t=Number(q('[data-v98-split-t]').value);if(seg?.splittable&&t>0&&t<1){const p=physical(personalPathSegmentPointV98(getDraft().primitives[getActive()].ops,seg.id,t));overlay.append(createSvg('circle',{cx:p.x,cy:p.y,r:3.2/px,fill:'#f59e0b',stroke:'#fff','stroke-width':1/px,'pointer-events':'none'}));}}catch{}
  for(const a of visibleAnchors)if(!dense||near.has(a.id)||a.key===pointId)appendNode(a);
  for(const h of handles)appendNode(h);
 }
 function renderLayers(){
  const rows=getDraft().primitives;selected=new Set([...selected].filter(i=>i>=0&&i<rows.length));
  q('[data-v98-layer-count]').textContent='已选 '+selected.size+' / '+rows.length+' 图元';q('[data-v98-layer-all]').disabled=selected.size===rows.length;q('[data-v98-layer-clear]').disabled=!selected.size;
  const list=q('[data-v98-layer-list]');list.innerHTML=rows.map((p,i)=>({p,i})).reverse().map(({p,i})=>`<div class="v98-layer-item" data-v98-layer-row="${i}" data-selected="${selected.has(i)}"><label><input type="checkbox" data-v98-layer-check="${i}" ${selected.has(i)?'checked':''} aria-label="选择图元 ${i+1}"><span class="v98-layer-swatch" style="background:${p.fillColor||'transparent'};border-color:${p.strokeColor||'#a5aeba'}" aria-hidden="true"></span><span><b>图元 ${i+1}</b><small>${p.ops.length} 原生命令 · ${p.fillColor||'无填充'}${p.stroke?' / '+p.strokeColor:''}</small></span></label><button type="button" data-v98-layer-active="${i}" aria-label="编辑图元 ${i+1}" title="切换到该图元">定位</button></div>`).join('');
  list.querySelectorAll('[data-v98-layer-check]').forEach(el=>el.onchange=()=>toggleLayer(Number(el.dataset.v98LayerCheck),true));
  list.querySelectorAll('[data-v98-layer-active]').forEach(el=>el.onclick=()=>{const i=Number(el.dataset.v98LayerActive);selected=new Set([i]);closeConfirms();setActive(i);refresh();});
  for(const el of d.querySelectorAll('[data-v98-order],[data-v98-layer-translate],[data-v98-layer-duplicate],[data-v98-layer-delete]'))el.disabled=!selected.size||el.hasAttribute('data-v98-layer-delete')&&selected.size===rows.length;
  if(!q('[data-v97-isolate]').checked){const overlay=createSvg('g',{'data-v98-overlay':'layers','pointer-events':'none'});for(const path of proof.querySelectorAll('[data-v97-preview-path]'))if(selected.has(Number(path.dataset.v97PreviewPath))){overlay.append(createSvg('path',{d:path.getAttribute('d'),fill:'none',stroke:'#315cda','stroke-width':'1.5','stroke-dasharray':'4 3','vector-effect':'non-scaling-stroke'}));}proof.append(overlay);}
 }
 function draw(){
  if(mode==='nodes'){try{renderNodes();}catch(e){topology=null;for(const el of nodePanel.querySelectorAll('button,select,input'))el.disabled=true;q('[data-v98-node-summary]').textContent='当前路径不可编辑节点：'+(e.message||String(e));report('当前路径的颜色和图元顺序仍可编辑。');}}else if(mode==='layers')renderLayers();
 }
 function changeMode(next){
  if(isInvalid()){report('请先修正无效的颜色值或重置草稿。');return;}
  closeConfirms();mode=next;d.dataset.v98Mode=mode;q('[data-v98-color-panel]').hidden=mode!=='color';nodePanel.hidden=mode!=='nodes';layerPanel.hidden=mode!=='layers';
  for(const b of d.querySelectorAll('[data-v98-mode]')){b.setAttribute('aria-selected',String(b.dataset.v98Mode===mode));b.tabIndex=b.dataset.v98Mode===mode?0:-1;}
  q('[data-v98-isolate-label]').textContent=mode==='layers'?' 仅预览多选图元':' 仅预览选中的图元';proof.setAttribute('role',mode==='nodes'?'group':'img');proof.setAttribute('aria-label',mode==='nodes'?'原生SVG节点与方向柄，可使用方向键编辑':'实际原生矢量预览');
  if(mode==='layers'&&!selected.size)selected.add(getActive());refresh();
 }
 function toggleLayer(i,focus=false){selected.has(i)?selected.delete(i):selected.add(i);closeConfirms();refresh();if(focus)q('[data-v98-layer-check="'+i+'"]')?.focus({preventScroll:true});}
 function onPathClick(i){if(mode==='layers'){toggleLayer(i);return true;}return false;}
 function shouldShow(i,active,isolated){return !isolated||(mode==='layers'?selected.has(i):i===active);}
 function commitOps(ops,record=getDraft(),idx=getActive()){
  const next=editPersonalIconPrimitiveOpsV98(record,idx,ops);replaceDraft(next,idx);
 }
 function movePoint(p,pos,record=getDraft(),idx=getActive()){
  const ops=record.primitives[idx].ops;
  return p.kind==='anchor'?movePersonalPathAnchorV98(ops,p.id,pos):movePersonalPathHandleV98(ops,p.id,pos);
 }
 function editPoint(pos){const p=currentPoint();if(!p)return;try{commitOps(movePoint(p,pos));}catch(e){report(e.message||String(e));}}
 function nudge(dir,mult=1){const p=currentPoint();if(!p)return;const m=.1*mult/scale;editPoint({x:p.x+(dir==='left'?-m:dir==='right'?m:0),y:p.y+(dir==='up'?-m:dir==='down'?m:0)});}
 function selectedPoint(key){pointId=key;closeConfirms();refresh();}
 subSelect.onchange=()=>{subId=subSelect.value;pointId=segmentId=null;closeConfirms();refresh();};
 pointSelect.onchange=()=>selectedPoint(pointSelect.value);
 segSelect.onchange=()=>{segmentId=segSelect.value;closeConfirms();refresh();};
 q('[data-v98-point-form]').onsubmit=e=>{e.preventDefault();const x=Number(q('[data-v98-point-x]').value),y=Number(q('[data-v98-point-y]').value);if(!Number.isFinite(x)||!Number.isFinite(y)){report('请输入有限毫米坐标。');return;}editPoint(normalized(x,y));};
 for(const b of d.querySelectorAll('[data-v98-nudge]'))b.onclick=e=>nudge(b.dataset.v98Nudge,e.shiftKey?10:1);
 q('[data-v98-split-t]').onchange=refresh;
 q('[data-v98-split]').onclick=()=>{try{const t=Number(q('[data-v98-split-t]').value),seg=topology?.segments.find(s=>s.id===segmentId);if(!Number.isFinite(t)||t<=0||t>=1)throw new Error('分割参数必须在 0 和 1 之间。');if(!seg?.splittable)throw new Error('此段不可增加节点。');const ops=splitPersonalPathSegmentV98(getDraft().primitives[getActive()].ops,segmentId,t);pointId=pointKey('anchor','a:'+seg.opIndex);commitOps(ops);}catch(e){report(e.message||String(e));}};
 q('[data-v98-delete-anchor]').onclick=()=>{const p=currentPoint();if(p?.kind!=='anchor'||!p.deletable)return;pendingDelete={id:p.id,idx:getActive(),fingerprint:JSON.stringify(getDraft())};q('[data-v98-node-delete-confirm]').hidden=false;q('[data-v98-node-cancel]').focus();};
 q('[data-v98-node-cancel]').onclick=closeConfirms;q('[data-v98-node-confirm]').onclick=()=>{try{if(!pendingDelete||pendingDelete.idx!==getActive()||pendingDelete.fingerprint!==JSON.stringify(getDraft()))throw new Error('草稿已经变更，请重新选择节点。');const {id,idx}=pendingDelete;closeConfirms();commitOps(deletePersonalPathAnchorV98(getDraft().primitives[idx].ops,id));}catch(e){report(e.message||String(e));}};
 function dragPoint(event){
  if(mode!=='nodes'||event.button!==0||drag)return;const hit=event.target.closest?.('[data-v98-point-hit]');if(!hit)return;const sub=currentSub(),p=sub&&pointsOfSubpath(sub).find(p=>p.key===hit.dataset.v98PointHit);if(!p)return;
  event.preventDefault();event.stopPropagation();pointId=p.key;closeConfirms();const start=screenPoint(event),r=clone(getDraft());drag={id:event.pointerId,p,idx:getActive(),start,base:r,invalid:false,moved:false};proof.setPointerCapture?.(event.pointerId);refresh();
 }
 function screenPoint(event){const pt=proof.createSVGPoint();pt.x=event.clientX;pt.y=event.clientY;const m=proof.getScreenCTM()?.inverse();if(!m)throw new Error('当前图框不可见。');const p=pt.matrixTransform(m);return normalized(p.x,p.y);}
 function dragMove(event){if(!drag||drag.id!==event.pointerId)return;event.preventDefault();try{const p=screenPoint(event),pos={x:drag.p.x+p.x-drag.start.x,y:drag.p.y+p.y-drag.start.y};if(!drag.moved&&Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<1e-5)return;drag.moved=true;const ops=movePoint(drag.p,pos,drag.base,drag.idx),next=editPersonalIconPrimitiveOpsV98(drag.base,drag.idx,ops);drag.invalid=false;replaceDraft(next,drag.idx);}catch(e){drag.invalid=true;report('暂不接受此位置：'+(e.message||String(e)));}}
 function dragEnd(event,cancel=false){if(!drag||drag.id!==event.pointerId)return;const finished=drag;drag=null;try{proof.releasePointerCapture?.(event.pointerId);}catch{}if(cancel||finished.invalid){replaceDraft(finished.base,finished.idx);report(cancel?'拖动已取消。':'无效拖动已恢复到拖动前。');}refresh();proof.querySelector('[data-v98-point-hit="'+CSS.escape(pointId||'')+'"]')?.focus({preventScroll:true});}
 proof.addEventListener('pointerdown',dragPoint);proof.addEventListener('pointermove',dragMove);proof.addEventListener('pointerup',e=>dragEnd(e));proof.addEventListener('pointercancel',e=>dragEnd(e,true));proof.addEventListener('lostpointercapture',e=>dragEnd(e,true));
 proof.addEventListener('keydown',e=>{const hit=e.target.closest?.('[data-v98-point-hit]'),dirs={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};if(mode!=='nodes'||!hit)return;if(dirs[e.key]){e.preventDefault();e.stopPropagation();pointId=hit.dataset.v98PointHit;nudge(dirs[e.key],e.shiftKey?10:1);proof.querySelector('[data-v98-point-hit="'+CSS.escape(pointId)+'"]')?.focus({preventScroll:true});}else if(e.key==='Enter'||e.key===' '){e.preventDefault();selectedPoint(hit.dataset.v98PointHit);proof.querySelector('[data-v98-point-hit="'+CSS.escape(pointId)+'"]')?.focus({preventScroll:true});}});
 function layerEdit(op){try{const result=editPersonalIconV98(getDraft(),{...op,indices:[...selected].sort((a,b)=>a-b)});closeConfirms();selected=new Set(result.selection);replaceDraft(result.record,result.selection.at(-1)??0);}catch(e){report(e.message||String(e));}}
 function offset(type){const x=Number(q('[data-v98-offset-x]').value),y=Number(q('[data-v98-offset-y]').value);if(!q('[data-v98-offset-x]').value.trim()||!q('[data-v98-offset-y]').value.trim()||!Number.isFinite(x)||!Number.isFinite(y)){report('请输入有限毫米偏移。');return;}layerEdit({type,dx:x/scale,dy:y/scale});}
 for(const b of d.querySelectorAll('[data-v98-order]'))b.onclick=()=>layerEdit({type:'reorder',direction:b.dataset.v98Order});
 q('[data-v98-layer-all]').onclick=()=>{selected=new Set(getDraft().primitives.map((_,i)=>i));closeConfirms();refresh();};
 q('[data-v98-layer-clear]').onclick=()=>{selected.clear();closeConfirms();refresh();};
 q('[data-v98-layer-translate]').onclick=()=>offset('translate');q('[data-v98-layer-duplicate]').onclick=()=>offset('duplicate');
 q('[data-v98-layer-delete]').onclick=()=>{layerDelete={selected:[...selected],base:JSON.stringify(getDraft())};q('[data-v98-layer-delete-label]').textContent='删除 '+selected.size+' 个完整图元？';q('[data-v98-layer-delete-confirm]').hidden=false;q('[data-v98-layer-cancel]').focus();};
 q('[data-v98-layer-cancel]').onclick=closeConfirms;q('[data-v98-layer-confirm]').onclick=()=>{if(!layerDelete||layerDelete.base!==JSON.stringify(getDraft())||layerDelete.selected.some(i=>!selected.has(i))||layerDelete.selected.length!==selected.size){closeConfirms();report('草稿或选择已变更，未删除。');return;}layerEdit({type:'delete',confirmed:true});};
 for(const b of d.querySelectorAll('[data-v98-mode]')){b.onclick=()=>changeMode(b.dataset.v98Mode);b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const modes=['color','nodes','layers'],idx=modes.indexOf(mode),next=modes[e.key==='Home'?0:e.key==='End'?2:(idx+(e.key==='ArrowLeft'?2:1))%3];changeMode(next);q('[data-v98-mode="'+mode+'"]')?.focus();};}
 return {draw,shouldShow,onPathClick,reset:()=>{subId=pointId=segmentId=null;activeIndex=-1;selected=new Set([0]);closeConfirms();},mode:()=>mode};
}
