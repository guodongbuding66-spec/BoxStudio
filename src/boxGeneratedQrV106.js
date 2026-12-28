// A regular QR is a physical knockout + module geometry, not a text placeholder.
// Older combined exporters use distinct paint engines: explicitly scope each one.
import {generatedCodeChecksV72,generatedCodeSvgV72} from './codeGeneratorV72.js';
import {generateGeometry} from './geometry.js';
import {pointInPolygonV85,segmentInsidePolygonV85} from './contourNestingV85.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const visibleCodes=s=>s.schema==='boxstudio-standalone-mark'||s.hiddenGroups?.marks?[]:(s.elements||[]).filter(e=>e.type==='generated-code'&&!e.hidden&&!s.hiddenGroups?.[e.group]);
export function boxCodeSvgV106(e,g,vars,{interactive=true}={}){
 const p=g.panelMap[e.panelId];if(!p||![p.x,p.y,e.x,e.y,e.w,e.h].every(Number.isFinite)){
  if(interactive)return '<g class="ui-only"><title>编码位置或尺寸无效</title></g>';
  throw Error('独立编码的位置或尺寸无效。');
 }
 const x=p.x+e.x,y=p.y+e.y,attr=interactive?' data-element-id="'+esc(e.id)+'" class="element-hit"':'';
 try{return '<g transform="translate('+x+' '+y+')"'+attr+'>'+generatedCodeSvgV72(e,vars)+'</g>';}
 catch(error){if(!interactive)throw error;return '<g class="ui-only" transform="translate('+x+' '+y+')"><rect width="'+Number(e.w)+'" height="'+Number(e.h)+'" fill="#fff" stroke="#a82022"/><title>'+esc(error.message)+'</title><text y="5" font-size="4">编码无效</text></g>';}
}
export function assertBoxCodeRouteV106(s,route){
 const codes=visibleCodes(s);if(!codes.length)return;
 if(route==='unverified')throw Error('此旧版图文输出未验证独立编码，已阻止下载。请使用普通 1:1 PDF 或「图文拼版」核对实际编码，不会静默省略。');
 if(route==='directSvg'&&codes.some(e=>e.codeType!=='qrcode'))throw Error('普通纸盒 SVG 目前只核验了独立 QR 二维码；其他独立码请用原有「图文拼版」核对。');
 const issues=generatedCodeChecksV72(s);if(issues.length)throw Error(issues.map(c=>c.message).join('；'));
 const g=generateGeometry(s.structure);
 for(const e of codes.filter(e=>e.codeType==='qrcode')){
  const p=g.panelMap[e.panelId];if(!p||p.kind==='glue'||![e.x,e.y,e.w,e.h].every(Number.isFinite))throw Error('独立 QR 缺少有效印刷面或毫米位置。');
  const x=p.x+e.x,y=p.y+e.y,qr=[{x,y},{x:x+e.w,y},{x:x+e.w,y:y+e.h},{x,y:y+e.h}],poly=p.points?.length>=3?p.points.map(([x,y])=>({x,y})):[{x:p.x,y:p.y},{x:p.x+p.w,y:p.y},{x:p.x+p.w,y:p.y+p.h},{x:p.x,y:p.y+p.h}];
  if(!qr.every((a,i)=>pointInPolygonV85(a,poly)&&segmentInsidePolygonV85(a,qr[(i+1)%4],poly)))throw Error(e.id+'：完整二维码及四模块静区超出印刷面。');
 }
}
