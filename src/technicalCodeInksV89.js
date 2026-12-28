// Opt-in device plate policy, only for native generated technical modules.
// Never guess or globally replace RGB black, even when its color is identical.
import {transformPointV87} from './artworkPdfGeometryV87.js';
const BLOCK=m=>{throw Object.assign(new Error('技术编码单黑已阻止：'+m),{code:'ARTWORK_CMYK_BLOCKED'});};
export const isTechnicalCodeV89=o=>['generated-code','barcode-qr-group'].includes(o?.type);
const white=c=>c?.alpha===1&&Array.isArray(c.rgb)&&c.rgb.every(v=>v===1),dark=c=>c?.alpha===1&&Array.isArray(c.rgb)&&(c.rgb.every(v=>v===0)||c.rgb.every(v=>Math.abs(v-17/255)<1e-8)),divider=c=>c?.alpha===1&&Array.isArray(c.rgb)&&c.rgb.every((v,i)=>Math.abs(v-[209,213,219][i]/255)<1e-8);
const close=(a,b)=>Math.abs(a-b)<=.005;
const positive=b=>b&&b.maxX>b.minX&&b.maxY>b.minY;
const overlap=(a,b)=>a&&b&&Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX)>1e-6&&Math.min(a.maxY,b.maxY)-Math.max(a.minY,b.minY)>1e-6;
const join=(a,b)=>!a?b:!b?a:{minX:Math.min(a.minX,b.minX),minY:Math.min(a.minY,b.minY),maxX:Math.max(a.maxX,b.maxX),maxY:Math.max(a.maxY,b.maxY)};
export const clipBoundsV89=(a,b)=>!a?b:!b?a:{minX:Math.max(a.minX,b.minX),minY:Math.max(a.minY,b.minY),maxX:Math.min(a.maxX,b.maxX),maxY:Math.min(a.maxY,b.maxY)};
export function transformedBoundsV89(b,m,margin=0){
 if(!b)return null;const [x,y,u,v]=[b.minX-margin,b.minY-margin,b.maxX+margin,b.maxY+margin],pts=[[x,y],[u,y],[u,v],[x,v]].map(([x,y])=>transformPointV87(m,x,y));
 return{minX:Math.min(...pts.map(p=>p[0])),minY:Math.min(...pts.map(p=>p[1])),maxX:Math.max(...pts.map(p=>p[0])),maxY:Math.max(...pts.map(p=>p[1]))};
}
export function createCodeAuditV89({report,placements},enabled){
 const rows=report.objects.map(o=>({id:o.id,type:o.type,panelId:o.panelId,registeredBounds:o.bounds,technical:isTechnicalCodeV89(o),bounds:null,zone:null,knockoutRects:0,moduleRects:0,outlinedLabels:0,frameStrokes:0,dividerStrokes:0,paintCount:0}));
 const tech=rows.filter(o=>o.technical);
 const byId=new Map(rows.map(o=>[o.id,o]));
 const note=(o,b,m,clip,margin=0)=>{if(!enabled||!o)return;const box=clipBoundsV89(transformedBoundsV89(b,m,margin),clip);if(positive(box))o.bounds=join(o.bounds,box);};
 function classify(o,node,role,b,m,{fill,stroke,hasFill,hasStroke}){
  if(!enabled)return null;
  if(!o?.technical){if(role)BLOCK('非编码对象含技术墨色角色，来源报告不一致。');return null;}
  if(!role)BLOCK(o.id+' 缺少可核验原生编码墨色角色；请重新生成注册 SVG。');
  const bg=role==='background',qr=role==='qr-background',marks=role==='module',label=role==='label',frame=role==='frame',div=role==='divider';
  const expect=(test)=>{if(!test)BLOCK(o.id+' 的 '+role+' 几何或墨色与编码生成器不一致。');};
  let f=null,s=null;
  if(bg||qr){
   expect(node.tag==='rect'&&hasFill&&white(fill)&&(!hasStroke||bg&&o.type==='barcode-qr-group'&&dark(stroke)));
   expect(o.paintCount===0||qr&&o.type==='barcode-qr-group');
   f=0;if(hasStroke){s=1;o.frameStrokes++;}
   o.knockoutRects++;
   if(bg){
    expect(!o.zone);const zone=transformedBoundsV89(b,m),original=o.registeredBounds;
    expect(positive(zone)&&original&&['minX','minY','maxX','maxY'].every(k=>close(zone[k],original[k])));
    o.zone=zone;
   }
  }else if(marks||label){
   expect((marks?node.tag==='rect':node.tag==='path'&&node.attrs['data-v86-code-label']==='lato-outlined')&&hasFill&&dark(fill)&&!hasStroke&&o.zone);
   f=1;if(marks)o.moduleRects++;else o.outlinedLabels++;
  }else if(frame){
   expect(o.type==='barcode-qr-group'&&o.zone&&node.tag==='rect'&&!hasFill&&hasStroke&&dark(stroke));s=1;o.frameStrokes++;
  }else if(div){
   expect(o.type==='barcode-qr-group'&&o.zone&&node.tag==='line'&&!hasFill&&hasStroke&&divider(stroke));s=.17;o.dividerStrokes++;
  }else BLOCK(o.id+' 含未知编码着色角色。');
  o.paintCount++;return{fill:f,stroke:s};
 }
 function finish(){
  if(enabled){
   for(const o of tech){
    if(!o.zone||o.moduleRects<1||o.knockoutRects!==(o.type==='barcode-qr-group'?2:1)||o.type==='barcode-qr-group'&&(o.outlinedLabels!==1||o.frameStrokes<1||o.dividerStrokes!==1))BLOCK(o.id+' 缺少完整背景、条码/二维码模块或规定装饰。');
    const i=rows.indexOf(o);
    for(const next of rows.slice(i+1))if(overlap(o.zone,next.bounds))BLOCK(o.id+' 的留白可能被后绘制图文 '+next.id+' 覆盖；请移开或调整层序后重新校样。此包围盒检查保守，不自动更改图文。');
   }
  }
  return{
   enabled,mode:enabled?'process-k-only':'icc-converted',objectCount:tech.length,placementCount:placements.length,printedObjectCount:tech.length*placements.length,
   objects:tech.map(({id,type,panelId,knockoutRects,moduleRects,outlinedLabels,frameStrokes,dividerStrokes})=>({id,type,panelId,knockoutRects:enabled?knockoutRects:null,moduleRects:enabled?moduleRects:null,outlinedLabels:enabled?outlinedLabels:null,frameStrokes:enabled?frameStrokes:null,dividerStrokes:enabled?dividerStrokes:null})),
   overprintDisabled:enabled&&tech.length>0,quietZoneKnockout:enabled&&tech.length>0,deviceColorSpace:enabled&&tech.length?'DeviceCMYK':null,
   requiredRIPCondition:enabled?'印厂须保留 DeviceCMYK 数值（设备 CMYK 输入/默认 ICC 与本次输出 ICC 一致，或经核验的保数分色），不得二次转换或强制叠印。白色零墨仅露出承印材料，无白墨。':'按已选择 ICC 转换所有图文，包括编码。',
   limitations:enabled?['仅原生生成编码（含旧组合）受影响；普通文字、图形、图片和渐变仍由 LittleCMS 转换。','条码/二维码及可读标签、框线直接 process 100% K；原组合分隔线 17% K；技术区域白底为零墨四色挖空。','保守检查后层对象的绘制包围盒；无法可靠确认无遮挡时阻止，绝不自动改层序。','实物需核验纸白、墨扩、印刷套准、反差与物理扫码质量；不提供 ISO/GS1 等级或印厂认证。']:['编码也经 ICC 转换，可能含 CMY 彩墨。须核验套准及物理扫码。']
  };
 }
 return{enabled,byId,note,classify,finish};
}
