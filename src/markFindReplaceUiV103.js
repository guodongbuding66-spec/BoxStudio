import {markReplacePlanV103,applyMarkReplaceV103} from './markFindReplaceV103.js';
import {prepareFontsV74,fontGlyphIssuesV74} from './fontSystemV74.js';
import {renderTemplate} from './variables.js';
import {markRotatedTextLayoutV99} from './markRotationPrintV99.js';
const html=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
export function openMarkReplaceV103({anchor,state,selection,commit,notify}){
 if(document.querySelector('dialog[open]'))return;
 if(!document.querySelector('[data-fr-styles]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./markFindReplaceV103.css',import.meta.url);l.dataset.frStyles='';document.head.append(l);}
 const d=document.createElement('dialog');d.className='mark-find-v103';d.setAttribute('aria-labelledby','fr103-title');
 d.innerHTML='<header><div><small>SHIPPING MARKS / BATCH EDIT</small><h2 id="fr103-title">查找与替换</h2><p>先对照正侧唛差异，再一次应用。</p></div><button type="button" data-fr-close aria-label="关闭查找与替换">×</button></header>'+
 '<section class="fr-controls"><label>匹配属性<select data-fr-mode><option value="literal">文字原文</option><option value="size">字号（mm）</option></select></label><label>查找范围<select data-fr-scope><option value="current">当前唛面</option><option value="selection">当前面已选对象</option><option value="both">正唛和侧唛</option></select></label><label>查找<input data-fr-find maxlength="256" autocomplete="off" placeholder="例如：SKU"></label><label>替换为<input data-fr-replace maxlength="256" autocomplete="off" placeholder="例如：ITEM"></label></section>'+
 '<p class="fr-help" data-fr-help></p><section class="fr-list"><div class="fr-line"><h3>变更预览</h3><label><input type="checkbox" data-fr-all> 全选可改项</label></div><p data-fr-status aria-live="polite" role="status"></p><div data-fr-rows></div><div class="fr-pages" hidden><button data-fr-prev>上一页</button><span data-fr-page></span><button data-fr-next>下一页</button></div></section>'+
 '<footer><p data-fr-foot aria-live="polite"></p><button data-fr-apply disabled>应用替换</button></footer>';
 const $=s=>d.querySelector(s);let draft=null,chosen=new Set(),page=0,busy=false,source=null;
 function close(){if(busy)return;d.close();d.remove();if(anchor?.isConnected)anchor.focus({preventScroll:true});}
 $('[data-fr-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close();};
 function totals(){
  const rows=draft?.rows||[],eligible=rows.filter(r=>r.patch),count=eligible.filter(r=>chosen.has(r.key)).reduce((t,r)=>t+r.count,0);
  $('[data-fr-all]').checked=eligible.length>0&&eligible.every(r=>chosen.has(r.key));$('[data-fr-all]').indeterminate=chosen.size>0&&chosen.size<eligible.length;$('[data-fr-all]').disabled=!eligible.length||busy;
  $('[data-fr-apply]').disabled=busy||!chosen.size;$('[data-fr-apply]').textContent=busy?'正在校验…':'应用替换'+(chosen.size?'（'+chosen.size+'）':'');
  $('[data-fr-foot]').textContent=chosen.size?'已选 '+chosen.size+' 个对象，'+count+' 处；可一步撤销。':'未写入文档。';
 }
 function list(){
  const rows=draft?.rows||[],pages=Math.max(1,Math.ceil(rows.length/24));page=Math.min(page,pages-1);const host=$('[data-fr-rows]');host.innerHTML='';
  for(const [n,r] of rows.slice(page*24,page*24+24).entries()){
   const lab=document.createElement('label');lab.className='fr-row';lab.dataset.frResult=r.id;lab.dataset.face=r.face;lab.innerHTML='<input type="checkbox" data-fr-index="'+(page*24+n)+'" aria-label="选择 '+html(r.faceName+' '+r.id)+'" '+(r.patch?'':'disabled')+' '+(chosen.has(r.key)?'checked':'')+'><span><span class="fr-tag">'+r.faceName+'</span> <b>'+html(r.id)+'</b><span class="fr-diff">'+html(r.before)+'</span>'+(r.patch?'<span class="fr-new">→ '+html(r.after)+'</span>':'')+'</span><span class="fr-meta">'+html(r.reason||(r.count+' 处'+(r.skipped?'；另保护 '+r.skipped+' 处':'')))+'</span>';
   lab.querySelector('input').onchange=e=>{if(e.target.checked)chosen.add(r.key);else chosen.delete(r.key);totals();};host.append(lab);
  }
  $('.fr-pages').hidden=pages<=1;$('[data-fr-page]').textContent=(page+1)+' / '+pages;$('[data-fr-prev]').disabled=page===0;$('[data-fr-next]').disabled=page+1>=pages;totals();
 }
 function refresh(){
  if(busy)return;const mode=$('[data-fr-mode]').value,find=$('[data-fr-find]').value,replace=$('[data-fr-replace]').value;
  $('[data-fr-help]').textContent=mode==='literal'?'文字区分大小写；不改变量、条码数据或跨样式文字。新文字继承命中位置的样式。':'匹配对象基础字号和富文本片段的字号，不缩放文字框。内置字体应用前复核字形。';
  source=state();draft=null;chosen.clear();page=0;
  if(!find){$('[data-fr-status]').textContent='输入查找值查看匹配项；不必先填写替换值。';list();return;}
  try{draft=markReplacePlanV103(source,{scope:$('[data-fr-scope]').value,mode,find,replace,findOnly:!replace},selection());const eligible=draft.rows.filter(r=>r.patch);chosen=new Set(eligible.map(r=>r.key));$('[data-fr-status]').textContent=eligible.length+' 个可修改对象 · '+eligible.reduce((n,r)=>n+r.count,0)+' 处变更 · '+(draft.rows.length-eligible.length)+' 个受保护对象';if(draft.query.findOnly){const found=draft.rows.filter(r=>!r.reason);$('[data-fr-status]').textContent='仅查找：'+found.length+' 个可修改对象，'+found.reduce((n,r)=>n+r.count,0)+' 处匹配；填写替换值后可勾选。';}}catch(e){$('[data-fr-status]').textContent=e.message;}
  list();
 }
 $('[data-fr-mode]').onchange=()=>{for(const [k,ex] of [['find','5'],['replace','6']]){const el=$('[data-fr-'+k+']');el.value='';el.inputMode=$('[data-fr-mode]').value==='size'?'decimal':'text';el.placeholder=el.inputMode==='decimal'?'例如：'+ex+' mm':'输入文字';}refresh();};
 $('[data-fr-scope]').onchange=refresh;$('[data-fr-find]').oninput=refresh;$('[data-fr-replace]').oninput=refresh;
 $('[data-fr-all]').onchange=e=>{chosen=new Set(e.target.checked?draft.rows.filter(r=>r.patch).map(r=>r.key):[]);list();};$('[data-fr-prev]').onclick=()=>{page--;list();};$('[data-fr-next]').onclick=()=>{page++;list();};
 $('[data-fr-apply]').onclick=async()=>{
  if(!draft||!chosen.size||busy)return;const keys=[...chosen],ss=state();busy=true;totals();
  for(const el of d.querySelectorAll('button,input,select'))el.disabled=true;
  let done=false;try{
   if(source!==ss)throw Error('文档已变更；请重新确认预览。');
   const next=applyMarkReplaceV103(ss,draft,keys,selection());const selected=new Set(keys),elements=draft.rows.filter(r=>selected.has(r.key)).map(r=>next.markFacesV74[r.face].elements.find(e=>e.id===r.id));await prepareFontsV74({elements});
   for(const e of elements){const problems=fontGlyphIssuesV74(e,renderTemplate(e.template,next.variables),next.variables);if(problems.length)throw Error(e.id+'：'+problems[0]);if(e.r)markRotatedTextLayoutV99(e,next.variables);}
   if(state()!==ss||!d.open)throw Error('文档已变更；请重新确认预览。');commit(next);done=true;
  }catch(err){for(const el of d.querySelectorAll('button,input,select'))el.disabled=false;busy=false;if(state()!==ss||ss!==source)refresh();else list();$('[data-fr-status]').textContent='未应用：'+err.message;return;}
  finally{busy=false;}if(done){close();notify('已替换 '+keys.length+' 个文字对象，一次撤销即可恢复。');}
 };
 document.body.append(d);d.showModal();refresh();$('[data-fr-find]').focus();return d;
}
