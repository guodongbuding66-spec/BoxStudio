// Draft-only native path paint editor for local shelf records or a selected
// project's embedded icon snapshot. Never touches other objects or the shelf.
import {personalHandlingElementV96,editPersonalHandlingPrimitiveV97,validatePersonalHandlingIconV96} from './personalHandlingIconsV96.js';
import {handlingSvgV72} from './handlingSymbolsV72.js';
import {iconV67} from './uiIconsV67.js';
import {vectorTabsV98,vectorPanelsV98,makePersonalVectorToolsV98} from './personalVectorToolsUiV98.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const checkHex=v=>{if(!/^#[0-9a-f]{6}$/i.test(v))throw new Error('请输入 #RRGGBB 六位实色颜色。');return v.toLowerCase();};
const copy=r=>structuredClone(r),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const mm=v=>String(+v.toFixed(9));
function preview(record,w,h){return handlingSvgV72({...personalHandlingElementV96(record),w,h});}
export function openPersonalPaintV97(record,{anchor=document.activeElement,onApply,onSaveAs,scope='library',width=40,height=40}={}){
 if(!document.querySelector('[data-v96-personal-css]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./personalIconLibraryV96.css',import.meta.url).href;css.dataset.v96PersonalCss='true';document.head.append(css);}
 const original=validatePersonalHandlingIconV96(record),scale=Math.min(width,height);if(!(scale>0&&Number.isFinite(scale)))throw new Error('图标实际尺寸无效。');
 let draft=copy(original),active=0,invalid=false,dirty=false,discardPending=false;
 const d=document.createElement('dialog');d.className='v67-dialog v97-paint-dialog';d.setAttribute('aria-label','原生图元编辑：'+original.name);
 const applyLabel=scope==='project'?'应用到此项目对象':'保存到原图库记录';
 d.innerHTML=`<header><div><small class="v95-symbol-kicker">原生路径 · ${scope==='project'?'项目独立快照':'本机图标库'}</small><h2>原生图元编辑</h2><p>${esc(original.name)} · <span data-v98-record-count>${original.primitives.length}</span> 个原生图元</p></div><button type="button" data-v97-paint-close aria-label="关闭图元编辑">${iconV67('close',20)}</button></header>
 ${vectorTabsV98()}
 <div class="v97-paint-workspace"><section class="v97-paint-proof"><div class="v97-preview-head"><b>实际矢量预览</b><small>${mm(width)} × ${mm(height)} mm</small></div><div class="v97-checker"><svg data-v97-paint-preview viewBox="0 0 ${width} ${height}" role="img" aria-label="图元实际颜色预览"></svg></div><label class="v97-inline"><input type="checkbox" data-v97-isolate><span data-v98-isolate-label> 仅预览选中的图元</span></label><small class="v97-paint-explainer">棋盘为透明模拟；白色是实色，不是透明。白墨需另行确认工艺。点击路径或列表切换。</small></section>
 <section class="v97-paint-controls"><label>图元（按源文件绘制顺序）<select data-v97-primitive aria-label="选择原生图元"></select></label><div class="v97-path-chip" data-v97-path-info></div>
 <div data-v98-color-panel><fieldset><legend>填充</legend><label>填充状态<select data-v97-fill-mode><option value="color">实色填充</option><option value="none">无填充 / 透明</option></select></label><div class="v97-color-row"><input data-v97-fill-picker type="color" aria-label="填充取色"><label>RGB HEX<input data-v97-fill-hex type="text" maxlength="7" spellcheck="false" aria-label="填充 HEX"></label><button type="button" data-v97-white="fill">白色</button></div><label>复合路径规则<select data-v97-fill-rule><option value="nonzero">非零环绕</option><option value="evenodd">奇偶 / 复合孔洞</option></select></label></fieldset>
 <fieldset><legend>描边</legend><label>描边状态<select data-v97-stroke-mode><option value="color">实色描边</option><option value="none">无描边</option></select></label><div class="v97-color-row"><input data-v97-stroke-picker type="color" aria-label="描边取色"><label>RGB HEX<input data-v97-stroke-hex type="text" maxlength="7" spellcheck="false" aria-label="描边 HEX"></label><button type="button" data-v97-white="stroke">白色</button></div><label>实际描边宽度 mm<input data-v97-stroke-width type="number" min="0.000001" max="${scale}" step="any" aria-label="实际描边宽度 毫米"></label><div class="v97-paint-two"><label>端点<select data-v97-cap><option value="butt">平头</option><option value="round">圆头</option><option value="square">方头</option></select></label><label>连接<select data-v97-join><option value="miter">尖角</option><option value="round">圆角</option><option value="bevel">斜角</option></select></label></div></fieldset>
 </div>${vectorPanelsV98()}</section></div>
 <footer class="v97-paint-footer"><p data-v97-paint-error role="alert"></p><p data-v97-paint-status role="status"></p><small>${scope==='project'?'仅更改此对象的独立快照，不修改私人库、其他对象或旧项目。一次撤销。':'此编辑仅更改本机库记录；已插入的项目快照不变。可另存为新版本。'}</small><div><button type="button" data-v98-close-workspace>关闭</button><button type="button" data-v97-paint-reset>重置草稿</button>${onSaveAs?'<button type="button" data-v97-paint-saveas>另存新版本</button>':''}<button type="button" data-v97-paint-apply class="primary" data-v94-control="solid">${applyLabel}</button></div><div data-v97-paint-discard hidden class="v96-confirm"><b>放弃未保存的图元修改？</b><div><button data-v97-paint-stay>继续编辑</button><button data-v97-paint-leave>放弃草稿</button></div></div></footer>`;
 document.body.append(d);const q=s=>d.querySelector(s),sel=q('[data-v97-primitive]'),proof=q('[data-v97-paint-preview]'),error=q('[data-v97-paint-error]'),status=q('[data-v97-paint-status]');
 let tools98;
 const set=(s,v)=>q(s).value=v,hex=k=>q('[data-v97-'+k+'-hex]'),picker=k=>q('[data-v97-'+k+'-picker]'),mode=k=>q('[data-v97-'+k+'-mode]'),strokeWidth=q('[data-v97-stroke-width]');
 function availability(){
  for(const k of ['fill','stroke']){const off=mode(k).value==='none';hex(k).disabled=picker(k).disabled=q('[data-v97-white='+k+']').disabled=off;if(k==='stroke')strokeWidth.disabled=q('[data-v97-cap]').disabled=q('[data-v97-join]').disabled=off;}
 }
 function flags(){
  dirty=!same(original,draft);q('[data-v97-paint-apply]').disabled=invalid||!dirty;q('[data-v97-paint-reset]').disabled=!invalid&&!dirty;if(onSaveAs)q('[data-v97-paint-saveas]').disabled=invalid;
  status.textContent=invalid?'无效值尚未写入预览。':dirty?'草稿已修改 · 尚未保存':'未修改原始记录';
 }
 function draw(){
  q('[data-v98-record-count]').textContent=draft.primitives.length;
  proof.innerHTML=preview(draft,width,height);
  [...proof.querySelectorAll('path')].forEach((p,i)=>{p.dataset.v97PreviewPath=String(i);p.style.cursor='pointer';const show=tools98?.shouldShow(i,active,q('[data-v97-isolate]').checked)??(!q('[data-v97-isolate]').checked||i===active);p.style.opacity=show?'1':'0';p.style.pointerEvents=show?'visiblePainted':'none';p.addEventListener('click',()=>{if(!tools98?.onPathClick(i))choose(i);});});
  sel.innerHTML=draft.primitives.map((p,i)=>'<option value="'+i+'" '+(i===active?'selected':'')+'>图元 '+(i+1)+' · '+(p.fill?p.fillColor:'无填充')+' / '+(p.stroke?p.strokeColor:'无描边')+'</option>').join('');
  const p=draft.primitives[active];q('[data-v97-path-info]').textContent=p.ops.length+' 条原生命令 · '+(p.rule==='evenodd'?'奇偶填充':'非零填充')+' · '+(p.stroke?mm(p.stroke*scale)+' mm 描边':'无描边');
  tools98?.draw();
 }
 function load(){
  const p=draft.primitives[active];invalid=false;error.textContent='';
  mode('fill').value=p.fill?'color':'none';mode('stroke').value=p.stroke?'color':'none';
  for(const [k,v] of [['fill',p.fillColor],['stroke',p.strokeColor]])hex(k).value=picker(k).value=v||'#000000';
  strokeWidth.value=mm(p.stroke?p.stroke*scale:Math.min(.5,scale/20));set('[data-v97-fill-rule]',p.rule);set('[data-v97-cap]',p.cap);set('[data-v97-join]',p.join);
  availability();draw();flags();
 }
 function edit(){
  try{availability();const p=draft.primitives[active],fc=mode('fill').value==='color'?checkHex(hex('fill').value):null,sc=mode('stroke').value==='color'?checkHex(hex('stroke').value):null,widthMM=Number(strokeWidth.value);
   if(sc&&(!Number.isFinite(widthMM)||widthMM<=0))throw new Error('实色描边需要正数毫米宽度。');
   const stroke=sc?(Math.abs(widthMM-p.stroke*scale)<1e-8?p.stroke:widthMM/scale):0,draftNext=editPersonalHandlingPrimitiveV97(draft,active,{fillColor:fc,strokeColor:sc,stroke,rule:q('[data-v97-fill-rule]').value,cap:q('[data-v97-cap]').value,join:q('[data-v97-join]').value});
   draft=draftNext;invalid=false;error.textContent='';if(fc)picker('fill').value=fc;if(sc)picker('stroke').value=sc;draw();
  }catch(e){invalid=true;error.textContent=e.message||String(e);}flags();return !invalid;
 }
 function choose(i){if(invalid){sel.value=String(active);error.textContent+='（先修正当前值或重置草稿。）';return;}active=i;load();}
 sel.onchange=()=>choose(Number(sel.value));q('[data-v97-isolate]').onchange=draw;
 for(const k of ['fill','stroke']){mode(k).onchange=edit;hex(k).oninput=edit;picker(k).oninput=()=>{hex(k).value=picker(k).value;edit();};q('[data-v97-white='+k+']').onclick=()=>{hex(k).value='#ffffff';edit();};}
 for(const s of ['[data-v97-stroke-width]','[data-v97-fill-rule]','[data-v97-cap]','[data-v97-join]'])q(s).onchange=edit;
 tools98=makePersonalVectorToolsV98({dialog:d,proof,width,height,getDraft:()=>draft,getActive:()=>active,isInvalid:()=>invalid,setActive:choose,replaceDraft:(next,idx)=>{draft=next;active=Math.max(0,Math.min(idx,next.primitives.length-1));load();},refresh:draw,report:message=>{error.textContent=message;}});
 q('[data-v97-paint-reset]').onclick=()=>{draft=copy(original);active=0;tools98.reset();discardPending=false;q('[data-v97-paint-discard]').hidden=true;load();};
 function requestClose(){if((dirty||invalid)&&!discardPending){discardPending=true;q('[data-v97-paint-discard]').hidden=false;q('[data-v97-paint-stay]').focus();return;}if(!dirty&&!invalid)d.close();}
 q('[data-v97-paint-close]').onclick=requestClose;q('[data-v98-close-workspace]').onclick=requestClose;d.addEventListener('cancel',e=>{e.preventDefault();requestClose();});
 q('[data-v97-paint-stay]').onclick=()=>{discardPending=false;q('[data-v97-paint-discard]').hidden=true;q('[data-v97-paint-close]').focus();};q('[data-v97-paint-leave]').onclick=()=>d.close();
 function save(fn){if(invalid)return;try{fn(copy(draft),copy(original));d.close();}catch(e){error.textContent=e.message||String(e);}}
 q('[data-v97-paint-apply]').onclick=()=>{if(dirty)save(onApply);};if(onSaveAs)q('[data-v97-paint-saveas]').onclick=()=>save(onSaveAs);
 d.addEventListener('close',()=>{d.remove();if(anchor?.isConnected)anchor.focus({preventScroll:true});},{once:true});load();d.showModal();sel.focus();return d;
}
// Only the exact selected, unlocked snapshot can be updated. Callers decide
// the active selection and view using the genuine editor state; commit once.
export function openProjectPersonalPaintV97({getState,getSelection,commit,anchor=document.activeElement}){
 const before=getState(),ids=getSelection(),source=before.elements.find(e=>e.id===ids[0]);
 if(ids.length!==1||source?.icon!=='personal-v96'||source.locked||source.hidden||before.hiddenGroups?.[source.group])throw new Error('请选择一个可见、未锁定的本机图标对象。');
 const snapshot=copy(source),context=JSON.stringify([before.page,before.projectId,before.editorTab,before.activeMarkFaceV74]);
 return openPersonalPaintV97(snapshot.personalHandlingV96,{scope:'project',width:source.w,height:source.h,anchor,onApply:next=>{
  const s=getState(),currentIds=getSelection(),obj=s.elements.find(e=>e.id===snapshot.id);
  if(context!==JSON.stringify([s.page,s.projectId,s.editorTab,s.activeMarkFaceV74])||currentIds.length!==1||currentIds[0]!==snapshot.id||!same(obj,snapshot)||obj.locked||obj.hidden||s.hiddenGroups?.[obj.group])throw new Error('项目、画板、对象或锁定状态已改变；请重新打开图元编辑。');
  const updated=copy(s),e=updated.elements.find(e=>e.id===snapshot.id);e.personalHandlingV96=validatePersonalHandlingIconV96(next);commit(updated);
 }});
}
