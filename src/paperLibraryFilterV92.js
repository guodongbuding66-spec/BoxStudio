// Search original built-in and user's portable presets without network I/O.
export function mountPaperFiltersV92(main,presets,selected){
 const list=main.querySelector('.v77-paper-presets'),box=document.createElement('section');box.className='v92-paper-filters';
 box.innerHTML='<label>搜索纸材<input data-v92-paper-search type="search" placeholder="名称 / ID / 楞型"></label><label>材质类型<select data-v92-paper-family><option value="all">全部</option><option value="dual">双面纸材</option><option value="corrugated">瓦楞纸</option><option value="solid">卡纸 / 特种纸</option><option value="custom">我的预设</option></select></label><span aria-live="polite" data-v92-paper-count></span>';
 main.insertBefore(box,list);
 const search=box.querySelector('input'),family=box.querySelector('select'),count=box.querySelector('[data-v92-paper-count]');
 function matches(p){const corrugated=p.textureV79?.kind==='corrugated'||/corrugated/.test(p.id),kind=family.value,term=search.value.trim().toLowerCase(),full=[p.id,p.name,p.flute,p.textureV79?.kind,p.insideV92?.finish].filter(Boolean).join(' ').toLowerCase();return (!term||full.includes(term))&&(kind==='all'||kind==='dual'&&p.insideV92||kind==='corrugated'&&corrugated||kind==='solid'&&!corrugated||kind==='custom'&&p.id.startsWith('custom-'));}
 function apply(){let n=0;for(const b of list.querySelectorAll('[data-paper]')){const p=presets.find(p=>p.id===b.dataset.paper),show=!!p&&matches(p);b.hidden=!show;if(show)n++;}count.textContent=n+' / '+presets.length+' 个纸材';}
 for(const b of list.querySelectorAll('[data-paper]'))b.setAttribute('aria-pressed',String(b.dataset.paper===selected));
 search.addEventListener('input',apply);family.addEventListener('change',apply);apply();
}
