/* Paper-workbench object finder. The map is an unprinted miniature of object frames,
   not artwork, a dieline or a production clearance check. No project writes while browsing. */
import {orderedElements} from './objectOrder.js';
import {scopeLabelV84} from './boxEditingV84.js';
import {isPackageNoticeVisible} from './variables.js';
import {iconV67} from './uiIconsV67.js';
import {curveToPath} from './importDieline.js';
const types={text:['文字','text'],notice:['条件文字','text'],'barcode-qr-group':['条码与二维码','barcode'],'generated-code':['编码','qr'],image:['图片','image'],shape:['形状','shape'],icon:['标识','mark'],line:['线段','line'],'svg-symbol':['矢量图形','shape'],'artwork-path-v86':['原生路径','pen'],'artwork-compound-v87':['复合路径','boolean'],'cross-panel-artwork':['跨面图文','layers']};
const norm=v=>String(v??'').normalize('NFKC').toLocaleLowerCase().trim(),bounded=v=>typeof v==='string'?v.slice(0,320):'';
const finite=Number.isFinite;
const fmt=n=>finite(n)?String(Number(n.toFixed(2))):'—';
export function boxNavigatorRowsV102(state,geo){
 const els=orderedElements(state.elements||[]),counts=new Map(),groups=new Map(),panels=geo.panelMap||{};
 for(const e of els){counts.set(e.id,(counts.get(e.id)||0)+1);if(e.boxGroupV85){const n=groups.get(e.boxGroupV85)||{count:0,restricted:false};n.count++;n.restricted=n.restricted||!!(e.locked||e.hidden||state.lockedGroups?.[e.group]||state.hiddenGroups?.[e.group]||e.type==='notice'&&!isPackageNoticeVisible(state.variables||{}));groups.set(e.boxGroupV85,n);}}
 return els.map((e,k)=>{
  const cross=e.type==='cross-panel-artwork',panel=!cross&&Object.hasOwn(panels,e.panelId)?panels[e.panelId]:null,panelKey=cross?'@board':panel?.id||'@missing',panelName=cross?'整版 / 跨面':panel?scopeLabelV84(panel):'面板缺失';
  const [typeLabel,icon]=Object.hasOwn(types,e.type)?types[e.type]:['其他对象','label'];
  const name=bounded(e.name)||bounded(e.label)||bounded(e.template)||bounded(e.personalHandlingV96?.name)||typeLabel;
  const group=groups.get(e.boxGroupV85),hidden=!!(e.hidden||state.hiddenGroups?.marks||state.hiddenGroups?.[e.group]||e.type==='notice'&&!isPackageNoticeVisible(state.variables||{})),locked=!!(e.locked||state.lockedGroups?.[e.group]);
  const rect=[e.x,e.y,e.w,e.h,e.r??0].every(finite)&&e.w>=0&&e.h>=0&&(cross||panel)&&[panel?.x??0,panel?.y??0].every(finite)?{x:e.x+(panel?.x??0),y:e.y+(panel?.y??0),w:e.w,h:e.h,r:e.r??0}:null;
  const reason=typeof e.id!=='string'||!e.id||counts.get(e.id)!==1?'对象编号无效':hidden?'对象或所属图层已隐藏':locked?'对象或所属图层已锁定':!Object.hasOwn(types,e.type)||!rect?'缺少可编辑对象或坐标':e.v61PanelFill?'背景色块请在印刷面外观中编辑':group?.restricted?'编组含锁定或隐藏对象':'';
  return {id:e.id,name,type:e.type,typeLabel,icon,panelKey,panelName,hidden,locked,groupCount:group?.count||0,reason,rect,x:e.x,y:e.y,order:k+1,
   tokens:norm([e.id,name,e.type,typeLabel,e.panelId,panelName,bounded(e.template),bounded(e.assetIdV74),bounded(e.icon),bounded(e.boxGroupV85),hidden?'隐藏 hidden':'',locked?'锁定 locked':''].join(' '))};
 }).reverse();
}
export function filterBoxNavigatorV102(rows,{query='',face='',type='',access=''}={}){
 const tokens=norm(query).split(/\s+/).filter(Boolean);
 return rows.filter(r=>(!face||face===r.panelKey)&&(!type||type===r.type)&&(!access|| (access==='editable'?!r.reason:access==='hidden'?r.hidden:access==='locked'?r.locked:false))&&tokens.every(t=>r.tokens.includes(t)));
}
function dom(tag,cls,t){const n=document.createElement(tag);if(cls)n.className=cls;if(t!=null)n.textContent=t;return n;}
function svg(tag,attrs){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;}
function mapFor(geo,row){
 const box=svg('svg',{viewBox:'0 0 '+Math.max(1,geo.width)+' '+Math.max(1,geo.height),role:'img','aria-label':'面板与对象位置示意图（不打印）'});
 for(const p of Object.values(geo.panelMap||{})){if(![p.x,p.y,p.w,p.h].every(finite))continue;const active=p.id===row.panelKey,attrs={class:active?'v102-map-face active':'v102-map-face','vector-effect':'non-scaling-stroke'};box.append(p.points?.length>=3&&p.points.every(q=>Array.isArray(q)&&q.length>=2&&q.every(finite))?svg('polygon',{...attrs,points:p.points.map(q=>q.slice(0,2).join(',')).join(' ')}):svg('rect',{...attrs,x:p.x,y:p.y,width:p.w,height:p.h}));}
 // Render final native cut/crease geometry, including flaps and curves not present
 // in semantic panelMap. A single path per layer keeps navigation responsive.
 for(const [lines,curves,cls] of [[geo.cutLines,geo.cutCurves,'cut'],[geo.creaseLines,geo.creaseCurves,'crease']]){
  const edges=(lines||[]).filter(l=>[l.x1,l.y1,l.x2,l.y2].every(finite)).map(l=>'M'+l.x1+' '+l.y1+'L'+l.x2+' '+l.y2);
  for(const c of curves||[]){const d=curveToPath(c);if(d&&!/NaN|Infinity/.test(d))edges.push(d);}
  if(edges.length)box.append(svg('path',{class:'v102-map-'+cls,d:edges.join(' '),'vector-effect':'non-scaling-stroke'}));
 }
 const r=row.rect;if(r){const cx=r.x+r.w/2,cy=r.y+r.h/2;
  box.append(svg('rect',{class:'v102-map-object',x:r.x,y:r.y,width:r.w,height:r.h,transform:'rotate('+r.r+' '+cx+' '+cy+')','vector-effect':'non-scaling-stroke'}));
  box.append(svg('circle',{class:'v102-map-center',cx,cy,r:Math.max(geo.width,geo.height)/130,'vector-effect':'non-scaling-stroke'}));}
 return box;
}
function ensureCss(){if(document.querySelector('[data-v102-nav-css]'))return;const l=dom('link');l.rel='stylesheet';l.href=new URL('./boxObjectNavigatorV102.css',import.meta.url).href;l.dataset.v102NavCss='true';document.head.append(l);}
export function openBoxNavigatorV102({state,geometry,select,anchor}){
 if(document.querySelector('dialog[open]'))return;ensureCss();const initial=state(),identity=[initial.projectId,initial.projectName,initial.structure.template,initial.editorTab].join('|'),g=geometry(),rows=boxNavigatorRowsV102(initial,g);
 const d=dom('dialog','v102-layer-nav');d.setAttribute('aria-labelledby','v102-nav-title');d.innerHTML='<header><div><small>BOXSTUDIO / 对象</small><h2 id="v102-nav-title">对象导航</h2></div><button type="button" data-v102-close aria-label="关闭对象导航">'+iconV67('close',18)+'</button></header><div class="v102-nav-filters"><label class="v102-nav-search">'+iconV67('search',18)+'<input data-v102-query type="search" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="v102-nav-results" aria-label="搜索对象" placeholder="搜索名称、文字、面板或编号…" maxlength="120" autocomplete="off"></label><div class="v102-nav-selects"><select data-v102-face aria-label="筛选印刷面"><option value="">所有印刷面</option></select><select data-v102-type aria-label="筛选对象种类"><option value="">所有种类</option></select><select data-v102-access aria-label="筛选对象状态"><option value="">所有状态</option><option value="editable">可选择</option><option value="locked">已锁定</option><option value="hidden">已隐藏</option></select></div></div><div class="v102-nav-body"><section class="v102-nav-index"><div class="v102-nav-count" role="status"></div><div class="v102-nav-list" id="v102-nav-results" role="listbox" aria-label="工程叠放顺序，从上到下"></div><div class="v102-nav-pages"><button type="button" data-v102-prev>上一页</button><span></span><button type="button" data-v102-next>下一页</button></div></section><section class="v102-nav-detail" aria-label="位置预览"></section></div><footer><span data-v102-hint>浏览不改工程</span><button data-v102-apply type="button" class="primary">在画布中选择</button></footer>';
 const q=s=>d.querySelector(s),list=q('.v102-nav-list'),detail=q('.v102-nav-detail'),input=q('input'),apply=q('[data-v102-apply]'),hint=q('[data-v102-hint]');let results=[],at=0,slice=0;const limit=40;
 function options(sel,entries){for(const [v,t]of new Map(entries)){const opt=dom('option','',t);opt.value=v;q(sel).append(opt);}}options('[data-v102-face]',rows.map(r=>[r.panelKey,r.panelName]));options('[data-v102-type]',rows.map(r=>[r.type,r.typeLabel]));
 function preview(){const r=results[at];detail.replaceChildren();for(const el of list.children){const i=Number(el.dataset.idx);el.setAttribute('aria-selected',String(i===at));el.tabIndex=i===at?0:-1;}
  const chosen=list.querySelector('[aria-selected="true"]');if(chosen)input.setAttribute('aria-activedescendant',chosen.id);else input.removeAttribute('aria-activedescendant');apply.disabled=!r||!!r.reason;if(!r){detail.append(dom('p','v102-nav-placeholder','无匹配对象。清除关键词或调整筛选条件。'));hint.textContent='未选择对象';return;}
  detail.append(dom('small','v102-nav-kicker','位置预览 · 非印刷图'),mapFor(g,r),dom('h3','',r.name),dom('p','v102-nav-id',String(r.id)));const dl=dom('dl');for(const [a,b]of [['所在面',r.panelName],['类型',r.typeLabel],['X / Y · mm',fmt(r.x)+' / '+fmt(r.y)],['W × H · mm',r.rect?fmt(r.rect.w)+' × '+fmt(r.rect.h):'—'],['旋转',r.rect?fmt(r.rect.r)+'°':'—']])dl.append(dom('dt','',a),dom('dd','',b));detail.append(dl);hint.textContent=r.reason||(r.groupCount?'归入已有编组 · 按当前隔离状态选择':'仅更改选择，不修改图文');}
 function paint(){list.replaceChildren();const total=results.length;for(let i=slice*limit;i<Math.min(total,(slice+1)*limit);i++){const r=results[i],b=dom('button','v102-nav-row');b.type='button';b.setAttribute('role','option');b.dataset.idx=i;b.id='v102-nav-result-'+i;b.dataset.v102Object=r.id;const mark=dom('span','v102-nav-type');mark.innerHTML=iconV67(r.icon,18);const body=dom('span','v102-nav-row-label');body.append(dom('strong','',r.name),dom('small','',r.panelName+' · '+r.typeLabel+(r.groupCount?' · 编组 '+r.groupCount:'')));const badge=dom('span','v102-nav-tag',r.hidden?'隐藏':r.locked?'锁定':r.reason?'只读':'#'+r.order);b.append(mark,body,badge);b.onclick=()=>{at=i;preview();};b.ondblclick=()=>{at=i;run();};list.append(b);}
  const pages=Math.max(1,Math.ceil(total/limit));q('.v102-nav-count').textContent=total+' / '+rows.length+' 个对象 · 由上至下';q('.v102-nav-pages span').textContent=(slice+1)+' / '+pages;q('[data-v102-prev]').disabled=slice===0;q('[data-v102-next]').disabled=slice+1>=pages;q('.v102-nav-pages').hidden=pages===1;preview();}
 function filter(first=false){results=filterBoxNavigatorV102(rows,{query:input.value,face:q('[data-v102-face]').value,type:q('[data-v102-type]').value,access:q('[data-v102-access]').value});at=first?Math.max(0,results.findIndex(r=>r.id===initial.selectedId)):0;slice=Math.floor(at/limit);paint();list.scrollTop=0;}
 function move(i,focus){if(!results.length)return;at=Math.min(results.length-1,Math.max(0,i));const page=Math.floor(at/limit);if(page!==slice){slice=page;paint();}else preview();const b=list.querySelector('[aria-selected="true"]');b?.scrollIntoView({block:'nearest'});if(focus)b?.focus({preventScroll:true});}
 function run(){const r=results[at];if(!r||r.reason)return;const live=state();if([live.projectId,live.projectName,live.structure.template,live.editorTab].join('|')!==identity||live.page!=='editor'){hint.textContent='工作台已切换，请重新打开导航。';return;}const current=boxNavigatorRowsV102(live,geometry()).find(e=>e.id===r.id);if(!current||current.reason){hint.textContent=current?.reason||'对象不再存在';return;}try{select(current.id);d.close();}catch(err){hint.textContent=err.message;}}
 for(const n of d.querySelectorAll('select'))n.onchange=()=>filter();input.oninput=()=>filter();q('[data-v102-prev]').onclick=()=>move((slice-1)*limit,false);q('[data-v102-next]').onclick=()=>move((slice+1)*limit,false);q('[data-v102-close]').onclick=()=>d.close();apply.onclick=run;
 d.onkeydown=e=>{if(!e.isComposing&&e.key==='Escape'){e.preventDefault();e.stopPropagation();d.close();return;}if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||(!list.contains(e.target)&&e.target!==input))return;let i=at;if(e.key==='ArrowUp')i--;else if(e.key==='ArrowDown')i++;else if(e.key==='Home'&&e.target!==input)i=0;else if(e.key==='End'&&e.target!==input)i=results.length-1;else if(e.key==='Enter'){e.preventDefault();run();return;}else return;e.preventDefault();move(i,list.contains(e.target));};d.addEventListener('close',()=>{d.remove();const el=anchor?.isConnected?anchor:document.querySelector('[data-v102-nav-open]');el?.focus({preventScroll:true});},{once:true});document.body.append(d);d.showModal();filter(true);input.focus();return d;
}
