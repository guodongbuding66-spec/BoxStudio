// Original compact, draft-only standalone transform/appearance controls.
// Printing, physical safety, and persistence remain in the shared models.
import {markRotationEligibleV99,normalizeMarkAngleV99,markCenterV99,markSafeBoundsV99,markBoundsInsideV99} from './markTransformV99.js';
import {markOutlineEligibleV100,markOutlineStrokeV100,makeMarkOutlineStrokeV100} from './markOutlineV100.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=(n,d=3)=>String(+Number(n).toFixed(d)),num=v=>Number(String(v).trim());
const names={x:'X',y:'Y',w:'宽度',h:'高度'};
const chain='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.4 13.6a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 1 0-5.7-5.7l-1.4 1.4M13.6 10.4a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 1 0 5.7 5.7l1.4-1.4"/></svg>';
export function markInspectorTransformV100(el,{linked=false}={}){
 const rotated=markRotationEligibleV99(el),fixed=el.type==='barcode-qr-group',b=markSafeBoundsV99(el),c=markCenterV99(el),outline=markOutlineEligibleV100(el)?markOutlineStrokeV100(el):null,eligibleOutline=markOutlineEligibleV100(el);
 const field=k=>`<label class="v100-metric"><span>${names[k]}</span><input name="${k}" aria-label="${names[k]} 毫米" data-v100-metric="${k}" type="number" step="any" required value="${esc(el[k])}" ${['w','h'].includes(k)?fixed?'readonly':'min="4"':''}><small aria-hidden="true">mm</small></label>`;
 const outlineHtml=eligibleOutline?`<section class="v100-appearance" data-v100-outline aria-label="实体矩形物理描边"><div class="v100-title-row"><b>边框 / 物理描边</b><span data-v100-outline-mode class="v100-mode-badge">${outline?'实体毫米':'旧版口径'}</span></div>${outline?'':`<button data-v100-outline-convert type="button" aria-pressed="false" class="v100-convert" title="此转换需应用属性；可撤销恢复旧版">转换为实体毫米描边</button>`}<label class="v100-metric v100-stroke-metric" ${outline?'':'hidden'} data-v100-outline-field><span>笔宽</span><input data-v100-outline-width name="outlineWidthV100" aria-label="实体矩形描边毫米" type="number" min=".1" max="3" step=".01" value="${outline?.widthMm??.6}" ${outline?'':'disabled'} required><small aria-hidden="true">mm</small></label><small data-v100-outline-note>${outline?'黑色中心描边 · 0.10–3.00 mm · 改尺寸时笔宽不变。':'旧版矩形原样保留输出；只有明确转换并应用后才使用相同 SVG/PDF 实体笔宽。'}</small></section>`:'';
 return `<section class="v100-precision" data-v100-transform-panel aria-label="局部精确变换"><div class="v100-title-row"><b>变换 · mm / °</b><button type="button" data-v100-proportion aria-pressed="${fixed||linked}" ${fixed?'disabled':''} aria-label="${fixed?'固定规格等比':'锁定宽高比例'}" title="${fixed?'条码组合固定规格':'联动宽高；不改变项目，应用才提交'}">${chain}<span>${fixed?'固定比例':linked?'已锁比例':'自由比例'}</span></button></div><div class="v67-fields v100-metric-grid">${['x','y','w','h'].map(field).join('')}</div>${rotated?`<section class="v99-mark-transform v100-angle" data-v99-mark-transform aria-label="精确旋转"><label class="v100-metric"><span>角度</span><input name="r" type="number" step="any" required value="${esc(normalizeMarkAngleV99(Number(el.r||0)))}" data-v99-angle-input data-v100-metric="r" aria-label="对象旋转角度"><small aria-hidden="true">°</small></label><div class="v99-angle-buttons" role="group" aria-label="快捷旋转（直接应用）"><button type="button" data-v99-angle-button="-90" title="逆时针90度并应用">↶ 90</button><button type="button" data-v99-angle-button="reset" title="恢复0度并应用">0</button><button type="button" data-v99-angle-button="90" title="顺时针90度并应用">↷ 90</button></div></section>`:'<small class="v100-minor">此类型保持原方向，未开放非验证旋转。</small>'}<div class="v99-occupied-frame v100-occupied" data-v99-occupied-frame><div class="v100-title-row"><b>保守占位外接框 · mm</b><small data-v100-draft-kind>当前对象</small></div><dl><div><dt>X</dt><dd data-v99-bbox-x>${f(b.x)}</dd></div><div><dt>Y</dt><dd data-v99-bbox-y>${f(b.y)}</dd></div><div><dt>W</dt><dd data-v99-bbox-w>${f(b.w)}</dd></div><div><dt>H</dt><dd data-v99-bbox-h>${f(b.h)}</dd></div></dl><small data-v100-center>中心 ${f(c.x)}, ${f(c.y)} · 局部框 X/Y/W/H</small></div><div class="v100-draft-footer"><span data-v100-draft-status role="status" aria-live="polite">当前变换，未修改</span><button data-v100-reset-transform type="button" disabled title="撤销未提交的变换和实体笔宽草稿">重置草稿</button></div><details class="v100-key-help"><summary>数字快捷键 · 参考点</summary><p>↑/↓：0.1 mm；Shift：1 mm；Alt：0.01 mm。角度：1°、Shift 15°、Alt 0.1°。Enter 应用实际属性。旋转固定中心；外接框不是墨迹外形。蓝色旋转柄可拖动并 Shift 吸附15°。</p></details></section>${outlineHtml}`;
}
export function bindMarkInspectorV100(form,source,artboard,{linked=false,onProportion=()=>{}}={}){
 if(!form||!source)return;
 const q=s=>form.querySelector(s),ratioBtn=q('[data-v100-proportion]'),fields=[...form.querySelectorAll('[data-v100-metric]')],reset=q('[data-v100-reset-transform]'),status=q('[data-v100-draft-status]'),kind=q('[data-v100-draft-kind]'),width=form.elements.outlineWidthV100,convert=q('[data-v100-outline-convert]'),outlineField=q('[data-v100-outline-field]'),outlineMode=q('[data-v100-outline-mode]'),outlineNote=q('[data-v100-outline-note]'),oldOutline=markOutlineEligibleV100(source)?markOutlineStrokeV100(source):null;
 const fixed=source.type==='barcode-qr-group';let lock=fixed||linked,ratio=source.w/source.h,converting=false;
 function setLock(value){lock=fixed||value;if(ratioBtn){ratioBtn.setAttribute('aria-pressed',String(lock));if(!fixed)ratioBtn.querySelector('span').textContent=lock?'已锁比例':'自由比例';}if(!fixed)onProportion(lock);}
 function setConvert(value){converting=!!value;if(convert){convert.setAttribute('aria-pressed',String(converting));convert.textContent=converting?'取消本次转换':'转换为实体毫米描边';outlineField.hidden=!converting;width.disabled=!converting;outlineMode.textContent=converting?'转换草稿':'旧版口径';outlineNote.textContent=converting?'应用属性才转换；以黑色中心毫米描边输出。可用项目撤销恢复旧版。':'旧版矩形原样保留输出；只有明确转换并应用后才使用相同 SVG/PDF 实体笔宽。';}}
 function readDraft(){
  const next={...source};for(const k of ['x','y','w','h']){const value=form.elements[k]?.value;if(value==null||!value.trim()||!Number.isFinite(num(value)))throw Error('请输入有效毫米数。');next[k]=num(value);}
  if(next.w<4||next.h<4)throw Error('宽、高至少为 4 mm。');
  const angle=form.elements.r;if(angle){if(!angle.value.trim()||!Number.isFinite(num(angle.value)))throw Error('请输入有效角度。');next.r=normalizeMarkAngleV99(num(angle.value));}
  if(width&&(oldOutline||converting)){if(!width.value.trim())throw Error('请输入实体描边毫米数。');next.outlineStrokeV100=makeMarkOutlineStrokeV100(num(width.value));}
  return next;
 }
 function update(){
  let changed=false;
  try{
   const draft=readDraft(),b=markSafeBoundsV99(draft),c=markCenterV99(draft),after=JSON.stringify(draft.outlineStrokeV100||null),before=JSON.stringify(source.outlineStrokeV100||null);
   changed=['x','y','w','h'].some(k=>draft[k]!==source[k])||Number(draft.r||0)!==Number(source.r||0)||after!==before;
   for(const k of ['x','y','w','h'])q('[data-v99-bbox-'+k+']').textContent=f(b[k]);
   q('[data-v100-center]').textContent='中心 '+f(c.x)+', '+f(c.y)+' · 局部框 X/Y/W/H';
   kind.textContent=changed?'草稿占位':'当前对象';
   const inside=markBoundsInsideV99(b,artboard,{tolerance:1e-7});
   status.dataset.error=String(!inside);
   status.textContent=!inside?'外接框超出画布 · 提交/印前继续检查':changed?'草稿未应用 · Enter 或应用属性':'当前变换，未修改';
  }catch(error){changed=true;kind.textContent='无效草稿';status.dataset.error='true';status.textContent=error.message||String(error);}
  reset.disabled=!changed;
 }
 function linkOther(input){
  if(!lock||fixed||!['w','h'].includes(input.name)||!input.value.trim())return;
  const n=num(input.value);if(!Number.isFinite(n)||n<=0||!Number.isFinite(ratio)||ratio<=0)return;
  const other=form.elements[input.name==='w'?'h':'w'];if(other&&!other.readOnly)other.value=f(input.name==='w'?n/ratio:n*ratio,7);
 }
 function key(event){
  if(!['ArrowUp','ArrowDown'].includes(event.key)||event.ctrlKey||event.metaKey||event.target.matches(':disabled,[readonly]'))return;
  const i=event.target,k=i.name,base=i.value.trim()?num(i.value):NaN;if(!Number.isFinite(base))return;
  event.preventDefault();const step=k==='r'?(event.shiftKey?15:event.altKey?.1:1):k==='outlineWidthV100'?(event.shiftKey?.1:.01):(event.shiftKey?1:event.altKey?.01:.1);
  let value=base+(event.key==='ArrowUp'?step:-step);if(k==='r')value=normalizeMarkAngleV99(value);
  i.value=f(value,k==='outlineWidthV100'?2:6);i.dispatchEvent(new Event('input',{bubbles:true}));
 }
 for(const input of fields){input.addEventListener('input',()=>{linkOther(input);update();});input.addEventListener('keydown',key);}
 width?.addEventListener('input',update);width?.addEventListener('keydown',key);
 if(ratioBtn&&!fixed)ratioBtn.onclick=()=>{if(!lock){const w=num(form.elements.w.value),h=num(form.elements.h.value);if(w>0&&h>0&&Number.isFinite(w/h))ratio=w/h;}setLock(!lock);};
 if(convert)convert.onclick=()=>{setConvert(!converting);update();if(converting)width.focus({preventScroll:true});};
 reset.onclick=()=>{for(const k of ['x','y','w','h','r'])if(form.elements[k])form.elements[k].value=source[k]??0;if(width)width.value=oldOutline?.widthMm??.6;ratio=source.w/source.h;if(convert)setConvert(false);const error=q('[data-property-error]');if(error)error.textContent='';update();};
 form.addEventListener('change',e=>{if(e.target.matches('[data-v100-metric],[data-v100-outline-width]'))update();});
 update();
}
