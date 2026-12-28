// Non-printing on-canvas controls for the standalone shipping-mark editor.
// The persisted angle and actual SVG/PDF geometry live in markTransformV99.
import {markRotationEligibleV99,markLocalToBoardV99,markCenterV99,markSafeBoundsV99,normalizeMarkAngleV99} from './markTransformV99.js';
const f=(n,d=3)=>String(+Number(n).toFixed(d));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const markAngleLabelV99=r=>f(normalizeMarkAngleV99(Number(r||0)),3)+'°';
export function markObjectTransformV99(e){return 'translate('+e.x+' '+e.y+')'+(e.r?' rotate('+e.r+' '+(e.w/2)+' '+(e.h/2)+')':'');}
export function markTransformFieldsV99(el){
 if(!markRotationEligibleV99(el))return '<small class="v99-transform-note">此对象暂不支持独立旋转；不影响原有移动、缩放及导出。</small>';
 const b=markSafeBoundsV99(el),c=markCenterV99(el);
 return `<section class="v99-mark-transform" data-v99-mark-transform aria-label="精确旋转与画布占位"><div class="v99-angle-head"><label>旋转角 · °<input name="r" type="number" step="any" required value="${esc(normalizeMarkAngleV99(Number(el.r||0)))}" data-v99-angle-input aria-label="对象旋转角度" title="正角顺时针，负角逆时针；中心固定"></label><span class="v99-center-chip" title="围绕原始对象中心旋转">中心旋转</span></div><div class="v99-angle-buttons" role="group" aria-label="快速应用旋转"><button type="button" data-v99-angle-button="-90" title="逆时针90度并应用">↶ 90°</button><button type="button" data-v99-angle-button="reset" title="恢复0度并应用">0°</button><button type="button" data-v99-angle-button="90" title="顺时针90度并应用">↷ 90°</button></div><div class="v99-occupied-frame" data-v99-occupied-frame><b>画布占位外接框 · mm</b><dl><div><dt>X</dt><dd data-v99-bbox-x>${f(b.x)}</dd></div><div><dt>Y</dt><dd data-v99-bbox-y>${f(b.y)}</dd></div><div><dt>宽</dt><dd data-v99-bbox-w>${f(b.w)}</dd></div><div><dt>高</dt><dd data-v99-bbox-h>${f(b.h)}</dd></div></dl><small>中心 (${f(c.x)}, ${f(c.y)})；旋转时保守包含支持的描边占位。上方 X / Y、宽 / 高为旋转前局部框参数，角度改变不移动中心。</small></div><small class="v99-transform-note">拖动蓝色旋转柄；Shift 吸附 15°。[ / ] 微调 1°，Shift 15°。越界旋转不提交。</small></section>`;
}
// Place the external handle on a free side when the preferred top side would
// be clipped by the page. Keep the chosen local side throughout an active
// gesture. If an object fills the whole canvas the accessible fallback is
// inside the frame; precision controls remain available regardless.
function handlePosition(e,artboard,pxPerMm,coarse,forced){
 const hit=(coarse?22:13)/pxPerMm,offset=(coarse?32:24)/pxPerMm;
 const midX=e.w/2,midY=e.h/2,options=[
  {side:'top',x:midX,y:-offset,edgeX:midX,edgeY:0},
  {side:'right',x:e.w+offset,y:midY,edgeX:e.w,edgeY:midY},
  {side:'bottom',x:midX,y:e.h+offset,edgeX:midX,edgeY:e.h},
  {side:'left',x:-offset,y:midY,edgeX:0,edgeY:midY},
  {side:'inside',x:midX,y:Math.min(midY,offset),edgeX:midX,edgeY:0}
 ];
 for(const p of options){const a=markLocalToBoardV99(e,{x:p.x,y:p.y});p.clearance=Math.min(a.x,a.y,artboard.width-a.x,artboard.height-a.y)-hit;}
 if(forced){const p=options.find(p=>p.side===forced);if(p)return {...p,hit};}
 return {...(options.find(p=>p.side!=='inside'&&p.clearance>=0)||options.reduce((a,b)=>b.clearance>a.clearance?b:a)),hit};
}
export function markRotateHandleSvgV99(e,artboard,pxPerMm,{coarse=false,side}={}){
 if(!markRotationEligibleV99(e)||e.locked||!(Number.isFinite(pxPerMm)&&pxPerMm>0))return '';
 const p=handlePosition(e,artboard,pxPerMm,coarse,side),radius=(coarse?12:10)/pxPerMm,unit=(coarse?5.5:4.8)/pxPerMm,r=markAngleLabelV99(e.r||0),cx=e.w/2,cy=e.h/2,mark=4/pxPerMm;
 const icon=`<path d="M ${-unit} ${unit*.45} A ${unit*1.06} ${unit*1.06} 0 1 1 ${unit*.75} ${unit*.65} M ${unit*.75} ${unit*.65} l ${unit*.1} ${-unit*.86} m ${-unit*.1} ${unit*.86} l ${unit*.85} ${-unit*.1}" fill="none" stroke="#315cda" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
 return `<g class="ui-only v99-mark-rotation-ui" data-v99-rotation-ui aria-hidden="false"><path d="M${cx-mark} ${cy} H${cx+mark} M${cx} ${cy-mark} V${cy+mark}" fill="none" stroke="#315cda" stroke-width="1.2" vector-effect="non-scaling-stroke" pointer-events="none"/><path d="M${p.edgeX} ${p.edgeY} L${p.x} ${p.y}" fill="none" stroke="#315cda" stroke-width="1.25" vector-effect="non-scaling-stroke" pointer-events="none"/><g class="v99-rotate-handle" data-v99-mark-rotate="true" data-v99-rotate-side="${p.side}" role="button" aria-label="旋转当前对象 ${r}；拖动或按方向键" tabindex="0" transform="translate(${p.x} ${p.y})"><title>中心旋转 · ${r} · Shift吸附15°；方向键±1°</title><circle r="${p.hit}" fill="transparent" stroke="none" pointer-events="all"/><circle class="v99-rotate-visible" r="${radius}" fill="#fff" stroke="#315cda" stroke-width="1.5" vector-effect="non-scaling-stroke" pointer-events="none"/><g pointer-events="none">${icon}</g></g></g>`;
}
