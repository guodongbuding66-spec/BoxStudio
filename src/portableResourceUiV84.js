import {resourceDialogV76,escV76 as esc} from './textUiV76.js';
import {readResourcesV84,exportResourcesV84,inspectResourcesV84,prepareResourceMergeV84,commitResourcePlanV84,editResourcePlanV84,resourceCountsV84,RESOURCE_LIMIT_V84} from './portableResourcesV84.js';
import {downloadBytes} from './export.js';

const type=r=>({text:'文字',shape:r.specimen?.patternIdV76?'底纹':'矢量',image:'内嵌图片'})[r.specimen?.type]||'其他';
const mm=n=>Math.round(n*100)/100;
export function openPortableResourceManagerV84(onBack=()=>{}){
 const d=resourceDialogV76('我的资源 · 备份与迁移',`
 <div class="v84-resource-controls">
  <p class="v84-resource-intro">将个人文字/图片/矢量/底纹、自定义纸材、盒型及各素材库收藏与近期记录保存为本地校验备份。内置字体、扫描材质与图库图案通过来源编号恢复；项目文件与外部 3D 模型仍请使用完整项目包。备份包含自有文字及图片，未经加密，请妥善保管。</p>
  <div class="v84-resource-summary" data-v84-res-summary></div>
  <div class="v84-res-toolbar"><button class="primary" data-v84-res-export type="button">导出完整资源库</button><button data-v84-res-export-selected type="button" disabled>导出选中</button><label>选择备份 JSON<input type="file" data-v84-res-file accept=".json,application/json"></label></div>
  <section class="v84-res-inspect" data-v84-res-inspect hidden aria-label="导入清单">
   <h3>待合并的备份</h3><p data-v84-res-import-summary></p><ul data-v84-res-import-list></ul>
   <div class="v84-res-toolbar"><button class="primary" data-v84-res-merge disabled>确认合并</button><button data-v84-res-cancel>取消导入</button></div>
  </section>
 </div>
 <div class="v84-resource-listhead"><strong>个人可复用预设</strong><label><input type="checkbox" data-v84-res-all>全选</label><span data-v84-res-count>0 项选中</span><button data-v84-res-delete type="button" disabled>删除选中…</button></div>
 <div class="v84-res-delete-confirm" data-v84-res-confirm hidden><p>仅删除选中的本机预设与对应收藏、近期记录，已经插入设计中的对象不会删除。</p><div class="v84-res-toolbar"><button data-v84-res-confirm-delete type="button">确认删除</button><button data-v84-res-cancel-delete type="button">取消</button></div></div>
 <div class="v84-resource-rows" data-v84-res-rows></div>
 <footer class="v84-resource-footer"><p role="status" data-v84-res-status aria-live="polite"></p><button data-v84-res-back type="button">返回文字与素材</button></footer>`);
 d.classList.add('v84-resource-manager');
 if(!document.querySelector('[data-specimen-css]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./specimenShelfV83.css',import.meta.url);l.dataset.specimenCss='true';document.head.append(l);}
 const $=s=>d.querySelector(s),selected=new Set(),status=(s,error=false)=>{$('[data-v84-res-status]').textContent=s;$('[data-v84-res-status]').dataset.error=String(error);};
 let rows=[],plan=null,verified=null,busy=false,confirmIds=null;
 function disable(){
  d.setAttribute('aria-busy',String(busy));
  for(const n of d.querySelectorAll('[data-v84-res-export],[data-v84-res-file],[data-v84-res-back],[data-v76-close],[data-v84-res-cancel],[data-v84-res-cancel-delete],[data-v84-res-confirm-delete]'))n.disabled=busy;
  $('[data-v84-res-export-selected]').disabled=busy||selected.size===0;
  $('[data-v84-res-delete]').disabled=busy||selected.size===0||Boolean(confirmIds);
  $('[data-v84-res-merge]').disabled=busy||!plan;
 }
 function checkSelection(){
  for(const id of [...selected])if(!rows.some(r=>r.id===id))selected.delete(id);
  const all=$('[data-v84-res-all]');all.checked=!!rows.length&&selected.size===rows.length;all.indeterminate=selected.size>0&&!all.checked;
  $('[data-v84-res-count]').textContent=selected.size+' 项选中';disable();
 }
 function clearImport(){verified=null;plan=null;$('[data-v84-res-inspect]').hidden=true;$('[data-v84-res-import-list]').replaceChildren();$('[data-v84-res-file]').value='';disable();}
 function clearDelete(){confirmIds=null;$('[data-v84-res-confirm]').hidden=true;disable();}
 function draw(){
  const data=readResourcesV84(localStorage),c=resourceCountsV84(data);rows=data.specimens;
  $('[data-v84-res-summary]').innerHTML=[['个人预设',c.specimens],['我的纸材',c.papers],['各库收藏',c.favorites],['近期记录',c.recent]].map(([name,n])=>'<span>'+esc(name)+' <b>'+n+'</b></span>').join('');
  const out=$('[data-v84-res-rows]');out.replaceChildren();
  for(const r of rows){const node=document.createElement('article'),pick=document.createElement('input'),copy=document.createElement('div'),tag=document.createElement('span'),name=document.createElement('input'),save=document.createElement('button'),sub=document.createElement('small');
   node.className='v84-resource-row';pick.type='checkbox';pick.checked=selected.has(r.id);pick.dataset.v84ResSelect=r.id;pick.setAttribute('aria-label','选中 '+r.name);pick.onchange=()=>{clearDelete();if(pick.checked)selected.add(r.id);else selected.delete(r.id);checkSelection();};
   tag.className='v84-res-kind';tag.textContent=type(r);if(r.specimen.type==='image'){const thumb=document.createElement('img');thumb.src=r.specimen.src;thumb.alt='原图预览';thumb.className='v84-res-thumb';tag.prepend(thumb);}name.type='text';name.value=r.name;name.maxLength=55;name.dataset.v84ResName=r.id;name.setAttribute('aria-label','编辑预设名称 '+r.name);sub.textContent=mm(r.specimen.w)+' × '+mm(r.specimen.h)+' mm';
   if(r.specimen.type==='image'&&r.specimen.pixelWidth)sub.textContent+=' · '+r.specimen.pixelWidth+' × '+r.specimen.pixelHeight+' px';
   if(r.specimen.type==='text')sub.textContent+=' · '+(r.specimen.textRunsV77?.length||0)+' 个混合片段';
   if(r.specimen.attributionV79)sub.title=r.specimen.attributionV79;
   copy.append(name,sub);save.type='button';save.dataset.v84ResRename=r.id;save.textContent='重命名';save.disabled=busy;save.onclick=()=>{if(busy)return;const value=name.value;try{commitResourcePlanV84(localStorage,editResourcePlanV84(localStorage,{rename:{id:r.id,name:value}}));clearImport();draw();status('已更新本机预设名称。');}catch(e){status(e.message,true);}};
   node.append(pick,tag,copy,save);out.append(node);
  }
  if(!rows.length){const p=document.createElement('p');p.textContent='还没有个人预设。可从现有文字、图片、矢量或底纹对象保存。';out.append(p);}
  checkSelection();
 }
 $('[data-v84-res-all]').onchange=e=>{clearDelete();selected.clear();if(e.target.checked)for(const r of rows)selected.add(r.id);for(const box of d.querySelectorAll('[data-v84-res-select]'))box.checked=selected.has(box.dataset.v84ResSelect);checkSelection();};
 $('[data-v84-res-delete]').onclick=()=>{if(busy||!selected.size)return;confirmIds=[...selected];$('[data-v84-res-confirm]').querySelector('p').textContent='确认删除 '+confirmIds.length+' 个本机预设及相应收藏/近期？已插入画布的设计对象不会删除。';$('[data-v84-res-confirm]').hidden=false;disable();};
 $('[data-v84-res-cancel-delete]').onclick=clearDelete;
 $('[data-v84-res-confirm-delete]').onclick=()=>{if(!confirmIds||busy)return;try{const count=confirmIds.length;commitResourcePlanV84(localStorage,editResourcePlanV84(localStorage,{remove:confirmIds}));clearDelete();clearImport();selected.clear();draw();status('已删除 '+count+' 个个人预设。');}catch(e){status(e.message,true);}};
 async function download(onlySelected){if(busy)return;busy=true;disable();try{const result=await exportResourcesV84(localStorage,onlySelected?{selectedIds:[...selected]}:{});downloadBytes(onlySelected?'boxstudio-selected-resources.json':'boxstudio-personal-resources.json',new TextEncoder().encode(result.text),'application/json;charset=utf-8');status('已生成资源备份 · SHA-256 '+result.sha256.slice(0,16)+'…');}catch(e){status(e.message,true);}finally{busy=false;disable();}}
 $('[data-v84-res-export]').onclick=()=>void download(false);$('[data-v84-res-export-selected]').onclick=()=>void download(true);
 $('[data-v84-res-file]').onchange=async ev=>{if(busy)return;const f=ev.target.files?.[0];plan=null;verified=null;$('[data-v84-res-inspect]').hidden=true;if(!f)return;busy=true;disable();status('校验资源文件中…');
  try{if(f.size>RESOURCE_LIMIT_V84)throw Error('备份文件超过 6 MB。');verified=await inspectResourcesV84(await f.text());plan=prepareResourceMergeV84(localStorage,verified);const c=verified.counts,s=plan.summary;
   $('[data-v84-res-import-summary]').textContent='SHA-256 文件完整性校验通过 · '+c.specimens+' 项个人预设 / '+c.papers+' 项纸材 / '+c.favorites+' 项收藏；预计新增 '+s.added+' 项个人预设、'+s.paperAdded+' 项纸材、'+s.favoritesAdded+' 项收藏；跳过 '+(s.duplicates+s.paperDuplicates)+' 项重复'+(s.renumbered?'；'+s.renumbered+' 个重复编号另存为副本':'')+(s.discardedRecent?'；近期记录超限，保留本机优先的最近记录，省略 '+s.discardedRecent+' 条':'')+'。';
   const list=$('[data-v84-res-import-list]');list.replaceChildren();for(const name of [...verified.data.specimens.map(r=>r.name+' · '+type(r)),...verified.data.papers.map(r=>r.name+' · 纸材')]){const li=document.createElement('li');li.textContent=name;list.append(li);}if(!list.children.length){const li=document.createElement('li');li.textContent='此备份仅包含收藏或近期记录。';list.append(li);}
   $('[data-v84-res-inspect]').hidden=false;status('检查通过，尚未修改本机资源。');
  }catch(e){plan=null;verified=null;status(e.message+' 本机资源未更改。',true);}finally{busy=false;disable();}
 };
 $('[data-v84-res-cancel]').onclick=()=>{clearImport();status('已取消导入，本机资源未更改。');};
 $('[data-v84-res-merge]').onclick=()=>{if(!plan||busy)return;busy=true;disable();try{commitResourcePlanV84(localStorage,plan);clearImport();draw();status('已合并资源库，原有资料保留，可跨工作台复用。');}catch(e){clearImport();status(e.message,true);}finally{busy=false;disable();}};
 $('[data-v84-res-back]').onclick=()=>{if(!busy){d.close();onBack();}};
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 try{draw();status('资料仅在本机处理，无需注册或上传到服务器。');}catch(e){status(e.message,true);$('[data-v84-res-export]').disabled=true;}
 return d;
}
