import {mountRangeTypeStylesV93} from './typeStyleUiV93.js';
import {editRunsV82,selectionV82,replaceStyleV82,patchRichSelectionV83,richStylesAtV83} from './textEditsV82.js';
import {FONTS_V79} from './fontCatalogV79.js';
import {FONTS_ALL_V79 as FONTS_V74} from './fontSystemV74.js';
export function installRichTextUiV77(form,draft,refresh,{getElement=null,variables={}}={}){
 const css=new URL('./specimenShelfV83.css',import.meta.url);if(!document.querySelector('[data-specimen-css]')){const link=document.createElement('link');link.rel='stylesheet';link.href=css;link.dataset.specimenCss='true';document.head.append(link);}
 const section=document.createElement('fieldset');section.className='v77-rich-controls';section.innerHTML=`<legend>混合富文本 · 样式片段</legend>
 <p data-rich-selection aria-live="polite">在上方文字内容中选中一段文字。</p><div class="v83-rich-run-list" data-rich-runs aria-label="已有样式片段"></div>
 <label>片段字体<select data-rich-font>${FONTS_V74.map(f=>`<option value="${f.id}">${f.label}</option>`).join('')}</select></label><label>真实字重<select data-rich-weight></select></label>
 <div class="v76-fields"><label>片段字号 · mm<input data-rich-size type="number" min="1" max="80" step="any" value="6"></label><label>片段颜色<input data-rich-color type="color" value="#315cda"></label></div>
 <div class="v76-style-toggles">${[['bold','粗体'],['italic','斜体'],['underline','下划线'],['strike','删除线']].map(([k,label])=>`<label class="v76-toggle"><input data-rich-style="${k}" type="checkbox">${label}</label>`).join('')}</div>
 <div class="v92-type-grid"><label>片段字距 · 1/1000 em<input data-rich-tracking-v92 type="number" min="-500" max="1000" step="1" placeholder="继承段落"></label><label>基线偏移 · 1/1000 em<input data-rich-baseline-v92 type="number" min="-1000" max="1000" step="1" placeholder="0"></label></div>
 <label>字符位置<select data-rich-script-v92><option value="normal">正常基线</option><option value="super">上标 · 保留原字号</option><option value="sub">下标 · 保留原字号</option></select></label><small data-rich-advanced-v92>空字距继承段落；正基线横排向上、竖排向右。1000 em 单位 = 一个字号。</small>
 <div class="v92-rich-presets" role="group" aria-label="快捷字符样式"><button type="button" data-rich-quick-v92="super">上标 x²</button><button type="button" data-rich-quick-v92="sub">下标 H₂O</button><button type="button" data-rich-quick-v92="spaced">宽字距</button><button type="button" data-rich-quick-v92="normal">恢复常规</button></div>
 <div class="v77-rich-actions"><button type="button" data-rich-apply>应用到选中文字</button><button type="button" data-rich-clear>清除选区样式</button><button type="button" data-rich-clear-all>清除全部样式</button></div><small data-rich-count></small>`;
 section.disabled=Boolean(draft.locked);form.querySelector('.v76-text-controls').append(section);
 const text=form.elements.template,$=s=>section.querySelector(s),list=$('[data-rich-runs]'),font=$('[data-rich-font]'),weight=$('[data-rich-weight]'),size=$('[data-rich-size]'),color=$('[data-rich-color]'),tracking=$('[data-rich-tracking-v92]'),baseline=$('[data-rich-baseline-v92]'),script=$('[data-rich-script-v92]'),toggles=['bold','italic','underline','strike'];
 let range=null,loaded=null,content=text.value,prior=null,changed=new Set();const undo=[],redo=[];
 const base=()=>({fontId:form.elements.fontIdV74?.value||'sans-sc',fontWeightV79:Number(form.querySelector('[data-v79-weight]')?.value)||400,fontSize:Number(form.elements.fontSize?.value)||5,color:form.elements.color?.value||'#111111',...(draft.textStyleV76?.colorLinkV104?{colorLinkV104:{...draft.textStyleV76.colorLinkV104,...(draft.textStyleV76.color?.toLowerCase()!==form.elements.color?.value?.toLowerCase()?{override:true}:{})}}:{}),bold:Boolean(form.elements.bold?.checked),italic:Boolean(form.elements.italic?.checked),underline:Boolean(form.elements.underline?.checked),strike:Boolean(form.elements.strike?.checked)});
 const weights=preferred=>{const rows=FONTS_V79.find(f=>f.id===font.value)?.weights||[400,700];weight.innerHTML=rows.map(w=>`<option value="${w}">${w}</option>`).join('');weight.value=String(rows.includes(Number(preferred))?preferred:rows[0]);$('[data-rich-style="bold"]').checked=Number(weight.value)>=700;};
 font.onchange=()=>{const w=weight.value;weights(w);changed.add('fontId');if(weight.value!==w)changed.add('fontWeightV79');};weight.onchange=()=>{$('[data-rich-style="bold"]').checked=Number(weight.value)>=700;changed.add('fontWeightV79');changed.add('bold');};
 for(const attr of toggles){const n=$('[data-rich-style="'+attr+'"]');n.oninput=e=>{n.indeterminate=false;changed.add(attr);if(attr==='bold'){const w=n.checked?'700':'400';if([...weight.options].some(o=>o.value===w))weight.value=w;else{n.checked=false;weight.value=weight.options[0].value;}changed.add('fontWeightV79');}};}
 size.oninput=()=>changed.add('fontSize');color.oninput=()=>changed.add('color');tracking.oninput=()=>changed.add('trackingV92');baseline.oninput=()=>changed.add('baselineV92');script.onchange=()=>changed.add('scriptV92');weights(400);
 function updateList(){const runs=draft.textRunsV77||[];list.replaceChildren();for(const r of runs){
   const b=document.createElement('button');b.type='button';b.dataset.richRun=String(r.start)+'-'+r.end;b.setAttribute('aria-pressed',String(Boolean(range&&range.start===r.start&&range.end===r.end)));
   const swatch=document.createElement('i');swatch.className='v83-rich-swatch';swatch.style.background=r.color;
   const label=document.createElement('span');label.className='v83-rich-sample';label.textContent=text.value.slice(r.start,r.end).replace(/\n/g,'↵');
   const meta=document.createElement('small');meta.textContent=(FONTS_V74.find(f=>f.id===r.fontId)?.label||r.fontId)+' · '+Math.round(r.fontSize*10)/10+' mm'+(r.scriptV92==='super'?' · 上标':r.scriptV92==='sub'?' · 下标':'')+(r.trackingV92!==undefined?' · 字距 '+r.trackingV92:'')+(r.baselineV92?' · 基线 '+r.baselineV92:'');
   b.append(swatch,label,meta);b.onclick=()=>{text.setSelectionRange(r.start,r.end);select(true);list.querySelector('[data-rich-run="'+r.start+'-'+r.end+'"]')?.focus({preventScroll:true});};list.append(b);
  }
  if(!runs.length){const hint=document.createElement('small');hint.textContent='暂无混合样式；选择一段文字后可以单独设定。';list.append(hint);}
  $('[data-rich-count]').textContent=runs.length+' 个样式片段 · 同步矢量导出';
 }
 function select(force=false){
   const next=text.selectionEnd>text.selectionStart?selectionV82(text.value,text.selectionStart,text.selectionEnd):null;
   if(!force&&next?.start===range?.start&&next?.end===range?.end)return;
   range=next;changed=new Set();if(!range){$('[data-rich-selection]').textContent='在上方文字内容中选中一段文字。';updateList();return;}
   const result=richStylesAtV83(draft.textRunsV77||[],range,base());loaded=result.first;const m=new Set(result.mixed);
   font.value=loaded.fontId;weights(loaded.fontWeightV79);size.value=String(loaded.fontSize);color.value=loaded.color;
   tracking.value=loaded.trackingV92===undefined?'':String(loaded.trackingV92);tracking.placeholder=m.has('trackingV92')?'混合 · 未改保留':'继承段落';
   baseline.value=loaded.baselineV92===undefined?'':String(loaded.baselineV92);baseline.placeholder=m.has('baselineV92')?'混合 · 未改保留':'0';
   script.value=loaded.scriptV92||'normal';
   const box=$('[data-rich-advanced-v92]');box.textContent=(m.has('trackingV92')||m.has('baselineV92')||m.has('scriptV92')?'选区含混合字符位置，未改属性保留。':'')+' 字距/基线以 1/1000 em 表示；原字号 '+loaded.fontSize.toFixed(2)+' mm。上/下标可恢复，不改变原字号。';
   for(const k of toggles){const n=$('[data-rich-style="'+k+'"]');n.checked=loaded[k];n.indeterminate=m.has(k);}
   $('[data-rich-selection]').textContent='已选：'+text.value.slice(range.start,range.end).slice(0,40)+(m.size?' · 混合样式，未改属性将保留':' · 当前样式已载入');updateList();
 }
 text.addEventListener('select',()=>select());text.addEventListener('keyup',()=>select());text.addEventListener('pointerup',()=>select());
 text.addEventListener('beforeinput',ev=>{prior={start:text.selectionStart,end:text.selectionEnd};if(prior.start===prior.end&&ev.inputType==='deleteContentBackward')prior.start=Math.max(0,prior.start-1);else if(prior.start===prior.end&&ev.inputType==='deleteContentForward')prior.end=Math.min(content.length,prior.end+1);});
 text.addEventListener('input',ev=>{if(text.value!==content){const snapshot={text:content,runs:draft.textRunsV77||[]};const source=ev.inputType==='historyUndo'?undo:ev.inputType==='historyRedo'?redo:null,dest=source===undo?redo:undo,match=source?.findLastIndex(s=>s.text===text.value)??-1;
  if(source&&match>=0){draft.textRunsV77=source[match].runs;source.splice(match);}else{draft.textRunsV77=editRunsV82(content,text.value,snapshot.runs,prior);if(!source)redo.length=0;}dest.push(snapshot);if(dest.length>60)dest.shift();content=text.value;range=null;}prior=null;select(true);});
 $('[data-rich-apply]').onclick=()=>{try{
  select();if(!range)throw Error('请先在文字内容中选中一段文字。');
  const current={fontId:font.value,fontWeightV79:Number(weight.value),fontSize:Number(size.value),color:color.value,trackingV92:tracking.value.trim()===''?null:Number(tracking.value),baselineV92:baseline.value.trim()===''?null:Number(baseline.value),scriptV92:script.value};for(const k of toggles)current[k]=$('[data-rich-style="'+k+'"]').checked;
  if(!Number.isFinite(current.fontSize)||current.fontSize<1||current.fontSize>80)throw Error('片段字号必须为 1–80 mm。');
  const patch={};for(const [k,v] of Object.entries(current)){
   if(['trackingV92','baselineV92','scriptV92'].includes(k)){if(changed.has(k))patch[k]=v;}
   else if(changed.has(k)||v!==loaded?.[k])patch[k]=v;
  }
  if(Object.hasOwn(patch,'trackingV92')&&patch.trackingV92!==null&&(!Number.isInteger(patch.trackingV92)||patch.trackingV92< -500||patch.trackingV92>1000))throw Error('片段字距必须为 -500–1000。');
  if(Object.hasOwn(patch,'baselineV92')&&patch.baselineV92!==null&&(!Number.isInteger(patch.baselineV92)||patch.baselineV92< -1000||patch.baselineV92>1000))throw Error('基线偏移必须为 -1000–1000。');
  if(!Object.keys(patch).length){$('[data-rich-selection]').textContent='样式没有变更。请选择需要调整的属性。';return;}
  const runs=patchRichSelectionV83(draft.textRunsV77||[],range,base(),patch);if(runs.length>80)throw Error('最多支持 80 个样式片段。');
  draft.textRunsV77=runs;select(true);refresh();
 }catch(e){$('[data-rich-selection]').textContent=e.message;}};
 for(const button of section.querySelectorAll('[data-rich-quick-v92]'))button.onclick=()=>{
  try{select();if(!range)throw Error('请先在文字内容中选中一段文字。');
   const kind=button.dataset.richQuickV92,patch=kind==='normal'?{scriptV92:'normal',baselineV92:null,trackingV92:null}:kind==='spaced'?{trackingV92:100}:{scriptV92:kind};
   const runs=patchRichSelectionV83(draft.textRunsV77||[],range,base(),patch);if(runs.length>80)throw Error('最多支持 80 个样式片段。');draft.textRunsV77=runs;select(true);refresh();
  }catch(e){$('[data-rich-selection]').textContent=e.message;}
 };
 $('[data-rich-clear]').onclick=()=>{select();if(!range)return;const next=replaceStyleV82(draft.textRunsV77,range);if(next.length>80){$('[data-rich-selection]').textContent='最多支持 80 个样式片段。';return;}draft.textRunsV77=next;select(true);refresh();};
 $('[data-rich-clear-all]').onclick=()=>{draft.textRunsV77=[];select(true);refresh();};updateList();
 if(getElement)mountRangeTypeStylesV93(section,{getElement,getRange:()=>range?{...range}:null,setRuns:runs=>{draft.textRunsV77=runs;select(true);},refresh,variables});
}
