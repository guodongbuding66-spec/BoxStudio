import {openMarkSwatchesV104} from './markSwatchesUiV104.js';
import {boxInkRowsV105,planBoxInkStyleV105,applyBoxInkStyleV105} from './boxInkStylesV105.js';
import {openBoxPivotV104} from './boxPivotUiV104.js';
import {openRepeatGridV93} from './repeatGridUiV93.js';
import {openPrecisionSpacingV91} from './precisionSpacingUiV91.js';
import {isCompoundPathV87} from './compoundPathV87.js';
import {isArtworkPathV86} from './artworkPathV86.js';
import {absRectV85,groupableV85,groupMembersV85,isLockedV85,normalizeSelectionV85,unitsV85,selectionBoundsV85,sameFaceV85,groupSelectionV85,ungroupSelectionV85,lockSelectionV85,deleteSelectionV85,translateSelectionV85,transformSelectionV85,alignSelectionV85,distributeSelectionV85,orderSelectionV85,captureSelectionV85,pasteSelectionV85,guidesV85,editGuideV85,multiPlacementV85} from './boxGroupsV85.js';
import {boxToleranceV82} from './boxPlacementV82.js';
import {placementGuidesV82,unionV82} from './snapPlacementV82.js';
import {scopeLabelV84} from './boxEditingV84.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(Number(v).toFixed(3));
const px=25.4/96;
const point=(svg,e)=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());};
const rect=(b,attrs='')=>'<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" '+attrs+'/>';
const label=e=>e.label||e.name||e.template?.split('\n')[0]||e.icon||({shape:'矩形 / 图形',line:'线条',image:'图片','svg-symbol':'SVG 素材',icon:'运输标识',text:'文字',notice:'变量提示'})[e.type]||e.type;
export function createBoxGroupsUiV85(api){
 let ids=[],key=null,isolate=null,multi=false,guideMode=false,project='',gesture=null,dialog=null;
 const state=()=>api.state(),geometry=()=>api.geometry(),active=()=>api.active();
 function opts(){return{isolate};}
 function current(){return normalizeSelectionV85(state(),geometry(),ids,opts());}
 function rows(){return unitsV85(state(),geometry(),current(),{...opts(),mutating:false,allowLocked:true});}
 function hasGroup(){return rows().some(r=>r.group);}
 function handles(){return current().length>1||hasGroup();}
 function sync(){
  if(!active())return;
  const s=state(),g=geometry(),p=(s.projectId||s.projectName||'')+'|'+s.structure.template;
  if(p!==project){project=p;ids=[];key=null;isolate=null;multi=false;guideMode=false;}
  if(isolate&&!s.elements.some(e=>e.boxGroupV85===isolate))isolate=null;
  if(s.selectedId!==key){key=s.selectedId;ids=key?[key]:[];if(isolate&&!s.elements.some(e=>e.id===key&&e.boxGroupV85===isolate))isolate=null;}
  ids=normalizeSelectionV85(s,g,ids,opts());
 }
 function select(next,{preferred=null,refresh=true}={}){
  const s=state(),g=geometry();ids=normalizeSelectionV85(s,g,next,opts());key=ids.includes(preferred)?preferred:ids.includes(key)?key:ids.at(-1)||null;api.selectKey(key);if(refresh)api.refresh();else draw(document.querySelector('#designSvg'));
 }
 function choose(id,add=false,refresh=true){
  const s=state(),g=geometry(),e=s.elements.find(x=>x.id===id);if(!groupableV85(s,e,g))return;
  if(isolate&&e.boxGroupV85!==isolate)isolate=null;
  const group=normalizeSelectionV85(s,g,[id],opts());
  const next=add?(group.every(x=>ids.includes(x))?ids.filter(x=>!group.includes(x)):[...ids,...group]):group;
  select(next,{preferred:id,refresh});
 }
 function commit(next,{selection=null,tip='已应用。'}={}){
  if(selection){ids=normalizeSelectionV85(next,geometry(),selection,opts());key=ids.includes(next.selectedId)?next.selectedId:ids.at(-1)||null;next.selectedId=key;}
  const old=state();if(JSON.stringify(old.elements)===JSON.stringify(next.elements)&&JSON.stringify(old.boxGuidesV85)===JSON.stringify(next.boxGuidesV85)&&old.boxGuideSnapV85===next.boxGuideSnapV85){api.status('没有需要改变的内容。');return false;}
  api.commit(next);api.status(tip);if(dialog?.open)paintDialog();return true;
 }
 function action(fn,status,options){try{const result=fn();if(result)commit(result,{tip:status,...options});}catch(e){report(e.message);}}
 function report(msg){api.status(msg);const n=dialog?.querySelector('[data-v85-error]');if(n)n.textContent=msg;}
 function group(){action(()=>groupSelectionV85(state(),geometry(),current()),'已建立持久编组（保持各对象可编辑）。');}
 function ungroup(){action(()=>ungroupSelectionV85(state(),geometry(),current()),'已取消编组。');}
 function lock(){const items=rows().flatMap(r=>r.items);action(()=>lockSelectionV85(state(),geometry(),current(),!items.every(e=>e.locked),opts()),items.every(e=>e.locked)?'已解锁选择。':'已锁定选择。');}
 function remove(){action(()=>deleteSelectionV85(state(),geometry(),current(),opts()),'已删除选择。',{selection:[]});}
 function enter(){const rs=rows();if(rs.length!==1||!rs[0].group){report('请选择一个完整编组后进入组内编辑。');return;}isolate=rs[0].group;const member=rs[0].items.find(e=>e.id===key)||rs[0].items[0];select([member.id],{preferred:member.id});if(dialog?.open)paintDialog();api.status('组内编辑：只选择/修改组员；退出后恢复整个组。');}
 function leave(){if(!isolate)return;const group=isolate,s=state(),member=s.elements.find(e=>e.boxGroupV85===group);isolate=null;select(member?[member.id]:[]);if(dialog?.open)paintDialog();}
 function translate(dx,dy){const n=translateSelectionV85(state(),geometry(),current(),dx,dy,opts());return commit(n,{tip:'已精确移动选择。'});}
 function align(direction,target='face'){return commit(alignSelectionV85(state(),geometry(),current(),direction,{...opts(),target,keyId:key}),{tip:'已对齐选择，组内相对布局保持不变。'});}
 function order(direction){const n=orderSelectionV85(state(),geometry(),current(),direction,opts());if(n)return commit(n,{tip:'所选对象/组的图层顺序已更新。'});api.status('已处于该方向最外层。');}
 function capture(){return captureSelectionV85(state(),geometry(),current(),opts());}
 function paste(value,targets,offset=6){const out=pasteSelectionV85(state(),geometry(),value,targets,{offset});isolate=null;return commit(out.state,{selection:out.ids,tip:'已粘贴 '+out.ids.length+' 个对象，保持原相对位置与毫米尺寸。'});}
 function duplicate(){const rs=rows(),face=sameFaceV85(rs);if(!face)throw new Error('不同面请分别复制；组重复仅支持同一印刷面。');return paste(capture(),[face]);}
 function openSpacingV91(){return openPrecisionSpacingV91({state,geometry,ids:current,isolate:()=>isolate,commit:next=>commit(next,{tip:'已精确应用净间距；一次撤销恢复。'})});}
 function openArrayV93(){return openRepeatGridV93({state,geometry,ids:current,isolate:()=>isolate,commit:(next,options)=>{const previous=[ids,key,isolate];try{return commit(next,options);}catch(e){[ids,key,isolate]=previous;throw e;}}});}
 function openInkStylesV105(event){try{const g=geometry();openMarkSwatchesV104({anchor:event.currentTarget,state,selection:current,commit:next=>api.commit(next),carton:{geometry:g,faces:Object.values(g.panelMap).filter(p=>p.kind!=='glue'&&!/^glue/i.test(p.id)).map(p=>({id:p.id,label:scopeLabelV84(p)})),rows:s=>boxInkRowsV105(s,g),plan:(s,cmd)=>planBoxInkStyleV105(s,g,cmd),apply:(s,p)=>applyBoxInkStyleV105(s,g,p)}});}catch(e){api.status(e.message);}}
 function openPivotV104(){return openBoxPivotV104({state,geometry,ids:current,isolate:()=>isolate,commit:(next,options)=>{const previous=[ids,key,isolate];try{return commit(next,options);}catch(e){[ids,key,isolate]=previous;throw e;}}});}
 function toolbar(){
  return '<div class="v84-box-tool-row v85-group-toolbar" aria-label="专业对象操作"><button data-v85-multi aria-pressed="'+multi+'" title="Shift/Ctrl 点击或开启触屏连续多选；空白拖动可框选">多选</button><button data-v105-box-style title="跨印刷面管理文字、实色填充与路径描边">文档色样</button><button data-v85-edit title="选择对象、编组、统一变换、对齐与等距分布">选择 / 编组</button><button data-v104-pivot-open title="九点参考或指定毫米轴心 · 旋转与等角复制">定点旋转</button><button data-v93-box-array title="行列阵列复制 · 保持原件 · 毫米精确预览">精确阵列</button><button data-v91-box-spacing title="指定净间距 · 关键对象固定 · 实时预览">精确间距</button><button data-v85-guide title="精确参考线与智能吸附">参考线</button><button data-v85-rulers aria-pressed="'+guideMode+'" title="开启毫米标尺，拖出参考线或移动现有参考线">标尺拖线</button><button data-v85-isolate '+(isolate||rows().length===1&&hasGroup()?'':'disabled')+'>'+ (isolate?'退出组内':'组内编辑')+'</button><span data-v85-count></span></div>';
 }
 function summary(){const s=state(),g=geometry(),rs=rows(),count=current().length,b=selectionBoundsV85(s,g,ids);
  return '<section class="panel-section v85-group-summary" data-v85-group-summary><h3>选择 / 编组属性</h3><p>'+count+' 个对象 · '+rs.length+' 个独立单元'+(sameFaceV85(rs)?' · '+esc(scopeLabelV84(g.panelMap[sameFaceV85(rs)])):' · 多面选择')+'</p>'+(b?'<dl><dt>全局 X / Y</dt><dd>'+fmt(b.x)+' / '+fmt(b.y)+' mm</dd><dt>范围 W × H</dt><dd>'+fmt(b.w)+' × '+fmt(b.h)+' mm</dd></dl><form data-v85-inline-position class="v85-fields"><label>全局 X · mm<input name="x" type="number" step=".001" value="'+fmt(b.x)+'" required></label><label>全局 Y · mm<input name="y" type="number" step=".001" value="'+fmt(b.y)+'" required></label><button type="submit" '+(rs.some(r=>r.items.some(e=>isLockedV85(s,e)))?'disabled':'')+'>应用绝对定位</button></form>':'')+'<p>完整组作为一个单元操作。要修改组员内容，进入组内编辑。</p><button data-v85-panel-edit>精确变换 / 对齐 / 等距</button><button data-v85-panel-lock>'+ (rs.flatMap(r=>r.items).every(e=>e.locked)?'解锁':'锁定')+'</button></section>';
 }
 function refreshToolbar(){
  const bar=document.querySelector('.v85-group-toolbar');if(!bar)return;const rs=rows(),count=current().length;
  bar.querySelector('[data-v85-count]').textContent=isolate?'组内编辑 · 已选 '+count+' 项':count?'已选 '+count+' 项 / '+rs.length+' 单元':'Shift 点击或开启多选后框选';
  bar.querySelector('[data-v104-pivot-open]').disabled=!rs.length||!!isolate;bar.querySelector('[data-v93-box-array]').disabled=!rs.length||!!isolate;bar.querySelector('[data-v91-box-spacing]').disabled=rs.length<2;bar.querySelector('[data-v85-multi]').setAttribute('aria-pressed',String(multi));bar.querySelector('[data-v85-rulers]').setAttribute('aria-pressed',String(guideMode));const b=bar.querySelector('[data-v85-isolate]');b.disabled=!isolate&&!(rs.length===1&&rs[0].group);b.textContent=isolate?'退出组内':'组内编辑';
 }
 function draw(svg,draft=state(),{marquee=null,guideDraft=null}={}){
  if(!svg)return;svg.querySelector('[data-v85-selection-overlay]')?.remove();
  const g=geometry(),normal=normalizeSelectionV85(draft,g,ids,opts()),rs=unitsV85(draft,g,normal,{...opts(),mutating:false,allowLocked:true}),whole=unionV82(rs.map(r=>r.bounds)),show=normal.length>1||rs.some(r=>r.group)||isolate;
  let out='';
  if(show){for(const r of rs)for(const e of r.items){const b=absRectV85(e,g);if(b)out+=rect(b,'stroke="'+(isLockedV85(draft,e)?'#a36b26':e.id===key?'#1c58cb':'#457ce0')+'" fill="none" stroke-dasharray="3 2" stroke-width="1.4" vector-effect="non-scaling-stroke" data-v85-leaf');}
   for(const r of rs.filter(r=>r.group))out+=rect(r.bounds,'data-v85-unit stroke="#125c57" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"');
   if(whole)out+=rect(whole,'data-v85-bounds stroke="#287f72" fill="none" stroke-dasharray="5 3" stroke-width="1.4" vector-effect="non-scaling-stroke"');
  }
  if(marquee)out+=rect(marquee,'data-v85-marquee fill="#376cdd" fill-opacity=".1" stroke="#467ce2" stroke-width="1.3" vector-effect="non-scaling-stroke"');
  const refs=guidesV85(draft,g);
  const guideLine=(q,draft=false)=>{const coords=q.axis==='x'?'x1="'+q.value+'" x2="'+q.value+'" y1="0" y2="'+g.height+'"':'y1="'+q.value+'" y2="'+q.value+'" x1="0" x2="'+g.width+'"';return '<line '+(draft?'data-v85-guide-draft':'data-v85-reference="'+esc(q.id)+'"')+' '+coords+' stroke="#0996ac" stroke-width="'+(draft?2:1.5)+'" stroke-dasharray="6 3" vector-effect="non-scaling-stroke"/>'+(guideMode&&!draft?'<line data-v85-guide-drag="'+esc(q.id)+'" '+coords+' stroke="transparent" stroke-width="12" vector-effect="non-scaling-stroke" pointer-events="stroke" style="cursor:'+(q.axis==='x'?'ew-resize':'ns-resize')+'"/>':'');};
  for(const q of refs)if(!guideDraft||guideDraft.id!==q.id)out+=guideLine(q);
  if(guideDraft)out+=guideLine(guideDraft,true);
  if(guideMode){const m=svg.getScreenCTM(),size=Math.max(1,Math.min(30,16/(m?Math.hypot(m.a,m.b):1))),want=size*2.75,pow=10**Math.floor(Math.log10(want)),step=[1,2,5,10].map(n=>n*pow).find(n=>n>=want)||10*pow;
   // Ruler strips are visible only in explicit guide-edit mode, so they never block normal artwork.
   out+='<g data-v85-ruler-bars fill="#eaf7f9" stroke="#3b8798" stroke-width="1" vector-effect="non-scaling-stroke"><rect data-v85-ruler-axis="y" x="'+size+'" y="0" width="'+Math.max(0,g.width-size)+'" height="'+size+'" style="cursor:ns-resize" pointer-events="all"/><rect data-v85-ruler-axis="x" x="0" y="'+size+'" width="'+size+'" height="'+Math.max(0,g.height-size)+'" style="cursor:ew-resize" pointer-events="all"/></g>';
   for(const axis of ['x','y']){const limit=axis==='x'?g.width:g.height;for(let v=step;v<limit&&v/step<200;v+=step){const x=axis==='x'?v:size*.6,y=axis==='x'?size*.64:v;out+='<path d="'+(axis==='x'?'M'+v+' '+size+'V'+size*.77:'M'+size+' '+v+'H'+size*.77)+'" stroke="#3b8798" fill="none" vector-effect="non-scaling-stroke"/><text x="'+x+'" y="'+y+'" font-size="'+size*.48+'" fill="#176173" text-anchor="middle">'+fmt(v)+'</text>';}}
  }
  if(out)svg.insertAdjacentHTML('beforeend','<g data-v85-selection-overlay class="ui-only" pointer-events="none" aria-hidden="true">'+out+'</g>');
 }
 function bind(svg){
  if(!active()||!svg)return;sync();draw(svg);refreshToolbar();
  const bar=document.querySelector('.v85-group-toolbar');if(bar){bar.querySelector('[data-v105-box-style]').onclick=openInkStylesV105;bar.querySelector('[data-v85-multi]').onclick=()=>{multi=!multi;refreshToolbar();api.status(multi?'多选工具已开启：点击对象或在空白处拖动框选。':'多选工具已关闭。');};bar.querySelector('[data-v85-edit]').onclick=open;bar.querySelector('[data-v91-box-spacing]').onclick=openSpacingV91;bar.querySelector('[data-v104-pivot-open]').onclick=openPivotV104;bar.querySelector('[data-v93-box-array]').onclick=openArrayV93;bar.querySelector('[data-v85-guide]').onclick=openGuide;bar.querySelector('[data-v85-rulers]').onclick=()=>{guideMode=!guideMode;refreshToolbar();draw(svg);api.status(guideMode?'拖动顶部标尺建立水平线、左侧建立竖线；拖动蓝绿色线可调整。再次点击退出。':'标尺拖线已关闭，参考线继续显示和吸附。');};bar.querySelector('[data-v85-isolate]').onclick=()=>isolate?leave():enter();}
  document.querySelector('[data-v85-panel-edit]')?.addEventListener('click',open);
  document.querySelector('[data-v85-panel-lock]')?.addEventListener('click',lock);
  document.querySelector('[data-v85-inline-position]')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget),b=selectionBoundsV85(state(),geometry(),current());if(b)try{translate(Number(f.get('x'))-b.x,Number(f.get('y'))-b.y);}catch(error){report(error.message);}});
  if(svg.dataset.v85Bound)return;svg.dataset.v85Bound='true';
  svg.addEventListener('pointerdown',e=>{
   if(e.button!==0||api.picking()||e.target.closest?.('[data-v27-id],[data-v27-group],[data-dieline-handle],[data-curve-handle],[data-v27-clip-id]'))return;
   const ruler=e.target.closest?.('[data-v85-ruler-axis]'),ref=e.target.closest?.('[data-v85-guide-drag]');
   if(guideMode&&(ruler||ref)){e.preventDefault();e.stopImmediatePropagation();const g=geometry(),old=ref?guidesV85(state(),g).find(q=>q.id===ref.dataset.v85GuideDrag):null,p=point(svg,e),axis=old?.axis||ruler?.dataset.v85RulerAxis;
    gesture={type:'guide',pointer:e.pointerId,start:p,guide:{id:old?.id,axis,value:old?.value??Math.max(0,p[axis])},moved:false};try{svg.setPointerCapture(e.pointerId)}catch{}draw(svg,state(),{guideDraft:gesture.guide});return;}
   const target=e.target.closest?.('[data-element-id]'),id=target?.dataset.elementId,g=geometry(),s=state(),item=s.elements.find(n=>n.id===id),add=e.shiftKey||e.ctrlKey||e.metaKey||multi;
   if(item&&groupableV85(s,item,g)){
    const already=current().includes(id),whole=Boolean(item.boxGroupV85)||handles(),isolated=isolate&&item.boxGroupV85===isolate;
    if(!add&&!whole&&!isolated&&!isLockedV85(s,item)&&!isArtworkPathV86(item)&&!isCompoundPathV87(item)){ids=[id];key=id;isolate=null;return;} // existing single-object reanchor/drag semantics
    e.preventDefault();e.stopImmediatePropagation();
    if(add){choose(id,true);return;}
    if(!already||isolated&&current().length===1)choose(id,false,false);else {key=id;api.selectKey(id);}
    refreshToolbar();
    try{unitsV85(s,g,current(),opts());}catch(error){api.refresh();api.status(error.message);return;}
    gesture={type:'move',pointer:e.pointerId,base:structuredClone(s),start:point(svg,e),ids:current(),draft:null,moved:false,nodes:new Map()};
    for(const n of svg.querySelectorAll('[data-element-id]'))if(gesture.ids.includes(n.dataset.elementId))gesture.nodes.set(n,n.getAttribute('transform')||'');
    try{svg.setPointerCapture(e.pointerId)}catch{}
    draw(svg);
   }else if(!target&&add){e.preventDefault();e.stopImmediatePropagation();gesture={type:'marquee',pointer:e.pointerId,start:point(svg,e),baseIds:current(),moved:false};try{svg.setPointerCapture(e.pointerId)}catch{}}
   else if(!target&&!add){ids=[];key=null;isolate=null;} // normal blank selection runs through the old editor
  },true);
  svg.addEventListener('pointermove',e=>{
   if(!gesture||gesture.pointer!==e.pointerId)return;e.stopImmediatePropagation();const p=point(svg,e),d=gesture,dx=p.x-d.start.x,dy=p.y-d.start.y;d.moved=d.moved||Math.hypot(dx,dy)>.4;
   if(d.type==='guide'){const g=geometry(),axis=d.guide.axis;d.guide.value=Math.round(Math.max(0,Math.min(axis==='x'?g.width:g.height,p[axis]))*1000)/1000;draw(svg,state(),{guideDraft:d.guide});return;}
   if(d.type==='marquee'){d.marquee={x:Math.min(p.x,d.start.x),y:Math.min(p.y,d.start.y),w:Math.abs(dx),h:Math.abs(dy)};draw(svg,state(),{marquee:d.marquee});return;}
   if(!d.moved)return;try{
    const g=geometry(),delta=multiPlacementV85(d.base,g,d.ids,dx,dy,boxToleranceV82(svg,g),{...opts(),skip:e.altKey}),draft=translateSelectionV85(d.base,g,d.ids,delta.dx,delta.dy,opts());d.draft=draft;d.dx=delta.dx;d.dy=delta.dy;
    for(const [node,transform] of d.nodes)if(node.isConnected)node.setAttribute('transform','translate('+delta.dx+' '+delta.dy+') '+transform);
    svg.querySelector('.v77-smart-guides')?.remove();svg.insertAdjacentHTML('beforeend',placementGuidesV82(delta.guides,g.width,g.height));draw(svg,draft);
   }catch(error){api.status(error.message);}
  },true);
  const end=e=>{if(!gesture||gesture.pointer!==e.pointerId)return;e.stopImmediatePropagation();const d=gesture;gesture=null;if(e.type==='pointercancel'){api.refresh();return;}
   if(d.type==='guide'){if(d.moved){try{const g=geometry(),q={...d.guide,value:Math.min(d.guide.value,d.guide.axis==='x'?g.width:g.height)};commit(editGuideV85(state(),g,q),{tip:'参考线已放置于 '+q.value+' mm；可在参考线面板精确输入。'});}catch(error){draw(svg);api.status(error.message);}}else draw(svg);return;}
   if(d.type==='marquee'){if(d.moved&&d.marquee){const b=d.marquee,s=state(),g=geometry(),hits=s.elements.filter(n=>groupableV85(s,n,g)&&(!isolate||n.boxGroupV85===isolate)&&(()=>{const r=absRectV85(n,g);return r.x>=b.x&&r.y>=b.y&&r.x+r.w<=b.x+b.w&&r.y+r.h<=b.y+b.h;})()).map(n=>n.id);select([...d.baseIds,...hits]);}else select(d.baseIds);return;}
   if(d.moved&&d.draft&&(Math.abs(d.dx)+Math.abs(d.dy)>.0001)){d.draft.selectedId=key;commit(d.draft,{tip:'已移动所选对象，保留原印刷面；一次撤销恢复整体。'});}
   else api.refresh();
  };svg.addEventListener('pointerup',end,true);svg.addEventListener('pointercancel',end,true);
  svg.addEventListener('dblclick',e=>{if(e.target.closest?.('[data-element-id]')&&rows().length===1&&hasGroup()){e.preventDefault();enter();}},true);
 }
 function modal(title){
  dialog?.close?.();const anchor=document.activeElement,d=document.createElement('dialog');dialog=d;d.className='v84-box-scope-dialog v85-box-dialog';d.innerHTML='<header><div><small>BOXSTUDIO · 精确图文编辑</small><h2>'+title+'</h2></div><button data-v85-close aria-label="关闭">×</button></header><main></main>';document.body.append(d);d.querySelector('[data-v85-close]').onclick=()=>d.close();d.addEventListener('close',()=>{if(dialog===d)dialog=null;d.remove();anchor?.focus?.();},{once:true});d.showModal();return d;
 }
 function open(){const d=modal('选择、编组与精确变换');d.dataset.kind='groups';paintDialog();}
 function openGuide(){const d=modal('毫米参考线与吸附');d.dataset.kind='guides';paintDialog();}
 function paintDialog(){if(!dialog?.open)return;const main=dialog.querySelector('main'),s=state(),g=geometry();if(dialog.dataset.kind==='guides'){
  const refs=guidesV85(s,g),b=selectionBoundsV85(s,g,current());main.innerHTML='<p>全局刀版坐标 mm；蓝绿色参考线与图文边缘/中心实时吸附，生产导出不包含参考线。</p><form data-v85-guide-form class="v85-fields"><label>方向<select name="axis"><option value="x">竖线 · X</option><option value="y">横线 · Y</option></select></label><label>位置 mm<input name="value" type="number" min="0" step=".001" value="'+(b?fmt(b.x):0)+'" required></label><button type="submit">添加参考线</button></form><div class="v85-actions"><button data-v85-guide-edge="x" '+(!b?'disabled':'')+'>从选择左边添加</button><button data-v85-guide-edge="y" '+(!b?'disabled':'')+'>从选择上边添加</button><label><input type="checkbox" data-v85-guide-snap '+(s.boxGuideSnapV85!==false?'checked':'')+'>吸附到参考线</label></div><div class="v85-guide-list">'+(refs.length?refs.map(q=>'<form data-v85-guide-id="'+esc(q.id)+'"><label>'+ (q.axis==='x'?'X':'Y')+' · mm<input name="value" type="number" min="0" step=".001" value="'+q.value+'" required></label><button>更新</button><button type="button" data-v85-guide-remove>删除</button></form>').join(''):'<p>尚无自定义参考线。</p>')+'</div><p role="alert" data-v85-error></p>';
  main.querySelector('[data-v85-guide-form]').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);action(()=>editGuideV85(state(),g,{axis:f.get('axis'),value:Number(f.get('value'))}),'参考线已添加。');};
  main.querySelectorAll('[data-v85-guide-edge]').forEach(btn=>btn.onclick=()=>action(()=>editGuideV85(state(),g,{axis:btn.dataset.v85GuideEdge,value:b[btn.dataset.v85GuideEdge]}),'参考线已按选区边缘添加。'));
  main.querySelector('[data-v85-guide-snap]').onchange=e=>{const next=structuredClone(state());next.boxGuideSnapV85=e.target.checked;commit(next,{tip:'参考线吸附设置已更新。'});};
  main.querySelectorAll('[data-v85-guide-id]').forEach(f=>{const q=refs.find(q=>q.id===f.dataset.v85GuideId);f.onsubmit=e=>{e.preventDefault();action(()=>editGuideV85(state(),g,{id:q.id,axis:q.axis,value:Number(f.elements.value.value)}),'参考线位置已更新。');};f.querySelector('[data-v85-guide-remove]').onclick=()=>action(()=>editGuideV85(state(),g,{id:q.id,remove:true}),'参考线已删除。');});return;
 }
 const rs=rows(),items=s.elements.filter(e=>groupableV85(s,e,g)&&(!isolate||e.boxGroupV85===isolate)),b=selectionBoundsV85(s,g,current()),face=sameFaceV85(rs),allLocked=rs.flatMap(r=>r.items).every(e=>e.locked),locked=rs.some(r=>r.items.some(e=>isLockedV85(s,e)));
 let groups=new Map();for(const e of items){const k=!isolate&&e.boxGroupV85||e.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e);}
 main.innerHTML='<p>已选择 '+current().length+' 个对象 / '+rs.length+' 个操作单元'+(face?' · '+esc(scopeLabelV84(g.panelMap[face])):current().length?' · 跨面（仅同距离移动或各面对齐）':'')+(isolate?' · 组内编辑':'')+'。编组保留可编辑对象、生产矢量与变量绑定。</p><div class="v85-picker">'+[...groups.entries()].reverse().map(([k,es])=>'<label><input type="checkbox" data-v85-object="'+esc(es[0].id)+'" '+(es.every(e=>ids.includes(e.id))?'checked':'')+'><span>'+ (es.length>1?'▧ 组 · '+es.length+' 项：':'')+esc(label(es[0]).slice(0,65))+'<small>'+esc(scopeLabelV84(g.panelMap[es[0].panelId]))+(es.some(e=>isLockedV85(s,e))?' · 锁定':'')+'</small></span></label>').join('')+'</div><div class="v85-actions"><button data-v85-select-all>全选可见</button><button data-v85-clear>取消选择</button><button data-v85-group '+(rs.length<2||!face||rs.some(r=>r.group)||isolate||locked?'disabled':'')+'>编组 Ctrl+G</button><button data-v85-ungroup '+(!hasGroup()||locked?'disabled':'')+'>取消编组</button><button data-v85-enter '+(!isolate&&!(rs.length===1&&hasGroup())?'disabled':'')+'>'+ (isolate?'退出组内编辑':'进入组内编辑')+'</button><button data-v85-lock '+(!rs.length?'disabled':'')+'>'+ (allLocked?'解锁':'锁定')+'</button><button data-v85-delete '+(!rs.length||locked?'disabled':'')+'>删除</button></div>'+ (b?'<dl class="v85-metrics"><dt>全局 X / Y</dt><dd>'+fmt(b.x)+' / '+fmt(b.y)+'</dd><dt>范围 W × H</dt><dd>'+fmt(b.w)+' × '+fmt(b.h)+' mm</dd></dl>':'')+'<fieldset '+(!rs.length||locked?'disabled':'')+'><legend>精确变换</legend><form data-v85-transform class="v85-fields"><label>ΔX<input name="dx" type="number" step=".001" value="0" required></label><label>ΔY<input name="dy" type="number" step=".001" value="0" required></label><label>移动单位<select name="unit"><option value="mm">毫米</option><option value="px">像素 · 96dpi</option></select></label><label>缩放 %<input name="scale" type="number" min=".1" max="10000" step=".1" value="100" '+(!face?'disabled':'')+'></label><label>旋转 °<input name="angle" type="number" min="-3600" max="3600" step=".1" value="0" '+(!face?'disabled':'')+'></label><label>锚点<select name="anchor"><option value="center">选区中心</option><option value="top-left">左上点</option></select></label><button type="submit">应用一次变换</button></form><small>统一等比例缩放字号、文本框、字距与矢量路径笔宽；文字按框重排。原面边界不容纳时拒绝整个操作。</small></fieldset><fieldset '+(!rs.length||locked?'disabled':'')+'><legend>对齐 / 等距</legend><div class="v85-fields"><label>对齐目标<select data-v85-align-target><option value="face">各自印刷面</option><option value="selection" '+(!face||rs.length<2?'disabled':'')+'>选择总范围</option><option value="key" '+(!face||rs.length<2?'disabled':'')+'>关键对象 / 组</option></select></label><label>关键对象<select data-v85-key>'+rs.map(r=>'<option value="'+esc(r.ids[0])+'" '+(r.ids.includes(key)?'selected':'')+'>'+esc((r.group?'组 · ':'')+label(r.items[0]).slice(0,35))+'</option>').join('')+'</select></label></div><div class="v85-actions">'+[['left','左'],['center','水平中'],['right','右'],['top','上'],['middle','垂直中'],['bottom','下']].map(([k,l])=>'<button data-v85-align="'+k+'">'+l+'</button>').join('')+'</div><div class="v85-fields"><label>间距 mm <input type="number" min="0" step=".001" data-v85-gap placeholder="自动均分端点"></label><button data-v85-distribute="x" '+(!face||rs.length<3?'disabled':'')+'>水平等距</button><button data-v85-distribute="y" '+(!face||rs.length<3?'disabled':'')+'>垂直等距</button></div></fieldset><div class="v85-actions"><button data-v91-box-dialog-spacing '+(rs.length<2?'disabled':'')+'>精确间距 · 实时预览</button><button data-v93-box-array-dialog '+(!rs.length||isolate?'disabled':'')+'>精确阵列复制</button></div><p role="alert" data-v85-error></p>';
 main.querySelectorAll('[data-v85-object]').forEach(box=>box.onchange=()=>{choose(box.dataset.v85Object,true);paintDialog();});
 main.querySelector('[data-v85-select-all]').onclick=()=>{select(items.map(e=>e.id));paintDialog();};main.querySelector('[data-v85-clear]').onclick=()=>{select([]);paintDialog();};
 main.querySelector('[data-v85-group]').onclick=group;main.querySelector('[data-v85-ungroup]').onclick=ungroup;main.querySelector('[data-v85-enter]').onclick=()=>isolate?leave():enter();main.querySelector('[data-v85-lock]').onclick=lock;main.querySelector('[data-v85-delete]').onclick=remove;
 main.querySelector('[data-v85-transform]').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget),k=f.get('unit')==='px'?px:1;action(()=>transformSelectionV85(state(),g,current(),{...opts(),dx:Number(f.get('dx'))*k,dy:Number(f.get('dy'))*k,scale:f.has('scale')?Number(f.get('scale'))/100:1,angle:Number(f.get('angle')||0),anchor:f.get('anchor')}),'已应用统一变换。');};
 main.querySelectorAll('[data-v85-align]').forEach(btn=>btn.onclick=()=>{const target=main.querySelector('[data-v85-align-target]').value,keyId=main.querySelector('[data-v85-key]').value;action(()=>alignSelectionV85(state(),g,current(),btn.dataset.v85Align,{...opts(),target,keyId}),'已对齐所选单元。');});
 main.querySelector('[data-v91-box-dialog-spacing]').onclick=openSpacingV91;main.querySelector('[data-v93-box-array-dialog]').onclick=openArrayV93;
 main.querySelectorAll('[data-v85-distribute]').forEach(btn=>btn.onclick=()=>{const raw=main.querySelector('[data-v85-gap]').value;action(()=>distributeSelectionV85(state(),g,current(),btn.dataset.v85Distribute,{...opts(),gap:raw===''?null:Number(raw)}),'已设置实际净间距。');});
 }
 function keyboard(e){if(!active()||e.defaultPrevented||document.querySelector('dialog[open]')||e.target?.closest?.('input,textarea,select,[contenteditable]'))return false;
  const cmd=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(cmd&&k==='g'){e.preventDefault();if(e.shiftKey)ungroup();else group();return true;}
  if(e.key==='Escape'&&guideMode){e.preventDefault();guideMode=false;refreshToolbar();draw(document.querySelector('#designSvg'));return true;}
  if(e.key==='Escape'&&isolate){e.preventDefault();leave();return true;}
  if(e.key==='Escape'&&handles()){e.preventDefault();select([]);return true;}
  if(e.key==='Delete'&&handles()){e.preventDefault();remove();return true;}
  return false;
 }
 return {chooseFromNavigator:id=>{const el=state().elements.find(e=>e.id===id);if(!groupableV85(state(),el,geometry()))return false;choose(id,false,false);return true;},sync,toolbar,summary,bind,draw,hasGroup,handles,current,isolated:()=>!!isolate,translate,align,order,capture,paste,duplicate,keyboard,open,openGuide,select};
}
