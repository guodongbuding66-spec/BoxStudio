import {openMarkStripV102} from './markStripUiV102.js';
import {iconV67} from './uiIconsV67.js';
import {MARK_BLOCKS_V89,readMarkBlocksV89,saveMarkBlockV89,deleteMarkBlockV89,captureMarkBlockV89,exportMarkBlocksV89,importMarkBlocksV89,markBlockBoundsV89,markBlockDependenciesV89,placeMarkBlockV89,markBlockPreviewStateV89} from './markBlocksV89.js';
import {buildMarkSvgV67,setMarkArtboardV67,markPreflightV67,visibleMarkElementsV67} from './standaloneMarksV67.js';
import {switchMarkFaceV74} from './markFacesV74.js';
import {prepareFontsV74,fontGlyphIssuesV74} from './fontSystemV74.js';
import {renderTemplate} from './variables.js';
import {downloadText} from './export.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(typeof document!=='undefined')style();
const fmt=n=>Number(n.toFixed(3)).toString(),label=id=>id==='front'?'正唛':'侧唛';
function style(){if(!document.querySelector('[data-v89-block-style]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./markBlocksV89.css',import.meta.url).href;css.dataset.v89BlockStyle='true';document.head.append(css);}}
let svgSerial=0;
function actualSvg(slot,state){
 slot.innerHTML=buildMarkSvgV67(state);const svg=slot.querySelector('svg');if(!svg)throw Error('无法生成实际唛头 SVG。');
 svg.setAttribute('aria-label','实际 '+label(state.activeMarkFaceV74||'front')+' 图文预览');
 // Preview SVGs share the dialog DOM, whereas independent print files do not.
 // Scope only local definition IDs; never alter print model or object IDs.
 const prefix='v89-preview-'+(++svgSerial)+'-',ids=new Map();for(const node of svg.querySelectorAll('[id]')){const old=node.id;ids.set(old,prefix+old);node.id=prefix+old;}
 for(const node of svg.querySelectorAll('*'))for(const attr of [...node.attributes])if(attr.value.includes('url(#')||attr.value.startsWith('#')&&['href','xlink:href'].includes(attr.name)){const value=attr.value.replace(/url\(#([^)]*)\)/g,(m,id)=>ids.has(id)?'url(#'+ids.get(id)+')':m);node.setAttribute(attr.name,ids.has(value.slice(1))&&value.startsWith('#')?'#'+ids.get(value.slice(1)):value);}
 return svg;
}
function inkCheck(svg,state,ids){
 for(const e of visibleMarkElementsV67(state).filter(e=>ids.includes(e.id)&&['text','notice'].includes(e.type))){
  const issues=fontGlyphIssuesV74(e,renderTemplate(e.template,state.variables),state.variables);
  if(issues.length)throw Error(label(state.activeMarkFaceV74)+'：'+issues.join('；'));
  // Legacy system-font objects do not have an outline layout report; measure
  // the actual SVG ink in the rendered target preview before accepting placement.
  const node=svg.querySelector('[data-mark-object="'+CSS.escape(e.id)+'"]');if(!node)throw Error('预览中缺少实际文字对象。');
  const box=node.getBBox();if(![box.x,box.y,box.width,box.height].every(Number.isFinite)||box.x<-.08||box.y<-.08||box.x+box.width>e.w+.08||box.y+box.height>e.h+.08)throw Error(label(state.activeMarkFaceV74)+'：新文字超出原文字框。请缩短绑定值或调整原组件块。');
 }
}
function previewOutline(svg,meta){const r=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [k,v] of Object.entries({x:meta.origin.x,y:meta.origin.y,width:meta.size.w,height:meta.size.h,fill:'none',stroke:'#315cda','stroke-width':'1.6','stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke','pointer-events':'none','data-v89-preview-outline':'true'}))r.setAttribute(k,v);svg.append(r);}
export function openMarkBlocksV89(api){
 if(document.querySelector('.v89-block-dialog[open]'))return;
 style();const anchor=document.activeElement,d=document.createElement('dialog');d.className='v67-dialog v89-block-dialog';d.setAttribute('aria-labelledby','v89-mark-block-heading');
 let rows=[],chosen=null,token=0,drawToken=0,plan=null,baseKey='',busy=false,alive=true;
 const init=api.getState(),currentFace=()=>api.getState().activeMarkFaceV74||'front';
 d.innerHTML='<header class="v89-block-head"><div><span class="v67-eyebrow">SHIPPING MARKS / REUSE</span><h2 id="v89-mark-block-heading">唛头组件块</h2><p>保留真实毫米尺寸、对象相对位置和变量表达式。原生图文，插入后仍可逐项编辑。</p></div><button type="button" data-v89-close aria-label="关闭">'+iconV67('close',20)+'</button></header>'+
 '<div class="v89-block-top"><button type="button" data-v102-strip>编排标识组</button><div role="group" aria-label="组件库筛选" data-v89-filters><button data-v89-filter="all" aria-pressed="true">全部组件</button><button data-v89-filter="mine" aria-pressed="false">我的组件</button></div><label class="v89-search">'+iconV67('search',17)+'<input type="search" data-v89-search placeholder="搜索名称、用途、绑定字段" aria-label="搜索组件块"></label><label><span class="v89-sr">分类</span><select data-v89-category><option value="all">全部分类</option>'+[...new Set(MARK_BLOCKS_V89.map(b=>b.category))].map(c=>'<option>'+esc(c)+'</option>').join('')+'<option>我的组件</option></select></label><span data-v89-count></span></div>'+
 '<section class="v89-block-save"><div><b>保存自己的组合</b><small data-v89-selection>已选 '+api.getSelection().length+' 个对象</small></div><input data-v89-name aria-label="个人组件块名称" maxlength="70" placeholder="如：客户箱号模块"><button type="button" data-v89-save>'+iconV67('plus',16)+'保存所选</button><button type="button" data-v89-export>'+iconV67('download',16)+'备份 JSON</button><button type="button" data-v89-import>'+iconV67('folder',16)+'导入备份</button><input data-v89-file type="file" accept=".json,application/json" hidden><p>仅本机保存所选的原生对象（含固定文字或图片）；变量表与实际变量值不会复制。关联色样保存为当前颜色快照，不携带文档链接。备份只包含个人组件。</p></section>'+
 '<div class="v89-block-body"><section class="v89-block-catalog" aria-label="组件块列表"><div data-v89-cards></div></section><section class="v89-block-detail" aria-label="放置预览"><div class="v89-detail-title"><div><small>放置设置</small><h3 data-v89-title>选择一个组件</h3></div><button type="button" data-v89-delete hidden aria-label="删除个人组件">'+iconV67('trash',16)+'删除</button></div><div class="v89-detail-specimen" data-v89-specimen></div><p data-v89-meta></p><p data-v89-bindings></p><div class="v89-placement-fields"><label>放置面<select data-v89-target><option value="current">当前'+label(init.activeMarkFaceV74||'front')+'</option><option value="other">另一面 · '+label((init.activeMarkFaceV74||'front')==='front'?'side':'front')+'</option><option value="both">正唛 + 侧唛（一次放置）</option></select></label><label>位置方式<select data-v89-mode><option value="auto">自动找空位</option><option value="exact">指定毫米位置</option></select></label><label data-v89-exact hidden>左上 X · mm<input data-v89-x type="number" value="8" min="8" max="1500" step=".001"></label><label data-v89-exact hidden>左上 Y · mm<input data-v89-y type="number" value="8" min="8" max="1500" step=".001"></label></div><small class="v89-placement-note">每面 8 mm 安全区、与原对象至少 3 mm 间距（隐藏 / 条件对象也保留位置）。不覆盖、不缩放；双面任一处不合适则全部取消。</small><div class="v89-preview-actions"><button type="button" data-v89-preview>'+iconV67('eye',16)+'预览实际放置</button><button type="button" class="primary" data-v89-apply disabled>'+iconV67('check',17)+'插入可编辑对象</button></div><div data-v89-target-previews class="v89-target-previews"></div><p class="v89-block-result" data-v89-status role="status" aria-live="polite">先选择一个组件并预览放置。蓝色虚线仅用于定位预览。</p></section></div>';
 const $=q=>d.querySelector(q),status=$('[data-v89-status]'),cards=$('[data-v89-cards]'),query=$('[data-v89-search]'),cat=$('[data-v89-category]');
 function say(message,error=false){status.textContent=message;status.dataset.error=String(error);}
 function setBusy(on){busy=on;d.setAttribute('aria-busy',String(on));$('[data-v89-preview]').disabled=on||!chosen;$('[data-v89-apply]').disabled=on||!plan;}
 function invalidate(message='调整放置设置后，请重新预览。'){token++;plan=null;baseKey='';$('[data-v89-target-previews]').replaceChildren();setBusy(false);say(message);}
 function close(){if(!alive)return;alive=false;token++;drawToken++;d.close();d.remove();anchor?.isConnected&&anchor.focus?.({preventScroll:true});}
 d.addEventListener('cancel',e=>{e.preventDefault();close();});$('[data-v89-close]').onclick=close;
 document.body.append(d);d.showModal();
 async function drawSpecimen(block,slot,valid=()=>true){
  try{await prepareFontsV74({elements:block.elements});if(!alive||!valid())return;actualSvg(slot,markBlockPreviewStateV89(api.getState(),block));}
  catch(error){if(alive&&valid()){slot.textContent='预览需核对字体：'+error.message;}}
 }
 function refreshRows(){rows=[...MARK_BLOCKS_V89,...readMarkBlocksV89(localStorage)];}
 let filter='all';
 function select(block,{scroll=false}={}){
  chosen=block;invalidate('已选择 '+block.name+'。请确认目标面并预览。');
  for(const c of cards.querySelectorAll('[data-v89-block]'))c.setAttribute('aria-pressed',String(c.dataset.v89Block===block.id));
  const b=markBlockBoundsV89(block),deps=markBlockDependenciesV89(block);
  $('[data-v89-title]').textContent=block.name;$('[data-v89-meta]').textContent=fmt(b.w)+' × '+fmt(b.h)+' mm · '+block.elements.length+' 个原生对象 · '+block.description;$('[data-v89-bindings]').textContent=deps.length?'绑定当前项目字段：'+deps.join(' · '):'无变量绑定 · 原生图形';
  $('[data-v89-delete]').hidden=block.source!=='user';const slot=$('[data-v89-specimen]');slot.textContent='正在生成实际图文…';const id=block.id;void drawSpecimen(block,slot,()=>chosen?.id===id);
  if(scroll&&innerWidth<761)$('.v89-block-detail').scrollIntoView({block:'start'});
 }
 function draw(){
  const ticket=++drawToken;cards.replaceChildren();
  const val=query.value.trim().toLocaleLowerCase(),list=rows.filter(b=>(filter==='all'||b.source==='user')&&(cat.value==='all'||b.category===cat.value)&&[b.name,b.category,b.description,...markBlockDependenciesV89(b)].join(' ').toLocaleLowerCase().includes(val));
  $('[data-v89-count]').textContent=list.length+' 款';
  if(!list.length){const n=document.createElement('p');n.className='v89-empty';n.textContent=filter==='mine'?'还没有个人组件，先在画布多选对象并保存。':'没有匹配的组件。';cards.append(n);return;}
  for(const block of list){
   const b=markBlockBoundsV89(block),button=document.createElement('button');button.className='v89-block-card';button.type='button';button.dataset.v89Block=block.id;button.setAttribute('aria-pressed',String(chosen?.id===block.id));
   const slot=document.createElement('span');slot.className='v89-block-thumb';slot.textContent='实际预览…';const title=document.createElement('b');title.textContent=block.name;const meta=document.createElement('small');meta.textContent=block.category+' · '+fmt(b.w)+' × '+fmt(b.h)+' mm';
   button.append(slot,title,meta);button.onclick=()=>select(block,{scroll:true});cards.append(button);
   void drawSpecimen(block,slot,()=>ticket===drawToken&&button.isConnected);
  }
 }
 function resetFilter(){filter='all';query.value='';cat.value='all';d.querySelectorAll('[data-v89-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v89Filter==='all')));}
 d.querySelectorAll('[data-v89-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.v89Filter;cat.value=filter==='mine'?'我的组件':'all';d.querySelectorAll('[data-v89-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw();});query.oninput=draw;cat.onchange=()=>{filter='all';d.querySelectorAll('[data-v89-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v89Filter==='all')));draw();};
 const changed=()=>{for(const el of d.querySelectorAll('[data-v89-exact]'))el.hidden=$('[data-v89-mode]').value!=='exact';invalidate();};
 $('[data-v89-target]').onchange=changed;$('[data-v89-mode]').onchange=changed;$('[data-v89-x]').oninput=changed;$('[data-v89-y]').oninput=changed;
 $('[data-v102-strip]').onclick=e=>openMarkStripV102(e.currentTarget,(block,save)=>{if(save)saveMarkBlockV89(localStorage,block);refreshRows();resetFilter();draw();select(block,{scroll:true});say(save?'已存入我的组件；可备份 JSON 或继续确认放置。':'当前为临时标识组合，尚未修改画布。请确认放置位置。');});
 $('[data-v89-save]').disabled=!api.getSelection().length;
 $('[data-v89-save]').onclick=()=>{try{const item=captureMarkBlockV89(api.getState(),api.getSelection(),$('[data-v89-name]').value);saveMarkBlockV89(localStorage,item);refreshRows();resetFilter();draw();select(item);say('已保存个人组件。仅本机保存，未修改原项目。');$('[data-v89-name]').value='';}catch(error){say(error.message,true);}};
 $('[data-v89-delete]').onclick=()=>{if(!chosen||chosen.source!=='user')return;if(!confirm('删除本地组件“'+chosen.name+'”？已插入的对象不会受影响。'))return;try{deleteMarkBlockV89(localStorage,chosen.id);refreshRows();resetFilter();draw();select(rows[0]);say('已删除个人组件。原设计不受影响。');}catch(error){say(error.message,true);}};
 $('[data-v89-export]').onclick=()=>{try{downloadText('boxstudio-mark-blocks-v89.json',exportMarkBlocksV89(localStorage),'application/json');say('已下载个人组件备份（不含变量表）。');}catch(error){say(error.message,true);}};
 $('[data-v89-import]').onclick=()=>$('[data-v89-file]').click();
 $('[data-v89-file]').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>8*1024*1024)throw Error('组件备份超过 8 MB。');const result=importMarkBlocksV89(localStorage,await file.text());if(!alive)return;refreshRows();resetFilter();draw();say('导入 '+result.added+' 个个人组件，跳过 '+result.duplicates+' 个相同组件，重编号 '+result.renumbered+' 个；没有覆盖原条目。');}catch(error){if(alive)say(error.message,true);}finally{e.target.value='';}};
 $('[data-v89-preview]').onclick=async()=>{
  if(busy||!chosen)return;invalidate('正在计算无碰撞的实际放置…');const ticket=++token;setBusy(true);
  try{
   const current=api.getState(),active=current.activeMarkFaceV74||'front',other=active==='front'?'side':'front',target=$('[data-v89-target]').value,faces=target==='both'?['front','side']:[target==='other'?other:active],mode=$('[data-v89-mode]').value;
   const candidate=placeMarkBlockV89(current,chosen,{faces,mode,x:$('[data-v89-x]').value,y:$('[data-v89-y]').value}),snapshot=JSON.stringify(current);
   await prepareFontsV74({elements:Object.values(candidate.state.markFacesV74).flatMap(f=>f.elements)});
   if(!alive||ticket!==token)return;
   if(JSON.stringify(api.getState())!==snapshot)throw Error('项目或唛头面已改变，请重新预览。');
   const targetSlot=$('[data-v89-target-previews]'),checks=[];
   for(const [id,meta] of Object.entries(candidate.inserts)){
    const state=switchMarkFaceV74(candidate.state,id,setMarkArtboardV67),section=document.createElement('article');section.className='v89-target-card';section.dataset.v89TargetFace=id;
    const head=document.createElement('header');head.innerHTML='<b>'+label(id)+'</b><small>'+fmt(state.artboard.width)+' × '+fmt(state.artboard.height)+' mm · X '+fmt(meta.origin.x)+' / Y '+fmt(meta.origin.y)+'</small>';
    const preview=document.createElement('div');preview.className='v89-target-art';section.append(head,preview);targetSlot.append(section);
    const svg=actualSvg(preview,state);inkCheck(svg,state,meta.ids);previewOutline(svg,meta);
    const report=markPreflightV67(state),note=document.createElement('small');note.className='v89-target-note';note.textContent=meta.ids.length+' 个新对象 · '+(report.ok?'整面软件检查通过'+(report.warnings.length?'（'+report.warnings.length+' 项提醒）':''):'整面仍有 '+report.errors.length+' 项印前错误，生产导出仍会检查。');section.append(note);checks.push(report.ok);
   }
   plan=candidate;baseKey=snapshot;say('实际预览已就绪：'+faces.map(label).join(' + ')+'；原尺寸与相对位置保持不变。插入会产生一次可撤销编辑。'+(checks.every(Boolean)?'':'请在印刷前继续修正现有印前问题。'));
  }catch(error){if(alive&&ticket===token){plan=null;baseKey='';$('[data-v89-target-previews]').replaceChildren();say(error.message,true);}}
  finally{if(alive&&ticket===token)setBusy(false);}
 };
 $('[data-v89-apply]').onclick=()=>{if(!plan||busy)return;try{const current=api.getState();if(JSON.stringify(current)!==baseKey)throw Error('项目或唛头面已改变，请重新预览。');const ids=plan.inserts[currentFace()]?.ids||api.getSelection();api.commit(plan.state,{selection:ids});const faces=Object.keys(plan.inserts);close();api.toast?.('已向 '+faces.map(label).join(' + ')+' 放置 '+Object.values(plan.inserts).reduce((n,r)=>n+r.ids.length,0)+' 个可编辑对象，可一次撤销。');}catch(error){say(error.message,true);plan=null;setBusy(false);}};
 try{refreshRows();draw();select(rows[0]);}catch(error){rows=[...MARK_BLOCKS_V89];draw();select(rows[0]);say(error.message+'；内置组件仍可使用。',true);}
 return d;
}
