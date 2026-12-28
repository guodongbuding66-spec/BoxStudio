import {openPortableResourceManagerV84} from './portableResourceUiV84.js';
import {TEXT_PRESETS_ALL_V92} from './textPresetsV92.js';
import {readShelfV82,saveSpecimenV82,deleteSpecimenV82,textSpecimenV82,fitSpecimenV83,readSpecimenPrefsV83,favoriteSpecimenV83,rememberSpecimenV83} from './personalSpecimensV82.js';
import {prepareFontsV74,fontTextSvgV74,fontGlyphIssuesV74} from './fontSystemV74.js';
import {workspaceV76,resourceDialogV76,escV76 as esc} from './textUiV76.js';
import {generateGeometry} from './geometry.js';
import {innerFrameV83} from './assetDestinationV83.js';
import {renderTemplate} from './variables.js';
import {artworkSvgV74} from './artworkLibraryV74.js';
import {patternSvgV76} from './patternLibraryV76.js';
import {standaloneMarkUiV67} from './standaloneMarkUiV67.js';
const PAGE=24;
const mm=n=>Math.round(n*10)/10;
const contextId=({inMarks,state:s})=>JSON.stringify([inMarks,s.projectId,s.activeMarkFaceV74]);
const names={front:'正面',back:'背面',left:'左侧面',right:'右侧面',base:'底面',lid:'上盖',top:'顶面',bottom:'底面'};
function targetPanels({state:s,inMarks}){
 if(inMarks)return[{id:'label',label:'当前唛头',w:s.artboard.width,h:s.artboard.height,frame:{x:8,y:8,w:s.artboard.width-16,h:s.artboard.height-16}}];
 const geo=generateGeometry(s.structure),rows=[];
 for(const p of geo.panels.filter(p=>p.kind==='panel'))rows.push({...p,label:names[p.id]||p.label||p.id,frame:innerFrameV83(p,geo)});
 return rows;
}
function preferredPanel(ctx,panels){
 const s=ctx.state,id=s.elements.find(e=>e.id===s.selectedId)?.panelId||s.markEditorPanelId;
 return panels.find(p=>p.id===id)||panels.find(p=>['front','base'].includes(p.id))||panels[0];
}
async function art(e,variables){
 if(e.type==='image')return null;
 if(e.type==='shape')return e.patternIdV76?patternSvgV76(e):artworkSvgV74(e);
 await prepareFontsV74({elements:[e]});return fontTextSvgV74(e,renderTemplate(e.template,variables),3,0,variables);
}
function css(){if(!document.querySelector('[data-specimen-css]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./specimenShelfV83.css',import.meta.url);l.dataset.specimenCss='true';document.head.append(l);}}
async function showArt(box,e,variables,name,alive=()=>true){
 if(e.type==='image'){const img=document.createElement('img');img.alt=name;img.src=e.src;if(alive())box.replaceChildren(img);return;}
 const inner=await art(e,variables);if(alive())box.innerHTML='<svg viewBox="0 0 '+e.w+' '+e.h+'" role="img" aria-label="'+esc(name)+'"><rect width="100%" height="100%" fill="#f8f8f6"/>'+inner+'</svg>';
}
export async function openTextPresetsV77(initialCategory='全部'){
 css();const initial=workspaceV76(),initialId=contextId(initial),initialEl=initial.state.elements.find(e=>e.id===initial.state.selectedId),panels=targetPanels(initial);
 const d=resourceDialogV76('文字预设与我的素材',`
 <div class="v83-shelf-controls">
  <div class="v83-shelf-toolbar">
   <div class="v83-collections" role="group" aria-label="预设集合"><button data-v83-collection="all" aria-pressed="true">全部</button><button data-v83-collection="favorites" aria-pressed="false">收藏</button><button data-v83-collection="recent" aria-pressed="false">最近使用</button><button data-v83-collection="mine" aria-pressed="false">我的预设</button><button type="button" data-v84-manage-resources>管理 / 备份</button></div>
   <label>搜索 <input data-v82-query type="search" placeholder="名称、行业、文字内容"></label>
   <label>分类 <select data-v82-category></select></label>
  </div>
  <div class="v83-shelf-toolbar">
   <label>放置面 <select data-v83-target></select></label>
   <span data-v83-frame aria-live="polite"></span>
   <label class="v83-shelf-fit"><input type="checkbox" data-v83-fit>允许自动缩小个人预设</label>
  </div>
  <details class="v83-save-settings"><summary>保存当前画布对象为个人预设</summary><div class="v83-shelf-toolbar"><label>预设名 <input data-v82-name maxlength="55" placeholder="如：品牌主标题"></label><button data-v82-save type="button">保存所选对象</button><small>保留字号、颜色、字形及图片比例，本机存储</small></div></details>
 </div>
 <div class="v83-shelf-main"><div class="v77-text-preset-grid" data-v82-grid></div><section data-v83-detail hidden aria-label="所选预设详细预览"><div class="v83-detail-head"><strong data-v83-detail-name></strong><button type="button" data-v83-close-detail aria-label="关闭大图预览">返回列表</button></div><div data-v83-specimen-preview></div><p data-v83-meta></p><p data-v83-detail-status role="status"></p><button class="primary" type="button" data-v83-insert>插入可编辑副本</button></section></div>
 <div class="v83-shelf-pager"><button data-v82-prev type="button">上一页</button><span data-v82-count></span><button data-v82-next type="button">下一页</button></div>
 <p class="v77-preset-status" role="status" aria-live="polite"></p>`);
 d.classList.add('v83-specimen-shelf');
 const $=s=>d.querySelector(s),grid=$('[data-v82-grid]'),status=$('.v77-preset-status'),sel=$('[data-v82-category]'),q=$('[data-v82-query]'),target=$('[data-v83-target]'),detail=$('[data-v83-detail]');
 $('[data-v82-save]').disabled=!initialEl||!['text','notice','image','shape'].includes(initialEl.type);
 const savePanel=$('.v83-save-settings');if(initialEl){savePanel.open=window.innerWidth>760;$('[data-v82-name]').placeholder='如：'+String(initialEl.name||initialEl.template||'我的预设').slice(0,25);}
 const cats=['全部',...new Set(TEXT_PRESETS_ALL_V92.map(p=>p.category)),'我的文字','我的素材'];
 for(const name of cats){const o=document.createElement('option');o.value=name;o.textContent=name;sel.append(o);}sel.value=cats.includes(initialCategory)?initialCategory:'全部';
 for(const p of panels){const o=document.createElement('option');o.value=p.id;o.textContent=p.label+' · '+mm(p.w)+' × '+mm(p.h)+' mm';o.disabled=p.frame.w<4||p.frame.h<4;target.append(o);}target.value=preferredPanel(initial,panels)?.id||'';
 let page=0,token=0,detailToken=0,rows=[],collection='all',detailItem=null,busy=false;
 function current(){const c=workspaceV76();if(!d.open||contextId(c)!==initialId)throw Error('项目或编辑面已改变，请重新打开预设。');return c;}
 function destination(c){const panel=targetPanels(c).find(p=>p.id===target.value);if(!panel)throw Error('请选择有效印刷面。');return panel;}
 function draft(p,c){return fitSpecimenV83(p,destination(c).frame,{fit:$('[data-v83-fit]').checked});}
 function showFrame(){const p=panels.find(p=>p.id===target.value);$('[data-v83-frame]').textContent=p?'推荐排版范围 '+mm(p.frame.w)+' × '+mm(p.frame.h)+' mm':'没有可用印刷面';}
 async function insert(p){
   if(busy)return;busy=true;
   try{
    const ctx=current(),panel=destination(ctx),e=draft(p,ctx),targetId=panel.id,fit=$('[data-v83-fit]').checked;
    if(e.type==='text'){await prepareFontsV74({elements:[e]});const vars=ctx.state.variables,issues=fontGlyphIssuesV74(e,renderTemplate(e.template,vars),vars);if(issues.length)throw Error(issues[0]);}
    const now=current(),live=destination(now);if(live.id!==targetId||live.w!==panel.w||live.h!==panel.h||$('[data-v83-fit]').checked!==fit)throw Error('放置面或尺寸已改变，请重新确认。');
    const s=now.state,obj={...e,id:'text-preset-'+crypto.randomUUID(),name:p.name,panelId:panel.id,x:panel.frame.x+(panel.frame.w-e.w)/2,y:panel.frame.y+(panel.frame.h-e.h)/2,r:0,group:now.inMarks?'marks':'artwork'};
    s.elements.push(obj);s.selectedId=obj.id;
    if(now.inMarks)standaloneMarkUiV67.commit(s,{snapInsertion:true});else window.BoxStudioEditor.commitState(s,{snapInsertion:!panel.points});
    try{rememberSpecimenV83(localStorage,p.id);}catch{}d.close();
   }finally{busy=false;}
 }
 async function openDetail(p){
   detailItem=p;const t=++detailToken;detail.hidden=false;d.classList.add('v83-detail-open');const box=$('[data-v83-specimen-preview]'),msg=$('[data-v83-detail-status]'),meta=$('[data-v83-meta]'),add=$('[data-v83-insert]');
   $('[data-v83-detail-name]').textContent=p.name;box.textContent='正在渲染真实预览…';msg.textContent='';meta.textContent='';add.disabled=true;
   try{
    const c=current(),e=draft(p,c),panel=destination(c);
    meta.textContent=panel.label+' · '+mm(e.w)+' × '+mm(e.h)+' mm '+(p.specimen?' · 个人预设':' · 原创图文预设');
    await showArt(box,e,c.state.variables,p.name,()=>t===detailToken&&d.open&&detailItem===p);
    if(t!==detailToken||detailItem!==p||!d.open)return;
    if(e.type==='text'){const issues=fontGlyphIssuesV74(e,renderTemplate(e.template,c.state.variables),c.state.variables);if(issues.length)throw Error(issues[0]);}
    msg.textContent='已准备好：插入后仍可修改。';add.disabled=false;
   }catch(e){if(t===detailToken&&detailItem===p&&d.open){msg.textContent=e.message;add.disabled=true;}}
 }
 function closeDetail(){detailItem=null;detailToken++;detail.hidden=true;d.classList.remove('v83-detail-open');}
 $('[data-v83-close-detail]').onclick=closeDetail;
 $('[data-v83-insert]').onclick=async()=>{const p=detailItem;if(!p)return;const b=$('[data-v83-insert]');b.disabled=true;try{await insert(p);}catch(err){$('[data-v83-detail-status]').textContent=err.message;b.disabled=false;}};
 async function draw(){
   const v=++token;let shelf=[],readError='';try{shelf=readShelfV82(localStorage);}catch(err){readError=err.message;}
   const {favorites,recent}=readSpecimenPrefsV83(localStorage),search=q.value.trim().toLocaleLowerCase(),cat=sel.value;
   rows=[...TEXT_PRESETS_ALL_V92,...shelf].filter(p=>(cat==='全部'||cat===p.category)&&(collection==='all'||collection==='mine'&&Boolean(p.specimen)||collection==='favorites'&&favorites.includes(p.id)||collection==='recent'&&recent.includes(p.id))&&[p.name,p.category,p.text,p.specimen?.template].filter(Boolean).join(' ').toLocaleLowerCase().includes(search));
   if(collection==='recent')rows.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
   const total=rows.length,pages=Math.max(1,Math.ceil(total/PAGE));page=Math.min(page,pages-1);const batch=rows.slice(page*PAGE,page*PAGE+PAGE);$('[data-v82-prev]').disabled=page<=0;$('[data-v82-next]').disabled=page+1>=pages;$('[data-v82-count]').textContent=total+' 款 · '+(page+1)+' / '+pages;
   status.textContent='正在加载实际字体和素材…';grid.replaceChildren();grid.scrollTop=0;
   if(!batch.length){const empty=document.createElement('p');empty.textContent=collection==='favorites'?'暂无收藏，点击卡片上的星标即可加入。':collection==='recent'?'尚未插入预设。':cat.startsWith('我的')||collection==='mine'?'先选中画布对象，填写名称并保存。':'没有匹配的预设。';grid.append(empty);status.textContent=readError||'本机保存，无需登录。';return;}
   await Promise.all(batch.map(async p=>{
     const card=document.createElement('article'),button=document.createElement('button');card.className='v83-specimen-card';button.type='button';button.className='v83-card-insert';button.dataset.textPreset=p.id;button.title='快速插入 '+p.name;
     const preview=document.createElement('div');preview.className='v83-card-preview';preview.dataset.preview=p.id;const label=document.createElement('b');label.textContent=p.name;button.append(preview,label);card.append(button);
     const actions=document.createElement('div');actions.className='v83-card-actions';const show=document.createElement('button');show.type='button';show.textContent='大图预览';show.dataset.v83Show=p.id;show.onclick=()=>void openDetail(p);actions.append(show);
     const star=document.createElement('button');star.type='button';star.dataset.v83Favorite=p.id;const starred=favorites.includes(p.id);star.textContent=starred?'★':'☆';star.setAttribute('aria-label',(starred?'取消收藏 ':'收藏 ')+p.name);star.setAttribute('aria-pressed',String(starred));star.onclick=()=>{try{const o=favoriteSpecimenV83(localStorage,p.id),on=o.favorites.includes(p.id);if(collection==='favorites')void draw();else{star.textContent=on?'★':'☆';star.setAttribute('aria-label',(on?'取消收藏 ':'收藏 ')+p.name);star.setAttribute('aria-pressed',String(on));}}catch(e){status.textContent=e.message;}};actions.append(star);
     if(p.specimen){const del=document.createElement('button');del.type='button';del.textContent='移除';del.setAttribute('aria-label','移除预设 '+p.name);del.onclick=()=>{try{deleteSpecimenV82(localStorage,p.id);if(detailItem?.id===p.id)closeDetail();void draw();}catch(e){status.textContent=e.message;}};actions.append(del);}
     card.append(actions);grid.append(card);
     button.onclick=async()=>{button.disabled=true;try{await insert(p);}catch(err){status.textContent=err.message;button.disabled=false;}};
     const e=p.specimen||{...textSpecimenV82(p,120,54),type:'text'};try{await showArt(preview,e,initial.state.variables,p.name,()=>v===token&&d.open);}catch(err){if(v===token&&d.open)preview.textContent='预览不可用：'+err.message;}
   }));
   if(v===token&&d.open)status.textContent=readError||total+' 款结果 · 本页 '+batch.length+' 款 · 单击快速插入，或大图预览';
 }
 const redraw=()=>{page=0;closeDetail();void draw();};q.oninput=redraw;sel.onchange=redraw;
 function useCollection(value){collection=value;d.querySelectorAll('[data-v83-collection]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v83Collection===value)));}
 d.querySelectorAll('[data-v83-collection]').forEach(b=>b.onclick=()=>{useCollection(b.dataset.v83Collection);redraw();});
 $('[data-v82-prev]').onclick=()=>{page--;closeDetail();void draw();};$('[data-v82-next]').onclick=()=>{page++;closeDetail();void draw();};
 const refreshTarget=()=>{showFrame();if(detailItem)void openDetail(detailItem);};target.onchange=refreshTarget;$('[data-v83-fit]').onchange=refreshTarget;
 $('[data-v82-save]').onclick=async()=>{try{const c=current(),e=c.state.elements.find(x=>x.id===initialEl?.id);if(!e)throw Error('请先选择一个对象。');const item=saveSpecimenV82(localStorage,$('[data-v82-name]').value,e);q.value='';sel.value=item.category;page=0;useCollection('all');closeDetail();await draw();status.textContent='已保存到本机：'+item.name;}catch(err){status.textContent=err.message;}};
 $('[data-v84-manage-resources]').onclick=()=>{const returnCategory=sel.value;d.close();openPortableResourceManagerV84(()=>openTextPresetsV77(returnCategory));};
 showFrame();await draw();return d;
}
function enhance(){if(!window.BoxStudioEditor?.getState())return;
 for(const target of [document.querySelector('.topbar'),document.querySelector('[data-mark-library]'),document.querySelector('.v67-carton-library')]){if(!target||target.querySelector('[data-v77-text-presets]'))continue;const b=document.createElement('button');b.type='button';b.dataset.v77TextPresets='true';b.className='v77-text-presets-open';b.textContent='文字预设 / 我的素材';b.onclick=()=>openTextPresetsV77();if(target.matches('.topbar'))target.querySelector('#quickExport')?.before(b);else target.prepend(b);}
}
window.BoxStudioUiRuntimeV64?.register('v77-text-presets',enhance);
window.BoxStudioV77Text={openPresets:openTextPresetsV77};
