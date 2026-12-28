import {preGluePoseV112} from './preGlueStudyV112.js';
const fmt=(n,k=2)=>Number(n.toFixed(k)).toLocaleString('zh-CN',{maximumFractionDigits:k,useGrouping:false});

// Projection of the tube opening, NOT uncovered floor area or a locking result.
export function preGlueFootprintV113(m){
 const area=Math.abs(m.corners.reduce((s,p,i)=>{const q=m.corners[(i+1)%m.corners.length];return s+p[0]*q[1]-p[1]*q[0];},0))/2;
 const reference=m.length*m.width;
 return{area,reference,percent:100*area/reference};
}
export function preGlueFigureV112(m,view='oblique',{reference=false}={}){
 const {length:L,width:W,height:H}=m,h=Math.min(H,W*.58);
 const project=([x,y,z])=>view==='plan'?[x,y]:[.86*x-.505*y,.10*x+.66*y-.74*z];
 // Camera bounds are fixed throughout the sweep including the 90-degree
 // reference; toggling the reference does not resize the existing geometry.
 const bounds=[0,L+W].flatMap(x=>[0,W].flatMap(y=>[0,h].map(z=>project([x,y,z]))));
 const X=bounds.map(p=>p[0]),Y=bounds.map(p=>p[1]),xmin=Math.min(...X),ymin=Math.min(...Y),sx=Math.max(...X)-xmin,sy=Math.max(...Y)-ymin;
 const factor=Math.min(654/sx,242/sy),pt=p=>{const [x,y]=project(p);return[(360+(x-xmin-sx/2)*factor).toFixed(3),(144+(y-ymin-sy/2)*factor).toFixed(3)].join(',');};
 const shape=(p,cls)=>'<polygon class="'+cls+'" points="'+p.map(pt).join(' ')+'"/>';
 const line=(a,b,cls)=>'<line class="'+cls+'" x1="'+pt(a).split(',')[0]+'" y1="'+pt(a).split(',')[1]+'" x2="'+pt(b).split(',')[0]+'" y2="'+pt(b).split(',')[1]+'"/>';
 const bounds3=m.walls.map(w=>w.map(p=>[p[0],p[1],Math.min(p[2],h)]));
 // The ghost is the rectangular reference of this ideal tube, NOT a die line,
 // exported path, phantom fold, load-bearing floor or product inner dimension.
 const ghost=reference?'<polygon class="v113-reference" data-study-reference-outline="" points="'+[[0,0,0],[L,0,0],[L,W,0],[0,W,0]].map(pt).join(' ')+'"/>':'';
 return '<svg viewBox="0 0 720 288" role="img" aria-label="预糊底片联动：'+m.opening+' 度，'+(view==='plan'?'俯视':'透明侧壁斜视')+(reference?'，含同尺度矩形参照':'')+'"><defs><pattern id="v112-glue-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="#a5dbc7"/><path d="M 0 0 V 7" stroke="#42826d" stroke-width="2"/></pattern></defs>'+bounds3.map(p=>shape(p,'v112-wall')).join('')+m.pairs.map((p,i)=>'<g data-study-pair="'+p.id+'">'+shape(p.main,'v112-main v112-sheet-'+i)+shape(p.wing,'v112-wing')+line(p.wing[0],p.wing[1],'v112-diagonal')+line(p.minor[0],p.minor[2],'v112-root')+'</g>').join('')+ghost+'</svg>';
}
export function openPreGlueStudyV112(metrics,anchor){
 if(document.querySelector('[data-v112-study-dialog]'))return;
 if(!document.querySelector('[data-v112-study-style]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./preGlueStudyV112.css',import.meta.url);l.dataset.v112StudyStyle='';document.head.append(l);}
 const d=document.createElement('dialog');d.dataset.v112StudyDialog='';d.className='v112-study';d.setAttribute('aria-labelledby','v112-study-title');
 d.innerHTML='<header><div><small>结构研究 · 非生产刀版</small><h2 id="v112-study-title">预糊底片联动原理台</h2></div><button data-study-close aria-label="关闭原理台" type="button">关闭</button></header><main><p>撑开盒筒，观察两组底片如何由对角胶翼带动。</p><div class="v112-grid"><section class="v112-figure"><div class="v112-views" role="group" aria-label="查看方向"><button type="button" data-study-view="oblique" aria-pressed="true">斜视</button><button type="button" data-study-view="plan" aria-pressed="false">俯视</button><button type="button" data-study-reference aria-pressed="false">90° 参照</button></div><div class="v112-stage" data-study-figure></div><div class="v112-legend"><span>实色：主底片</span><span>斜纹：预糊三角区</span><span>虚线：对角折线</span><span data-study-reference-note hidden>蓝点线：90° 矩形参照</span></div><small>同尺度投影，侧壁只显示下段；理想零厚度模型。</small><div class="v113-footprint" data-study-footprint hidden><strong>筒口投影面积 <output data-study-percent></output></strong><div class="v113-meter" aria-hidden="true"><i data-study-meter></i></div><small data-study-footprint-mm></small><small>仅为筒口二维投影，不代表底面覆盖率或锁止。</small></div></section><section class="v112-controller"><h3>开筒角 <output data-study-angle></output></h3><label class="v112-range"><span class="v112-sr">开筒角滑杆（度）</span><input type="range" min="0" max="90" step="1" value="45" data-study-slider></label><div class="v113-angle-control"><button type="button" data-study-nudge="-1" aria-label="开筒角减一度">− 1°</button><label><span class="v112-sr">精确开筒角（0–90 整数度）</span><input type="number" min="0" max="90" step="1" required inputmode="numeric" value="45" aria-describedby="v113-study-status" data-study-exact></label><button type="button" data-study-nudge="1" aria-label="开筒角加一度">+ 1°</button></div><div class="v112-stops" role="group" aria-label="角度预设"><button data-study-step="0" type="button" aria-pressed="false">平折 0°</button><button data-study-step="45" type="button" aria-pressed="true">中段 45°</button><button data-study-step="90" type="button" aria-pressed="false">展开 90°</button></div><h3>理想折线尺寸 · mm</h3><div class="v112-fields">'+[['length','长'],['width','宽'],['height','高']].map(([k,l])=>'<label>'+l+'<input type="number" required min="1" max="2000" step="any" inputmode="decimal" aria-describedby="v113-study-status" data-study-size="'+k+'"></label>').join('')+'</div><button type="button" class="v113-reset" data-study-reset>恢复起始值</button><dl data-study-readings></dl></section></div><p id="v113-study-status" role="status" aria-live="polite" data-study-status></p><aside><b>与当前自动锁底刀版的区别</b><p>这是独立的两对胶翼几何实验，不是当前工程的折叠预览。底片在矩形位置对接，只证明理想预糊联动，不证明机械锁止、纸厚避让、承重或实物成型。原工程不变，未通过的刀版仍不开放生产输出。</p></aside></main>';
 const get=s=>d.querySelector(s),slider=get('[data-study-slider]'),exact=get('[data-study-exact]'),angle=get('[data-study-angle]'),fig=get('[data-study-figure]'),read=get('[data-study-readings]'),status=get('[data-study-status]'),ref=get('[data-study-reference]'),footprint=get('[data-study-footprint]'),referenceNote=get('[data-study-reference-note]');
 const fields=[...d.querySelectorAll('[data-study-size]')],stops=[...d.querySelectorAll('[data-study-step]')],nudges=[...d.querySelectorAll('[data-study-nudge]')],views=[...d.querySelectorAll('[data-study-view]')];
 // Preserve the actual entering dimensions independently of edits made in this
 // read-only dialog; never write to editor/localStorage nor use a project copy.
 const original=Object.fromEntries(fields.map(e=>{const v=metrics[e.dataset.studySize];return[e.dataset.studySize,typeof v==='number'&&Number.isFinite(v)?String(Number(v.toFixed(6))):''];}));
 let view='oblique',reference=false;
 const setAngle=v=>{slider.value=String(v);exact.value=String(v);};
 function restore(){for(const e of fields)e.value=original[e.dataset.studySize];setAngle(45);view='oblique';reference=false;}
 restore();
 function draw(){
  const valid=exact.validity.valid&&Number.isInteger(exact.valueAsNumber),value=exact.valueAsNumber;
  angle.textContent=valid?value+'°':'—';
  exact.setAttribute('aria-invalid',String(!valid));
  if(valid)slider.value=String(value);
  for(const b of stops)b.setAttribute('aria-pressed',String(valid&&Number(b.dataset.studyStep)===value));
  for(const b of nudges)b.disabled=!valid||(Number(b.dataset.studyNudge)<0?value<=0:value>=90);
  const sizes=Object.fromEntries(fields.map(e=>[e.dataset.studySize,e.valueAsNumber]));
  const {length:L,width:W,height:H}=sizes;
  const incompatible=new Set();
  if(Number.isFinite(W)&&W>=1){if(Number.isFinite(L)&&L<=W/2){incompatible.add('length');incompatible.add('width');}if(Number.isFinite(H)&&H<W/2){incompatible.add('height');incompatible.add('width');}}
  for(const e of fields)e.setAttribute('aria-invalid',String(!e.validity.valid||incompatible.has(e.dataset.studySize)));
  for(const b of views)b.setAttribute('aria-pressed',String(view===b.dataset.studyView));
  ref.setAttribute('aria-pressed',String(reference));
  try{
   if(!valid)throw Error('开筒角请输入 0–90 的整数度数，或拖动滑杆恢复有效角度。');
   const m=preGluePoseV112({...sizes,opening:value});fig.innerHTML=preGlueFigureV112(m,view,{reference});
   read.innerHTML=[['底片离开竖直面',fmt(m.foldAngle)+'°'],['每对理想胶区',fmt(m.glueArea)+' mm²'],['两边胶点最大偏差',fmt(m.glueError,6)+' mm'],['主底片自由边横向间距',fmt(m.seamGap)+' mm']].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('');
   footprint.hidden=referenceNote.hidden=!reference;
   if(reference){const b=preGlueFootprintV113(m);get('[data-study-percent]').textContent=fmt(b.percent)+'%';get('[data-study-meter]').style.width=Math.max(0,Math.min(100,b.percent))+'%';get('[data-study-footprint-mm]').textContent=fmt(b.area)+' / '+fmt(b.reference)+' mm²';}
   status.dataset.error='false';status.textContent=m.opening===0?'平折状态：盒筒退化为平面，没有可用的底面积。':m.opening===90?'矩形状态：两块底片对接，尚无机械锁止验证。':'中间状态：胶翼两面保持贴合，底部尚未闭合。';
  }catch(e){fig.textContent='当前输入不能构成此原理模型';read.replaceChildren();footprint.hidden=referenceNote.hidden=true;status.dataset.error='true';status.textContent=e.message;}
 }
 d.addEventListener('input',e=>{if(e.target===slider)setAngle(slider.valueAsNumber);draw();});
 d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-study-close'))return d.close();if(b.hasAttribute('data-study-step'))setAngle(Number(b.dataset.studyStep));if(b.hasAttribute('data-study-nudge'))setAngle(exact.valueAsNumber+Number(b.dataset.studyNudge));if(b.hasAttribute('data-study-view'))view=b.dataset.studyView;if(b===ref)reference=!reference;if(b.hasAttribute('data-study-reset'))restore();draw();});
 d.addEventListener('close',()=>{d.remove();if(anchor?.isConnected)anchor.focus();},{once:true});document.body.append(d);draw();d.showModal();get('[data-study-close]').focus();return d;
}
