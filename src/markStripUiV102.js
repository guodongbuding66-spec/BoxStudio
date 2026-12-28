import {STRIP_FIELDS_V102,STRIP_STARTS_V102,MAX_STRIP_V102,stripDraftV102,stripBlockV102,stripParamsV102} from './markStripV102.js';
import {findSymbolsV95,symbolCatalogV95,symbolCategoriesV95} from './symbolCatalogV95.js';
import {handlingSvgV72} from './handlingSymbolsV72.js';
import {markBlockBoundsV89} from './markBlocksV89.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const thumb=(id,p={},s=40)=>'<svg aria-hidden="true" viewBox="0 0 '+s+' '+s+'">'+handlingSvgV72({icon:id,...p,w:s,h:s})+'</svg>';
const parsed=s=>s.trim()===''?NaN:Number(s);
export function openMarkStripV102(anchor,onAccept){
 if(document.querySelector('.v102-strip[open]'))return;
 if(!document.querySelector('[data-strip-css-v102]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./markStripV102.css',import.meta.url).href;l.dataset.stripCssV102='1';document.head.append(l);}
 const d=document.createElement('dialog'),rows=symbolCatalogV95(),byId=new Map(rows.map(x=>[x.id,x]));let draft=stripDraftV102(),block=null,closed=false;
 d.className='v102-strip';d.setAttribute('aria-labelledby','v102-strip-title');
 d.innerHTML='<header class="ms-head"><div><small>SHIPPING MARKS / COMPOSE</small><h2 id="v102-strip-title">标识组编排</h2><p>从公共图库挑选，再按实际毫米尺寸组成一排或网格。</p></div><button type="button" data-ms-close aria-label="关闭标识组编排">×</button></header>'+
 '<div class="ms-body"><section class="ms-library"><h3>公共标识 <span>'+rows.length+'</span></h3><div class="ms-search"><input type="search" data-ms-search aria-label="搜索公共标识" placeholder="搜索中文、英文或用途"><select data-ms-cat aria-label="标识分类">'+symbolCategoriesV95(rows).map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></div><p data-ms-count></p><div class="ms-icons" data-ms-icons></div></section>'+
 '<section class="ms-compose"><h3>编排台 <span>毫米</span></h3><label>起始组合<select data-ms-start><option value="">自定义</option>'+STRIP_STARTS_V102.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join('')+'</select></label><label>组合名称<input data-ms-name maxlength="70"></label>'+
 '<div class="ms-layout"><label>排列<select data-ms-layout><option value="row">单行</option><option value="column">单列</option><option value="grid">网格</option></select></label><label data-ms-col-wrap>每行列数<select data-ms-cols><option>2</option><option>3</option><option>4</option></select></label><label>图框边长 · mm<input data-ms-size type="number" min="4" max="80" step=".001"></label><label>框间净距 · mm<input data-ms-gap type="number" min="0" max="30" step=".001"></label></div>'+
 '<figure><div data-ms-proof></div><figcaption data-ms-dims></figcaption></figure><h4>输出顺序 <span data-ms-num></span></h4><div data-ms-order></div><p class="ms-note">有数值的标识须填写真实条件。组合是可编辑的排版起点，不证明货物适用或获得认证。</p></section></div>'+
 '<footer><p data-ms-status role="status" aria-live="polite"></p><div><button type="button" data-ms-save>存入我的组件</button><button type="button" class="ms-primary" data-ms-use>继续放置</button></div></footer>';
 const $=s=>d.querySelector(s),notice=$('[data-ms-status]');
 function message(s,bad=false){notice.textContent=s;notice.dataset.bad=String(bad);}
 function close(){if(closed)return;closed=true;d.close();d.remove();if(anchor?.isConnected)anchor.focus({preventScroll:true});}
 d.addEventListener('cancel',e=>{e.preventDefault();close();});$('[data-ms-close]').onclick=close;
 function sync(){
  $('[data-ms-name]').value=draft.name;$('[data-ms-size]').value=draft.size;$('[data-ms-gap]').value=draft.gap;$('[data-ms-layout]').value=draft.layout;$('[data-ms-cols]').value=draft.columns;$('[data-ms-col-wrap]').hidden=draft.layout!=='grid';
 }
 function proof(){
  const pro=$('[data-ms-proof]'),dims=$('[data-ms-dims]');block=null;
  try{const next=stripBlockV102(draft),b=markBlockBoundsV89(next),n=x=>+x.toFixed(3);pro.innerHTML='<svg viewBox="0 0 '+n(b.w)+' '+n(b.h)+'" role="img" aria-label="原生标识组预览">'+next.elements.map(e=>'<g data-ms-glyph="'+esc(e.icon)+'" transform="translate('+e.x+' '+e.y+')">'+handlingSvgV72(e)+'</g>').join('')+'</svg>';dims.textContent=n(b.w)+' × '+n(b.h)+' mm · '+next.elements.length+' 个独立对象';block=next;message('草稿未写入画布。下一步确认正唛、侧唛或双面位置。');}
  catch(e){pro.textContent='等待有效的编排参数';dims.textContent='未生成有效预览';message(e.message,true);}
  $('[data-ms-use]').disabled=$('[data-ms-save]').disabled=!block;
 }
 function library(){
  const host=$('[data-ms-icons]'),found=findSymbolsV95(rows,{search:$('[data-ms-search]').value,category:$('[data-ms-cat]').value});
  $('[data-ms-count]').textContent=found.length+' 项匹配 · 最多选 '+MAX_STRIP_V102+' 项';host.replaceChildren();
  for(const item of found){const selected=draft.entries.some(e=>e.icon===item.id),b=document.createElement('button');b.type='button';b.dataset.msAdd=item.id;b.disabled=selected||draft.entries.length>=MAX_STRIP_V102;b.setAttribute('aria-label',(selected?'已选 ':'添加 ')+item.nameZh);b.innerHTML=thumb(item.id)+'<span>'+esc(item.nameZh)+'</span><small>'+(selected?'已选':esc(item.category))+'</small>';
   b.onclick=()=>{if(b.disabled)return;draft.entries.push({icon:item.id,params:{}});changed();const sel=$('[data-ms-row="'+item.id+'"]');(sel?.querySelector('input')||sel?.querySelector('[data-ms-remove]'))?.focus({preventScroll:true});};host.append(b);}
  if(!found.length)host.textContent='没有符合筛选的公共标识。';
 }
 function order(){
  const host=$('[data-ms-order]');host.replaceChildren();$('[data-ms-num]').textContent=draft.entries.length+' / '+MAX_STRIP_V102;
  draft.entries.forEach((entry,i)=>{const row=document.createElement('article');row.dataset.msRow=entry.icon;const title=byId.get(entry.icon).nameZh,specs=STRIP_FIELDS_V102[entry.icon]||[];let art='<span class="ms-param-blank">#</span>';try{art=thumb(entry.icon,stripParamsV102(entry));}catch{}
   row.innerHTML='<div class="ms-ordered"><span class="ms-index">'+(i+1)+'</span>'+art+'<strong>'+esc(title)+'</strong><div class="ms-row-actions"><button data-ms-up aria-label="'+esc(title)+' 上移" '+(i===0?'disabled':'')+'>↑</button><button data-ms-down aria-label="'+esc(title)+' 下移" '+(i===draft.entries.length-1?'disabled':'')+'>↓</button><button data-ms-remove aria-label="移除 '+esc(title)+'">×</button></div></div>'+specs.map(([k,l,min,max,step])=>'<label class="ms-param">'+esc(l)+'<input type="number" data-ms-param="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" placeholder="须填写" value="'+(Number.isFinite(entry.params[k])?entry.params[k]:'')+'"></label>').join('');
   for(const [a,delta]of [['up',-1],['down',1]])row.querySelector('[data-ms-'+a+']').onclick=()=>{const j=i+delta;if(j<0||j>=draft.entries.length)return;[draft.entries[i],draft.entries[j]]=[draft.entries[j],draft.entries[i]];changed();const r=$('[data-ms-row="'+entry.icon+'"]');(r?.querySelector('[data-ms-'+a+']:not(:disabled)')||r?.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});};
   row.querySelector('[data-ms-remove]').onclick=()=>{draft.entries.splice(i,1);changed();const items=d.querySelectorAll('[data-ms-remove]');(items[Math.min(i,items.length-1)]||$('[data-ms-search]')).focus({preventScroll:true});};
   for(const inp of row.querySelectorAll('[data-ms-param]'))inp.oninput=()=>{entry.params[inp.dataset.msParam]=parsed(inp.value);$('[data-ms-start]').value='';proof();const node=row.querySelector('.ms-ordered>svg,.ms-param-blank');try{node.outerHTML=thumb(entry.icon,stripParamsV102(entry));}catch{node.outerHTML='<span class="ms-param-blank">#</span>';}};
   host.append(row);
  });
  if(!draft.entries.length)host.textContent='从公共标识中添加第一项。';
 }
 function changed(){ $('[data-ms-start]').value='';library();order();proof();}
 $('[data-ms-start]').onchange=e=>{if(!e.target.value)return;draft=stripDraftV102(e.target.value);sync();library();order();proof();};
 const touched=()=>{draft.name=$('[data-ms-name]').value;draft.size=parsed($('[data-ms-size]').value);draft.gap=parsed($('[data-ms-gap]').value);draft.layout=$('[data-ms-layout]').value;draft.columns=parsed($('[data-ms-cols]').value);$('[data-ms-col-wrap]').hidden=draft.layout!=='grid';$('[data-ms-start]').value='';proof();};
 for(const key of ['name','size','gap'])$('[data-ms-'+key+']').oninput=touched;for(const key of ['layout','cols'])$('[data-ms-'+key+']').onchange=touched;
 $('[data-ms-search]').oninput=library;$('[data-ms-cat]').onchange=library;
 function accept(save){try{if(!block)return;const next=save?stripBlockV102(draft,{id:'user-'+crypto.randomUUID(),personal:true}):block;onAccept(next,save);close();}catch(e){message(e.message,true);}}
 $('[data-ms-use]').onclick=()=>accept(false);$('[data-ms-save]').onclick=()=>accept(true);
 document.body.append(d);d.showModal();sync();$('[data-ms-start]').value=STRIP_STARTS_V102[0][0];library();order();proof();return d;
}
