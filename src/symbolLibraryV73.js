import {readPersonalHandlingIconsV96} from './personalHandlingIconsV96.js';
import {mountPersonalIconLibraryV96} from './personalIconLibraryUiV96.js';
import {HANDLING_SYMBOLS_V72,handlingSymbolV72,handlingParamsV72,handlingSvgV72} from './handlingSymbolsV72.js';
import {HANDLING_SOURCES_V73} from './handlingSourcesV73.js';
import {iconV67} from './uiIconsV67.js';
import {symbolCatalogV95,symbolCategoriesV95,findSymbolsV95,symbolPrefsV95,toggleSymbolFavoriteV95,recordSymbolRecentV95,SYMBOL_PREFS_KEY_V95} from './symbolCatalogV95.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={stackLimit:'层数上限 · 含底箱',stackHeight:'堆码高度 · m',stackWeight:'上部重量 · kg',temperatureMin:'最低温度 · °C',temperatureMax:'最高温度 · °C'};
const source=id=>HANDLING_SOURCES_V73.find(t=>t.id===id);
const row=id=>symbolCatalogV95().find(t=>t.id===id);
const star=(on=false)=>'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="'+(on?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z"/></svg>';
function ensureCss(){if(document.querySelector('[data-v95-symbol-css]'))return;const s=document.createElement('link');s.rel='stylesheet';s.href=new URL('./symbolGalleryV95.css',import.meta.url).href;s.dataset.v95SymbolCss='true';document.head.append(s);const p=document.createElement('link');p.rel='stylesheet';p.href=new URL('./personalIconLibraryV96.css',import.meta.url).href;p.dataset.v96PersonalCss='true';document.head.append(p);}
function loadPrefs(rows){try{return symbolPrefsV95(JSON.parse(localStorage.getItem(SYMBOL_PREFS_KEY_V95)||'{}'),rows);}catch{return symbolPrefsV95({},rows);}}
function persistPrefs(value){try{localStorage.setItem(SYMBOL_PREFS_KEY_V95,JSON.stringify(value));return true;}catch{return false;}}
export function rememberSymbolV95(id){const rows=symbolCatalogV95();if(!rows.some(x=>x.id===id))return false;const saved=persistPrefs(recordSymbolRecentV95(loadPrefs(rows),id,rows));if(saved)for(const h of document.querySelectorAll('[data-v95-symbol-library]'))h.v95Refresh?.();return saved;}
function close(d){if(d.open)d.close();else d.remove();}
function dialog(title,content,kind='detail',anchor=document.activeElement){
 ensureCss();const d=document.createElement('dialog');d.className='v67-dialog '+(kind==='gallery'?'v95-symbol-gallery':'v73-symbol-dialog v95-symbol-'+kind);
 d.setAttribute('aria-label',title);
 d.innerHTML='<header><div><small class="v95-symbol-kicker">BOXSTUDIO / 标识库</small><h2>'+esc(title)+'</h2></div><button type="button" data-close aria-label="关闭窗口">'+iconV67('close',20)+'</button></header>'+content;
 document.body.append(d);d.querySelector('[data-close]').onclick=()=>close(d);
 d.addEventListener('cancel',e=>{e.preventDefault();close(d);});
 d.addEventListener('close',()=>{d.remove();if(anchor?.isConnected&&anchor.getClientRects().length)anchor.focus({preventScroll:true});},{once:true});d.showModal();return d;
}
function fileSvg(el){return `<svg xmlns="http://www.w3.org/2000/svg" width="${el.w}mm" height="${el.h}mm" viewBox="0 0 ${el.w} ${el.h}"><title>${esc(handlingSymbolV72(el.icon).label)}</title>${handlingSvgV72(el)}</svg>`;}
function download(el){const url=URL.createObjectURL(new Blob([fileSvg(el)],{type:'image/svg+xml'})),a=document.createElement('a');a.href=url;a.download=`boxstudio-${el.icon}.svg`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function showSymbolSourcesV73(){
 const rows=HANDLING_SOURCES_V73.filter(s=>s.source),originals=symbolCatalogV95().filter(s=>s.sourceKind==='original');
 return dialog('素材来源与许可',`<p class="v73-source-intro">14 份免费原始 SVG 已随网站打包。原始许可详见下方；数字使用 DejaVu Sans Bold 矢量轮廓。另有 ${originals.length} 个 BoxStudio 自有原创包装提示图形。</p><div class="v73-source-list">${rows.map(s=>`<article><svg viewBox="0 0 40 40" aria-hidden="true">${handlingSvgV72({icon:s.id,w:40,h:40})}</svg><div><b>${esc(handlingSymbolV72(s.id).label)}</b><small>${esc(s.author)} · ${esc(s.license)}</small><a href="${esc(s.source)}" target="_blank" rel="noopener noreferrer">查看原始素材 ↗</a></div></article>`).join('')}</div><p class="v73-source-intro">层数、高度和禁止堆码为导入图形组合。原有参数含义不变。BoxStudio 新增原创图形免费使用，不声称任何官方标准、测试、认证或监管认可；请根据真实货物及运输要求选用。</p><a href="/assets/handling-v73/LICENSE.md" target="_blank" rel="noopener">原始素材许可说明</a>`,'sources');
}
function provenance(t){
 if(t.sourceKind==='original')return `<p class="v73-detail-license"><b>BoxStudio 原创 · 免费使用</b><br>原创视觉提示，非官方认证或合规标准标记。<br>${esc(t.notice||'请按真实储运条件选用。') }</p>`;
 const s=source(t.id),origin=s?.source?s:source(s?.derivedFrom?.[0]);
 return `<p class="v73-detail-license">${s?.derivedFrom?'导入素材组合':'免费原始矢量'} · ${esc(s?.license||t.license)}${origin?.source?`<br><a href="${esc(origin.source)}" target="_blank" rel="noopener noreferrer">查看来源 ↗</a>`:''}</p>`;
}
function detail(id,{onInsert,targetLabel,anchor}={}){
 const t=row(id);if(!t)throw new Error('找不到该标识。');let el={icon:id,w:40,h:40};const p=handlingParamsV72(el);
 const d=dialog(t.label,`<div class="v73-symbol-detail"><div class="v73-large-symbol"><svg viewBox="0 0 40 40" data-symbol-preview role="img" aria-label="${esc(t.label)}预览">${handlingSvgV72(el)}</svg><small>真实矢量 · 40 × 40 mm</small></div><form data-symbol-config><div class="v95-detail-intro"><span class="v95-symbol-tag">${esc(t.category)}</span><h3>${esc(t.nameEn)}</h3><p>${esc(t.description)}</p>${t.descriptionEn?`<small lang="en">${esc(t.descriptionEn)}</small>`:''}</div>${targetLabel?`<p class="v95-symbol-target-label">插入位置：<b>${esc(targetLabel)}</b></p>`:''}${Object.entries(p).map(([key,value])=>`<label>${labels[key]}<input name="${key}" type="number" step="${key==='stackHeight'?.1:1}" value="${value}" required></label>`).join('')}${provenance(t)}<p data-symbol-error role="alert"></p><button type="submit" class="primary" data-v94-control="solid">${iconV67('plus',18)} 插入标识</button><button type="button" data-download-symbol>${iconV67('download',18)} 下载 SVG</button></form></div>`,'detail',anchor);
 const form=d.querySelector('form'),err=d.querySelector('[data-symbol-error]'),read=()=>{const next={icon:id,w:40,h:40,...Object.fromEntries(new FormData(form))};handlingParamsV72(next);el=next;if(err.textContent)err.textContent='';return next;};
 form.oninput=()=>{try{d.querySelector('[data-symbol-preview]').innerHTML=handlingSvgV72(read());}catch(e){err.textContent=e.message;}};
 form.onsubmit=e=>{e.preventDefault();try{onInsert(id,handlingParamsV72(read()));close(d);}catch(e){err.textContent=e.message;}};
 d.querySelector('[data-download-symbol]').onclick=()=>{try{download(read());}catch(e){err.textContent=e.message;}};
 return d;
}
export function symbolLibraryMarkupV73({search='',category='全部',collection='all',expanded=false,targetLabel='',targets=[],targetId='',canExpand=false}={}){
 const rows=symbolCatalogV95(),categories=symbolCategoriesV95(rows);return `<div class="v73-symbol-intro"><b>${expanded?'运输与包装标识':'箱面运输标识'}</b><p>点击插入可编辑矢量标识。预览查看参数、用途与来源。${expanded?(targets.length?' 默认40 mm，空间不足时等比适配；插入后可精确调整。':''):'也可拖到画布。'}</p></div>${canExpand?`<button type="button" data-v95-expand-symbols>${iconV67('layers',16)} 全部标识 · ${rows.length} ${iconV67('chevronRight',15)}</button><button type="button" data-v96-expand-personal>${iconV67('lock',16)} 我的唛头图标 ${iconV67('chevronRight',15)}</button>`:''}
 <div class="v95-symbol-filterbar"><div class="v72-symbol-head"><label class="v95-symbol-search">${iconV67('search',17)}<input type="search" data-symbol-search aria-label="搜索箱面标识" placeholder="搜索中文、English、用途…" value="${esc(search)}"></label><button type="button" data-symbol-clear aria-label="清除全部筛选" title="清除全部筛选">${iconV67('close',17)}</button></div>
 <div class="v95-symbol-collections" role="group" aria-label="收藏与最近使用"><button type="button" data-symbol-collection="all" aria-pressed="${collection==='all'}">全部</button><button type="button" data-symbol-collection="favorites" aria-pressed="${collection==='favorites'}">${star()} 收藏 <span data-favorite-count></span></button><button type="button" data-symbol-collection="recent" aria-pressed="${collection==='recent'}">最近 <span data-recent-count></span></button></div>
 <div class="v95-symbol-category-scroll"><nav class="v73-symbol-filters" aria-label="标识分类" tabindex="0">${categories.map(c=>`<button type="button" data-symbol-category="${esc(c)}" aria-pressed="${category===c}">${esc(c)} <small>${c==='全部'?rows.length:rows.filter(x=>x.category===c).length}</small></button>`).join('')}</nav><button type="button" data-symbol-category-next aria-label="浏览更多分类" title="浏览更多分类">${iconV67('chevronRight',17)}</button></div>
 ${targets.length?`<label class="v95-symbol-target"><span>插入目标面（${targets.length}）</span><select data-v95-symbol-target aria-label="插入目标面">${targets.map(t=>`<option value="${esc(t.id)}" ${t.id===targetId?'selected':''}>${esc(t.label)}</option>`).join('')}</select></label>`:targetLabel?`<p class="v95-symbol-target-label">插入位置：<b>${esc(targetLabel)}</b></p>`:''}
 <div class="v95-symbol-meta"><div class="v73-symbol-count" data-symbol-count aria-live="polite"></div><small data-symbol-pref-note role="status"></small></div><p data-symbol-error role="alert"></p></div>
 <div class="v72-symbol-grid" data-symbol-grid></div><button type="button" class="v73-symbol-source" data-symbol-sources>${iconV67('file',14)}素材来源 · 原创与免费原始矢量</button>`;
}
export function mountSymbolLibraryV73(host,{search='',category='全部',collection='all',onInsert,onFilter=()=>{},expanded=false,targets=[],targetId='',targetLabel='',getTargetLabel,openGallery=null,onSuccess=()=>{}}={}){
 if(!host)return;ensureCss();const rows=symbolCatalogV95(),categories=symbolCategoriesV95(rows);
 let query=String(search),group=categories.includes(category)?category:'全部',view=['all','favorites','recent'].includes(collection)?collection:'all',prefs=loadPrefs(rows);
 host.dataset.v95SymbolLibrary=expanded?'gallery':'compact';host.innerHTML=symbolLibraryMarkupV73({search:query,category:group,collection:view,expanded,targets,targetId,targetLabel,canExpand:!!openGallery});
 const grid=host.querySelector('[data-symbol-grid]'),box=host.matches('[data-v73-box-symbols]'),input=host.querySelector('[data-symbol-search]'),target=host.querySelector('[data-v95-symbol-target]'),note=host.querySelector('[data-symbol-pref-note]'),error=host.querySelector('[data-symbol-error]');
 const categoryNav=host.querySelector('.v73-symbol-filters'),more=host.querySelector('[data-symbol-category-next]');
 function categoryScroll(){
  const max=categoryNav.scrollWidth-categoryNav.clientWidth,end=categoryNav.scrollLeft>=max-2;
  more.hidden=max<3&&categoryNav.scrollLeft<1;const label=end?'返回首个分类':'浏览更多分类';
  more.setAttribute('aria-label',label);more.title=label;
  more.dataset.end=String(end);
 }
 more.onclick=()=>{if(more.dataset.end==='true')categoryNav.scrollLeft=0;else categoryNav.scrollLeft+=Math.max(90,categoryNav.clientWidth*.72);categoryScroll();};
 categoryNav.addEventListener('scroll',categoryScroll,{passive:true});
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{if(host.isConnected)categoryScroll();else observer.disconnect();});observer.observe(categoryNav);}
 requestAnimationFrame(categoryScroll);
 const currentTarget=()=>target?.value||targetId||undefined;
 const currentTargetLabel=()=>target?.selectedOptions?.[0]?.textContent||getTargetLabel?.()||targetLabel;
 const updatePrefs=(next,{recent=false}={})=>{prefs=next;const saved=persistPrefs(next);if(!saved)note.textContent='本地空间不足，'+(recent?'此次最近使用':'收藏')+'仅本次视图保留。';else if(note.textContent)note.textContent='';return saved;};
 function insert(id,params){error.textContent='';const result=onInsert(id,params,currentTarget());if(result===false||result===null)throw new Error('未能插入标识，请检查目标面板和可用空间。');
  // The action has already succeeded in the actual document. A local UI
  // preference failure must not invalidate that history entry.
  if(updatePrefs(recordSymbolRecentV95(loadPrefs(rows),id,rows),{recent:true}))for(const h of document.querySelectorAll('[data-v95-symbol-library]'))if(h!==host)h.v95Refresh?.();onSuccess(id);
  if(host.isConnected&&view==='recent')render();
  return result;
 }
 function filters(){
  host.querySelectorAll('[data-symbol-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.symbolCategory===group)));
  host.querySelectorAll('[data-symbol-collection]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.symbolCollection===view)));
  host.querySelector('[data-favorite-count]').textContent=prefs.favorites.length;
  host.querySelector('[data-recent-count]').textContent=prefs.recent.length;
  host.querySelector('[data-symbol-clear]').disabled=!query&&group==='全部'&&view==='all';
 }
 function clear(){query='';group='全部';view='all';input.value='';categoryNav.scrollLeft=0;render();input.focus();categoryScroll();}
 function render(focusId=''){
  const items=findSymbolsV95(rows,{search:query,category:group,collection:view,prefs});
  host.querySelector('[data-symbol-count]').textContent=`${items.length} 个标识 · 全库 ${rows.length} · SVG 矢量`;
  grid.innerHTML=items.map(t=>{
   const favorite=prefs.favorites.includes(t.id);
   return `<article class="v73-symbol-tile"><button type="button" class="v72-symbol-card" data-symbol="${esc(t.id)}" ${box?`data-v58-mark="${esc(t.id)}"`:""} draggable="true" aria-label="添加${esc(t.label)}" title="添加 ${esc(t.nameEn)}"><div class="v95-symbol-art"><svg viewBox="0 0 40 40" aria-hidden="true">${handlingSvgV72({icon:t.id,w:40,h:40})}</svg></div><span>${esc(t.label)}</span><small lang="en">${esc(t.nameEn)}</small><span class="v95-card-meta"><span class="v95-symbol-tag">${esc(t.category)}</span><span class="v95-card-insert">${iconV67('plus',13)} 添加</span></span></button><button type="button" class="v95-symbol-favorite" data-symbol-favorite="${esc(t.id)}" aria-pressed="${favorite}" aria-label="${favorite?'取消收藏':'收藏'}${esc(t.label)}" title="${favorite?'取消收藏':'收藏'}">${star(favorite)}</button><button type="button" class="v73-symbol-details" data-symbol-details="${esc(t.id)}" aria-label="预览${esc(t.label)}" title="大图预览、用途、来源和参数">${iconV67('search',15)}<span>预览</span></button></article>`;
  }).join('')||`<div class="v73-symbol-empty"><b>${view==='favorites'&&!query?'还没有收藏的标识':view==='recent'&&!query?'暂无最近使用':'没有找到标识'}</b><p>${view==='favorites'&&!query?'点击图卡星标，方便下次使用。':'试试中文关键词、英文名称，或选择其他分类。'}</p><button type="button" data-symbol-empty-clear>查看全部标识</button></div>`;
  for(const b of grid.querySelectorAll('[data-symbol]')){
   b.onclick=()=>{try{insert(b.dataset.symbol);}catch(e){error.textContent=e.message;}};
   b.ondragstart=e=>{e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('application/boxstudio-mark',b.dataset.symbol);};
  }
  for(const b of grid.querySelectorAll('[data-symbol-details]'))b.onclick=()=>detail(b.dataset.symbolDetails,{onInsert:insert,targetLabel:currentTargetLabel(),anchor:b});
  for(const b of grid.querySelectorAll('[data-symbol-favorite]'))b.onclick=()=>{
   const id=b.dataset.symbolFavorite,next=toggleSymbolFavoriteV95(prefs,id,rows);updatePrefs(next);render(id);
  };
  grid.querySelector('[data-symbol-empty-clear]')?.addEventListener('click',clear);
  filters();onFilter({search:query,category:group,collection:view});
  if(focusId)(grid.querySelector('[data-symbol-favorite="'+CSS.escape(focusId)+'"]')||host.querySelector('[data-symbol-collection="'+view+'"]'))?.focus({preventScroll:true});
 }
 input.oninput=()=>{query=input.value;render();};
 host.querySelector('[data-symbol-clear]').onclick=clear;
 for(const b of host.querySelectorAll('[data-symbol-category]'))b.onclick=()=>{group=b.dataset.symbolCategory;render();};
 for(const b of host.querySelectorAll('[data-symbol-collection]'))b.onclick=()=>{view=b.dataset.symbolCollection;prefs=loadPrefs(rows);render();};
 host.querySelector('[data-symbol-sources]').onclick=showSymbolSourcesV73;
 host.querySelector('[data-v95-expand-symbols]')?.addEventListener('click',e=>openGallery({search:query,category:group,collection:view,anchor:e.currentTarget}));
 host.querySelector('[data-v96-expand-personal]')?.addEventListener('click',e=>openGallery({initialScope:'personal',anchor:e.currentTarget}));
 render();
 const api={getFilter:()=>({search:query,category:group,collection:view}),refresh:()=>{prefs=loadPrefs(rows);render();}};host.v95Refresh=api.refresh;return api;
}
export function openSymbolGalleryV95({onInsert,onInsertPersonal,onOperations,search='',category='全部',collection='all',initialScope='builtin',targets=[],targetId='',targetLabel='',getContext,anchor=document.activeElement,onClose=()=>{}}={}){
 if(typeof onInsert!=='function')throw new Error('标识库缺少真实插入操作。');
 const context=getContext?.(),tabs=typeof onInsertPersonal==='function'?'<nav class="v96-library-scope" role="tablist" aria-label="内置与本机私有图标"><button type="button" role="tab" data-v96-gallery-scope="builtin" aria-selected="true">内置标识 <span data-v96-builtin-count></span></button><button type="button" role="tab" data-v96-gallery-scope="personal" aria-selected="false">'+iconV67('lock',16)+' 我的唛头图标 <span data-v96-personal-count></span></button></nav>':'';
 const more=typeof onOperations==='function'?'<div class="v110-stamp-crosslink"><button type="button" data-v110-from-gallery>另选原创作业图章 · 8 枚 →</button></div>':'';
 const d=dialog('运输与包装标识库',tabs+more+'<div data-v95-gallery-content></div>','gallery',anchor),content=d.querySelector('[data-v95-gallery-content]');
 d.querySelector('[data-v110-from-gallery]')?.addEventListener('click',()=>{requireContext();d.addEventListener('close',()=>onOperations(anchor),{once:true});close(d);});
 let issued=false,scope=null,currentTarget=targetId,builtinFilter={search,category,collection},personalFilter={},activeApi=null;
 const requireContext=()=>{if(getContext&&getContext()!==context)throw new Error('当前项目或画板已经改变，请重新打开标识库。');};
 function setCount(n,err){const b=d.querySelector('[data-v96-personal-count]');if(b)b.textContent=err?'读取失败':String(n);}
 try{setCount(readPersonalHandlingIconsV96().length);}catch(e){setCount(0,e.message);}
 const bcount=d.querySelector('[data-v96-builtin-count]');if(bcount)bcount.textContent=String(HANDLING_SYMBOLS_V72.length);
 function selectScope(next){
  if(next==='personal'&&typeof onInsertPersonal!=='function')next='builtin';
  if(scope===next)return;
  if(activeApi){const oldTarget=content.querySelector('[data-v95-symbol-target],[data-v96-target]');if(oldTarget)currentTarget=oldTarget.value;if(scope==='builtin')builtinFilter=activeApi.getFilter();else personalFilter=activeApi.getFilter();}
  scope=next;d.querySelectorAll('[data-v96-gallery-scope]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.v96GalleryScope===scope));b.tabIndex=b.dataset.v96GalleryScope===scope?0:-1;});
  const child=document.createElement('div');content.replaceChildren(child);content.scrollTop=0;
  if(scope==='personal'){
   activeApi=mountPersonalIconLibraryV96(child,{targets,targetId:currentTarget,targetLabel,initialFilter:personalFilter,onCount:setCount,
    onInsert:(record,target)=>{requireContext();const result=onInsertPersonal(record,target);issued=result!==false&&result!==null;return result;},
    onSuccess:()=>close(d)});activeApi.focus();
  }else{
   activeApi=mountSymbolLibraryV73(child,{...builtinFilter,expanded:true,targets,targetId:currentTarget,targetLabel,
    onInsert:(id,params,target)=>{requireContext();const result=onInsert(id,params,target);issued=result!==false&&result!==null;return result;},onSuccess:()=>close(d)});
   child.querySelector('[data-symbol-search]').focus();
  }
 }
 d.querySelectorAll('[data-v96-gallery-scope]').forEach(b=>{
  b.onclick=()=>selectScope(b.dataset.v96GalleryScope);
  b.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?'builtin':e.key==='End'?'personal':scope==='builtin'?'personal':'builtin';selectScope(next);d.querySelector('[data-v96-gallery-scope="'+next+'"]')?.focus();}};
 });
 selectScope(initialScope);d.addEventListener('close',()=>onClose(issued),{once:true});return d;
}
