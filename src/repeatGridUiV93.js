import {repeatContextV93,repeatPlanV93,GRID_PX_MM_V93} from './repeatGridV93.js';
import {buildPanelArtworkPlan,renderPanelArtworkCanvas} from './panelArtwork.js';
import {buildMarkSvgV67,setMarkArtboardV67,visibleMarkElementsV67} from './standaloneMarksV67.js';
import {switchMarkFaceV74} from './markFacesV74.js';
import {prepareFontsV74,fontGlyphIssuesV74,fontTextSvgV74} from './fontSystemV74.js';
import {renderTemplate,isPackageNoticeVisible} from './variables.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(Number(n).toFixed(3)).toString();
let loaded=false,serial=0;
function style(){if(loaded)return;loaded=true;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./repeatGridV93.css',import.meta.url).href;document.head.append(l);}
function diagram(plan){
 const t=plan.target,scale=Math.min(374/t.w,255/t.h),W=410,H=290,ox=(W-t.w*scale)/2,oy=(H-t.h*scale)/2;
 const X=n=>fmt(ox+n*scale),Y=n=>fmt(oy+n*scale);
 const rect=(b,attrs)=>'<rect x="'+X(b.x)+'" y="'+Y(b.y)+'" width="'+fmt(b.w*scale)+'" height="'+fmt(b.h*scale)+'" '+attrs+'/>';
 const poly=t.poly?.length>=3?'<polygon points="'+t.poly.map(q=>X(q[0]-t.x)+','+Y(q[1]-t.y)).join(' ')+'" fill="#fff" stroke="#b4c2ce"/>':rect({x:0,y:0,w:t.w,h:t.h},'fill="#fff" stroke="#b4c2ce"');
 const safe=rect({x:t.margin,y:t.margin,w:t.w-2*t.margin,h:t.h-2*t.margin},'fill="none" stroke="#76a499" stroke-dasharray="4 3"');
 const occ=plan.occupied.map(o=>rect(o,'data-v93-occupied="'+esc(o.id)+'" fill="'+(o.hidden||o.locked?'#e5aa54':'#8599b2')+'" fill-opacity=".13" stroke="'+(o.hidden||o.locked?'#c17926':'#7588a0')+'" stroke-dasharray="3 2"'));
 const cells=plan.cells.map(c=>{const color=c.original?'#7954b7':'#177d72';return '<g data-v93-cell="'+c.row+'-'+c.col+'" data-v93-original="'+c.original+'">'+rect(c,'fill="'+color+'" fill-opacity=".17" stroke="'+color+'" stroke-width="1.4"')+(c.w*scale>22&&c.h*scale>16?'<text x="'+X(c.x+c.w/2)+'" y="'+fmt(Number(Y(c.y+c.h/2))+3)+'" text-anchor="middle" fill="'+color+'" font-size="10" font-weight="700">'+(c.original?'原':c.row+'·'+c.col)+'</text>':'')+'</g>';});
 const win=t.window?.bounds?rect({...t.window.bounds,x:t.window.bounds.x-t.x,y:t.window.bounds.y-t.y},'fill="#f3bcac" stroke="#c76657" stroke-dasharray="3 3"'):'';
 return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="目标面阵列物理边界示意，紫色原单元、青色新复制、灰色或橙色原图文占位">'+poly+safe+win+occ.join('')+cells.join('')+'</svg>';
}
function scopeSvg(svg){
 const ids=new Map(),prefix='v93-preview-'+(++serial)+'-';for(const e of svg.querySelectorAll('[id]')){ids.set(e.id,prefix+e.id);e.id=prefix+e.id;}
 for(const e of svg.querySelectorAll('*'))for(const a of [...e.attributes])if(a.value.includes('url(#')||a.value.startsWith('#')&&['href','xlink:href'].includes(a.name)){
  let v=a.value.replace(/url\(#([^)]*)\)/g,(m,id)=>ids.has(id)?'url(#'+ids.get(id)+')':m);if(v.startsWith('#')&&ids.has(v.slice(1)))v='#'+ids.get(v.slice(1));e.setAttribute(a.name,v);
 }
}
const visibleBox=(s,id)=>s.elements.filter(e=>e.panelId===id&&!e.hidden&&!s.hiddenGroups?.marks&&!s.hiddenGroups?.[e.group]&&(e.type!=='notice'||isPackageNoticeVisible(s.variables)));
async function prepareArtwork(plan,g,host,alive){
 const s=plan.state,t=plan.target;
 let visible,actual=plan.mode==='marks'?switchMarkFaceV74(s,t.id,setMarkArtboardV67):s;
 visible=plan.mode==='marks'?visibleMarkElementsV67(actual):visibleBox(s,t.id);
 await Promise.all([prepareFontsV74({elements:visible}),...visible.filter(e=>e.type==='image').map(async e=>{const img=new Image();img.src=e.src;await img.decode();if(!img.naturalWidth)throw Error('目标面内嵌图片无法解码。');})]);
 if(!alive())return;
 // Measure all visible text on the target, not only new copies. Hidden/conditional
 // (not rendered) items remain reserved by the conservative model frame.
 const measure=document.createElementNS('http://www.w3.org/2000/svg','svg');measure.setAttribute('aria-hidden','true');measure.setAttribute('width','2000');measure.setAttribute('height','2000');measure.style.cssText='position:fixed;left:-4000px;top:0;opacity:0;pointer-events:none;overflow:visible';document.body.append(measure);
 try{for(const el of visible.filter(e=>e.type==='text'||e.type==='notice')){
  const text=renderTemplate(el.template,s.variables),issues=fontGlyphIssuesV74(el,text,s.variables);
  if(issues.length)throw Error('目标面文字无法安全核对：'+issues.join('；'));
  const group=document.createElementNS(measure.namespaceURI,'g'),isBox=plan.mode==='box',ink=fontTextSvgV74(el,text,isBox?4:3,isBox?1:0,s.variables);
  if(ink)group.innerHTML=ink;
  else{const fs=el.fontSize||(isBox?14:5);for(const [i,line] of text.split('\n').entries()){
   const y=isBox?(i+1)*fs+2:(i+1)*fs*1.15;if(isBox&&y>el.h-4+.001)throw Error('目标面系统字体行距超出原文字框，请先修正。');const e=document.createElementNS(measure.namespaceURI,'text');e.setAttribute('x',isBox?'4':'3');e.setAttribute('y',String(y));e.setAttribute('font-family','Arial,Helvetica,sans-serif');e.setAttribute('font-size',String(fs));e.setAttribute('font-weight',el.bold?'700':'400');e.textContent=line;group.append(e);
  }}
  measure.append(group);const b=group.getBBox();group.remove();if(![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.x<-.08||b.y<-.08||b.x+b.width>el.w+.08||b.y+b.height>el.h+.08)throw Error('目标面文字实际墨迹越出其原文字框；请缩短内容或调整文字框，阵列不叠字。');
 }}finally{measure.remove();}
 if(!alive())return;
 if(plan.mode==='box'){
  const canvas=renderPanelArtworkCanvas(buildPanelArtworkPlan(s,g,t.id),{maxPixels:500,background:'#ffffff'});canvas.dataset.v93ActualInk='box';canvas.setAttribute('aria-label','实际印刷面原生图文纹理');
  if(t.poly?.length>=3)canvas.style.clipPath='polygon('+t.poly.map(q=>fmt((q[0]-t.x)/t.w*100)+'% '+fmt((q[1]-t.y)/t.h*100)+'%').join(',')+')';
  host.replaceChildren(canvas);
 }else{
  host.innerHTML=buildMarkSvgV67(actual);const svg=host.querySelector('svg');if(!svg)throw Error('无法生成真实唛头图文。');scopeSvg(svg);svg.dataset.v93ActualInk='marks';svg.setAttribute('aria-label','实际唛头矢量图文预览');
 }
}
export function openRepeatGridV93(api){
 style();if(document.querySelector('.v93-grid-dialog[open]'))return;
 const opener=document.activeElement,d=document.createElement('dialog');d.className='v93-grid-dialog';d.setAttribute('aria-labelledby','v93-grid-title');
 d.innerHTML='<header><div><small>BOXSTUDIO · STEP &amp; REPEAT</small><h2 id="v93-grid-title">精确阵列复制</h2><p>完整原件保持不动 · 独立原生副本 · 单次撤销</p></div><button data-v93-close type="button" aria-label="关闭阵列复制">×</button></header><main></main><footer><p role="status" aria-live="polite" data-v93-status></p><div><button type="button" data-v93-cancel>取消</button><button type="button" data-v93-apply disabled>应用阵列</button></div></footer>';
 document.body.append(d);const $=q=>d.querySelector(q),main=$('main'),apply=$('[data-v93-apply]'),status=(v,error=false)=>{$('[data-v93-status]').textContent=v;$('[data-v93-status]').dataset.error=String(error);};
 let active=true,token=0,timer=0,plan=null,source,context,ids,signature;
 const close=()=>d.close();$('[data-v93-close]').onclick=$('[data-v93-cancel]').onclick=close;d.addEventListener('close',()=>{active=false;clearTimeout(timer);token++;d.remove();if(opener?.isConnected)opener.focus?.({preventScroll:true});},{once:true});
 try{source=api.state();ids=[...api.ids()];signature=JSON.stringify(source);context=repeatContextV93(source,ids,{geometry:api.geometry?.(),isolate:api.isolate?.()});}
 catch(e){main.innerHTML='<p class="v93-help">请选择当前真实印刷面/唛头中的可见普通图文或完整编组。固定运输编码、跨面连续图稿和结构对象不支持此阵列。</p>';status(e.message,true);d.showModal();return d;}
 const b=context.bounds;
 main.innerHTML='<section class="v93-controls" aria-label="精确阵列参数"><div class="v93-source"><b>'+esc(context.descriptor.name)+' · '+context.source.length+' 个原生对象</b><p>原选区保守物理外框 '+fmt(b.w)+' × '+fmt(b.h)+' mm（含原生路径框与可估笔宽）。</p></div><label>阵列方式<select data-v93-mode><option value="anchor">原件为首单元（含原件）</option><option value="copy">复制完整阵列（保留原件）</option></select></label><label>实际目标面<select data-v93-target>'+context.targets.map(t=>'<option value="'+esc(t.id)+'" '+(t.id===context.face?'selected':'')+'>'+esc(t.name)+' · '+fmt(t.w)+' × '+fmt(t.h)+' mm</option>').join('')+'</select></label><div class="v93-fields"><label>列数 · X<input data-v93-cols type="number" inputmode="numeric" min="1" max="12" step="1" value="2"></label><label>行数 · Y<input data-v93-rows type="number" inputmode="numeric" min="1" max="12" step="1" value="2"></label><label>横向净距<input data-v93-gap-x type="number" inputmode="decimal" min="0" step="any" value="6"></label><label>纵向净距<input data-v93-gap-y type="number" inputmode="decimal" min="0" step="any" value="6"></label></div><label>距离与坐标单位<select data-v93-unit><option value="mm">毫米 mm</option><option value="px">CSS px · 96 dpi</option></select></label><label data-v93-direction-wrap>原件为哪个角的格子<select data-v93-direction><option value="se">左上 · 向右下复制</option><option value="sw">右上 · 向左下复制</option><option value="ne">左下 · 向右上复制</option><option value="nw">右下 · 向左上复制</option></select></label><label data-v93-position-wrap hidden>新阵列位置<select data-v93-position><option value="auto">自动找连片空位</option><option value="center">安全区居中</option><option value="exact">指定左上坐标</option></select></label><div class="v93-fields" data-v93-exact hidden><label>左上 X<input data-v93-x type="number" inputmode="decimal" step="any" value="8"></label><label>左上 Y<input data-v93-y type="number" inputmode="decimal" step="any" value="8"></label></div><p class="v93-help">净距是相邻保守对象框之间的空隙；节距 = 框尺寸 + 净距。隐藏、锁定及条件对象仍保留占位；不自动缩放、相交或裁切。新副本与原件不联动。</p></section><section class="v93-proof" aria-label="阵列实际预览"><div class="v93-metrics" data-v93-metrics></div><div class="v93-preview-grid"><figure><figcaption><b>毫米布置图</b><small>蓝紫原件 · 青色副本 · 灰/橙占位</small></figcaption><div data-v93-diagram></div></figure><figure><figcaption><b>真实图文预览</b><small>当前实际目标印刷面</small></figcaption><div data-v93-ink></div></figure></div><div class="v93-table" data-v93-table></div><p class="v93-help">只核对保守对象边界与当前数据下可核实文字墨迹，不是生产认证；印刷内容、出血和实际打样仍需检查。</p></section>';
 const value=selector=>$(selector).value,num=selector=>value(selector).trim()===''?NaN:Number(value(selector));
 const options=()=>({mode:value('[data-v93-mode]'),target:value('[data-v93-target]'),rows:num('[data-v93-rows]'),cols:num('[data-v93-cols]'),gapX:num('[data-v93-gap-x]'),gapY:num('[data-v93-gap-y]'),unit:value('[data-v93-unit]'),direction:value('[data-v93-direction]'),position:value('[data-v93-position]'),x:num('[data-v93-x]'),y:num('[data-v93-y]')});
 function fieldVisibility(){const anchor=value('[data-v93-mode]')==='anchor';if(anchor)$('[data-v93-target]').value=context.face;$('[data-v93-target]').disabled=anchor;$('[data-v93-direction-wrap]').hidden=!anchor;$('[data-v93-position-wrap]').hidden=anchor;$('[data-v93-exact]').hidden=anchor||value('[data-v93-position]')!=='exact';}
 function render(){clearTimeout(timer);const ticket=++token,alive=()=>active&&ticket===token;fieldVisibility();apply.disabled=true;plan=null;
  try{const candidate=repeatPlanV93(context,options()),t=candidate.target,m=candidate.extent;
   $('[data-v93-metrics]').innerHTML='<div><small>阵列</small><b>'+candidate.cols+' × '+candidate.rows+'</b><span>'+candidate.copies+' 个新对象</span></div><div><small>当前净距 X / Y</small><b>'+fmt(candidate.gapX)+' / '+fmt(candidate.gapY)+' mm</b><span>实际边框之间</span></div><div><small>节距 X / Y</small><b>'+fmt(candidate.stepX)+' / '+fmt(candidate.stepY)+' mm</b><span>框尺寸 + 净距</span></div><div><small>阵列物理范围</small><b>'+fmt(m.w)+' × '+fmt(m.h)+' mm</b><span>左上 '+fmt(m.x)+' / '+fmt(m.y)+' · '+esc(t.name)+'</span></div>';
   $('[data-v93-diagram]').innerHTML=diagram(candidate);$('[data-v93-ink]').innerHTML='<p>正在核对真实图文与字体…</p>';
   $('[data-v93-table]').innerHTML='<table><thead><tr><th>行 / 列</th><th>X / Y · mm</th><th>状态</th></tr></thead><tbody>'+candidate.cells.map(c=>'<tr><td>'+c.row+' / '+c.col+'</td><td>'+fmt(c.x)+' / '+fmt(c.y)+'</td><td>'+ (c.original?'原件保持':'新副本 · '+c.ids.length+' 对象')+'</td></tr>').join('')+'</tbody></table>';
   status('物理布局通过；正在核对实际墨迹。');timer=setTimeout(async()=>{try{await prepareArtwork(candidate,context.geometry,$('[data-v93-ink]'),alive);if(!alive())return;plan=candidate;apply.disabled=false;status('已验证阵列位置、保留占位和可见文字；尚未修改项目。');}catch(e){if(alive()){plan=null;$('[data-v93-ink]').innerHTML='<p class="v93-error">'+esc(e.message)+'</p>';status(e.message,true);}}},160);
  }catch(e){$('[data-v93-metrics]').innerHTML='';$('[data-v93-diagram]').innerHTML='<p class="v93-error">'+esc(e.message)+'</p>';$('[data-v93-ink]').innerHTML='';$('[data-v93-table]').innerHTML='';status(e.message,true);}
 }
 for(const e of d.querySelectorAll('input,select'))e.addEventListener(e.tagName==='INPUT'?'input':'change',render);
 apply.onclick=()=>{if(!plan)return;try{if(JSON.stringify(api.state())!==signature||JSON.stringify(api.ids())!==JSON.stringify(ids)||api.isolate?.())throw Error('项目或选区已改变；请重新打开阵列，未覆盖原稿。');api.commit(plan.state,{selection:plan.selectedIds,tip:'已创建 '+plan.copies+' 个独立原生副本；一次撤销。'});d.close();}catch(e){apply.disabled=true;status(e.message,true);}};
 d.showModal();render();return d;
}
