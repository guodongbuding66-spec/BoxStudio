import {preGluePoseV112} from './preGlueStudyV112.js';
const fmt=(n,k=2)=>Number(n.toFixed(k)).toLocaleString('zh-CN',{maximumFractionDigits:k,useGrouping:false});
export function preGlueFigureV112(m,view='oblique'){
 const {length:L,width:W,height:H}=m,h=Math.min(H,W*.58);
 const project=([x,y,z])=>view==='plan'?[x,y]:[.86*x-.505*y,.10*x+.66*y-.74*z];
 // Camera bounds are fixed throughout the sweep, so moving a slider cannot
 // simulate folding by zooming the camera. Wall height is visually sectioned.
 const bounds=[0,L+W].flatMap(x=>[0,W].flatMap(y=>[0,h].map(z=>project([x,y,z]))));
 const X=bounds.map(p=>p[0]),Y=bounds.map(p=>p[1]),xmin=Math.min(...X),ymin=Math.min(...Y),sx=Math.max(...X)-xmin,sy=Math.max(...Y)-ymin;
 const factor=Math.min(654/sx,242/sy),pt=p=>{const [x,y]=project(p);return[(360+(x-xmin-sx/2)*factor).toFixed(3),(144+(y-ymin-sy/2)*factor).toFixed(3)].join(',');};
 const shape=(p,cls)=>'<polygon class="'+cls+'" points="'+p.map(pt).join(' ')+'"/>';
 const line=(a,b,cls)=>'<line class="'+cls+'" x1="'+pt(a).split(',')[0]+'" y1="'+pt(a).split(',')[1]+'" x2="'+pt(b).split(',')[0]+'" y2="'+pt(b).split(',')[1]+'"/>';
 const bounds3=m.walls.map(w=>w.map(p=>[p[0],p[1],Math.min(p[2],h)]));
 return '<svg viewBox="0 0 720 288" role="img" aria-label="预糊底片联动：'+m.opening+' 度，'+(view==='plan'?'俯视':'透明侧壁斜视')+'"><defs><pattern id="v112-glue-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="#a5dbc7"/><path d="M 0 0 V 7" stroke="#42826d" stroke-width="2"/></pattern></defs>'+bounds3.map(p=>shape(p,'v112-wall')).join('')+m.pairs.map((p,i)=>'<g data-study-pair="'+p.id+'">'+shape(p.main,'v112-main v112-sheet-'+i)+shape(p.wing,'v112-wing')+line(p.wing[0],p.wing[1],'v112-diagonal')+line(p.minor[0],p.minor[2],'v112-root')+'</g>').join('')+'</svg>';
}
export function openPreGlueStudyV112(metrics,anchor){
 if(document.querySelector('[data-v112-study-dialog]'))return;
 if(!document.querySelector('[data-v112-study-style]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./preGlueStudyV112.css',import.meta.url);l.dataset.v112StudyStyle='';document.head.append(l);}
 const d=document.createElement('dialog');d.dataset.v112StudyDialog='';d.className='v112-study';d.setAttribute('aria-labelledby','v112-study-title');
 d.innerHTML='<header><div><small>结构研究 · 非生产刀版</small><h2 id="v112-study-title">预糊底片联动原理台</h2></div><button data-study-close aria-label="关闭原理台" type="button">关闭</button></header><main><p>试着撑开盒筒。这里只改变一个角度，两组底片由对角胶翼带动，不需要分别手折。</p><div class="v112-grid"><section class="v112-figure"><div class="v112-views" role="group" aria-label="查看方向"><button type="button" data-study-view="oblique" aria-pressed="true">斜视</button><button type="button" data-study-view="plan" aria-pressed="false">俯视</button></div><div class="v112-stage" data-study-figure></div><div class="v112-legend"><span>实色：主底片</span><span>斜纹：预糊三角区</span><span>虚线：对角折线</span></div><small>透明侧壁仅显示下段；理想零厚度模型。</small></section><section class="v112-controller"><h3>开筒角 <output data-study-angle></output></h3><label class="v112-range"><span class="v112-sr">开筒角（度）</span><input type="range" min="0" max="90" step="1" value="45" data-study-slider></label><div class="v112-stops"><button data-study-step="0" type="button">平折 0°</button><button data-study-step="45" type="button">中段 45°</button><button data-study-step="90" type="button">展开 90°</button></div><h3>理想折线尺寸 · mm</h3><div class="v112-fields">'+[['length','长'],['width','宽'],['height','高']].map(([k,l])=>'<label>'+l+'<input type="number" required min="1" max="2000" step="any" data-study-size="'+k+'"></label>').join('')+'</div><dl data-study-readings></dl></section></div><p role="status" data-study-status></p><aside><b>与当前自动锁底刀版的区别</b><p>这是独立的两对胶翼几何实验，不是当前工程的折叠预览。底片在矩形位置对接，只证明理想预糊联动，不证明机械锁止、纸厚避让、承重或实物成型。原工程不变，未通过的刀版仍不开放生产输出。</p></aside></main>';
 const slider=d.querySelector('[data-study-slider]'),angle=d.querySelector('[data-study-angle]'),fig=d.querySelector('[data-study-figure]'),read=d.querySelector('[data-study-readings]'),status=d.querySelector('[data-study-status]');let view='oblique';
 for(const e of d.querySelectorAll('[data-study-size]')){const v=metrics[e.dataset.studySize];e.value=typeof v==='number'&&Number.isFinite(v)?String(Number(v.toFixed(6))):'';}
 function draw(){angle.textContent=slider.value+'°';try{
 const sizes=Object.fromEntries([...d.querySelectorAll('[data-study-size]')].map(e=>[e.dataset.studySize,e.valueAsNumber]));
 const m=preGluePoseV112({...sizes,opening:Number(slider.value)});fig.innerHTML=preGlueFigureV112(m,view);
 read.innerHTML=[['底片离开竖直面',fmt(m.foldAngle)+'°'],['每对理想胶区',fmt(m.glueArea)+' mm²'],['两边胶点最大偏差',fmt(m.glueError,6)+' mm'],['主底片自由边横向间距',fmt(m.seamGap)+' mm']].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('');
 status.dataset.error='false';status.textContent=m.opening===0?'平折状态：盒筒退化为平面，没有可用的底面积。':m.opening===90?'矩形状态：两块底片对接，尚无机械锁止验证。':'中间状态：胶翼两面保持贴合，底部尚未闭合。';
 }catch(e){fig.textContent='当前尺寸不能构成此原理模型';read.replaceChildren();status.dataset.error='true';status.textContent=e.message;}}
 d.addEventListener('input',draw);d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-study-close'))return d.close();if(b.hasAttribute('data-study-step'))slider.value=b.dataset.studyStep;if(b.hasAttribute('data-study-view')){view=b.dataset.studyView;for(const a of d.querySelectorAll('[data-study-view]'))a.setAttribute('aria-pressed',String(a===b));}draw();});
 d.addEventListener('close',()=>{d.remove();if(anchor?.isConnected)anchor.focus();},{once:true});document.body.append(d);draw();d.showModal();d.querySelector('[data-study-close]').focus();return d;
}
