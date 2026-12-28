// Personal shipping icons: browser-local library only. No original SVG markup,
// network request, automatic public asset registration, or account is required.
import {importPersonalHandlingSvgV96,readPersonalHandlingIconsV96,savePersonalHandlingIconsV96,buildPersonalHandlingBackupV96,buildPersonalHandlingSvgV96,mergePersonalHandlingBackupV96,deletePersonalHandlingIconV96,personalHandlingElementV96} from './personalHandlingIconsV96.js';
import {handlingSvgV72} from './handlingSymbolsV72.js';
import {openPersonalPaintV97} from './personalIconPaintUiV97.js';
import {iconV67} from './uiIconsV67.js';
import {symbolPrefsV95,toggleSymbolFavoriteV95,recordSymbolRecentV95} from './symbolCatalogV95.js';
const KEY='boxstudio-personal-handling-prefs-v96';
const SVG_MAX=1_000_000,JSON_MAX=12_000_000,MAX_FILES=20;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('en').replace(/[\-_/·、，。:：]+/g,' ').replace(/\s+/g,' ').trim();
const keywordList=v=>String(v||'').split(/[,，、\n]+/).map(s=>s.trim()).filter(Boolean);
const stars=on=>'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="'+(on?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z"/></svg>';
const fingerprint=rows=>JSON.stringify(rows);
const SORTS=['default','name','category','recent'];
const nameOrder=(a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true,sensitivity:'base'});
const localCopyId=()=> 'local-v96-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
function loadPrefs(rows){try{return symbolPrefsV95(JSON.parse(localStorage.getItem(KEY)||'{}'),rows);}catch{return symbolPrefsV95({},rows);}}
function storePrefs(p){try{localStorage.setItem(KEY,JSON.stringify(p));return true;}catch{return false;}}
function renderIcon(record){return handlingSvgV72({...personalHandlingElementV96(record),w:40,h:40});}
function saveDownload(name,type,value){const u=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function privateSvg(record){return buildPersonalHandlingSvgV96(record);}
export function findPersonalHandlingIconsV96(rows,{query='',category='全部',collection='all',prefs={},sort='default'}={}){
 const p=symbolPrefsV95(prefs,rows),tokens=normalize(query).split(' ').filter(Boolean);
 const out=rows.filter(r=>(category==='全部'||r.category===category)&&(collection!=='favorites'||p.favorites.includes(r.id))&&(collection!=='recent'||p.recent.includes(r.id))&&tokens.every(t=>normalize([r.name,r.category,r.sourceFile,r.sourceNote,...(r.keywords||[])].join(' ')).includes(t)));
 const recentOrder=r=>{const i=p.recent.indexOf(r.id);return i<0?Infinity:i;};
 if(sort==='name')out.sort(nameOrder);else if(sort==='category')out.sort((a,b)=>a.category.localeCompare(b.category,'zh-CN',{numeric:true,sensitivity:'base'})||nameOrder(a,b));else if(sort==='recent'||collection==='recent'&&sort==='default')out.sort((a,b)=>recentOrder(a)-recentOrder(b)||0);return out;
}
function personalDialog(record,anchor,{onInsert,onUpdate,onCreate,onDelete,targetLabel}){
 const d=document.createElement('dialog');d.className='v67-dialog v73-symbol-dialog v96-private-detail';d.setAttribute('aria-label','我的图标：'+record.name);
 d.innerHTML=`<header><div><small class="v95-symbol-kicker">我的唛头图标 / 本机私有</small><h2>${esc(record.name)}</h2></div><button type="button" data-close aria-label="关闭个人图标预览">${iconV67('close',20)}</button></header><div class="v73-symbol-detail"><div class="v73-large-symbol"><svg data-v96-private-preview viewBox="0 0 40 40" role="img" aria-label="${esc(record.name)}矢量预览">${renderIcon(record)}</svg><small>真实原生矢量 · 40 × 40 mm</small><small data-v97-curve-info>${record.geometryV97?'曲线转换误差上界 '+(record.geometryV97.normalizedErrorBound*40).toFixed(5)+' mm（40mm图框）':''}</small></div><div class="v96-private-detail-body"><p class="v96-privacy-note">${iconV67('lock',16)} 用户自有素材，仅保存在此设备浏览器。是否有权使用、是否适用法规和认证要求由使用者确认。</p><p class="v95-symbol-target-label">插入位置：<b>${esc(targetLabel||'当前印刷面')}</b></p><form data-v96-edit-meta><label>图标名称<input required name="name" maxlength="80" value="${esc(record.name)}"></label><label>分类<input name="category" maxlength="40" value="${esc(record.category||'我的图标')}"></label><label>中英文搜索词（逗号分隔）<input name="keywords" maxlength="480" value="${esc((record.keywords||[]).join(', '))}"></label><small>原文件：${esc(record.sourceFile||'本机 SVG')} · 现有项目中的图标快照不会因图库修改而改变。</small>${record.sourceNote?`<details class="v96-source-note" open><summary>素材来源声明 / 备注</summary><p>${esc(record.sourceNote)}</p></details>`:''}<button type="submit">保存名称与分类</button></form><p data-v96-detail-status role="status"></p><p data-v96-detail-error role="alert"></p><button type="button" data-v96-detail-insert class="primary" data-v94-control="solid">${iconV67('plus',17)} 插入当前目标</button><button type="button" data-v97-library-paint>${iconV67('edit',17)} 原生图元颜色 / 节点 / 层序编辑</button><button type="button" data-v96-detail-svg>${iconV67('download',17)} 下载当前 SVG</button><button type="button" data-v96-detail-delete class="v96-delete">从我的图标库删除</button><div data-v96-delete-confirm hidden class="v96-confirm"><b>确定删除此本机图库记录？</b><p>已插入的项目保留独立矢量快照。建议先下载个人图标备份。</p><div><button type="button" data-v96-delete-cancel>取消</button><button type="button" data-v96-delete-apply>确认删除</button></div></div></div></div>`;
 document.body.append(d);let current=record;
 const err=d.querySelector('[data-v96-detail-error]'),status=d.querySelector('[data-v96-detail-status]');
 const fail=e=>{err.textContent=e?.message||String(e);};
 const close=()=>d.close();
 d.querySelector('[data-close]').onclick=close;d.addEventListener('cancel',e=>{e.preventDefault();close();});d.addEventListener('close',()=>{d.remove();if(anchor?.isConnected)anchor.focus({preventScroll:true});},{once:true});
 d.querySelector('[data-v96-edit-meta]').onsubmit=e=>{e.preventDefault();try{const f=new FormData(e.currentTarget),next={...current,name:String(f.get('name')).trim(),category:String(f.get('category')).trim()||'我的图标',keywords:keywordList(f.get('keywords'))};
  current=onUpdate(next,current)||next;d.querySelector('h2').textContent=current.name;d.setAttribute('aria-label','我的图标：'+current.name);err.textContent='';status.textContent='已保存本机名称、分类和搜索词。';}catch(e){fail(e);}};
 d.querySelector('[data-v96-detail-insert]').onclick=()=>{try{onInsert(current);close();}catch(e){fail(e);}};
 d.querySelector('[data-v97-library-paint]').onclick=e=>{try{openPersonalPaintV97(current,{anchor:e.currentTarget,onApply:(draft,original)=>{current=onUpdate(draft,original)||draft;d.querySelector('[data-v96-private-preview]').innerHTML=renderIcon(current);d.querySelector('[data-v97-curve-info]').textContent=current.geometryV97?'曲线转换误差上界 '+(current.geometryV97.normalizedErrorBound*40).toFixed(5)+' mm（40mm图框）':'';err.textContent='';status.textContent='已保存真实原生图元；此前项目中的图标快照不变。';},onSaveAs:(draft,original)=>{const made=onCreate(draft,original);status.textContent='另存成功：'+made.name+'。原图库记录与已放置项目均不变。';err.textContent='';}});}catch(e){fail(e);}};
 d.querySelector('[data-v96-detail-svg]').onclick=()=>{try{saveDownload('boxstudio-personal-icon.svg','image/svg+xml',privateSvg(current));}catch(e){fail(e);}};
 const confirm=d.querySelector('[data-v96-delete-confirm]');d.querySelector('[data-v96-detail-delete]').onclick=()=>{confirm.hidden=false;confirm.querySelector('[data-v96-delete-cancel]').focus();};d.querySelector('[data-v96-delete-cancel]').onclick=()=>{confirm.hidden=true;d.querySelector('[data-v96-detail-delete]').focus();};
 d.querySelector('[data-v96-delete-apply]').onclick=()=>{try{onDelete(current.id,current);close();}catch(e){fail(e);}};d.showModal();return d;
}
export function mountPersonalIconLibraryV96(host,{onInsert,onSuccess=()=>{},onCount=()=>{},targets=[],targetId='',targetLabel='',initialFilter={}}={}){
 if(!host)return;host.dataset.v96PersonalLibrary='true';host.dataset.v95SymbolLibrary='personal';
 let rows=[],loadError='',prefs={favorites:[],recent:[]},query=String(initialFilter.query||''),category=initialFilter.category||'全部',collection=['favorites','recent'].includes(initialFilter.collection)?initialFilter.collection:'all',draft=null,busy=false,sort=SORTS.includes(initialFilter.sort)?initialFilter.sort:'default',managing=false,selectedIds=new Set(),batchDeleteBase=null;
 try{rows=readPersonalHandlingIconsV96();prefs=loadPrefs(rows);}catch(e){loadError=e.message;}
 host.innerHTML=`
 <section class="v96-private-heading"><div><span class="v96-private-badge">${iconV67('lock',16)} 本机私有 · 不上传</span><h3>我的唛头图标</h3><p>导入自有、已授权使用的矢量图形。仅保存在此浏览器；不混入内置公共图标。</p></div><button type="button" data-v96-export-backup>${iconV67('download',17)} 导出私人备份</button></section>
 <details data-v96-import-panel class="v96-import-panel"><summary>${iconV67('plus',18)} 导入 SVG / 本地图标备份 <span>先校验，再保存</span></summary><div class="v96-import-body">
 <p class="v96-privacy-note">支持受限实色矢量 SVG 与 BoxStudio 图标 JSON 备份：原生路径、基础几何、纯色填描和支持的变换。复杂渐变、混合、透明度、外链仍拒绝；保留真实白色及透明孔洞。EPS / AI / ZIP 不直接导入；请先在本机解包、转为符合要求的 SVG，不会上传或复制原始文件。</p>
 <label class="v96-rights"><input type="checkbox" data-v96-rights><span>我确认对所选素材拥有或已取得所需使用权。图形不表示官方认证、法规符合性或商标授权。</span></label>
 <div class="v96-import-fields"><label>SVG 归类<input data-v96-import-category maxlength="40" value="我的图标"></label><label>搜索词（可选，逗号分隔）<input data-v96-import-keywords maxlength="480" placeholder="packing, 本机图标"></label></div>
 <input type="file" data-v96-file-input accept=".svg,.json,image/svg+xml,application/json" multiple disabled hidden>
 <button type="button" data-v96-choose-files disabled>${iconV67('file',17)} 选择 SVG / JSON 文件</button><small>最多 ${MAX_FILES} 个文件；SVG 1 MB、JSON备份12 MB，与原生校验限额一致。复杂 SVG 不支持时将逐项说明。</small>
 <p data-v96-import-status role="status"></p><div data-v96-import-report></div><button type="button" data-v96-save-import class="primary" data-v94-control="solid" disabled>保存已校验图标</button></div></details>
 <div class="v96-private-filter"><div class="v72-symbol-head"><label class="v96-private-search">${iconV67('search',17)}<input type="search" data-v96-search aria-label="搜索我的唛头图标" placeholder="搜索名称、分类、中英文词…"></label><button type="button" data-v96-clear aria-label="清除我的图标筛选">${iconV67('close',17)}</button></div>
 <div class="v95-symbol-collections" role="group" aria-label="我的图标收藏与最近"><button type="button" data-v96-collection="all" aria-pressed="true">全部</button><button type="button" data-v96-collection="favorites">${stars(false)} 收藏 <span data-v96-favorite-count></span></button><button type="button" data-v96-collection="recent">最近 <span data-v96-recent-count></span></button></div>
 <div class="v97-filter-row"><label class="v96-private-category">分类<select data-v96-category aria-label="我的图标分类"></select></label><label class="v96-private-category">排序<select data-v97-sort aria-label="我的图标排序"><option value="default">图库顺序</option><option value="name">名称 A–Z / 拼音</option><option value="category">分类 / 名称</option><option value="recent">最近使用优先</option></select></label></div>
 <div class="v97-manage-head"><button type="button" data-v97-manage aria-pressed="false">批量管理</button><span>搜索名称/标签/来源</span></div>
 <section data-v97-bulk-panel hidden class="v97-bulk-panel" aria-label="个人图标批量管理"><div class="v97-selection-row"><strong data-v97-selected-count aria-live="polite"></strong><button type="button" data-v97-select-filtered>全选当前筛选</button><button type="button" data-v97-clear-selection>清除选择</button></div><p class="v97-bulk-note">切换筛选保留所选；可操作跨筛选的已选图标（不包含未选图标）。管理模式点击图卡仅选择，不插入画布。</p>
 <details data-v97-bulk-meta><summary>批量修改分类 / 搜索标签</summary><form data-v97-bulk-form><label>分类（留空不修改）<input name="category" maxlength="40" placeholder="例：运输 / 原料"></label><label>标签操作<select name="keywordMode"><option value="keep">保留现有标签</option><option value="add">追加标签</option><option value="replace">替换所有标签（可留空清除）</option></select></label><label>中英文标签（逗号分隔）<input name="keywords" maxlength="480" placeholder="例：fragile, 保护"></label><button type="submit" data-v97-bulk-apply>应用到已选记录</button></form></details>
 <div class="v97-bulk-actions"><button type="button" data-v97-bulk-export>备份所选 JSON</button><button type="button" data-v97-bulk-delete>删除所选</button><button type="button" data-v97-refresh>刷新图库</button></div>
 <div data-v97-bulk-confirm hidden class="v96-confirm"><b data-v97-confirm-text></b><p>此操作只删本机库记录；既有项目保留自己的矢量快照。建议先备份所选记录。</p><div><button type="button" data-v97-bulk-cancel>取消</button><button type="button" data-v97-bulk-confirm-delete>确认删除</button></div></div></section>
 ${targets.length?`<label class="v95-symbol-target v96-private-target"><span>插入目标面（${targets.length}）</span><select data-v96-target aria-label="插入我的图标目标面">${targets.map(t=>`<option value="${esc(t.id)}" ${t.id===targetId?'selected':''}>${esc(t.label)}</option>`).join('')}</select></label>`:`<p class="v95-symbol-target-label">插入位置：<b>${esc(targetLabel||'当前唛头')}</b></p>`}
 <div class="v96-private-meta"><div data-v96-count aria-live="polite"></div><small data-v96-pref-note role="status"></small></div><p data-v96-error role="alert"></p></div>
 <div class="v72-symbol-grid" data-v96-private-grid></div>`;
 const q=s=>host.querySelector(s),input=q('[data-v96-search]'),select=q('[data-v96-category]'),target=q('[data-v96-target]'),grid=q('[data-v96-private-grid]'),error=q('[data-v96-error]'),note=q('[data-v96-pref-note]'),checkbox=q('[data-v96-rights]'),files=q('[data-v96-file-input]'),commit=q('[data-v96-save-import]');
 const targetValue=()=>target?.value||targetId||undefined,targetText=()=>target?.selectedOptions[0]?.textContent||targetLabel;
 input.value=query;q('[data-v97-sort]').value=sort;
 function fail(e){error.textContent=e?.message||String(e);}
 function updatePrefs(next){prefs=next;if(!storePrefs(next))note.textContent='本地空间不足；此收藏或最近记录仅保留在当前视图。';else note.textContent='';}
 function refreshRows(next){rows=next;selectedIds=new Set([...selectedIds].filter(id=>rows.some(r=>r.id===id)));const cats=[...new Set(rows.map(r=>r.category||'我的图标'))];if(category!=='全部'&&!cats.includes(category))category='全部';prefs=symbolPrefsV95(prefs,rows);}
 function safeRead(){return readPersonalHandlingIconsV96();}
 function selectCategories(){const cats=['全部',...new Set(rows.map(r=>r.category||'我的图标'))];if(!cats.includes(category))category='全部';select.innerHTML=cats.map(c=>`<option value="${esc(c)}" ${category===c?'selected':''}>${esc(c)}${c==='全部'?'分类':''} · ${c==='全部'?rows.length:rows.filter(r=>r.category===c).length}</option>`).join('');}
 function openImport(){if(managing){managing=false;selectedIds.clear();selectionChanged();}q('[data-v96-import-panel]').open=true;q('[data-v96-rights]').scrollIntoView({block:'nearest'});checkbox.focus({preventScroll:true});}
 function doInsert(record){
  error.textContent='';const result=onInsert(record,targetValue());if(result===false||result===null)throw new Error('未插入，请确认目标印刷面或可用空间。');
  updatePrefs(recordSymbolRecentV95(loadPrefs(rows),record.id,rows));onSuccess(record);return result;
 }
 function exactRecord(id,expected){const current=safeRead(),r=current.find(r=>r.id===id);if(!r||expected&&fingerprint(r)!==fingerprint(expected))throw new Error('本机图库记录已改变或不存在；请重新打开预览。');return current;}
 function editRecord(record,expected){const current=exactRecord(record.id,expected),next=current.map(r=>r.id===record.id?record:r);refreshRows(savePersonalHandlingIconsV96(next));render();return rows.find(r=>r.id===record.id);}
 function createRecord(record,expected){const current=exactRecord(expected.id,expected),version={...record,id:localCopyId(),name:record.name.slice(0,75)+' · 副本'};refreshRows(savePersonalHandlingIconsV96([...current,version]));render();return rows.find(r=>r.id===version.id);}
 function deleteRecord(id,expected){exactRecord(id,expected);refreshRows(deletePersonalHandlingIconV96(localStorage,id));storePrefs(prefs);render();note.textContent='已从本机图库删除；先前项目中的矢量快照不变。';}
 const visibleRows=()=>findPersonalHandlingIconsV96(rows,{query,category,collection,prefs,sort});
 function clearConfirm(){batchDeleteBase=null;q('[data-v97-bulk-confirm]').hidden=true;}
 function selectionChanged(){clearConfirm();render();}
 function needCurrent(){const current=safeRead();if(fingerprint(current)!==fingerprint(rows))throw new Error('图库已在其他窗口更新；请刷新图库，再重新选择。');return current;}
 function selectedRows(){return needCurrent().filter(r=>selectedIds.has(r.id));}
 function toggleSelection(id,focus=true){selectedIds.has(id)?selectedIds.delete(id):selectedIds.add(id);selectionChanged();if(focus)grid.querySelector('[data-v97-check="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});}
 function applyMetadata(form){
  const f=new FormData(form),cat=String(f.get('category')).trim(),operation=f.get('keywordMode'),tags=keywordList(f.get('keywords')),chosen=selectedRows();
  if(!chosen.length)throw new Error('请先选择图标。');if(!cat&&operation==='keep')throw new Error('请输入新分类或选择标签操作。');
  if(operation==='add'&&!tags.length&&!cat)throw new Error('请输入要追加的标签。');
  const next=rows.map(r=>selectedIds.has(r.id)?{...r,category:cat||r.category,keywords:operation==='add'?[...new Set([...r.keywords,...tags])]:operation==='replace'?[...new Set(tags)]:r.keywords}:r);
  refreshRows(savePersonalHandlingIconsV96(next));clearConfirm();render();error.textContent='';note.textContent='已修改 '+chosen.length+' 个本机图库记录；已放置项目不变。';
 }
 function render(focusId=''){
  selectCategories();q('[data-v96-favorite-count]').textContent=prefs.favorites.length;q('[data-v96-recent-count]').textContent=prefs.recent.length;host.querySelectorAll('[data-v96-collection]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v96Collection===collection)));
  q('[data-v96-clear]').disabled=!query&&category==='全部'&&collection==='all'&&sort==='default';q('[data-v96-export-backup]').disabled=!rows.length||!!loadError;
  const filtered=visibleRows();q('[data-v96-count]').textContent=filtered.length+' 个 · 本机图标 '+rows.length;onCount(rows.length,loadError);
  const shownSelected=filtered.filter(r=>selectedIds.has(r.id)).length,hiddenCount=selectedIds.size-shownSelected;
  q('[data-v97-manage]').setAttribute('aria-pressed',String(managing));q('[data-v97-manage]').textContent=managing?'退出批量管理':'批量管理';q('[data-v97-bulk-panel]').hidden=!managing;
  q('[data-v97-selected-count]').textContent='已选 '+selectedIds.size+' 个 · 当前可见 '+shownSelected+(hiddenCount?' · 筛选外 '+hiddenCount:'');
  q('[data-v97-select-filtered]').disabled=!filtered.length||filtered.every(r=>selectedIds.has(r.id));q('[data-v97-clear-selection]').disabled=!selectedIds.size;
  for(const a of ['[data-v97-bulk-apply]','[data-v97-bulk-export]','[data-v97-bulk-delete]'])q(a).disabled=!selectedIds.size||!!loadError;
  host.dataset.v97ManageMode=String(managing);grid.dataset.v97Managing=String(managing);
  grid.innerHTML=filtered.map(rec=>{
   const fav=prefs.favorites.includes(rec.id),checked=selectedIds.has(rec.id);return `<article class="v73-symbol-tile v96-private-card" data-v97-selected="${checked}">${managing?'<label class="v97-card-check"><input type="checkbox" data-v97-check="'+esc(rec.id)+'" aria-label="选择'+esc(rec.name)+'" '+(checked?'checked':'')+'><span>选择</span></label>':''}<button type="button" data-v96-private-icon="${esc(rec.id)}" class="v72-symbol-card" aria-label="${managing?'选择':'添加'}${esc(rec.name)}" ${managing?'aria-pressed="'+checked+'"':''}><div class="v95-symbol-art"><svg viewBox="0 0 40 40" aria-hidden="true">${renderIcon(rec)}</svg></div><span>${esc(rec.name)}</span><small>${esc(rec.category||'我的图标')}</small><span class="v95-card-meta"><span class="v95-symbol-tag">本机</span><span class="v95-card-insert">${managing?(checked?'已选':'选择'):iconV67('plus',13)+' 添加'}</span></span></button><button type="button" class="v95-symbol-favorite" data-v96-favorite="${esc(rec.id)}" aria-pressed="${fav}" aria-label="${fav?'取消收藏':'收藏'}${esc(rec.name)}">${stars(fav)}</button><button class="v73-symbol-details" type="button" data-v96-preview="${esc(rec.id)}" aria-label="预览与管理${esc(rec.name)}">${iconV67('search',15)} 预览 / 管理</button></article>`;
  }).join('')||`<div class="v96-empty"><b>${rows.length?'没有匹配的个人图标':'还没有本机图标'}</b><p>${rows.length?'清除筛选或选择其他分类。':'从自有安全 SVG 或 BoxStudio 私人备份开始；不改变内置图库。'}</p><button type="button" data-v96-empty-action>${rows.length?'查看全部':'导入我的图标'}</button></div>`;
  grid.querySelectorAll('[data-v96-private-icon]').forEach(b=>b.onclick=()=>{try{if(managing)toggleSelection(b.dataset.v96PrivateIcon);else doInsert(rows.find(r=>r.id===b.dataset.v96PrivateIcon));}catch(e){fail(e);}});
  grid.querySelectorAll('[data-v97-check]').forEach(b=>b.onchange=()=>toggleSelection(b.dataset.v97Check));
  grid.querySelectorAll('[data-v96-favorite]').forEach(b=>b.onclick=()=>{const id=b.dataset.v96Favorite;updatePrefs(toggleSymbolFavoriteV95(prefs,id,rows));render(id);});
  grid.querySelectorAll('[data-v96-preview]').forEach(b=>b.onclick=()=>{try{personalDialog(rows.find(r=>r.id===b.dataset.v96Preview),b,{targetLabel:targetText(),onInsert:doInsert,onUpdate:editRecord,onCreate:createRecord,onDelete:deleteRecord});}catch(e){fail(e);}});
  grid.querySelector('[data-v96-empty-action]')?.addEventListener('click',()=>{if(!rows.length)openImport();else clear();});
  if(focusId)(grid.querySelector('[data-v96-favorite="'+CSS.escape(focusId)+'"]')||q('[data-v96-collection="'+collection+'"]'))?.focus({preventScroll:true});
 }
 function clear(){query='';category='全部';collection='all';sort='default';q('[data-v97-sort]').value=sort;input.value='';clearConfirm();render();input.focus();}
 function updateCommit(){commit.disabled=busy||!checkbox.checked||!draft||draft.added<=0||!!loadError;q('[data-v96-choose-files]').disabled=busy||!checkbox.checked||!!loadError;files.disabled=q('[data-v96-choose-files]').disabled;}
 function reportDraft(){
  const status=q('[data-v96-import-status]'),report=q('[data-v96-import-report]');if(!draft){status.textContent='';report.innerHTML='';updateCommit();return;}
  status.textContent=draft.added+' 个有效新增，'+draft.failed+' 个文件未通过，'+draft.duplicates+' 个重复项跳过，'+draft.renumbered+' 个ID冲突已独立重编号。确认后仅保存有效项。';
  report.replaceChildren(...draft.logs.map(r=>{const el=document.createElement('p');el.className=r.ok?'v96-file-ok':'v96-file-error';el.textContent=r.name+'：'+r.text;return el;}));
  commit.textContent='保存 '+draft.added+' 个已校验图标到本机';updateCommit();
 }
 async function stageFiles(list){
  if(!checkbox.checked||busy||loadError)return;error.textContent='';draft=null;busy=true;updateCommit();q('[data-v96-import-status]').textContent='正在本机校验文件…';
  try{
   const selected=Array.from(list);if(!selected.length)return;if(selected.length>MAX_FILES)throw new Error('一次最多选择 '+MAX_FILES+' 个文件。');
   const base=safeRead(),baseFingerprint=fingerprint(base);let working=base,added=0,failed=0,duplicates=0,renumbered=0;const logs=[];
   for(const f of selected){
    const name=String(f.name||'未命名文件');try{
     if(!/\.(svg|json)$/i.test(name))throw new Error('仅支持安全 SVG 或 BoxStudio 图标 JSON 备份；EPS/AI/ZIP 须先转换/解压。');
     if(f.size>(/\.svg$/i.test(name)?SVG_MAX:JSON_MAX))throw new Error(/\.svg$/i.test(name)?'SVG 文件超过 1 MB 上限。':'JSON 备份超过 12 MB 上限。');
     const text=await f.text();
     if(/\.svg$/i.test(name)){
      const record=importPersonalHandlingSvgV96(text,{sourceFile:name,category:q('[data-v96-import-category]').value||'我的图标',keywords:keywordList(q('[data-v96-import-keywords]').value)});
      const merged=mergePersonalHandlingBackupV96(working,buildPersonalHandlingBackupV96([record]));working=merged.rows;added+=Number(merged.added||0);duplicates+=Number(merged.duplicates||0);renumbered+=Number(merged.renumbered||0);
      logs.push({name,ok:true,text:'通过原生矢量校验 · '+record.primitives.length+' 个路径'});
     }else{
      const merged=mergePersonalHandlingBackupV96(working,text);working=merged.rows;added+=Number(merged.added||0);duplicates+=Number(merged.duplicates||0);renumbered+=Number(merged.renumbered||0);
      logs.push({name,ok:true,text:'备份校验通过，新增 '+merged.added+'，重复 '+merged.duplicates+'，重编号 '+merged.renumbered});
     }
    }catch(e){failed++;logs.push({name,ok:false,text:e.message||String(e)});}
   }
   if(!host.isConnected)return;draft={baseFingerprint,rows:working,added,failed,duplicates,renumbered,logs};reportDraft();
  }catch(e){fail(e);}finally{busy=false;if(host.isConnected){files.value='';updateCommit();}}
 }
 checkbox.onchange=updateCommit;q('[data-v96-choose-files]').onclick=()=>{if(checkbox.checked&&!busy)files.click();};files.onchange=()=>stageFiles(files.files);
 commit.onclick=()=>{try{
  if(!checkbox.checked||busy||!draft||!draft.added)throw new Error('请先确认使用权并校验至少一个图标。');
  if(fingerprint(safeRead())!==draft.baseFingerprint)throw new Error('本机图库在校验后发生变更，请重新选择文件。');
  const count=draft.added;refreshRows(savePersonalHandlingIconsV96(draft.rows));draft=null;render();reportDraft();q('[data-v96-import-status]').textContent='已将 '+count+' 个原生图标保存到本机私有图库。';note.textContent='已保存 '+count+' 个本机图标。';q('[data-v96-import-panel]').open=false;error.textContent='';
 }catch(e){fail(e);}};
 q('[data-v96-export-backup]').onclick=()=>{try{saveDownload('boxstudio-my-handling-icons.json','application/json',buildPersonalHandlingBackupV96(safeRead()));note.textContent='已创建私人图标备份；含您的素材，请勿公开分享。';}catch(e){fail(e);}};
 q('[data-v97-manage]').onclick=()=>{managing=!managing;if(!managing)selectedIds.clear();selectionChanged();};
 q('[data-v97-select-filtered]').onclick=()=>{for(const r of visibleRows())selectedIds.add(r.id);selectionChanged();};
 q('[data-v97-clear-selection]').onclick=()=>{selectedIds.clear();selectionChanged();};
 q('[data-v97-refresh]').onclick=()=>{try{refreshRows(safeRead());selectedIds.clear();loadError='';selectionChanged();error.textContent='';note.textContent='已刷新本机库，选择已清空。';updateCommit();}catch(e){fail(e);}};
 q('[data-v97-bulk-form]').onsubmit=e=>{e.preventDefault();try{applyMetadata(e.currentTarget);}catch(e){fail(e);}};
 q('[data-v97-bulk-export]').onclick=()=>{try{const chosen=selectedRows();if(!chosen.length)throw new Error('请先选择图标。');saveDownload('boxstudio-selected-handling-icons.json','application/json',buildPersonalHandlingBackupV96(chosen));note.textContent='已备份 '+chosen.length+' 个所选私人图标；请勿未经授权公开分享。';error.textContent='';}catch(e){fail(e);}};
 q('[data-v97-bulk-delete]').onclick=()=>{try{const chosen=selectedRows();if(!chosen.length)throw new Error('请先选择图标。');batchDeleteBase={base:fingerprint(rows),ids:chosen.map(r=>r.id)};q('[data-v97-confirm-text]').textContent='确认删除所选 '+chosen.length+' 个本机图标？';q('[data-v97-bulk-confirm]').hidden=false;q('[data-v97-bulk-cancel]').focus();}catch(e){fail(e);}};
 q('[data-v97-bulk-cancel]').onclick=()=>{clearConfirm();q('[data-v97-bulk-delete]').focus();};
 q('[data-v97-bulk-confirm-delete]').onclick=()=>{try{if(!batchDeleteBase||fingerprint(safeRead())!==batchDeleteBase.base)throw new Error('确认后图库发生变化；请刷新再删除。');const ids=new Set(batchDeleteBase.ids);if(!ids.size||ids.size!==selectedIds.size||[...selectedIds].some(id=>!ids.has(id)))throw new Error('选择已变化；请重新确认。');refreshRows(savePersonalHandlingIconsV96(rows.filter(r=>!ids.has(r.id))));storePrefs(prefs);clearConfirm();render();note.textContent='已删除 '+ids.size+' 个本机图标；先前项目快照不变。';error.textContent='';}catch(e){fail(e);}};
 input.oninput=()=>{query=input.value;clearConfirm();render();};select.onchange=()=>{category=select.value;clearConfirm();render();};q('[data-v97-sort]').onchange=e=>{sort=e.target.value;clearConfirm();render();};q('[data-v96-clear]').onclick=clear;
 host.querySelectorAll('[data-v96-collection]').forEach(b=>b.onclick=()=>{collection=b.dataset.v96Collection;prefs=loadPrefs(rows);clearConfirm();render();});
 render();if(loadError){fail('无法读取本机图库；不会覆盖已有内容。'+loadError);updateCommit();}
 return {getTarget:targetValue,getFilter:()=>({query,category,collection,sort}),focus:()=>input.focus()};
}
