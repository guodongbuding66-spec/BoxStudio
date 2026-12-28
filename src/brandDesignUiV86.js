import {BRAND_PALETTES_V86,BRAND_ROLE_LABELS_V86,BRAND_TYPE_STYLES_V86,BRAND_VARIABLES_V86,brandProjectV86,patchBrandV86} from './brandDesignV86.js';
import {prepareTemplatePreviewV84,renderTemplateCameraV84} from './templatePreviewV84.js';
import {fontGlyphIssuesV74} from './fontSystemV74.js';
import {renderTemplate} from './variables.js';
import {loadPhysicalStudioV74} from './studioLightingV74.js';
import {iconV67} from './uiIconsV67.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(d,q)=>d.querySelector(q);
if(!document.querySelector('[data-v86-brand-css]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./brandDesignV86.css',import.meta.url).href;l.dataset.v86BrandCss='true';document.head.append(l);}
export function openBrandDesignV86(source,{create=false,apply,back}={}){
 if(!brandProjectV86(source))throw new Error('此项目不包含品牌视觉系统。');
 const initial=structuredClone(source),s=initial.brandStyleV86,d=document.createElement('dialog');
 d.className='v67-dialog v86-brand-dialog';d.setAttribute('aria-labelledby','v86-brand-title');
 d.innerHTML=`<header><div><span class="v67-eyebrow">BRAND SYSTEM · ORIGINAL ARTWORK</span><h2 id="v86-brand-title">${create?'配置品牌 · 创建新设计':'品牌色与字体系统'}</h2></div><button data-v86-brand-close aria-label="关闭品牌系统">${iconV67('close')}</button></header>
 <nav class="v86-mobile-tabs" role="group" aria-label="品牌工作区"><button data-v86-mobile="config" aria-pressed="true">品牌设置</button><button data-v86-mobile="preview" aria-pressed="false">实际校样</button></nav><div class="v86-brand-layout" data-v86-mobile-mode="config"><section class="v86-brand-config" aria-label="品牌配置">
  <div class="v86-brand-head"><div><small>01 / 品牌信息</small><h3>统一多面品牌</h3></div><button data-v86-brand-reset type="button">恢复当前项目</button></div>
  <p>统一修改变量、语义色和字体搭配。保留自定义颜色、字体、复杂富文本、位置、锁定对象与所有未绑定的素材。</p>
  <div class="v86-brand-vars">${BRAND_VARIABLES_V86.map(([key,label,limit])=>`<label>${label}<input data-v86-variable="${key}" maxlength="${limit}" value="${esc(initial.variables?.[key])}"></label>`).join('')}</div>
  <div class="v86-brand-head"><div><small>02 / 系列色板</small><h3>品牌配色</h3></div></div>
  <div class="v86-palette-grid" role="group" aria-label="品牌系列色板">${BRAND_PALETTES_V86.map(t=>`<button type="button" data-v86-brand-palette="${t.id}" aria-pressed="${t.id===s.paletteId}"><span class="v86-palette-colors">${['paper','ink','field','accent','reverse'].map(key=>`<span style="--v86-swatch:${t[key]}"></span>`).join('')}</span><b>${esc(t.label)}</b></button>`).join('')}</div>
  <div class="v86-brand-colors">${Object.entries(BRAND_ROLE_LABELS_V86).map(([k,label])=>`<label><span>${label}</span><span><input type="color" data-v86-role="${k}" value="${s.palette[k]}" aria-label="${label}"><output data-v86-hex="${k}">${s.palette[k]}</output></span></label>`).join('')}</div>
  <div class="v86-brand-head"><div><small>03 / 字体搭配</small><h3>版式字形</h3></div></div>
  <label>字体组合<select data-v86-type>${Object.entries(BRAND_TYPE_STYLES_V86).map(([k,t])=>`<option value="${k}" ${s.typeStyle===k?'selected':''}>${t.label}</option>`).join('')}</select></label>
  <p class="v86-credits">BoxStudio 原创矢量几何，无第三方图片 · 思源黑体 / 宋体（OFL）。<br><a href="/assets/brand-v86/SOURCES.txt" target="_blank" rel="noopener">原创素材与字体来源 ↗</a> · <a href="/assets/fonts-v79/noto-sc-full-OFL.txt" target="_blank" rel="noopener">黑体许可</a> · <a href="/assets/fonts-v79/noto-serif-full-OFL.txt" target="_blank" rel="noopener">宋体许可</a></p>
 </section><section class="v86-brand-preview" aria-label="真实生产图文校样">
  <div class="v86-brand-head"><div><small>LIVE ARTWORK PROOF</small><h3>实际图文校样</h3></div><span class="v86-proof-badge">项目未更改</span></div>
  <div class="v86-view-switch" role="group" aria-label="校样模式"><button type="button" data-v86-view="artwork" aria-pressed="true">印刷面</button><button type="button" data-v86-view="fold" aria-pressed="false">3D成型</button></div>
  <label data-v86-panel-row>印刷面<select data-v86-panel aria-label="印刷面"></select></label>
  <div class="v86-view-switch" data-v86-camera-row hidden role="group" aria-label="3D视角"><button data-v86-camera="iso" aria-pressed="true">前方</button><button data-v86-camera="opposite" aria-pressed="false">背面</button><button data-v86-camera="top" aria-pressed="false">顶视</button></div>
  <div data-v86-surface class="v86-brand-surface"><p role="status">正在准备字体轮廓与可编辑原图…</p></div>
  <div data-v86-brand-stats class="v86-brand-stats" aria-live="polite"></div>
  <p class="v86-notice" data-v86-brand-contrast></p><p class="v86-glyph-status" data-v86-brand-glyph></p>
  <p class="v86-brand-disclaimer">印刷面及折叠校样来自同一份真实毫米图文数据。RGB 可读性提示不代表印厂校色或实物打样。</p>
 </section></div>
 <footer class="v86-brand-footer"><p role="status" data-v86-brand-status aria-live="polite">准备真实校样…</p><div>${back?'<button data-v86-brand-back>返回模板库</button>':''}<button class="primary" data-v86-brand-apply disabled>${create?'使用此品牌创建新设计':'将此品牌系列应用到当前项目'} ${iconV67('arrow',16)}</button></div></footer>`;
 document.body.append(d);d.showModal();
 let paletteId=s.paletteId,view='artwork',camera='iso',model=null,prepared=null,version=0,pending=false,timer=0,closed=false,selectedPanel='',chosenSettings=null,renderBusy=false;
 const status=(msg)=>$(d,'[data-v86-brand-status]').textContent=msg;
 const surface=$(d,'[data-v86-surface]'),panel=$(d,'[data-v86-panel]'),button=$(d,'[data-v86-brand-apply]');
 const close=()=>{if(closed)return;closed=true;version++;clearTimeout(timer);d.close();d.remove();};
 $(d,'[data-v86-brand-close]').onclick=close;d.addEventListener('cancel',e=>{e.preventDefault();close();});d.addEventListener('close',()=>{closed=true;version++;clearTimeout(timer);d.remove();},{once:true});$(d,'[data-v86-brand-back]')?.addEventListener('click',()=>{close();back();});
 function choices(){return{paletteId,palette:Object.fromEntries([...d.querySelectorAll('[data-v86-role]')].map(n=>[n.dataset.v86Role,n.value])),typeStyle:$(d,'[data-v86-type]').value,variables:Object.fromEntries([...d.querySelectorAll('[data-v86-variable]')].map(n=>[n.dataset.v86Variable,n.value]))};}
 function swatchState(){
  const values=choices().palette;
  for(const b of d.querySelectorAll('[data-v86-brand-palette]')){const t=BRAND_PALETTES_V86.find(p=>p.id===b.dataset.v86BrandPalette);b.setAttribute('aria-pressed',String(t.id===paletteId&&Object.keys(values).every(k=>t[k].toLowerCase()===values[k].toLowerCase())));}
  d.querySelectorAll('[data-v86-role]').forEach(n=>$(d,`[data-v86-hex="${n.dataset.v86Role}"]`).textContent=n.value.toUpperCase());
 }
 async function paint(){
  if(!model||closed)return;const rendered=model,requestedView=view,requestedCamera=camera;
  $(d,'[data-v86-panel-row]').hidden=view!=='artwork';$(d,'[data-v86-camera-row]').hidden=view!=='fold';
  d.querySelectorAll('[data-v86-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v86View===view)));d.querySelectorAll('[data-v86-camera]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v86Camera===camera)));
  try{
   let canvas;if(view==='artwork'){const tex=model.textures.get(panel.value);if(!tex)throw new Error('该面不可预览。');canvas=document.createElement('canvas');canvas.width=tex.width;canvas.height=tex.height;canvas.getContext('2d').drawImage(tex,0,0);canvas.dataset.v86Artwork=model.records.find(r=>r.nodeId===panel.value)?.panelId||'';canvas.setAttribute('aria-label','真实印刷面图文');}
   else{await loadPhysicalStudioV74().catch(()=>{});if(closed||model!==rendered||view!==requestedView||camera!==requestedCamera)return;canvas=renderTemplateCameraV84(model,camera,{zoom:1.26});canvas.dataset.v86Fold=camera;canvas.setAttribute('aria-label','真实折叠3D图文校样');}
   canvas.setAttribute('role','img');surface.replaceChildren(canvas);
  }catch(error){if(!closed){surface.replaceChildren(Object.assign(document.createElement('p'),{textContent:'当前校样生成失败：'+error.message}));}}
 }
 async function refresh(){
  if(renderBusy||closed){pending=true;return;}renderBusy=true;pending=false;const request=version,settings=choices();button.disabled=true;
  try{
   const patch=patchBrandV86(initial,settings),candidate=await prepareTemplatePreviewV84(patch.state);if(closed||version!==request)return;
   model=candidate;prepared=patch.state;chosenSettings=settings;const records=model.records;
   panel.replaceChildren(...records.map(r=>{const n=document.createElement('option');n.value=r.nodeId;n.textContent=r.label+' · '+Math.round(r.width)+' × '+Math.round(r.height)+' mm · '+r.objects+' 项';return n;}));
   panel.value=records.some(r=>r.nodeId===selectedPanel)?selectedPanel:model.preferred;
   const c=patch.counts;$(d,'[data-v86-brand-stats]').innerHTML=`<div><span>绑定对象</span><b>${c.linked}</b></div><div><span>改色 / 字体</span><b>${c.color} / ${c.font}</b></div><div><span>保留自定义</span><b>${c.preserved}</b></div>`;
   const contrast=patch.contrast,weak=contrast.paper<3||contrast.field<3;const contrastNode=$(d,'[data-v86-brand-contrast]');contrastNode.classList.toggle('warning',weak);contrastNode.textContent='RGB 对比：主字 / 纸面 '+contrast.paper.toFixed(1)+':1 · 反白 / 色块 '+contrast.field.toFixed(1)+':1'+(weak?' · 对比度偏低，请核对实际文字可读性。':'');
   const glyphs=model.state.elements.filter(e=>e.type==='text'&&e.fontIdV74&&!e.hidden).flatMap(e=>fontGlyphIssuesV74(e,renderTemplate(e.template,model.state.variables||{})).map(msg=>e.name+'：'+msg));
   $(d,'[data-v86-brand-glyph]').textContent=glyphs.length?'文字提示（'+glyphs.length+'） '+glyphs.slice(0,3).join('；')+(glyphs.length>3?'…':''):'已检查已加载中文/英文字体轮廓。';
   await paint();if(closed||version!==request)return;
   button.disabled=false;status(`已生成 ${records.length} 个真实成型面 · ${c.variable} 个品牌变量变更${model.checks.errors?' · '+model.checks.errors+' 个软件预检错误':''}。应用是单次可撤销操作。`);
  }catch(e){if(!closed&&version===request){prepared=null;chosenSettings=null;status('校样未更新：'+e.message);button.disabled=true;}}
  finally{renderBusy=false;if(!closed&&(pending||version!==request)){clearTimeout(timer);timer=setTimeout(refresh,80);}}
 }
 function schedule(immediate=false){swatchState();version++;pending=true;button.disabled=true;status('正在更新真实印刷面…');clearTimeout(timer);timer=setTimeout(refresh,immediate?0:420);}
 function setPalette(id,values){paletteId=id;for(const n of d.querySelectorAll('[data-v86-role]'))n.value=values[n.dataset.v86Role];}
 d.querySelectorAll('[data-v86-brand-palette]').forEach(b=>b.onclick=()=>{const t=BRAND_PALETTES_V86.find(p=>p.id===b.dataset.v86BrandPalette);setPalette(t.id,t);schedule(true);});
 d.querySelectorAll('[data-v86-role],[data-v86-variable]').forEach(n=>n.addEventListener('input',()=>schedule()));
 $(d,'[data-v86-type]').onchange=()=>schedule(true);
 $(d,'[data-v86-brand-reset]').onclick=()=>{setPalette(s.paletteId,s.palette);$(d,'[data-v86-type]').value=s.typeStyle;d.querySelectorAll('[data-v86-variable]').forEach(n=>n.value=initial.variables?.[n.dataset.v86Variable]??'');schedule(true);};
 d.querySelectorAll('[data-v86-mobile]').forEach(b=>b.onclick=()=>{const layout=$(d,'.v86-brand-layout');layout.dataset.v86MobileMode=b.dataset.v86Mobile;layout.scrollTop=0;d.querySelectorAll('[data-v86-mobile]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));});
 panel.onchange=()=>{selectedPanel=panel.value;paint();};
 d.querySelectorAll('[data-v86-view]').forEach(b=>b.onclick=()=>{view=b.dataset.v86View;paint();});
 d.querySelectorAll('[data-v86-camera]').forEach(b=>b.onclick=()=>{camera=b.dataset.v86Camera;paint();});
 button.onclick=async()=>{if(!prepared||!chosenSettings||button.disabled)return;button.disabled=true;try{await apply(structuredClone(prepared),structuredClone(chosenSettings));close();}catch(e){status('应用失败：'+e.message);button.disabled=false;}};
 schedule(true);return d;
}
