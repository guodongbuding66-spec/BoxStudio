import {versionNameV107,versionStoreV107,makeVersionV107,inspectVersionV107,versionDiffV107,versionSummaryV107} from './projectVersionsV107.js';
import {restoreProjectPackageV81} from './projectPackageUiV81.js';
import {readModelAssetV81} from './externalModelV80.js';
import {readPrintFileV80} from './printEvidenceV80.js';
import {downloadBytes} from './export.js';
import {standaloneMarkUiV67 as marks} from './standaloneMarkUiV67.js';
import {syncMarkFacesV74} from './markFacesV74.js';
import {dielineDocumentFromStateV38} from './dielineCadV38.js';
import {buildDielineSvgV38} from './productionExportV38.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const size=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB';
const date=s=>new Date(s).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',year:'numeric',hour12:false});
const readAsset=r=>r.role==='model'?readModelAssetV81('model-'+r.sha256):readPrintFileV80(r.sha256);
const current=kind=>{const e=window.BoxStudioEditor;if((e.getState().page==='mark-studio'?'marks':'box')!==kind)throw Error('工作区已切换，请重新打开版本簿。');return kind==='marks'?marks.getState():e.getState();};
function graphic(kind,s){
 if(kind==='box'){
  const svg=buildDielineSvgV38(dielineDocumentFromStateV38(s),{includeZones:false}).replaceAll('stroke-width="0.2"','stroke-width="1.1"').replace('data-line-type="CREASE"','stroke-dasharray="3 2" data-line-type="CREASE"');
  return '<figure><img alt="该版本实际刀版的结构缩略图" src="data:image/svg+xml;charset=utf-8,'+esc(encodeURIComponent(svg))+'"><figcaption>刀版结构 · 不含图文</figcaption></figure>';
 }
 const boards=syncMarkFacesV74(s).markFacesV74;
 return Object.entries(boards).map(([k,b])=>{
  const n=v=>Number.isFinite(+v)?+v:0;
  const rects=b.elements.filter(e=>!e.hidden).map(e=>{const x=n(e.x),y=n(e.y),w=n(e.w),h=n(e.h);return '<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" transform="rotate('+n(e.r)+' '+(x+w/2)+' '+(y+h/2)+')" fill="#c3d5f4" stroke="#415f91" stroke-width=".65" vector-effect="non-scaling-stroke"/>';}).join('');
  return '<figure><svg aria-hidden="true" viewBox="0 0 '+n(b.artboard.width)+' '+n(b.artboard.height)+'"><rect width="100%" height="100%" fill="white" stroke="#8c9cb3"/>'+rects+'</svg><figcaption>'+(k==='front'?'正唛':'侧唛')+' · 对象占位</figcaption></figure>';
 }).join('');
}
function styles(){if(document.querySelector('link[data-v107-versions-style]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./projectVersionsV107.css',import.meta.url).href;l.dataset.v107VersionsStyle='';document.head.append(l);}
export function openProjectVersionsV107(kind){
 const already=document.querySelector('dialog[data-v107-version-book]');if(already)return already;styles();
 const d=document.createElement('dialog');d.dataset.v107VersionBook=kind;d.className='version-book-v107';d.setAttribute('aria-labelledby','v107-project-book-title');
 d.innerHTML='<header><div><small>PROJECT HISTORY / '+(kind==='box'?'CARTON':'SHIPPING MARKS')+'</small><h2 id="v107-project-book-title">本机版本簿</h2></div><button data-dismiss aria-label="关闭版本簿">×</button></header><main><p class="v107-intro">为工作稿记一个名字，留住这次设计。这里列出此浏览器中同类项目的版本；换设备请下载 ZIP。</p><form><label>新版本名称<input data-version-name maxlength="64" placeholder="例如：客户确认配色"></label><button class="v107-major" type="submit" data-version-save>记下当前版本</button></form><div class="v107-grid"><section class="v107-versions-nav"><h3>已存版本 <span data-total></span></h3><div data-version-list aria-label="已存版本"></div></section><section class="v107-inspect" aria-label="选中版本预览"><div data-version-detail></div><div data-actions hidden><button data-version-restore>恢复这个版本</button><button data-version-download>下载版本 ZIP</button><button data-version-delete>删除</button></div><div data-confirm hidden><strong data-question></strong><div><button data-version-cancel>取消</button><button data-version-confirm class="v107-major">确认</button></div></div></section></div><p data-version-status role="status" aria-live="polite"></p><details><summary>存储范围与限制</summary><p>每个工作区最多 32 个命名或保护版本，共用 256 MB；单版沿用项目包 128 MB 上限。不会自动淘汰。含项目引用的模型与校验原件，不含独立个人资源库、会话字体或 ICC。请将重要版本下载到磁盘；清除浏览器数据会清空本簿。</p></details></main>';
 document.body.append(d);d.showModal();const q=s=>d.querySelector(s);let rows=[],selected=null,record=null,bundle=null,busy=false,confirm='',confirmState='';
 const msg=(v,err=false)=>{q('[data-version-status]').textContent=v;q('[data-version-status]').dataset.error=String(err);};
 const resetConfirm=()=>{confirm='';confirmState='';q('[data-confirm]').hidden=true;if(selected)q('[data-actions]').hidden=false;};
 const lock=b=>{busy=b;d.setAttribute('aria-busy',String(b));d.querySelectorAll('button,input').forEach(x=>x.disabled=b);if(!b){q('[data-version-restore]').disabled=!bundle;q('[data-version-download]').disabled=!bundle;}};
 const run=async(fn)=>{if(busy)return;lock(true);try{await fn();}catch(e){msg(e?.message||String(e),true);}finally{lock(false);}};
 const nav=()=>{q('[data-total]').textContent=rows.length+'/32';q('[data-version-list]').innerHTML=rows.map(r=>'<button type="button" data-version-id="'+esc(r.id)+'" aria-pressed="'+(selected?.id===r.id)+'"><span>'+esc(r.name)+'</span><small>'+esc(r.summary.project)+' · '+esc(date(r.createdAt))+'</small></button>').join('')||'<p>尚未记录版本</p>';};
 const show=async(id)=>{
  resetConfirm();selected=rows.find(r=>r.id===id)||null;record=null;bundle=null;nav();q('[data-actions]').hidden=!selected;
  const detail=q('[data-version-detail]');detail.innerHTML=selected?'<p>正在检查版本文件…</p>':'<h3>留住一个可回到的节点</h3><p>客户确认、改稿前或送印前，记下当前版本。点击已存版本可先比较，不会修改工作稿。</p>';
  if(!selected)return;
  try{
   record=await versionStoreV107.read(selected.id);bundle=await inspectVersionV107(record,kind);const state=bundle.state,summary=versionSummaryV107(kind,state),diff=versionDiffV107(kind,current(kind),state);
   let preview;try{preview=graphic(kind,state);}catch{preview='<p>此结构无缩略图。已完成项目包完整性检查。</p>';}
   detail.innerHTML='<small class="v107-kicker">'+(selected.auto?'恢复前保护版本':'命名版本')+'</small><h3>'+esc(selected.name)+'</h3><p>'+esc(summary.project)+' · '+esc(date(selected.createdAt))+'</p><div class="v107-graphic">'+preview+'</div><dl><div><dt>对象</dt><dd>'+summary.objects+'</dd></div><div><dt>附件</dt><dd>'+summary.assets+'</dd></div><div><dt>完整 ZIP</dt><dd>'+size(selected.bytes)+'</dd></div></dl><p>'+esc(summary.dimensions)+'</p><h4>从当前稿恢复后</h4><p data-version-diff>对象新增 '+diff.added+'、移除 '+diff.removed+'、修改 '+diff.modified+'。'+(diff.order?'叠放顺序有变化。':'')+(diff.fields.length?'差异：'+esc(diff.fields.join('、'))+'。':'')+'</p><small>只列常用设计差异；恢复会打开完整版本。</small>';
  }catch(e){record=null;bundle=null;detail.innerHTML='<h3>'+esc(selected.name)+'</h3><p>无法预览或恢复：'+esc(e.message)+'</p>';throw e;}
 };
 const refresh=async(id=null)=>{rows=await versionStoreV107.list(kind);await show(id||rows[0]?.id);};
 const selectEvent=e=>{const b=e.target.closest('[data-version-id]');if(!b||busy)return;run(async()=>{await show(b.dataset.versionId);msg('已检查版本；未修改工作稿。');q('[data-version-id][aria-pressed="true"]')?.focus();});};
 q('[data-version-list]').addEventListener('click',selectEvent);
 q('form').onsubmit=e=>{e.preventDefault();run(async()=>{const name=versionNameV107(q('[data-version-name]').value);msg('正在验证并保存完整项目…');const prepared=await makeVersionV107(kind,current(kind),name,readAsset);await versionStoreV107.put(prepared);q('[data-version-name]').value='';await refresh(prepared.meta.id);msg('已记入本机版本簿。');});};
 const ask=action=>{if(!selected||busy||action==='restore'&&!bundle)return;confirm=action;confirmState=action==='restore'?JSON.stringify(current(kind)):'';q('[data-actions]').hidden=true;q('[data-confirm]').hidden=false;q('[data-question]').textContent=action==='restore'?'先为当前完整工作稿创建保护版本，再打开“'+selected.name+'”？':'仅从本机版本簿删除“'+selected.name+'”？当前工作稿不变。';q('[data-version-confirm]').textContent=action==='restore'?'备份并恢复':'确定删除';q('[data-version-cancel]').focus();};
 q('[data-version-restore]').onclick=()=>ask('restore');q('[data-version-delete]').onclick=()=>ask('delete');q('[data-version-cancel]').onclick=()=>{const prev=confirm;resetConfirm();q(prev==='restore'?'[data-version-restore]':'[data-version-delete]').focus();};
 q('[data-version-confirm]').onclick=()=>run(async()=>{
  const action=confirm,chosen=selected,baseline=confirmState;resetConfirm();if(!chosen||!action)return;
  if(action==='delete'){await versionStoreV107.remove(chosen.id,chosen.sha256,kind);await refresh();msg('已删除选中版本，当前工作稿未改变。');return;}
  const guard=()=>{if(JSON.stringify(current(kind))!==baseline)throw Error('确认后工作稿已变化。未打开旧版，请重新比较。');};
  msg('正在重验目标并保留当前工作稿…');guard();const target=await inspectVersionV107(await versionStoreV107.read(chosen.id),kind);
  const backup=await makeVersionV107(kind,current(kind),'恢复前备份 · '+date(new Date()),readAsset,{auto:true});guard();await versionStoreV107.put(backup);
  try{await restoreProjectPackageV81(target,{beforeCommit:guard});}catch(e){await refresh(chosen.id);throw Error('未完成恢复；保护版本已保留：'+e.message);}
  await refresh(chosen.id);msg('版本已恢复；切换前的工作稿已单独保留。');
 });
 q('[data-version-download]').onclick=()=>run(async()=>{const row=await versionStoreV107.read(selected.id);await inspectVersionV107(row,kind);const filename='boxstudio-'+kind+'-'+row.meta.id+'.zip';downloadBytes(filename,row.data,'application/zip');msg('已生成并开始下载所选完整 ZIP。');});
 q('[data-dismiss]').onclick=()=>{if(!busy)d.close();};d.addEventListener('cancel',e=>{if(busy)e.preventDefault();else if(confirm){e.preventDefault();resetConfirm();q('[data-version-restore]').focus();}});d.addEventListener('close',()=>{d.remove();document.querySelector('[data-v66-projects]')?.focus();},{once:true});
 run(async()=>{await refresh();msg(rows.length?'已打开本机版本簿。':'这是此工作区的第一份版本簿。');});
 return d;
}
