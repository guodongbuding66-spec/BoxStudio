import{COMPARE_DEFAULTS_V111,compareInputV111,compareCandidatesV111,compareViewportV111,compareDiagramV111}from'./structureCompareV111.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n.toFixed(3)).toLocaleString('zh-CN',{useGrouping:false,maximumFractionDigits:3});
const controls=[['length','长 L',25,2000],['width','宽 W',20,2000],['height','高 H',15,2000],['sheetW','纸宽',10,5000],['sheetH','纸高',10,5000],['margin','每边预留',0,500]];
export function compareButtonV111(t){return '<button type="button" class="v111-pin" data-compare-pin="'+esc(t.id)+'" aria-label="对照 '+esc(t.nameZh||t.name)+'" aria-pressed="false"><span aria-hidden="true">＋</span> 对照</button>';}
export function setupCompareV111(page,rows,configure){
 if(!document.querySelector('link[data-v111-compare-style]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./structureCompareV111.css',import.meta.url);l.dataset.v111CompareStyle='';document.head.append(l);}
 const names=new Map(rows.map(r=>[r.id,r.nameZh||r.name])),selected=[],settings={...COMPARE_DEFAULTS_V111};
 const dock=document.createElement('aside');dock.className='v111-dock';dock.hidden=true;dock.setAttribute('aria-label','候选盒型');dock.innerHTML='<div><small>结构选型</small><strong data-compare-count aria-live="polite"></strong></div><button type="button" data-compare-clear>清空</button><button type="button" data-compare-open>展开对照</button>';page.append(dock);
 const open=dock.querySelector('[data-compare-open]'),count=dock.querySelector('[data-compare-count]');
 function sync(){dock.hidden=!selected.length;count.textContent=selected.length===1?'已选 1 款，再选一种':('已选 '+selected.length+' / 3 款');open.disabled=selected.length<2;for(const b of page.querySelectorAll('[data-compare-pin]')){const active=selected.includes(b.dataset.comparePin);b.setAttribute('aria-pressed',String(active));b.disabled=!active&&selected.length>=3;b.title=b.disabled?'已选 3 款，先移除一款':active?'从对照移除':'加入对照';b.firstElementChild.textContent=active?'✓':'＋';}}
 page.addEventListener('click',e=>{const b=e.target.closest('[data-compare-pin]');if(!b||b.disabled)return;const id=b.dataset.comparePin,i=selected.indexOf(id);if(i>=0)selected.splice(i,1);else if(selected.length<3&&names.has(id))selected.push(id);sync();});
 dock.querySelector('[data-compare-clear]').onclick=()=>{const id=selected[0];selected.length=0;sync();(page.querySelector('[data-compare-pin="'+CSS.escape(id)+'"]')||page.querySelector('[data-v47-search]'))?.focus();};
 open.onclick=()=>{
 const d=document.createElement('dialog');d.className='v111-comparison';d.setAttribute('aria-labelledby','v111-compare-name');
 const fields=(start,end)=>controls.slice(start,end).map(([k,label,min,max])=>'<label>'+label+'<input type="number" min="'+min+'" max="'+max+'" step="any" required data-compare-field="'+k+'" value="'+esc(settings[k])+'"></label>').join('');
 d.innerHTML='<header><div><small>结构选型 / 单件占幅</small><h2 id="v111-compare-name">同尺寸选型对照</h2></div><button type="button" data-compare-close aria-label="关闭对照">关闭</button></header><div class="v111-content"><div class="v111-inputs"><fieldset><legend>制造参数 <small>mm</small></legend><div>'+fields(0,3)+'</div></fieldset><fieldset><legend>纸张与留边 <small>mm</small></legend><div>'+fields(3,6)+'</div></fieldset></div><div class="v111-legend"><label><input type="checkbox" data-compare-rotate '+(settings.rotate?'checked':'')+'>允许纸面旋转 90°</label><span>纸边 · 灰线</span><span>可用区 · 虚线</span><span>整幅页面 · 蓝框</span></div><p class="v111-hint">折线制造参数相同，不等于成品内尺寸相同。各款用默认纸材；保留原刀版页面内置空白。只判断整幅单件能否放入，不代表拼版、纸纹适配或实物打样。</p><p class="v111-error" data-compare-error role="status"></p><div class="v111-candidates" data-compare-results></div></div>';
 page.append(d);const results=d.querySelector('[data-compare-results]'),error=d.querySelector('[data-compare-error]');let latest=[];
 function draw(){
 latest=[];results.replaceChildren();error.textContent='';
 try{const inputs=Object.fromEntries([...d.querySelectorAll('[data-compare-field]')].map(e=>[e.dataset.compareField,e.value]));inputs.rotate=d.querySelector('[data-compare-rotate]').checked;const v=compareInputV111(inputs),rr=compareCandidatesV111(selected,v),view=compareViewportV111(rr,v);Object.assign(settings,v);latest=rr;
 results.innerHTML=rr.map((r,i)=>'<section data-compare-row="'+esc(r.id)+'"><header><div><small>候选 '+String(i+1).padStart(2,'0')+'</small><h3>'+esc(names.get(r.id))+'</h3></div><button type="button" data-compare-remove="'+esc(r.id)+'" aria-label="移除 '+esc(names.get(r.id))+'">移除</button></header>'+(r.ok?compareDiagramV111(r,v,view)+'<div class="v111-details"><strong class="v111-size">'+fmt(r.w)+' × '+fmt(r.h)+' <small>mm</small></strong><span>整幅展开页 · '+r.panels+' 个折叠面</span><p data-compare-fit="'+(r.fit.fits?'yes':'no')+'"><b>'+(r.fit.fits?'可放入':'放不下')+'</b> · '+(r.fit.angle?'旋转 90°':'原方向')+'</p><span>宽'+(r.fit.xLeft<0?'缺':'余')+' '+fmt(Math.abs(r.fit.xLeft))+' / 高'+(r.fit.yLeft<0?'缺':'余')+' '+fmt(Math.abs(r.fit.yLeft))+' mm</span><span>'+esc(r.material)+' · '+fmt(r.quick.thickness)+' mm</span><button type="button" data-compare-use="'+esc(r.id)+'">带入尺寸配置</button></div>':'<p class="v111-unavailable">不可采用 · '+esc(r.error)+'</p>')+'</section>').join('');}
 catch(e){error.textContent=String(e.message||e);}
 }
 d.addEventListener('input',draw);d.addEventListener('change',e=>{if(e.target.matches('[data-compare-rotate]'))draw();});
 d.addEventListener('click',e=>{const remove=e.target.closest('[data-compare-remove]');if(remove){const i=selected.indexOf(remove.dataset.compareRemove);if(i>=0)selected.splice(i,1);sync();if(selected.length<2){d.close();}else{draw();d.querySelector('[data-compare-close]').focus();}return;}
 const b=e.target.closest('[data-compare-use]');if(!b)return;const row=latest.find(r=>r.ok&&r.id===b.dataset.compareUse);if(row){d.returnValue='configure';d.close('configure');configure(row.id,row.quick);}});
 d.querySelector('[data-compare-close]').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();if(d.returnValue!=='configure'&&open.isConnected)(open.disabled?dock.querySelector('[data-compare-clear]'):open).focus();},{once:true});
 draw();d.showModal();d.querySelector('[data-compare-close]').focus();
 };
 return{sync};
}
