import {stampsV110,stampSearchV110,stampRecordV110,originalStampKeyV110,prepareStampsV110} from './operationStampsV110.js';
import {handlingSvgV72} from './handlingSymbolsV72.js';
import {markSafeBoundsV99} from './markTransformV99.js';
const attrs=(key,ink,accent)=>({type:'icon',icon:'personal-v96',personalHandlingV96:stampRecordV110(key,ink,accent)});
const sample=(a)=>'<svg viewBox="0 0 100 100" aria-hidden="true">'+handlingSvgV72({...a,w:100,h:100})+'</svg>';
const fmt=v=>Number(v.toFixed(3)).toString();
function propose(s,size){
 const all=s.elements.filter(e=>!e.hidden).map(e=>markSafeBoundsV99(e));const step=size+4;
 for(let y=8;y+size<=s.artboard.height-8;y+=step)for(let x=8;x+size<=s.artboard.width-8;x+=step)if(!all.some(b=>x<b.right&&b.x<x+size&&y<b.bottom&&b.y<y+size))return {x,y};
 return {x:Math.max(0,(s.artboard.width-size)/2),y:Math.max(0,(s.artboard.height-size)/2)};
}
export function openOperationStampsV110({anchor,mode='insert',state,selection,commit}){
 if(document.querySelector('[data-operation-stamps][open]'))return;
 if(!document.querySelector('[data-operation-stamps-css]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./operationStampsV110.css',import.meta.url).href;l.dataset.operationStampsCss='';document.head.append(l);}
 const s=state(),ids=selection(),start=ids.length===1&&s.elements.find(e=>e.id===ids[0]),ex=originalStampKeyV110(start),orig=stampsV110.find(s=>s.key===ex),d=document.createElement('dialog');d.dataset.operationStamps='';d.setAttribute('aria-labelledby','operation-stamps-h');
 d.innerHTML='<header><div><small>MARK STUDIO / OPERATIONS</small><h2 id="operation-stamps-h">包装作业图章</h2><p>8 枚原创作业图章 · 独立于 75 项运输标识库</p></div><button type="button" data-os-close aria-label="关闭作业图章">×</button></header><div class="os-body"><section aria-label="挑选图章"><div class="os-search"><input data-os-search type="search" placeholder="搜索动作或英文关键词" aria-label="搜索作业图章"><select data-os-category aria-label="按流程筛选"><option>全部</option><option>收货</option><option>装箱</option><option>退件</option></select></div><p data-os-count></p><div class="os-grid" data-os-grid></div></section><section class="os-settings"><div class="os-specimen"><div data-os-preview></div><div><small data-os-kind></small><h3 data-os-title></h3><p data-os-detail></p></div></div><label>操作<select data-os-mode><option value="insert">在当前面放入新图章</option><option value="replace">原位替换所选图标</option></select></label><div data-os-preserve></div><div data-os-comparison hidden></div><div class="os-placement"><label>X · mm<input data-os-x type="number" step=".001" min="0"></label><label>Y · mm<input data-os-y type="number" step=".001" min="0"></label><label>边长 · mm<input data-os-size type="number" step=".001" min="4" max="300"></label></div><div class="os-paints"><label>轮廓墨色<input data-os-ink type="color"></label><label>强调墨色<input data-os-accent type="color"></label></div><small>普通作业说明，不代表认证。墨色嵌入项目内的矢量路径，不改变图库原件。</small></section></div><footer><p role="status" aria-live="polite" data-os-status></p><button type="button" data-os-apply>放入图章</button></footer>';
 const $=k=>d.querySelector('[data-os-'+k+']'),values={size:24,...propose(s,24)},face=s.activeMarkFaceV74==='side'?'侧唛':'正唛';let key=(mode==='replace'&&ex)||stampsV110[0].key;let open=true;
 for(const [k,v] of Object.entries(values))$(k).value=v;
 $('ink').value=$('accent').value='#111827';
 if(mode==='replace'&&orig&&start){const r=start.personalHandlingV96,pattern=stampRecordV110(key,'#010203','#040506');for(const [name,val] of [['ink','#010203'],['accent','#040506']]){const i=pattern.primitives.findIndex(p=>(p.fillColor||p.strokeColor)===val);if(i>=0)$(name).value=r.primitives[i].fillColor||r.primitives[i].strokeColor;}}
 $('mode').value=mode;
 function raw(){return {key,mode:$('mode').value,ink:$('ink').value,accent:$('accent').value,...Object.fromEntries(['x','y','size'].map(k=>[k,$(k).valueAsNumber]))};}
 function close(){if(!open)return;open=false;d.close();d.remove();if(anchor?.isConnected)anchor.focus({preventScroll:true});}
 function compare(pending){
  const hold=$('comparison');hold.replaceChildren();hold.hidden=!pending;if(!pending)return;
  const cap=document.createElement('strong');cap.textContent='原位换图对照 · 旧 → 新';hold.append(cap);
  const thumbnail=e=>{
   const b=markSafeBoundsV99(e),w=b.w||e.w,h=b.h||e.h;
   return '<svg aria-hidden="true" viewBox="'+[0,0,w,h].join(' ')+'"><g transform="translate('+(e.x-b.x)+' '+(e.y-b.y)+') rotate('+(e.r||0)+' '+(e.w/2)+' '+(e.h/2)+')">'+handlingSvgV72(e)+'</g></svg>';
  };
  for(const id of pending.ids.slice(0,3)){const old=s.elements.find(e=>e.id===id),now=pending.state.elements.find(e=>e.id===id),r=document.createElement('div');
   r.innerHTML=thumbnail(old)+'<span>→</span>'+thumbnail(now);const label=document.createElement('small');label.textContent=fmt(old.w)+' × '+fmt(old.h)+' mm · '+(old.r||0)+'°';r.append(label);hold.append(r);}
  if(pending.ids.length>3){const t=document.createElement('small');t.textContent='另有 '+(pending.ids.length-3)+' 个选中图标使用相同换图规则';hold.append(t);}
 }
 function paint(){
  const opts=raw(),repl=opts.mode==='replace',current=stampsV110.find(r=>r.key===key);
  $('title').textContent=current?.name||'没有匹配图章';$('kind').textContent=current?(current.category+' / '+current.en):'重新搜索';$('detail').textContent=current?.detail||'尝试其他分类或关键词。';$('preview').innerHTML=current?sample(attrs(key,opts.ink,opts.accent)):'';
  d.querySelector('.os-placement').hidden=repl;$('preserve').textContent=repl?(face+' · 已选 '+ids.length+' 个；保留位置、尺寸、角度、层次和对象编号。'):face+' · '+s.artboard.width+' × '+s.artboard.height+' mm；坐标从画板左上角计算。';
  $('apply').textContent=repl?'替换所选图标':'放入图章';
  compare(null);try{if(!current)throw Error('没有可提交的图章。');const r=prepareStampsV110(s,ids,opts,{newId:()=>previewId});if(repl)compare(r);$('status').textContent=repl?'将替换 '+r.ids.length+' 个对象；其他实例不变。':('将放在 '+fmt(opts.x)+' / '+fmt(opts.y)+' mm；草稿尚未写入。');$('status').dataset.error='false';$('apply').disabled=false;}
  catch(e){$('status').textContent=e.message;$('status').dataset.error='true';$('apply').disabled=true;}
 }
 const previewId=crypto.randomUUID();
 function draw(){const rows=stampSearchV110($('search').value,$('category').value);if(!rows.some(r=>r.key===key))key=rows[0]?.key||'';$('count').textContent=rows.length+' / '+stampsV110.length+' 枚作业图章';
  const cards=rows.map(row=>{const b=document.createElement('button');b.type='button';b.dataset.osKey=row.key;b.setAttribute('aria-pressed',String(row.key===key));const g=document.createElement('span');g.innerHTML=sample(attrs(row.key));const label=document.createElement('strong');label.textContent=row.name;b.append(g,label);b.onclick=()=>{key=row.key;for(const el of $('grid').querySelectorAll('button'))el.setAttribute('aria-pressed',String(el.dataset.osKey===key));paint();};return b;});
  $('grid').replaceChildren(...cards);paint();
 }
 $('search').oninput=draw;$('category').onchange=draw;$('mode').onchange=paint;for(const k of ['x','y','size','ink','accent'])$(k).oninput=paint;
 $('apply').onclick=()=>{try{if(state()!==s||JSON.stringify(selection())!==JSON.stringify(ids))throw Error('画板或选择已变化，请重新打开。');const r=prepareStampsV110(s,ids,raw());commit(r.state,r.ids);close();}catch(e){$('status').textContent=e.message;$('status').dataset.error='true';}};
 $('close').onclick=close;d.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(d);d.showModal();draw();$('search').focus({preventScroll:true});return d;
}
