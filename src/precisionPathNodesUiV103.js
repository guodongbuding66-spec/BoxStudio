import {planPathNodesV103,applyPathNodesV103,currentPathPlanV103} from './precisionPathNodesV103.js';
import {pathNodesPanelV86,draftPathSvgV86} from './artworkPathV86.js';
const fmt=n=>Number(n.toFixed(4)),names={key:'对齐到关键锚点',coordinate:'对齐到面内坐标',distribute:'固定两端，均匀分布',spacing:'固定首端，指定间距'};
export function createPrecisionPathNodesUiV103(api){
 let owner='',count=0,ids=[],key=0,axis='x',operation='key',value='10',plan=null,message='';
 function clear(){owner='';ids=[];plan=null;message='';}
 function sync(e){
  if(!Array.isArray(e?.pathNodesV86)){clear();return;}
  if(owner!==e.id||count!==e.pathNodesV86.length){owner=e.id;count=e.pathNodesV86.length;ids=[Math.max(0,Math.min(api.index(),count-1))];key=ids[0];plan=null;message='';}
  if(plan&&(!api.can()||!currentPathPlanV103(e,api.geo(),plan))){plan=null;message='路径已改变，需重新预览。';}
 }
 function select(i,{toggle=false}={}){
  const e=api.path();if(!e)return;sync(e);if(!Number.isInteger(i)||i<0||i>=count)return;
  ids=toggle?(ids.includes(i)?ids.filter(n=>n!==i):[...ids,i]):[i];if(!ids.includes(key))key=ids[0]??0;
  plan=null;message='';refresh();
 }
 function panel(e,disabled){
  sync(e);return '<fieldset data-v103-node-panel '+disabled+'><legend>多锚点精确排布</legend><p class="v103-hint">按序号多选，或在画布上 Shift 点选。X / Y 均沿印刷面，不随对象旋转。</p><div class="v103-node-chips" aria-label="选择锚点">'+e.pathNodesV86.map((_,i)=>'<button type="button" data-v103-chip="'+i+'" aria-label="锚点 '+(i+1)+'" aria-pressed="'+ids.includes(i)+'">'+(i+1)+'</button>').join('')+'</div><div class="v86-fields"><label>操作<select data-v103-operation>'+Object.entries(names).map(([k,name])=>'<option value="'+k+'" '+(operation===k?'selected':'')+'>'+name+'</option>').join('')+'</select></label><label>物理轴<select data-v103-axis><option value="x" '+(axis==='x'?'selected':'')+'>X · 水平</option><option value="y" '+(axis==='y'?'selected':'')+'>Y · 垂直</option></select></label><label data-v103-key-row>基准锚点<select data-v103-key></select></label><label data-v103-value-row><span data-v103-value-label></span><input type="number" step="any" data-v103-value></label></div><div class="v86-actions"><button type="button" data-v103-preview>预览位移</button><button type="button" data-v103-apply disabled>应用排布</button></div><p role="status" aria-live="polite" data-v103-result></p><ol data-v103-proof aria-label="各节点沿所选轴的精确位移" hidden></ol></fieldset>';
 }
 function refresh(){
  const f=document.querySelector('[data-v103-node-panel]');if(!f)return;
  f.querySelectorAll('[data-v103-chip]').forEach(b=>b.setAttribute('aria-pressed',String(ids.includes(Number(b.dataset.v103Chip)))));
  const k=f.querySelector('[data-v103-key]');k.innerHTML=ids.map(i=>'<option value="'+i+'" '+(key===i?'selected':'')+'>#'+(i+1)+'</option>').join('');
  f.querySelector('[data-v103-key-row]').hidden=operation!=='key';f.querySelector('[data-v103-value-row]').hidden=!['coordinate','spacing'].includes(operation);f.querySelector('[data-v103-value-label]').textContent=operation==='spacing'?'首端起间距 · mm':'面内坐标 · mm';
  const input=f.querySelector('[data-v103-value]');if(input.value!==value)input.value=value;f.querySelector('[data-v103-preview]').disabled=ids.length<(operation==='distribute'?3:2)||!api.can();f.querySelector('[data-v103-apply]').disabled=!plan||!api.can();
  const proof=f.querySelector('[data-v103-proof]');proof.hidden=!plan;proof.innerHTML=plan?plan.moves.map(m=>{const a=axis==='x'?0:1;return '<li><strong>#'+(m.index+1)+'</strong><span>'+fmt(m.from[a])+' → '+fmt(m.to[a])+' mm</span><small>'+(m.delta?(m.delta>0?'+':'')+fmt(m.delta)+' mm':'固定')+'</small></li>';}).join(''):'';
  f.querySelector('[data-v103-result]').textContent=message||('选中 '+ids.length+' / '+count+' 个锚点'+(ids.length?' · #'+ids.map(i=>i+1).join('、#'):''));
 }
 function bind(host){
  const f=host.querySelector('[data-v103-node-panel]');if(!f)return;sync(api.path());refresh();
  const change=()=>{plan=null;message='';refresh();api.redraw();};
  for(const b of f.querySelectorAll('[data-v103-chip]'))b.onclick=()=>{if(!api.can())return;api.activate();select(Number(b.dataset.v103Chip),{toggle:true});api.redraw();};
  f.querySelector('[data-v103-axis]').onchange=e=>{axis=e.target.value;change();};f.querySelector('[data-v103-operation]').onchange=e=>{operation=e.target.value;change();};
  f.querySelector('[data-v103-key]').onchange=e=>{key=Number(e.target.value);change();};f.querySelector('[data-v103-value]').oninput=e=>{value=e.target.value;change();};
  f.querySelector('[data-v103-preview]').onclick=()=>{if(!api.can())return;api.activate();try{
   plan=planPathNodesV103(api.state(),api.geo(),owner,{indices:ids,axis,operation,key,value:value.trim()===''?NaN:Number(value)});
   message='预览 · '+plan.moved+' 个锚点将移动，最大 '+fmt(Math.max(...plan.moves.map(m=>Math.abs(m.delta))))+' mm。图稿尚未更改。';
  }catch(err){plan=null;message=err.message;}refresh();api.redraw();};
  f.querySelector('[data-v103-apply]').onclick=()=>{if(!plan||!api.can())return;try{const next=applyPathNodesV103(api.state(),api.geo(),plan),n=plan.moved;plan=null;message='已移动 '+n+' 个锚点，可一次撤销。';api.commit(next,message);}catch(err){plan=null;message=err.message;}refresh();api.redraw();};
 }
 function overlay(e,p,size){if(!plan||e.id!==owner)return '';const global=pathNodesPanelV86(plan.candidate).map(n=>Object.fromEntries(Object.entries(n).map(([k,v])=>[k,k==='kind'?v:[v[0]+p.x,v[1]+p.y]])));
  return '<g data-v103-node-preview pointer-events="none" stroke="#925515" fill="none"><path d="'+draftPathSvgV86(global,e.pathClosedV86)+'" stroke-width="2" stroke-dasharray="6 3" vector-effect="non-scaling-stroke"/>'+plan.moves.filter(m=>m.delta).map(m=>'<line x1="'+(p.x+m.from[0])+'" y1="'+(p.y+m.from[1])+'" x2="'+(p.x+m.to[0])+'" y2="'+(p.y+m.to[1])+'" stroke-width="1" vector-effect="non-scaling-stroke"/><circle cx="'+(p.x+m.to[0])+'" cy="'+(p.y+m.to[1])+'" r="'+(size*.68)+'" stroke-width="2" vector-effect="non-scaling-stroke"/>').join('')+'</g>';
 }
 return{sync,clear,select,panel,bind,overlay,has:i=>ids.includes(i)};
}
