import { SHOTS, LIBRARY_KEY, captureShot, useShot, encodeShots, decodeShots, addShots } from './studioRecipesV107.js';

export function installShotShelf(dialog,{read,apply,available,download}){
 const stage=dialog.querySelector('.v71-scene-stage'),column=document.createElement('div');column.className='v107-shot-column';stage.before(column);column.append(stage);
 const el=document.createElement('section');el.className='v107-shot-shelf';el.setAttribute('aria-label','棚拍镜头配方');column.append(el);
 el.innerHTML='<header><div><small>SHOT LIBRARY</small><h3>棚拍镜头</h3></div><button type="button" data-shot-undo disabled>还原上次套用</button></header><p>一键调整机位、灯光、背景与画幅，不改变纸面和盒型。</p><div class="v107-shot-grid"></div><details><summary>我的镜头 · 本机配方</summary><div class="v107-personal"><label>镜头名称<input data-shot-name maxlength="64" placeholder="例如：春季目录正照"></label><button data-shot-save>保存当前镜头</button><label>已存镜头<select data-shot-local></select></label><button data-shot-use>套用已存镜头</button><div class="v107-file-row"><button data-shot-export>导出配方 JSON</button><button data-shot-import>导入 JSON</button><button data-shot-delete>删除选中</button><input type="file" data-shot-file accept=".json,application/json" hidden></div><small>文件只包含摄影参数，不含模型、图文、私图或灯光以外的纸面参数。GLB 只交付模型材质，不烘焙棚拍布景。</small></div></details><div data-shot-status class="v107-msg" role="status" aria-live="polite"></div>';
 const q=s=>el.querySelector(s),status=s=>q('[data-shot-status]').textContent=s,grid=q('.v107-shot-grid'),local=q('[data-shot-local]'),file=q('[data-shot-file]');
 let undo=null,rows=[],storageOK=true,ready=false,lastDelete='';
 function getRows(){let str;try{str=localStorage.getItem(LIBRARY_KEY);}catch{throw Error('浏览器不允许访问本地配方。');}return str===null?[]:decodeShots(str);}
 function saveRows(next){const raw=encodeShots(next);try{localStorage.setItem(LIBRARY_KEY,raw);}catch{throw Error('本地存储不可写，配方未保存。');}rows=next;refresh();}
 function refresh(selected=local.value){
  local.replaceChildren(...rows.map(r=>new Option(r.name,r.name)));if(rows.some(r=>r.name===selected))local.value=selected;
  if(!rows.length)local.add(new Option('尚无个人镜头',''));local.disabled=!storageOK||!rows.length;
  q('[data-shot-use]').disabled=!ready||!rows.length||!storageOK;q('[data-shot-save]').disabled=!ready||!storageOK;
  for(const sel of ['[data-shot-export]','[data-shot-delete]'])q(sel).disabled=!rows.length||!storageOK;q('[data-shot-import]').disabled=!storageOK;
  q('[data-shot-undo]').disabled=!undo||!ready;for(const btn of grid.children)btn.disabled=!ready;
  lastDelete='';q('[data-shot-delete]').textContent='删除选中';
 }
 const safely=fn=>async()=>{try{await fn();}catch(e){status(e.message);}};
 function loadCurrent(){rows=getRows();refresh();}
 function requireScene(){if(!available())throw Error('实体场景尚未就绪，当前未修改任何参数。');}
 function set(shot,name){requireScene();const now=read(),old=captureShot(now);apply(useShot(now,shot));undo=old;refresh();status('已套用「'+name+'」；可继续微调或还原。');}
 SHOTS.forEach(r=>{const b=document.createElement('button');b.type='button';b.dataset.shotId=r.id;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','套用'+r.name+' · '+r.note);const mark=document.createElement('i');mark.style.setProperty('--chip',r.shot.background||'transparent');if(!r.shot.background)mark.className='alpha';
 const t=document.createElement('span'),name=document.createElement('b'),note=document.createElement('small');name.textContent=r.name;note.textContent=r.note;t.append(name,note);b.append(mark,t);b.onclick=safely(()=>set(r.shot,r.name));grid.append(b);});
 q('[data-shot-undo]').onclick=safely(()=>{requireScene();if(!undo)return;apply(useShot(read(),undo));undo=null;refresh();status('已还原上次套用前的摄影参数。');});
 q('[data-shot-save]').onclick=safely(()=>{requireScene();const name=q('[data-shot-name]').value,shot=captureShot(read());const next=addShots(getRows(),[{name,shot}]);saveRows(next);refresh(next.at(-1).name);q('[data-shot-name]').value='';status('已在本机保存「'+local.value+'」。');});
 q('[data-shot-use]').onclick=safely(()=>{const r=getRows().find(r=>r.name===local.value);if(!r)throw Error('镜头已不存在。');set(r.shot,r.name);});
 q('[data-shot-export]').onclick=safely(()=>{const data=encodeShots(getRows());download(new Blob([data],{type:'application/json'}),'boxstudio-shot-library.json');status('已导出本机镜头配方文件。');});
 q('[data-shot-import]').onclick=()=>file.click();file.onchange=safely(async()=>{const f=file.files?.[0];file.value='';if(!f)return;if(f.size>65536)throw Error('配方文件最大为 64 KiB。');const incoming=decodeShots(await f.text());if(!incoming.length)throw Error('没有可导入的镜头。');const next=addShots(getRows(),incoming);saveRows(next);refresh(incoming[0].name);status('已导入 '+incoming.length+' 个镜头，未改动项目。');});
 local.onchange=()=>{lastDelete='';q('[data-shot-delete]').textContent='删除选中';};
 q('[data-shot-delete]').onclick=safely(()=>{const name=local.value;if(!name)return;if(name!==lastDelete){lastDelete=name;q('[data-shot-delete]').textContent='确认删除';status('再次点击确认删除本机镜头「'+name+'」。');return;}saveRows(getRows().filter(r=>r.name!==name));status('已删除本机镜头「'+name+'」。');});
 try{loadCurrent();}catch(e){storageOK=false;status(e.message+' 原有数据未改动。');refresh();}
 return {setReady(value){let shot=null;if(value)try{shot=captureShot(read());}catch{}for(const btn of grid.children){const original=SHOTS.find(r=>r.id===btn.dataset.shotId).shot;btn.setAttribute('aria-pressed',String(!!shot&&Object.keys(original).every(k=>shot[k]===original[k])));}if(value!==ready){ready=value;refresh();}if(!ready&&!q('[data-shot-status]').textContent)status('棚拍镜头需要 WebGL 2 实体预览。');if(ready&&q('[data-shot-status]').textContent==='棚拍镜头需要 WebGL 2 实体预览。')status('');}};
}
