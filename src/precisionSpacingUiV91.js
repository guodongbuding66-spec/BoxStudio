import {spacingContextV91,spacingPlanV91,cssPxMmV91} from './precisionSpacingV91.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(Number(n).toFixed(3)).toString();
let loaded=false;
function style(){if(loaded)return;loaded=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./precisionSpacingV91.css',import.meta.url).href;document.head.append(l);}
function diagram(plan,kind){
 const f=plan.frame,W=300,H=210,scale=Math.min(246/f.w,158/f.h),ox=(W-f.w*scale)/2,oy=(H-f.h*scale)/2+2;
 const X=x=>ox+(x-f.x)*scale,Y=y=>oy+(y-f.y)*scale;
 const rect=(b,attrs)=>'<rect x="'+X(b.x)+'" y="'+Y(b.y)+'" width="'+Math.max(0,b.w*scale)+'" height="'+Math.max(0,b.h*scale)+'" '+attrs+'/>';
 const markers=plan.entry.map((e,i)=>{
  const b=e[kind],color=e.keyAnchor?'#7955bc':e.locked?'#9c6a2d':kind==='after'?'#147e71':'#54769d';
  return '<g data-v91-diagram-unit="'+(i+1)+'">'+rect(b,'fill="'+color+'" fill-opacity=".14" stroke="'+color+'" stroke-width="1.4"')+e.leaves.map(l=>rect(kind==='before'?l.old:l.b,'fill="'+color+'" fill-opacity=".12" stroke="'+color+'" stroke-width=".6" stroke-dasharray="2 2"')).join('')+(plan.entry.length<=15?'<text x="'+X(b.x+b.w/2)+'" y="'+(Y(b.y+b.h/2)+3)+'" fill="'+color+'" text-anchor="middle" font-size="10" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="2">'+(i+1)+'</text>':'')+'</g>';
 }).join('');
 const lines=kind==='after'&&plan.entry.length<=10?plan.entry.slice(1).map((e,i)=>{
  const a=plan.entry[i].after,b=e.after,h=plan.axis==='x',from=h?X(a.x+a.w):Y(a.y+a.h),to=h?X(b.x):Y(b.y),level=h?oy-8:ox-8,mid=(from+to)/2;
  const d=h?'M'+from+' '+level+'H'+to+'M'+from+' '+(level-4)+'v8M'+to+' '+(level-4)+'v8':'M'+level+' '+from+'V'+to+'M'+(level-4)+' '+from+'h8M'+(level-4)+' '+to+'h8';
  return '<g data-v91-measure><path d="'+d+'" fill="none" stroke="#ad3786" stroke-width="1.2"/>'+((to-from>=34)?'<text x="'+(h?mid:level-3)+'" y="'+(h?level-4:mid)+'" fill="#8b2b6c" font-size="9" text-anchor="'+(h?'middle':'end')+'">'+num(plan.gaps[i].after)+'</text>':'')+'</g>';
 }).join(''):'';
 return '<figure class="v91-diagram"><figcaption><b>'+(kind==='before'?'调整前':'拟排布')+'</b><span>'+num(f.w)+' × '+num(f.h)+' mm</span></figcaption><svg role="img" aria-label="'+(kind==='before'?'调整前':'拟排布')+'物理边界示意" viewBox="0 0 '+W+' '+H+'">'+rect(f,'fill="#fff" stroke="#c0cbd9" stroke-width="1"')+(plan.safe.w>=0&&plan.safe.h>=0?rect(plan.safe,'fill="none" stroke="#81a9ac" stroke-dasharray="3 3"'):'')+(plan.window?rect(plan.window.bounds,'fill="#fdc9b9" stroke="#bd654d" stroke-dasharray="3 2"'):'')+markers+lines+'<text x="'+(W/2)+'" y="'+(H-5)+'" text-anchor="middle" font-size="10" fill="#627489">同一物理比例 · 非印刷示意</text></svg></figure>';
}
export function openPrecisionSpacingV91(api){
 style();if(document.querySelector('.v91-spacing-dialog[open]'))return;
 const opener=document.activeElement,d=document.createElement('dialog');d.className='v91-spacing-dialog';d.setAttribute('aria-labelledby','v91-title');
 d.innerHTML='<header><div><small>BOXSTUDIO · 精确排版</small><h2 id="v91-title">精确间距</h2></div><button type="button" data-v91-close aria-label="关闭精确间距">×</button></header><main></main><footer><p role="status" aria-live="polite" data-v91-status></p><div><button type="button" data-v91-cancel>取消</button><button type="button" data-v91-apply disabled>应用间距</button></div></footer>';
 document.body.append(d);d.querySelector('[data-v91-close]').onclick=d.querySelector('[data-v91-cancel]').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();if(opener?.isConnected)opener.focus?.();},{once:true});
 const main=d.querySelector('main'),status=d.querySelector('[data-v91-status]'),apply=d.querySelector('[data-v91-apply]'),message=(v,error=false)=>{status.textContent=v;status.dataset.error=String(error);};
 let context,source,ids,signature,plan;
 try{source=api.state();ids=api.ids();signature=JSON.stringify(source);context=spacingContextV91(source,ids,{geometry:api.geometry?.(),isolate:api.isolate?.()});}
 catch(e){main.innerHTML='<p class="v91-help">请在当前画板/同一印刷面中选定多个可见图文。完整组作为一个单元操作。</p>';message(e.message,true);d.showModal();return d;}
 const key=context.units.find(r=>r.ids.includes(source.selectedId))||context.units[0];
 main.innerHTML='<p class="v91-summary"><b>'+esc(context.faceLabel)+'</b><span>'+context.units.length+' 个独立单元 · '+num(context.margin)+' mm 安全边距</span></p><div class="v91-options"><label>方向<select data-v91-axis><option value="x">水平 · X</option><option value="y">垂直 · Y</option></select></label><label>分布方式<select data-v91-mode><option value="fixed">固定净间距</option><option value="auto">自动均分参考范围</option></select></label><label>参考范围<select data-v91-range><option value="selection">所选对象范围</option><option value="frame">整个印刷面 / 画板</option><option value="safe">当前安全区</option></select></label><label>固定基准<select data-v91-anchor><option value="key">保持关键对象 / 组</option><option value="start">参考范围首端</option><option value="center">参考范围中心</option><option value="end">参考范围尾端</option></select></label><label data-v91-key-label>关键对象<select data-v91-key>'+context.units.map(r=>'<option value="'+esc(r.key)+'" '+(r===key?'selected':'')+'>'+esc(r.label)+(r.locked?' · 锁定':'')+'</option>').join('')+'</select></label><div class="v91-gap-fields"><label>净间距<input data-v91-amount type="number" inputmode="decimal" min="0" step="any" value="6"></label><label>单位<select data-v91-unit><option value="mm">mm</option><option value="px">px · 96 DPI</option></select></label></div></div><p class="v91-help">按对象旋转后的边界框测量，组视为整体。仅移动选定轴，不改变另一轴、尺寸、图层顺序、对象内容或印刷面；不等同墨迹轮廓。<span data-v91-unit-hint></span></p><div data-v91-preview></div><div data-v91-metrics></div>';
 const q=sel=>main.querySelector(sel),options=()=>({axis:q('[data-v91-axis]').value,mode:q('[data-v91-mode]').value,range:q('[data-v91-range]').value,anchor:q('[data-v91-anchor]').value,keyId:q('[data-v91-key]').value,amount:q('[data-v91-amount]').value.trim()===''?NaN:Number(q('[data-v91-amount]').value),unit:q('[data-v91-unit]').value});
 function preview(){
  const o=options(),fixed=o.mode==='fixed';q('[data-v91-anchor]').disabled=!fixed;q('[data-v91-key]').disabled=!fixed||o.anchor!=='key';q('[data-v91-amount]').disabled=!fixed;q('[data-v91-unit]').disabled=!fixed;
  q('[data-v91-unit-hint]').textContent=fixed&&o.unit==='px'&&Number.isFinite(o.amount)?' '+num(o.amount*cssPxMmV91)+' mm（96 CSS px = 25.4 mm）。':'';
  try{
   plan=spacingPlanV91(context,o);q('[data-v91-preview]').innerHTML=diagram(plan,'before')+diagram(plan,'after');
   const axis=plan.axis,offset=plan.frame[axis];
   q('[data-v91-metrics]').innerHTML='<div class="v91-metric-head"><b>实际净间距 '+num(plan.gap)+' mm</b><span>'+plan.changed+' 个对象将移动</span></div><div class="v91-table-wrap"><table><thead><tr><th>对象 / 组</th><th>'+axis.toUpperCase()+' 边界 · mm</th><th>移动量</th><th>前方间隙</th></tr></thead><tbody>'+plan.entry.map((r,i)=>'<tr'+(r.keyAnchor?' data-v91-fixed="true"':'')+'><th scope="row"><span>'+ (i+1)+'</span> '+esc(r.label)+(r.keyAnchor?' · 固定':'')+(r.locked?' · 锁定':'')+'</th><td>'+num(r.before[axis]-offset)+' → '+num(r.after[axis]-offset)+'</td><td>'+((r.delta>0)?'+':'')+num(r.delta)+'</td><td data-v91-gap-value>'+(i?num(plan.gaps[i-1].before)+' → '+num(plan.gaps[i-1].after):'—')+'</td></tr>').join('')+'</tbody></table></div><p class="v91-help">坐标相对于当前实际印刷面 / 画板的左上点；紫色是固定基准。框体可超出旧选区，但不得越过所选印刷面或安全区。间隙不代表未选对象避让。</p>';
   apply.disabled=!plan.changed;message(plan.changed?'预览未修改项目。应用后可一次撤销。':'间距已经符合，无需应用。');
  }catch(e){plan=null;apply.disabled=true;q('[data-v91-preview]').innerHTML='<p class="v91-preview-error" role="alert">'+esc(e.message)+'</p>';q('[data-v91-metrics]').innerHTML='';message(e.message,true);}
 }
 main.querySelectorAll('input,select').forEach(e=>e.addEventListener(e.tagName==='INPUT'?'input':'change',preview));
 apply.onclick=()=>{
  try{
   if(!plan||!plan.changed)return;
   if(JSON.stringify(api.state())!==signature||JSON.stringify(api.ids())!==JSON.stringify(ids)||api.isolate?.()!==context.isolate&&api.geometry)throw Error('项目或选择已改变；请关闭并重新打开精确间距。');
   api.commit(plan.state);d.close();
  }catch(e){message(e.message,true);apply.disabled=true;}
 };
 d.showModal();preview();return d;
}
