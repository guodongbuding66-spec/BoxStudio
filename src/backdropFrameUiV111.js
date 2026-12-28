import {DEFAULT_FRAME,validFrame,cropRect,moveCrop,readFrame} from './backdropFrameV111.js';
import {getBackdropV75,paintBackdropV75} from './backdropV75.js';
import {outputDimensionsV75} from './studioConfigV75.js';
function addStyles(){
 if(document.querySelector('link[data-frame-style]'))return;
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./backdropFrameV111.css',import.meta.url).href;css.dataset.frameStyle='';document.head.append(css);
}
export function installBackdropFraming(parent,{read,available,current,apply,renderLayer,restore}){
 addStyles();const opener=document.createElement('button');opener.type='button';opener.dataset.frameOpen='';opener.textContent='调整背景取景';opener.disabled=true;
 parent.querySelector('[data-v75-backdrop-note]').after(opener);let dialog;
 function sync(){const s=read();opener.disabled=!s.backgroundImage||!available();opener.title=!s.backgroundImage?'先上传一张本地背景图':opener.disabled?'需要可用的实体摄影棚':'仅移动背景裁切框，不改变纸盒机位';}
 parent.addEventListener('close',()=>dialog?.close(),{once:true});
 opener.onclick=()=>{
  if(dialog||opener.disabled||!available())return;const spec=read(),img=getBackdropV75(spec.backgroundImage);if(!img)return;
  const [w,h]=outputDimensionsV75(1024,spec.outputRatio),pw=Math.round(w/2),ph=Math.round(h/2),iw=img.width,ih=img.height;
  let frame={...(readFrame(spec)||DEFAULT_FRAME)},layer=null,drag=null;
  const d=document.createElement('dialog');dialog=d;d.className='v111-frame-dialog';d.setAttribute('aria-labelledby','v111-frame-title');
  d.innerHTML=`<header><div><small>STUDIO &nbsp;/&nbsp; BACKDROP</small><h2 id="v111-frame-title">背景取景</h2></div><button type="button" data-frame-close>取消</button></header><p>只调整照片的取景，纸盒与灯光留在原位。</p>
   <div class="v111-frame-pair"><figure><figcaption><b>原始背景</b><span data-frame-source></span></figcaption><div class="v111-frame-stage"><div class="v111-frame-map" tabindex="0" role="group" aria-label="原图取景框，可拖动；方向键微调，Shift 加速"><img alt="载入项目的本地背景"><div class="v111-frame-box"></div></div></div></figure>
   <figure><figcaption><b>成片预览</b><span data-frame-aspect></span></figcaption><div class="v111-frame-stage"><canvas role="img" aria-label="背景和当前纸盒的实景合成预览"></canvas></div></figure></div>
   <div class="v111-frame-controls"><label>取景放大<input type="range" data-frame-axis="zoom" min="100" max="300" step="1"><output></output></label><label>水平位置<input type="range" data-frame-axis="x" min="0" max="100" step="1"><output></output></label><label>垂直位置<input type="range" data-frame-axis="y" min="0" max="100" step="1"><output></output></label></div>
   <footer><button type="button" data-frame-reset>恢复居中铺满</button><span role="status" data-frame-status></span><button type="button" class="primary" data-frame-apply disabled>应用取景</button></footer>`;
  document.body.append(d);const q=s=>d.querySelector(s),map=q('.v111-frame-map'),box=q('.v111-frame-box'),photo=map.querySelector('img'),canvas=q('canvas'),ctx=canvas.getContext('2d');
  photo.src=spec.backgroundImage;photo.draggable=false;map.style.setProperty('--ar',iw/ih);canvas.width=pw;canvas.height=ph;canvas.style.aspectRatio=pw+'/'+ph;
  q('[data-frame-source]').textContent=iw+' × '+ih+' px';q('[data-frame-aspect]').textContent=spec.outputRatio+' · 实景';const inputs=[...d.querySelectorAll('input')];
  function valid(){return parent.open&&d.open&&available()&&current()&&read().backgroundImage===spec.backgroundImage&&read().outputRatio===spec.outputRatio;}
  const fail=t=>{q('[data-frame-status]').textContent=t;q('[data-frame-apply]').disabled=true;};
  function draw(){
   const r=cropRect(iw,ih,w,h,frame);Object.assign(box.style,{left:r.x/iw*100+'%',top:r.y/ih*100+'%',width:r.w/iw*100+'%',height:r.h/ih*100+'%'});
   for(const el of inputs){const k=el.dataset.frameAxis,flat=(k==='x'&&iw-r.w<1e-8)||(k==='y'&&ih-r.h<1e-8);el.disabled=flat;el.value=frame[k];el.nextElementSibling.value=flat?'已铺满':frame[k]+'%';}
   if(!layer)return;ctx.clearRect(0,0,pw,ph);const def=frame.x===50&&frame.y===50&&frame.zoom===100;paintBackdropV75(ctx,spec.backgroundImage,pw,ph,def?null:frame);ctx.drawImage(layer,0,0);q('[data-frame-status]').textContent='';q('[data-frame-apply]').disabled=false;
  }
  inputs.forEach(el=>{el.oninput=()=>{if(el.disabled)return;frame=validFrame({...frame,[el.dataset.frameAxis]:Number(el.value)});draw();};});
  q('[data-frame-reset]').onclick=()=>{frame={...DEFAULT_FRAME};draw();};
  q('[data-frame-close]').onclick=()=>d.close();
  map.onpointerdown=e=>{if(e.button!==0||drag)return;e.preventDefault();map.focus({preventScroll:true});const b=map.getBoundingClientRect(),r=cropRect(iw,ih,w,h,frame),x=(e.clientX-b.x)*iw/b.width,y=(e.clientY-b.y)*ih/b.height;
   if(x<r.x||x>r.x+r.w||y<r.y||y>r.y+r.h){frame=moveCrop(iw,ih,w,h,frame,x-r.x-r.w/2,y-r.y-r.h/2);draw();}
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,frame:{...frame}};map.setPointerCapture(e.pointerId);};
  map.onpointermove=e=>{if(drag?.id!==e.pointerId)return;const b=map.getBoundingClientRect();frame=moveCrop(iw,ih,w,h,drag.frame,(e.clientX-drag.x)*iw/b.width,(e.clientY-drag.y)*ih/b.height);draw();};
  map.onpointercancel=map.onlostpointercapture=map.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null;};
  map.onkeydown=e=>{const key={ArrowLeft:['x',-1],ArrowRight:['x',1],ArrowUp:['y',-1],ArrowDown:['y',1]}[e.key];if(!key)return;e.preventDefault();const [k,dir]=key;if(q('[data-frame-axis="'+k+'"]').disabled)return;frame={...frame,[k]:Math.max(0,Math.min(100,frame[k]+dir*(e.shiftKey?10:1)))};draw();};
  q('[data-frame-apply]').onclick=()=>{try{if(!layer||!valid())throw Error('项目或摄影棚已变化，请重新打开。');apply(frame);d.close();}catch(e){fail('未应用：'+e.message);}};
  let saved=false;d.addEventListener('close',()=>{saved=true;layer=null;d.remove();dialog=null;if(parent.open&&parent.isConnected){restore();sync();opener.focus();}},{once:true});
  d.showModal();draw();q('[data-frame-status]').textContent='正在准备实景…';
  requestAnimationFrame(()=>{if(saved||!d.open)return;try{if(!valid())throw Error('项目或摄影棚已变化。');layer=renderLayer(spec,pw,ph);if(layer?.dataset.renderer!=='physical-webgl'||!valid())throw Error('实体摄影棚不可用。');draw();}catch(e){layer=null;fail(e.message);}});
 };
 return {sync};
}
