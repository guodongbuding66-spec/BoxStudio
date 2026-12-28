// Native nonzero standalone mark rotation. SVG user coordinates are y-down;
// calculate the same center-relative millimetre geometry then invert y for the
// PDF user coordinate system. No rasterization, fake CSS rotation, or fallback.
import {validateMarkRotationV99,markSafeBoundsV99,markBoundsInsideV99} from './markTransformV99.js';
import {markOutlineStrokeV100} from './markOutlineV100.js';
import {getFontV74,fontGlyphIssuesV74} from './fontSystemV74.js';
import {fontWeightV79} from './fontCatalogV79.js';
import {layoutTextV76,textCommandBoundsV76} from './textLayoutV76.js';
import {resolveTextElementV79} from './textResolveV79.js';
import {renderTemplate} from './variables.js';
import {commandsToSvgPath} from './ttfOutline.js';
import {handlingPdfV72} from './handlingSymbolsV72.js';
import {PERSONAL_HANDLING_TYPE_V96} from './personalHandlingIconsV96.js';
const fail=m=>{throw Object.assign(new Error(m),{code:'MARK_ROTATION_PRINT_BLOCKED_V99'});};
const f=n=>+n.toFixed(5),q=n=>+n.toFixed(3);
const numericKeys={M:['x','y'],L:['x','y'],Q:['cx','cy','x','y'],C:['c1x','c1y','c2x','c2y','x','y'],Z:[]};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function assertMarkRotationBoundsV99(el,artboard,{strictZero=false}={}){
 const outline=markOutlineStrokeV100(el),r=validateMarkRotationV99(el);
 if(r||outline||strictZero){const b=markSafeBoundsV99(el);if(!markBoundsInsideV99(b,artboard,{margin:0,tolerance:1e-7}))fail(outline?'实体矩形的完整毫米描边超出唛头画布；请先移动、缩小对象或调整笔宽。':'旋转后完整对象与外沿描边超出唛头画布；请先移动或缩小对象。');}
 return r;
}
// One prepared native outline for SVG and PDF, with variables resolved once
// and the local outline quantized to the same existing SVG mm precision.
export function markRotatedTextLayoutV99(el,variables={}){
 const r=validateMarkRotationV99(el);if(!r||!['text','notice'].includes(el.type)||!el.fontIdV74||!el.textStyleV76)fail('只支持已加载的内置字体原生排版文字旋转。');
 for(const name of [...String(el.template||'').matchAll(/{{\s*(\w+)\s*}}/g)].map(m=>m[1]))if(!String(variables[name]??'').trim())fail('旋转文字变量 '+name+' 未填写。');
 const value=renderTemplate(el.template,variables),resolved=resolveTextElementV79(el,variables),font=getFontV74(resolved.fontIdV74,fontWeightV79(resolved),resolved.textStyleV76);
 if(!font)fail('旋转文字字体尚未准备完成；请等待内置字体加载。');
 const issues=fontGlyphIssuesV74(el,value,variables);if(issues.length)fail(issues[0]);
 const layout=layoutTextV76(font,value,resolved);if(layout.overflow)fail('旋转文字的真实字形超出文字框；请增大框宽高或缩小字号。');
 const raw=layout.paintRuns||[{commands:layout.commands,color:layout.color,fontId:resolved.fontIdV74}],runs=[];
 for(const run of raw){
  if(!/^#[0-9a-f]{6}$/i.test(run.color)||!Array.isArray(run.commands))fail('旋转文字包含不支持的真实字形或颜色。');
  const commands=run.commands.map(c=>{
   if(!c||!Object.hasOwn(numericKeys,c.op)||numericKeys[c.op].some(k=>typeof c[k]!=='number'||!Number.isFinite(c[k])))fail('旋转文字字形不是可验证的原生矢量路径。');
   return{op:c.op,...Object.fromEntries(numericKeys[c.op].map(k=>[k,q(c[k])]))};
  });
  if(!commands.some(c=>c.op!=='Z'))continue;
  const b=textCommandBoundsV76(commands);
  if(b.minX< -1e-7||b.minY< -1e-7||b.maxX>el.w+1e-7||b.maxY>el.h+1e-7)fail('旋转后的原生文字外沿可能超出声明文字框；请调整字号/框尺寸。');
  runs.push({commands,color:run.color.toLowerCase(),fontId:run.fontId||resolved.fontIdV74});
 }
 if(!runs.length)fail('旋转文字尚无可印刷的真实字形。');
 return{runs,value};
}
export function markRotatedTextSvgV99(el,variables={}){
 return markRotatedTextLayoutV99(el,variables).runs.map(run=>'<path data-font-v74="'+esc(run.fontId)+'" d="'+commandsToSvgPath(run.commands)+'" fill="'+run.color+'"/>').join('');
}
function localPdfPoint(el,absX,absY,pageH,pt,px,py){
 const a=(el.r||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),cx=el.w/2,cy=el.h/2;
 const x=absX+cx+(px-cx)*c-(py-cy)*s,y=absY+cy+(px-cx)*s+(py-cy)*c;
 return[f(x*pt),f((pageH-y)*pt)];
}
function textRunPdf(run,toPdf){
 const out=['q',run.color.slice(1).match(/../g).map(v=>f(parseInt(v,16)/255)).join(' ')+' rg'];let cur=null,start=null;
 for(const c of run.commands){
  if(c.op==='M'){cur=start=[c.x,c.y];out.push(toPdf(...cur).join(' ')+' m');}
  else if(c.op==='L'){if(!cur)fail('旋转字形路径必须有起点。');cur=[c.x,c.y];out.push(toPdf(...cur).join(' ')+' l');}
  else if(c.op==='Q'){if(!cur)fail('旋转字形曲线必须有起点。');const a=[cur[0]+2/3*(c.cx-cur[0]),cur[1]+2/3*(c.cy-cur[1])],b=[c.x+2/3*(c.cx-c.x),c.y+2/3*(c.cy-c.y)];cur=[c.x,c.y];out.push([...toPdf(...a),...toPdf(...b),...toPdf(...cur)].join(' ')+' c');}
  else if(c.op==='C'){if(!cur)fail('旋转字形曲线必须有起点。');cur=[c.x,c.y];out.push([...toPdf(c.c1x,c.c1y),...toPdf(c.c2x,c.c2y),...toPdf(...cur)].join(' ')+' c');}
  else if(c.op==='Z'){if(!start)fail('旋转字形路径必须有起点。');out.push('h');cur=[...start];}
 }
 out.push('f','Q');return out;
}
export function markRotatedStandalonePdfV99(el,absX,absY,pageH,pt,variables={}){
 const outline=markOutlineStrokeV100(el),r=validateMarkRotationV99(el);if(!r&&!outline)fail('此原生序列化器仅用于非零角度或明确实体毫米描边。');
 if(![absX,absY,pageH,pt].every(Number.isFinite)||pt<=0)fail('旋转图形 PDF 物理坐标无效。');
 if(el.type==='icon'){
  const cmds=handlingPdfV72(el,absX,absY,pageH,pt);
  // Built-in SVG miter defaults to 4; older direct unrotated PDF used its
  // implicit 10. Only this newly supported standalone rotated route explicitly
  // matches the SVG paint envelope. Personal native paths already carry their
  // saved per-path miter and remain unmodified.
  if(el.icon!==PERSONAL_HANDLING_TYPE_V96)cmds.splice(1,0,'4 M');
  return cmds;
 }
 const toPdf=(x,y)=>localPdfPoint(el,absX,absY,pageH,pt,x,y);
 if(el.type==='shape'){
  const pts=[[0,0],[el.w,0],[el.w,el.h],[0,el.h]],out=['q','0 0 0 1 K [] 0 d',f((outline?.widthMm??.6)*pt)+' w 0 J 0 j 4 M'];
  pts.forEach((v,i)=>out.push(toPdf(...v).join(' ')+(i?' l':' m')));out.push('h','S','Q');return out;
 }
 if(el.type==='text'||el.type==='notice')return markRotatedTextLayoutV99(el,variables).runs.flatMap(run=>textRunPdf(run,toPdf));
 fail('该对象的真实旋转印刷序列化器尚未验证。');
}
