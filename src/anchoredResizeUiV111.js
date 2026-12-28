import {resizeContext111,anchoredResize111,anchors111,faceLabels111} from './anchoredResizeV111.js';
import {fixedImageDpi112,decodeAnchoredImages112} from './anchoredImageV112.js';
import {imageSvgFrameV106} from './artworkImageV60.js';
import {generatedCodeSvgV72} from './codeGeneratorV72.js';
import {commandsToSvgPath} from './ttfOutline.js';
import {localPlainGlyphsV105} from './boxLegacyPrintV105.js';
import {prepareFontsV74} from './fontSystemV74.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>String(Math.round(n*1000)/1000),names={image:'嵌入 JPEG',text:'项目字体',shape:'实色色块',line:'图文线','generated-code':'独立 QR'};
const sample=new URL('../assets/examples-v111/Field-Notes-150010.boxstudio.zip',import.meta.url).href;
const swatches112=new URL('../assets/examples-v112/Field-Swatches-150010.boxstudio.zip',import.meta.url).href;
const swatchLink112='<a data-ar-image-example href="'+esc(swatches112)+'" download>下载含 JPEG 的彩样练习稿</a>';
const anchorStyle=[['0%','0%'],['50%','0%'],['100%','0%'],['0%','50%'],['50%','50%'],['100%','50%'],['0%','100%'],['50%','100%'],['100%','100%']];
export async function openAnchoredResize111(editor,onApplied){
 const state=editor.getState(),signature=s=>JSON.stringify([s.projectId,s.structure,s.elements,s.variables,s.syncDimensions,s.hiddenGroups,s.lockedGroups,s.customerProfileId,s.packagingRuleProfileId,s.markTemplateId,s.lockedVariables,s.activeProductionJobId,s.batch?.queue,s.batch?.masterTemplateId,s.dielineV38,s.topologyV39]),oldSignature=signature(state);
 if(!document.querySelector('[data-anchored-css111]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./anchoredResizeV111.css',import.meta.url).href;link.dataset.anchoredCss111='1';document.head.append(link);}
 const dialog=document.createElement('dialog');dialog.className='v77-dialog anchored111';dialog.setAttribute('aria-label','按锚点改尺');dialog.innerHTML='<header><div><small>BOXSTUDIO / RESPONSIVE LAYOUT</small><h2>按锚点改尺</h2></div><button type="button" data-ar-close aria-label="关闭按锚点改尺">×</button></header><main><p role="status" data-ar-loading>正在读取盒面和项目字体…</p></main>';
 document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});const q=k=>dialog.querySelector(k),main=q('main');q('[data-ar-close]').onclick=()=>dialog.close();dialog.showModal();
 let ctx;try{await prepareFontsV74(state);ctx=resizeContext111(state);await decodeAnchoredImages112(state.elements);}catch(e){if(dialog.open)main.innerHTML='<div class="ar111-unavailable"><b>此稿暂不能按锚点改尺</b><p role="status">'+esc(e.message)+'</p><p>原项目未变。可下载包含标题、色块和 QR 的原创练习稿，在「项目包」中打开后试用。</p><a href="'+esc(sample)+'" download>下载飞机盒练习项目 ZIP</a><br>'+swatchLink112+'</div>';return;}if(!dialog.open)return;
 let selected=state.elements[0],policies=new Map(state.elements.map(e=>[e.id,{anchor:0,size:'fixed'}])),plan=null,face=selected.panelId;
 main.innerHTML='<div class="ar111-layout"><section class="ar111-stage"><div class="ar111-title"><small>01 / 盒面预览</small><span>同尺叠图 · 非印刷稿</span></div><div class="ar111-frame" data-ar-preview></div><p class="ar111-key"><i></i>原稿边界 <i></i>候选边界</p><div class="ar111-desc" data-ar-metrics></div></section><section class="ar111-settings"><small>02 / 盒型尺寸 · mm</small><div class="ar111-inputs">'+['长 L','宽 W','高 H'].map((label,i)=>'<label>'+label+'<input type="number" inputmode="decimal" step=".001" data-ar-size="'+i+'" value="'+ctx.display[i]+'"></label>').join('')+'</div><p class="ar111-mode">'+esc(ctx.mode)+'；纸厚、工艺和输入口径不变。</p><small>03 / 对象规则</small><label>盒面与对象<select data-ar-object>'+state.elements.map((e,i)=>'<option value="'+i+'">'+esc(faceLabels111[e.panelId]+' · '+(e.label||e.name||e.id)+' / '+names[e.type])+'</option>').join('')+'</select></label><label>大小<select data-ar-policy><option value="fixed">保持物理尺寸（mm）</option><option value="insets">固定四边距（仅实色色块）</option></select></label><fieldset><legend>位置锚点 · 相对本面</legend><div class="ar111-anchors" role="group" aria-label="九点位置锚定">'+anchors111.map((label,i)=>'<button type="button" data-ar-anchor="'+i+'" aria-label="'+label+'"><i style="--x:'+anchorStyle[i][0]+';--y:'+anchorStyle[i][1]+'"></i>'+label+'</button>').join('')+'</div></fieldset><p class="ar111-mode" data-ar-policy-hint></p><small>'+swatchLink112+'</small></section></div><footer><p role="status" aria-live="polite" data-ar-status></p><button type="button" class="primary" data-ar-apply>一次应用盒型与图文</button></footer>';
 const draw=p=>{
  const a=ctx.g.panelMap[face],b=p?.g.panelMap[face]||a,maxW=Math.max(a.w,b.w),maxH=Math.max(a.h,b.h),pad=Math.max(maxW,maxH)*.05,buf=' '+(-pad)+' '+(maxW+2*pad)+' '+(maxH+2*pad),stroke=' vector-effect="non-scaling-stroke"',outline=(v,w,color,dash='')=>'<rect x="'+v.x+'" y="'+v.y+'" width="'+v.w+'" height="'+v.h+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+stroke+'/>';
  let body='<rect x="0" y="0" width="'+b.w+'" height="'+b.h+'" fill="#fff" stroke="#315cda" stroke-width="1.6"'+stroke+'/>'+outline({x:0,y:0,w:a.w,h:a.h},1.3,'#667480','5 4');
  for(const e of state.elements.filter(o=>o.panelId===face)){
   const c=p?.changes.find(c=>c.id===e.id),v=c?.after||e,on=e.id===selected.id,col=on?'#254fc9':'#7188a2';body+=outline(e,1,'#67788a','3 3');
   if(!c)continue;let ink='';
   if(e.type==='image'){const f=imageSvgFrameV106(e);ink='<image x="'+f.x+'" y="'+f.y+'" width="'+f.w+'" height="'+f.h+'" href="'+e.src+'" preserveAspectRatio="'+f.ratio+'"/>';}
   else if(e.type==='text')ink='<path d="'+esc(commandsToSvgPath(localPlainGlyphsV105(e,state.variables)))+'" fill="#18212f"/>';
   else if(e.type==='generated-code')ink=generatedCodeSvgV72(e,state.variables);
   else if(e.type==='shape')ink='<rect width="'+v.w+'" height="'+v.h+'" fill="'+esc(e.fill)+'"/>';
   else ink='<line x2="'+v.w+'" y2="'+v.h+'" stroke="#18212f" stroke-width="2"/>';
   body+='<g data-ar-ink="'+esc(e.id)+'" transform="translate('+v.x+' '+v.y+')"><title>'+esc(e.name||e.id)+'</title>'+ink+'</g>';
   if(on)body+=outline(v,2,col);else if(e.type!=='line')body+=outline(v,.6,col);
  }
  q('[data-ar-preview]').innerHTML='<svg role="img" aria-label="'+esc(faceLabels111[face]+'同一毫米比例的原稿与候选布局')+'" viewBox="'+(-pad)+buf+'" preserveAspectRatio="xMidYMid meet">'+body+'</svg>';const c=p?.changes.find(c=>c.id===selected.id),size=v=>fmt(v.w)+' × '+fmt(v.h),xy=v=>'('+fmt(v.x)+', '+fmt(v.y)+')';q('[data-ar-metrics]').innerHTML='<strong>'+esc(faceLabels111[face])+'</strong><p>面板 '+size(a)+(p?' → '+size(b):'')+' mm</p>'+(c?'<p>对象左上 '+xy(c.before)+' → '+xy(c.after)+' mm</p><p>图框 '+size(c.before)+' → '+size(c.after)+' mm</p>':'<p>候选不可用，当前仅显示原稿。</p>');
 };
 function show(){
  const rule=policies.get(selected.id);q('[data-ar-policy]').value=rule.size;q('[data-ar-policy] option[value=insets]').disabled=selected.type!=='shape';for(const el of dialog.querySelectorAll('[data-ar-anchor]')){el.disabled=rule.size!=='fixed';el.setAttribute('aria-pressed',String(rule.size==='fixed'&&Number(el.dataset.arAnchor)===rule.anchor));}
  q('[data-ar-policy-hint]').textContent=selected.type==='image'?'固定原图 '+selected.pixelWidth+' × '+selected.pixelHeight+' px · '+({contain:'完整容纳',cover:'居中裁齐',stretch:'铺满图框'})[selected.fit]+' · 有效 '+fmt(fixedImageDpi112(selected))+' DPI；只移动，不重新采样。':rule.size==='fixed'?'相对锚点的毫米偏移保持不变；图框与字号、二维码模块均不拉伸。':'色块四条边到面板对应边的距离固定；宽高可分别变化。';
  const stat=q('[data-ar-status]');try{const vs=Array.from(dialog.querySelectorAll('[data-ar-size]'),el=>el.value.trim()===''?NaN:Number(el.value));plan=anchoredResize111(state,vs,policies);draw(plan);q('[data-ar-apply]').disabled=!plan.changed;stat.dataset.error='false';stat.textContent=plan.changed?'可应用 · '+plan.changes.length+' 个对象已复核。一次撤销可还原。':'先更改长、宽或高，原项目不会随预览改动。';}
  catch(e){plan=null;draw(null);q('[data-ar-apply]').disabled=true;stat.textContent=e.message;stat.dataset.error='true';}
 }
 dialog.querySelectorAll('[data-ar-size]').forEach(el=>el.oninput=show);q('[data-ar-object]').onchange=e=>{selected=state.elements[Number(e.target.value)];face=selected.panelId;show();};
 q('[data-ar-policy]').onchange=e=>{policies.get(selected.id).size=e.target.value;show();};dialog.querySelectorAll('[data-ar-anchor]').forEach(el=>el.onclick=()=>{policies.get(selected.id).anchor=Number(el.dataset.arAnchor);show();});
 q('[data-ar-apply]').onclick=()=>{if(!plan?.changed)return;try{const now=editor.getState();if(signature(now)!==oldSignature)throw Error('项目已变更，请关闭后重新预览；未覆盖当前稿。');const fresh=anchoredResize111(now,Array.from(dialog.querySelectorAll('[data-ar-size]'),el=>el.valueAsNumber),policies);editor.commitState(fresh.state);dialog.close();onApplied?.();}catch(e){q('[data-ar-status]').textContent=e.message;q('[data-ar-status]').dataset.error='true';q('[data-ar-apply]').disabled=true;}};show();
}
