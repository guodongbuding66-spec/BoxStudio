// Explicitly opt-in. Never patch a legacy resize or guess how an unrecognized object should move.
import {generateGeometry} from './geometry.js';
import {dielineDocumentFromStateV38} from './dielineCadV38.js';
import {editStructureV83,commitStructureDraftV83} from './structureControlsV83.js';
import {checkPlainFrameV105} from './boxLegacyPrintV105.js';
import {printedBoxObstacleV106} from './boxCodeStrokeV106.js';
import {assertBoxCodeRouteV106} from './boxGeneratedQrV106.js';
import {checkAnchoredImage112,imageFields112} from './anchoredImageV112.js';
import {solidShapePaintV87} from './solidShapePaintV87.js';
export const faceLabels111={base:'底面',lid:'盒盖',front:'正面',back:'背面',left:'左面',right:'右面'};
export const anchors111=['左上','上中','右上','左中','居中','右中','左下','下中','右下'];
const faces={'side-seal-rsc':['front','back','left','right'],'mailer-150010':['base','lid','front','back','left','right']};
const common='id,type,group,panelId,x,y,w,h,r,name,label,zIndex,locked,hidden';
const fields=Object.fromEntries(Object.entries({image:imageFields112,shape:'fill',line:'',text:'template,fontSize,bold,fontIdV74,fontWeightV79','generated-code':'codeType,codeValue,codeShowText'}).map(([k,v])=>[k,new Set((common+','+v).split(','))]));
const die=msg=>{throw Error(msg)},q=n=>Math.round(n*1e6)/1e6 || 0;
export const resizeAxes111=['length','width','height'];
export function resizeContext111(state){
 const s=state.structure;if(!s||!Object.hasOwn(faces,s.template))die('只支持 150010 飞机盒和侧封 RSC 的矩形主印刷面。');
 if(s.windowV89!=null||state.topologyV39||(state.dielineV38&&JSON.stringify(state.dielineV38)!==JSON.stringify(dielineDocumentFromStateV38(state))))die('有物理开窗、结构拓扑或已编辑 CAD 草稿，未改变项目。');
 if(state.customerProfileId!=='artwork'||state.packagingRuleProfileId!=='artwork'||state.markTemplateId||state.lockedVariables?.length||state.batch?.masterTemplateId||state.batch?.queue||state.activeProductionJobId)die('只支持独立图文设计；客户母版、锁定字段或生产作业不能自动重排。');
 if(!Array.isArray(state.elements)||!state.elements.length||state.elements.length>120)die('请在独立设计中放置 1–120 个图文对象。');
 if(state.hiddenGroups?.marks)die('请先显示图文图层。');
 const g=generateGeometry(s),m=g.legacyMeasurementV88,ids=new Set();
 if(m.calibration.stale)die('原尺寸校准已失效，请先重新核对样本。');
 let images=0,bytes=0;
 for(const e of state.elements){
  if(typeof e.id!=='string'||!e.id||ids.has(e.id))die('对象标识缺失或重复。');ids.add(e.id);
  if(!faces[s.template].includes(e.panelId)||!g.panelMap[e.panelId]||g.panelMap[e.panelId].points)die(e.id+'：只支持矩形主印刷面，不迁移翼片或跨面图文。');
  if(e.hidden||e.locked||state.hiddenGroups?.[e.group]||state.lockedGroups?.[e.group]||e.r&&e.r!==0)die(e.id+'：锁定、隐藏或旋转对象不支持自动重排。');
  if(!Object.hasOwn(fields,e.type)||Object.keys(e).some(k=>!fields[e.type].has(k)))die(e.id+'：当前类型或属性（组合、母版、工艺等）未验证。');
  if(![e.x,e.y,e.w,e.h].every(Number.isFinite)||e.w<=0||e.h<0||e.type!=='line'&&e.h<=0)die(e.id+'：图框无效。');
  if(e.type==='image'){bytes+=checkAnchoredImage112(e);if(++images>4||bytes>4*1024*1024)die('改尺每稿最多处理 4 张 JPEG、图像总计 4 MiB。');}
  if(e.type==='shape'&&!solidShapePaintV87(e.fill))die(e.id+'：仅支持不透明实色矩形。');
  if(e.type==='text'){if(!e.fontIdV74||typeof e.template!=='string'||/\{\{|\}\}/.test(e.template)||!Number.isFinite(e.fontSize)||e.fontSize<=0)die(e.id+'：文字需使用已加载的项目字体、固定字号与静态内容。');checkPlainFrameV105(e,state.variables);}
  if(e.type==='generated-code'&&(e.codeType!=='qrcode'||typeof e.codeValue!=='string'||/\{\{|\}\}/.test(e.codeValue)))die(e.id+'：仅验证了固定内容的独立 QR，组合码、动态码不自动搬移。');
 }
 validate(state,g);return {g,display:['L','W','H'].map(k=>m.display[k]),mode:m.mode==='internal'&&!m.calibration.active?'旧设计输入（未校准）':({internal:'内尺寸估算',external:'外尺寸估算',manufacturing:'实际折线'})[m.mode]};
}
function validate(state,g){
 const mm=Math.max(4,g.structure.safe),seen=[];
 for(const e of state.elements){const b=printedBoxObstacleV106(e),p=g.panelMap[e.panelId];if(!Number.isFinite(mm)||![b.x,b.y,b.w,b.h].every(Number.isFinite)||b.x<mm-1e-6||b.y<mm-1e-6||b.x+b.w>p.w-mm+1e-6||b.y+b.h>p.h-mm+1e-6)die(e.id+'：对象或描边超出本面的 '+mm+' mm 安全区。');
  for(const a of seen)if(a.face===e.panelId&&a.x<b.x+b.w-1e-6&&a.x+a.w>b.x+1e-6&&a.y<b.y+b.h-1e-6&&a.y+a.h>b.y+1e-6)die(e.id+'：与 '+a.id+' 占位相交；请调整锚点或尺寸。');
  seen.push({...b,id:e.id,face:e.panelId});}
 assertBoxCodeRouteV106(state,'directSvg');
}
export function anchoredResize111(state,sizes,policies=new Map()){
 const ctx=resizeContext111(state);if(!Array.isArray(sizes)||sizes.length!==3||!sizes.every(Number.isFinite))die('请输入三个有效毫米数。');if(!(policies instanceof Map)||[...policies.keys()].some(id=>!state.elements.some(e=>e.id===id)))die('对象清单已变更，请重新预览。');
 let s=state.structure;for(let i=0;i<3;i++)if(Math.abs(sizes[i]-ctx.display[i])>.00049)s=editStructureV83(s,resizeAxes111[i],sizes[i]);
 const next=commitStructureDraftV83(state,s),g=generateGeometry(s),changes=[];
 for(const e of next.elements){const orig=ctx.g.panelMap[e.panelId],p=g.panelMap[e.panelId],policy=policies.get(e.id)??{anchor:0,size:'fixed'},a=policy.anchor;if(!Number.isInteger(a)||a<0||a>8||!['fixed','insets'].includes(policy.size))die('锚点或尺寸策略无效。');
  const dw=p.w-orig.w,dh=p.h-orig.h,before={x:e.x,y:e.y,w:e.w,h:e.h};
  if(policy.size==='insets'){if(e.type!=='shape')die(e.id+'：仅实色矩形可以保持四边距，文字和 QR 不缩放。');e.w=q(e.w+dw);e.h=q(e.h+dh);if(e.w<=0||e.h<=0)die(e.id+'：四边距无法容纳新的色块。');}
  else{e.x=q(e.x+dw*(a%3)/2);e.y=q(e.y+dh*Math.floor(a/3)/2);}
  changes.push({id:e.id,type:e.type,panelId:e.panelId,before,after:{x:e.x,y:e.y,w:e.w,h:e.h},policy:{...policy}});
 }
 validate(next,g);return {state:next,changes,g,before:ctx.g,changed:resizeAxes111.some(k=>state.structure[k]!==s[k])};
}
