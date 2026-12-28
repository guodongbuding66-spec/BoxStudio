import {iconV67} from './uiIconsV67.js';
import {CARTON_KITS_V90,cartonKitBoundsV90,cartonKitFieldsV90,defaultCartonKitMappingV90,captureCartonKitV90,placeCartonKitV90,readCartonKitsV90,saveCartonKitV90,deleteCartonKitV90,exportCartonKitsV90,importCartonKitsV90} from './cartonKitsV90.js';
import {generateGeometry} from './geometry.js';
import {scopePanelsV84,scopeLabelV84} from './boxEditingV84.js';
import {buildPanelArtworkPlan,renderPanelArtworkCanvas} from './panelArtwork.js';
import {prepareFontsV74,fontGlyphIssuesV74,fontTextSvgV74} from './fontSystemV74.js';
import {renderTemplate,isPackageNoticeVisible} from './variables.js';
import {downloadText} from './export.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>String(Number(n.toFixed(3)));
function styles(){if(document.querySelector('[data-v90-kit-css]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./cartonKitsV90.css',import.meta.url).href;l.dataset.v90KitCss='true';document.head.append(l);}
if(typeof document!=='undefined')styles();
function effectiveState(s){return {...s,elements:s.elements.filter(e=>!s.hiddenGroups?.marks&&!s.hiddenGroups?.[e.group])};}
async function fontsAndImages(elements){
 await Promise.all([prepareFontsV74({elements}),...elements.filter(e=>e.type==='image').map(async e=>{const img=new Image();img.src=e.src;await img.decode();if(!img.naturalWidth)throw Error('本地图像无法解码。');})]);
}
function canvasSlot(slot,state,max=230){
 const b=cartonKitBoundsV90(slot),p={id:'kit',label:'组件',kind:'panel',x:0,y:0,w:b.w+8,h:b.h+8},g={panelMap:{kit:p},width:p.w,height:p.h};
 const elements=slot.objects.map((e,i)=>({...structuredClone(e),id:'thumb-'+i,panelId:'kit',x:e.x+4,y:e.y+4,zIndex:i}));
 const plan=buildPanelArtworkPlan({...state,elements,hiddenGroups:{}},g,'kit');return renderPanelArtworkCanvas(plan,{maxPixels:max,background:'#ffffff'});
}
function shapeTag(p,attrs){return p.points?.length>=3?'<polygon points="'+p.points.map(q=>fmt(q[0])+','+fmt(q[1])).join(' ')+'" '+attrs+'/>':'<rect x="'+fmt(p.x)+'" y="'+fmt(p.y)+'" width="'+fmt(p.w)+'" height="'+fmt(p.h)+'" '+attrs+'/>';}
function netPreview(g,meta){const light=['#d3e5fb','#f6e2b5','#cde9e1','#e7d5fc','#e5dfe2','#d7e8c5'],colors=['#2b64b5','#a46b1e','#1d816f','#7953af','#796271','#587f31'],rows=Object.values(meta),active=new Map(rows.map((m,i)=>[m.panelId,{...m,i}]));
 const panels=Object.values(g.panelMap).map(p=>{const a=active.get(p.id);return shapeTag(p,'fill="'+(a?light[a.i]:'#f2f5f8')+'" stroke="'+(a?colors[a.i]:'#a9b9c9')+'" stroke-width="1.1" vector-effect="non-scaling-stroke"');}).join('');
 const boxes=rows.map((r,i)=>{const p=g.panelMap[r.panelId],x=p.x+r.origin.x,y=p.y+r.origin.y,size=Math.max(3,Math.min(9,g.width/54));return '<rect data-v90-map-ink="'+esc(r.panelId)+'" x="'+fmt(x)+'" y="'+fmt(y)+'" width="'+fmt(r.size.w)+'" height="'+fmt(r.size.h)+'" fill="'+light[i]+'" fill-opacity=".68" stroke="'+colors[i]+'" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-dasharray="4 2"/><text x="'+fmt(x+Math.min(4,r.size.w/5))+'" y="'+fmt(y+Math.min(size+3,r.size.h/2))+'" font-size="'+fmt(size)+'" fill="'+colors[i]+'" font-weight="600">'+(i+1)+'</text>';}).join('');
 return '<svg data-v90-net-map role="img" aria-label="真实展开刀版目标面与毫米放置范围" viewBox="0 0 '+fmt(g.width)+' '+fmt(g.height)+'">'+panels+boxes+'</svg>';
}
function placedFaceCanvas(state,g,row){
 const p=g.panelMap[row.panelId],plan=buildPanelArtworkPlan(effectiveState(state),g,p.id),canvas=renderPanelArtworkCanvas(plan,{maxPixels:430,background:'#ffffff'});
 canvas.dataset.v90ActualFace=p.id;canvas.setAttribute('aria-label',scopeLabelV84(p)+'：实际三维纹理的原生印刷图文');
 if(p.points?.length>=3){const poly=p.points.map(q=>[(q[0]-p.x)/p.w*100,(q[1]-p.y)/p.h*100]);canvas.style.clipPath='polygon('+poly.map(q=>q.map(v=>fmt(v)+'%').join(' ')).join(',')+')';}
 return{plan,canvas};
}
function assertActualTextInk(state,ids){
 const picked=new Set(ids),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width','2000');svg.setAttribute('height','2000');svg.setAttribute('aria-hidden','true');svg.style.cssText='position:fixed;left:-4000px;top:0;opacity:0;pointer-events:none;overflow:visible';document.body.append(svg);
 let systemText=0;
 try{for(const e of state.elements.filter(e=>picked.has(e.id)&&['text','notice'].includes(e.type)&&!(e.type==='notice'&&!isPackageNoticeVisible(state.variables)))){
  const value=renderTemplate(e.template,state.variables),issues=fontGlyphIssuesV74(e,value,state.variables);if(issues.length)throw Error((e.name||e.label||'新文字')+'：'+issues.join('；'));
  const group=document.createElementNS(svg.namespaceURI,'g'),ink=fontTextSvgV74(e,value,4,1,state.variables);
  if(ink)group.innerHTML=ink;
  else{systemText++;const fs=e.fontSize||14,lines=value.split('\n');for(const [i,line] of lines.entries()){
    const y=(i+1)*fs+2;if(y>e.h-4+.001)throw Error('新系统字体文字超出原行高，不能静默叠字。');
    const t=document.createElementNS(svg.namespaceURI,'text');t.setAttribute('x','4');t.setAttribute('y',String(y));t.setAttribute('font-size',String(fs));t.setAttribute('font-family','Arial,Helvetica,sans-serif');if(e.bold)t.setAttribute('font-weight','700');t.textContent=line;group.append(t);
   }}
  svg.append(group);const b=group.getBBox();group.remove();if(![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.x<-.1||b.y<-.1||b.x+b.width>e.w+.1||b.y+b.height>e.h+.1)throw Error('新文字实际墨迹超出原排版框；请缩短当前变量或调整原组件后重试。');
 }}finally{svg.remove();}return systemText;
}
export function openCartonKitsV90(api){
 if(document.querySelector('.v90-kit-dialog[open]'))return;
 styles();const anchor=document.activeElement,d=document.createElement('dialog');d.className='v84-box-scope-dialog v90-kit-dialog';d.setAttribute('aria-labelledby','v90-kit-title');
 let kits=[],selected=null,drawToken=0,token=0,plan=null,baseKey='',busy=false,filter='all',alive=true;
 d.innerHTML='<header class="v90-kit-head"><div><small>BOXSTUDIO / MULTI-FACE IDENTITY</small><h2 id="v90-kit-title">多面品牌组件套件</h2><p>主视觉、信息面、侧面签名各自映射真实面板。原生图文、相同毫米尺寸，一次撤销。</p></div><button type="button" data-v90-close aria-label="关闭">'+iconV67('close',20)+'</button></header>'+
 '<div class="v90-kit-tools"><div role="group" aria-label="套件库"><button data-v90-filter="all" aria-pressed="true">全部套件</button><button data-v90-filter="mine" aria-pressed="false">我的套件</button></div><label class="v90-search">'+iconV67('search',18)+'<input data-v90-search type="search" aria-label="搜索品牌组件" placeholder="搜索风格、用途、变量"></label><span data-v90-count></span></div>'+
 '<section class="v90-kit-save"><div><b>复用多面选择</b><small data-v90-selected-count>已选 '+api.getSelection().length+' 个对象</small></div><input data-v90-name maxlength="80" aria-label="个人品牌套件名称" placeholder="如：产品系列三面组件"><button data-v90-save type="button">'+iconV67('plus',15)+'保存所选</button><button data-v90-export type="button">'+iconV67('download',15)+'备份 JSON</button><button data-v90-import type="button">'+iconV67('folder',15)+'导入备份</button><input type="file" data-v90-file accept=".json,application/json" hidden><p>只保存所选原生对象的固定文字/图片及变量表达式，颜色保存为当下 RGB 快照，不保留文档色样关联；不复制源项目变量表、结构、身份或原对象编号。</p></section>'+
 '<main class="v90-kit-body"><section class="v90-kit-library" aria-label="品牌套件目录" data-v90-cards></section><section class="v90-kit-detail" aria-label="品牌套件面映射"><header><div><small>实际印刷面映射</small><h3 data-v90-name-title>选择套件</h3></div><button data-v90-delete type="button" hidden>'+iconV67('trash',15)+'删除</button></header><p data-v90-description></p><p data-v90-fields></p><div data-v90-mappings></div><small class="v90-kit-note">明确映射不同印刷面；自动避让或指定 X/Y。安全边至少 4 mm（取当前刀版要求较大值），与原对象至少 3 mm 间距，原明确面底色可作为背景。原尺寸不变；任一面失败则全笔取消。</small><div class="v90-kit-actions"><button data-v90-preview type="button">'+iconV67('eye',17)+'实际映射预览</button><button data-v90-apply type="button" class="primary" disabled>'+iconV67('check',16)+'应用整套图文</button></div><p data-v90-status role="status" aria-live="polite">选择一个套件并映射各模块。</p><div data-v90-previews></div></section></main>';
 const $=q=>d.querySelector(q),cards=$('[data-v90-cards]'),status=$('[data-v90-status]');
 function say(s,error=false){status.textContent=s;status.dataset.error=String(error);}
 function setBusy(v){busy=v;d.setAttribute('aria-busy',String(v));$('[data-v90-preview]').disabled=busy||!selected;$('[data-v90-apply]').disabled=busy||!plan;}
 function invalidate(msg='设置已调整，请重新预览。'){token++;plan=null;baseKey='';$('[data-v90-previews]').replaceChildren();setBusy(false);say(msg);}
 function close(){if(!alive)return;alive=false;token++;drawToken++;d.close();d.remove();anchor?.isConnected&&anchor.focus?.({preventScroll:true});}
 document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();close();});$('[data-v90-close]').onclick=close;d.showModal();
 function read(){kits=[...CARTON_KITS_V90,...readCartonKitsV90(localStorage)];}
 async function thumbnails(kit,slot,aliveCheck){
  try{await fontsAndImages(kit.slots.flatMap(s=>s.objects));if(!alive||!aliveCheck())return;slot.replaceChildren(...kit.slots.map(s=>{const wrap=document.createElement('figure');wrap.append(canvasSlot(s,200));const cap=document.createElement('figcaption');cap.textContent=s.name;wrap.append(cap);return wrap;}));}
  catch(error){if(alive&&aliveCheck())slot.textContent='实际预览需核对：'+error.message;}
 }
 function draw(){
  const t=++drawToken,query=$('[data-v90-search]').value.trim().toLocaleLowerCase();cards.replaceChildren();
  const list=kits.filter(k=>(filter==='all'||k.source==='user')&&[k.name,k.category,k.description,...cartonKitFieldsV90(k)].join(' ').toLocaleLowerCase().includes(query));$('[data-v90-count]').textContent=list.length+' 款';
  for(const kit of list){const card=document.createElement('button');card.className='v90-kit-card';card.type='button';card.dataset.v90Kit=kit.id;card.setAttribute('aria-pressed',String(selected?.id===kit.id));
   const media=document.createElement('span');media.className='v90-kit-media';media.textContent='加载实际组件…';const name=document.createElement('b');name.textContent=kit.name;const cat=document.createElement('small');cat.textContent=kit.category+' · '+kit.slots.length+' 面 · '+kit.slots.reduce((n,s)=>n+s.objects.length,0)+' 对象';const note=document.createElement('p');note.textContent=kit.description;card.append(media,name,cat,note);card.onclick=()=>select(kit,true);cards.append(card);void thumbnails(kit,media,()=>t===drawToken&&card.isConnected);}
  if(!list.length){const n=document.createElement('p');n.textContent='没有匹配的套件；先多选画布中的不同面原生对象后保存。';cards.append(n);}
 }
 function setupMapping(kit){
  const s=api.getState(),g=generateGeometry(s.structure),targets=scopePanelsV84(g),map=defaultCartonKitMappingV90(kit,g),host=$('[data-v90-mappings]');host.innerHTML=kit.slots.map((slot,i)=>{const b=cartonKitBoundsV90(slot),m=map[slot.id];
   return '<article class="v90-mapping-row" data-v90-slot="'+esc(slot.id)+'"><div class="v90-map-heading"><b>'+String(i+1).padStart(2,'0')+' · '+esc(slot.name)+'</b><small>'+fmt(b.w)+' × '+fmt(b.h)+' mm · '+slot.objects.length+' 对象</small></div><label>目标面<select data-v90-panel="'+esc(slot.id)+'" aria-label="'+esc(slot.name)+'目标面"><option value="">请选择实际印刷面</option>'+targets.map(p=>'<option value="'+esc(p.id)+'" '+(m.panelId===p.id?'selected':'')+'>'+esc(scopeLabelV84(p))+' · '+fmt(p.w)+' × '+fmt(p.h)+' mm</option>').join('')+'</select></label><label>位置<select data-v90-mode="'+esc(slot.id)+'"><option value="auto">自动找空位</option><option value="exact">指定毫米坐标</option></select></label><label data-v90-exact hidden>X · mm<input type="number" data-v90-x="'+esc(slot.id)+'" value="'+fmt(m.x)+'" step=".001"></label><label data-v90-exact hidden>Y · mm<input type="number" data-v90-y="'+esc(slot.id)+'" value="'+fmt(m.y)+'" step=".001"></label></article>';
  }).join('');
  host.querySelectorAll('input,select').forEach(el=>{const update=()=>{const row=el.closest('[data-v90-slot]'),exact=row.querySelector('[data-v90-mode]').value==='exact';row.querySelectorAll('[data-v90-exact]').forEach(n=>n.hidden=!exact);invalidate();};el.addEventListener(el.tagName==='SELECT'?'change':'input',update);});
 }
 function select(kit,scroll=false){selected=kit;invalidate('已选择 '+kit.name+'。确认所有实际目标面后预览。');for(const b of cards.querySelectorAll('[data-v90-kit]'))b.setAttribute('aria-pressed',String(b.dataset.v90Kit===kit.id));
  $('[data-v90-name-title]').textContent=kit.name;$('[data-v90-description]').textContent=kit.description;$('[data-v90-fields]').textContent=cartonKitFieldsV90(kit).length?'绑定目标项目字段：'+cartonKitFieldsV90(kit).join(' · '):'无变量绑定。';$('[data-v90-delete]').hidden=kit.source!=='user';setupMapping(kit);if(scroll&&innerWidth<761)$('.v90-kit-detail').scrollIntoView({block:'start'});}
 function mapping(){return Object.fromEntries([...d.querySelectorAll('[data-v90-slot]')].map(row=>[row.dataset.v90Slot,{panelId:row.querySelector('[data-v90-panel]').value,mode:row.querySelector('[data-v90-mode]').value,x:row.querySelector('[data-v90-x]').value,y:row.querySelector('[data-v90-y]').value}]));}
 function setFilter(v){filter=v;d.querySelectorAll('[data-v90-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v90Filter===v)));draw();}
 d.querySelectorAll('[data-v90-filter]').forEach(b=>b.onclick=()=>setFilter(b.dataset.v90Filter));$('[data-v90-search]').oninput=draw;
 $('[data-v90-save]').disabled=!api.getSelection().length;$('[data-v90-save]').onclick=()=>{try{const s=api.getState(),kit=captureCartonKitV90(s,generateGeometry(s.structure),api.getSelection(),$('[data-v90-name]').value);saveCartonKitV90(localStorage,kit);read();$('[data-v90-search]').value='';setFilter('mine');select(kit);say('已保存个人套件。本机保存，原项目和选择不变。');$('[data-v90-name]').value='';}catch(error){say(error.message,true);}};
 $('[data-v90-delete]').onclick=()=>{if(selected?.source!=='user'||!confirm('删除本机套件？已插入的项目图文不会删除。'))return;try{deleteCartonKitV90(localStorage,selected.id);read();setFilter('all');select(kits[0]);say('已删除个人套件。');}catch(error){say(error.message,true);}};
 $('[data-v90-export]').onclick=()=>{try{downloadText('boxstudio-carton-kits-v90.json',exportCartonKitsV90(localStorage),'application/json');say('已下载个人套件备份，不含源变量表。');}catch(error){say(error.message,true);}};
 $('[data-v90-import]').onclick=()=>$('[data-v90-file]').click();$('[data-v90-file]').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>8*1024*1024)throw Error('备份超过 8 MB。');const r=importCartonKitsV90(localStorage,await file.text());if(!alive)return;read();setFilter('mine');say('导入 '+r.added+' 款、跳过 '+r.duplicate+' 个相同项、重编号 '+r.renumbered+' 款；未覆盖已有数据。');}catch(error){if(alive)say(error.message,true);}finally{e.target.value='';}};
 $('[data-v90-preview]').onclick=async()=>{if(!selected||busy)return;invalidate('正在计算实际物理位置…');const ticket=++token;setBusy(true);
  try{const s=api.getState(),g=generateGeometry(s.structure),snapshot=JSON.stringify(s),candidate=placeCartonKitV90(s,g,selected,mapping()),newIds=new Set(candidate.newIds),newObjects=candidate.state.elements.filter(e=>newIds.has(e.id));
   await fontsAndImages(effectiveState(candidate.state).elements);if(!alive||ticket!==token)return;if(JSON.stringify(api.getState())!==snapshot)throw Error('项目、结构或变量已改变，请重新预览。');
   const system=assertActualTextInk(candidate.state,candidate.newIds),host=$('[data-v90-previews]'),net=document.createElement('section');net.className='v90-net';net.innerHTML='<b>实际展开面定位</b>'+netPreview(g,candidate.inserts);host.append(net);
   const grid=document.createElement('section');grid.className='v90-face-grid';host.append(grid);
   for(const [i,row]of Object.values(candidate.inserts).entries()){
    const p=g.panelMap[row.panelId],card=document.createElement('article');card.className='v90-face-card';card.dataset.v90TargetFace=p.id;const cap=document.createElement('header');cap.innerHTML='<b>'+String(i+1).padStart(2,'0')+' · '+esc(scopeLabelV84(p))+'</b><small>'+fmt(p.w)+' × '+fmt(p.h)+' mm</small>';
    const media=document.createElement('div');media.className='v90-face-media';const {canvas,plan:actual}=placedFaceCanvas(candidate.state,g,row);
    // No missing artwork from the native 3D path. Conditional notice geometry
    // is reserved even if it is not currently visible.
    const expected=newObjects.filter(e=>row.ids.includes(e.id)&&!(e.type==='notice'&&!isPackageNoticeVisible(candidate.state.variables)));
    if(expected.some(e=>!actual.commands.some(c=>c.source===e.id)))throw Error('实际面纹理缺少一个新图文对象，未应用套件。');
    media.append(canvas);const footer=document.createElement('small');footer.textContent='X '+fmt(row.origin.x)+' / Y '+fmt(row.origin.y)+' mm · '+row.ids.length+' 原生对象';card.append(cap,media,footer);grid.append(card);
   }
   plan=candidate;baseKey=snapshot;say('真实面纹理预览已就绪 · '+candidate.newIds.length+' 个原生对象 · '+Object.keys(candidate.inserts).length+' 个不同印刷面。应用为一次撤销。'+(system?' '+system+' 个系统字体文字需在严谨转曲输出前选择合适字体。':'')+' 局部工艺与生产仍须原印前检查。');
  }catch(error){if(alive&&ticket===token){plan=null;baseKey='';$('[data-v90-previews]').replaceChildren();say(error.message,true);}}
  finally{if(alive&&ticket===token)setBusy(false);}
 };
 $('[data-v90-apply]').onclick=()=>{if(!plan||busy)return;try{if(JSON.stringify(api.getState())!==baseKey)throw Error('项目或结构已改变，请重新预览，未修改原设计。');const count=plan.newIds.length,faces=Object.keys(plan.inserts).length;api.commit(plan.state);close();api.status?.('已应用品牌套件 · '+faces+' 面 '+count+' 个原生对象，可一次撤销。');}catch(error){plan=null;setBusy(false);say(error.message,true);}};
 try{read();draw();select(kits[0]);}catch(error){kits=[...CARTON_KITS_V90];draw();select(kits[0]);say(error.message+'；仍可使用内置套件。',true);}return d;
}
