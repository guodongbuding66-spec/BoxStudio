import {sheetPlanV110} from './studioSheetV110.js';

function addStyles(){
 if(document.querySelector('link[data-studio-sheet-css]'))return;
 const e=document.createElement('link');e.rel='stylesheet';e.href=new URL('./studioSheetV110.css',import.meta.url).href;e.dataset.studioSheetCss='';document.head.append(e);
}
const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG 编码失败。')),'image/png'));
const waitPaint=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));

function makeSheet(plan,canvases,spec) {
 const c=document.createElement('canvas');c.width=plan.width;c.height=plan.height;const ctx=c.getContext('2d');
 if(!ctx)throw Error('无法排版 PNG。');
 ctx.fillStyle='#f5f6f8';ctx.fillRect(0,0,c.width,c.height);
 ctx.fillStyle='#315cda';ctx.font='600 17px sans-serif';ctx.fillText('BOXSTUDIO   /   STUDIO PROOF',28,38);
 ctx.fillStyle='#18212f';ctx.font='600 32px sans-serif';ctx.fillText('四向审样联系表',28,83);
 ctx.textAlign='right';ctx.fillStyle='#526071';ctx.font='19px sans-serif';ctx.fillText(spec.outputRatio+'   /   '+plan.w+' × '+plan.h+' px   /   4 VIEWS',c.width-28,81);ctx.textAlign='left';
 plan.frames.forEach(({number,label,x,y},i)=>{
   // Clear the exact photographic region; an opaque white layout must never fill
   // alpha in a transparent shot. No resize, no crop, no camera rerender.
   ctx.clearRect(x,y,plan.w,plan.h);ctx.drawImage(canvases[i],x,y);
   ctx.fillStyle='#18212f';ctx.font='600 20px sans-serif';ctx.fillText(number+'   /   '+label,x,y+plan.h+30);
 });
 return c;
}

export function installStudioSheetV110(parent,{read,available,current,render,download,restore}){
 addStyles();const entry=document.createElement('section');entry.className='v110-sheet-entry';
 entry.innerHTML='<div><small>CONTACT SHEET</small><strong>四向审样联系表</strong></div><button type="button" data-sheet-open disabled>生成四向图</button>';
 const area=parent.querySelector('.v71-scene-controls');area.querySelector('.v108-proof-entry')?.after(entry);if(!entry.isConnected)area.prepend(entry);
 const button=entry.querySelector('button');let opened=null;
 const setReady=value=>{button.disabled=!value;button.title=value?'保持布光、纸面及画幅，只转动机位':'需要 WebGL 2 实体摄影棚';};
 setReady(false);parent.addEventListener('close',()=>opened?.close(),{once:true});
 button.onclick=()=>{
  if(button.disabled||opened)return;if(!available()){setReady(false);return;}
  const d=document.createElement('dialog');opened=d;d.className='v110-sheet-dialog';d.setAttribute('aria-labelledby','v110-sheet-title');
  d.innerHTML='<header><div><small>STUDIO &nbsp;/&nbsp; CONTACT SHEET</small><h2 id="v110-sheet-title">四向审样联系表</h2></div><button type="button" data-sheet-close>关闭</button></header><p>以当前机位为起点，围绕同一中心拍摄四张。保留当前画幅和缩放；若某一方向超出画面，请先返回摄影棚缩小或换画幅。</p><div class="v110-sheet-grid" aria-label="四张相对机位照片"></div><footer><span role="status" aria-live="polite" data-sheet-status></span><button type="button" class="primary" data-sheet-export disabled>下载整张联系表 PNG</button></footer><small class="v110-sheet-note">每张长边 1024 px。仅作屏幕视觉审样，不是工程视图或印刷色样；未写入工程。</small>';
  document.body.append(d);
  const q=s=>d.querySelector(s),grid=q('.v110-sheet-grid'),save=q('[data-sheet-export]'),status=t=>q('[data-sheet-status]').textContent=t;
  let canvases=[],plan,spec,alive=true,completed=false,encoding=false;
  const active=()=>alive&&d.open&&parent.open;
  function check(){if(!active())throw Error('已取消。');if(!available()||!current())throw Error('项目或实体棚拍已变化，请关闭后重新生成。');}
  function enable(){save.disabled=!completed||encoding;for(const b of grid.querySelectorAll('button'))b.disabled=save.disabled;}
  function clear(){completed=false;canvases=[];for(const n of grid.querySelectorAll('.v110-tile'))n.replaceChildren();enable();}
  async function savePng(index){
   if(!completed||encoding||!active())return;encoding=true;enable();
   try{check();const sheet=index===null,c=sheet?makeSheet(plan,canvases,spec):canvases[index],blob=await png(c);check();
    download(blob,sheet?'boxstudio-four-view-sheet.png':'boxstudio-view-'+plan.frames[index].number+'.png');status(sheet?'已下载联系表；四个画面与单张原图一致。':'已下载第 '+plan.frames[index].number+' 张原图。');
   }catch(e){if(active()){clear();status('未导出：'+e.message);}}finally{encoding=false;if(active())enable();}
  }
  q('[data-sheet-close]').onclick=()=>d.close();save.onclick=()=>savePng(null);
  d.addEventListener('close',()=>{alive=false;canvases=[];d.remove();opened=null;if(parent.open&&parent.isConnected){restore();button.focus();}},{once:true});d.showModal();
  (async()=>{try{
   check();spec=read();plan=sheetPlanV110(spec);
   for(const [i,frame] of plan.frames.entries()){
    const fig=document.createElement('figure');fig.innerHTML='<div class="v110-tile"></div><figcaption><span></span><button type="button" disabled>原图</button></figcaption>';
    fig.querySelector('span').textContent=frame.number+' / '+frame.label;
    if(spec.preset!=='transparent')fig.querySelector('.v110-tile').classList.add('v110-opaque');
    const b=fig.querySelector('button');b.dataset.sheetFrame=frame.number;b.setAttribute('aria-label','下载第 '+frame.number+' 张 '+frame.label+' 原图 PNG');b.onclick=()=>savePng(i);grid.append(fig);
   }
   for(const [i,frame] of plan.frames.entries()){
    status('正在拍摄 '+frame.number+' / 04…');await waitPaint();check();
    const c=render({...spec,yaw:frame.yaw},plan.w,plan.h);
    if(c?.dataset.renderer!=='physical-webgl'||c.width!==plan.w||c.height!==plan.h)throw Error('没有得到正确尺寸的实体渲染。');
    c.setAttribute('role','img');c.setAttribute('aria-label','摄影棚实景 '+frame.label);canvases.push(c);grid.children[i].querySelector('.v110-tile').append(c);
   }
   check();completed=true;enable();status('4 张已就绪 · 每张 '+plan.w+' × '+plan.h+' px');
  }catch(e){if(active()){clear();if(!available())setReady(false);status('未生成：'+e.message);}}})();
 };
 return {setReady};
}
