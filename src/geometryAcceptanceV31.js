import {boxInkLineV105,lineEndpointsV105} from './boxLegacyPrintV105.js';
import {handlingPrimitivesV73} from './handlingSymbolsV72.js';
import {PERSONAL_HANDLING_TYPE_V96} from './personalHandlingIconsV96.js';
import { generateGeometry, resolveElementRect, uniqueLines } from './geometry.js';
import { flattenCurves } from './importDieline.js';
import { isPackageNoticeVisible, renderTemplate } from './variables.js';
import { vectorTextRects } from './vectorText.js';

const PT=72/25.4;
const num=(v,d=0)=>{const n=Number(v);return Number.isFinite(n)?n:d};
const dist=(a,b)=>Math.max(...Object.keys(a).map(k=>Math.abs(num(a[k])-num(b[k]))));
function nearest(expected,candidates,keys){let best=null;for(const c of candidates){const e={},a={};for(const k of keys){e[k]=expected[k];a[k]=c[k];}const error=dist(e,a);if(!best||error<best.error)best={candidate:c,error};}return best;}
function sampleKeyRects(rects=[]){if(rects.length<=3)return rects;return[rects[0],rects[Math.floor(rects.length/2)],rects.at(-1)];}

// Native handling paths are read back from their isolated PDF scope.
// Acceptance compares geometry and paint support rather than the historical
// placeholder rectangle; no missing pictogram or arbitrary same-name shape
// can pass by simply omitting its old probe.
const strokeCap={butt:0,round:1,square:2},strokeJoin={miter:0,round:1,bevel:2};
const privatePaintKeyV97=c=>!c||c==='#000000'?'k:1':c==='#ffffff'?'k:0':'rgb:'+c;
function rgbReadbackKeyV97(tokens){
 const v=tokens.map(Number);if(v.some(n=>!Number.isFinite(n)||n<0||n>1||Math.abs(n-Math.round(n*255)/255)>0.0000051))return null;
 return'rgb:#'+v.map(n=>Math.round(n*255).toString(16).padStart(2,'0')).join('');
}

const pdfRoundV98=n=>+n.toFixed(5);
function expectedIconV95(el,x,y,pageH){
 const w=Number(el.w),h=Number(el.h),size=Math.min(w,h),cx=w/2,cy=h/2,rotation=Number(el.r??0),angle=rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 if(![w,h,angle,x,y].every(Number.isFinite)||size<=0)throw Error('Invalid native handling geometry');
 return handlingPrimitivesV73(el).map(p=>{
  const ops=p.ops.map(([op,...v])=>[op,...v.map((n,i)=>{const px=(w-size)/2+v[i-i%2]*size,py=(h-size)/2+v[i-i%2+1]*size;return i%2?y+cy+(px-cx)*s+(py-cy)*c:x+cx+(px-cx)*c-(py-cy)*s;})]);
  // Independently calculate the exact final PDF coordinate grid for private
  // paths. The previous generic 0.2mm cross-file tolerance is not permission
  // to reuse a stale icon after a precise path edit. Native coordinates and
  // widths serialize at five decimal point units; compare those literal
  // operands in order, while retaining actual mm error for diagnostics.
  const exactPrivate=el.icon===PERSONAL_HANDLING_TYPE_V96;
  const rawPdfOps=exactPrivate?p.ops.map(([op,...v])=>{
   const local=v.map((n,i)=>(i%2?(h-size)/2:(w-size)/2)+n*size);
   const points=rotation%360!==0?local.map((n,i)=>i%2?cy+(local[i-1]-cx)*s+(n-cy)*c:cx+(n-cx)*c-(local[i+1]-cy)*s):local;
   return[op,...points.map((n,i)=>pdfRoundV98((i%2?pageH-y-n:x+n)*PT))];
  }):null;
  return{width:p.stroke*size,rawPdfWidth:pdfRoundV98(p.stroke*size*PT),rawPdfMiter:pdfRoundV98(p.miter??10),rawPdfOps,cap:strokeCap[p.cap]??0,join:strokeJoin[p.join]??0,miter:p.miter??10,fillPaint:privatePaintKeyV97(p.fillColor),strokePaint:privatePaintKeyV97(p.strokeColor),ops,paint:p.fill?(p.stroke?(p.rule==='evenodd'?'B*':'B'):(p.rule==='evenodd'?'f*':'f')):'S'};
 });
}
function extractNativeIconsV95(text,pageH){
 const scopes=[],matches=text.matchAll(/(?:^|\n)q 0 0 0 1 K 0 0 0 1 k \[\] 0 d\r?\n([\s\S]*?)\r?\nQ(?=\r?\n|$)/g);
 const numeric=/^-?\d+(?:\.\d+)?$/;
 for(const m of matches){
  const paths=[];let path=null,valid=true,fillPaint='k:1',strokePaint='k:1',miter=10;
  for(const line of m[1].split(/\r?\n/)){
   const t=line.trim().split(/\s+/),last=t.at(-1);
   // Private SVG snapshots explicitly encode opaque white/black fill and
   // stroke and miter. A different color cannot be accepted as the same shape.
   if(!path&&t.length===10&&t[4]==='K'&&t[9]==='k'&&[0,1,2,5,6,7].every(i=>t[i]==='0')&&['0','1'].includes(t[3])&&['0','1'].includes(t[8])){strokePaint='k:'+t[3];fillPaint='k:'+t[8];continue;}
   if(!path&&t.length===5&&['K','k'].includes(last)&&[0,1,2].every(i=>t[i]==='0')&&['0','1'].includes(t[3])){if(last==='K')strokePaint='k:'+t[3];else fillPaint='k:'+t[3];continue;}
   if(!path&&t.length===4&&['RG','rg'].includes(last)&&t.slice(0,-1).every(v=>numeric.test(v))){const paint=rgbReadbackKeyV97(t.slice(0,-1));if(!paint){valid=false;break;}if(last==='RG')strokePaint=paint;else fillPaint=paint;continue;}
   if(!path&&t.length===2&&last==='M'&&numeric.test(t[0])&&Number(t[0])>=1&&Number(t[0])<=20){miter=Number(t[0]);continue;}
   if(t.length===6&&t[1]==='w'&&t[3]==='J'&&t[5]==='j'&&[t[0],t[2],t[4]].every(v=>numeric.test(v))&&!path&&Number(t[0])>=0&&[0,1,2].includes(Number(t[2]))&&[0,1,2].includes(Number(t[4]))){path={width:Number(t[0])/PT,cap:Number(t[2]),join:Number(t[4]),miter,fillPaint,strokePaint,rawPdfWidth:Number(t[0]),rawPdfMiter:miter,rawPdfOps:[],ops:[]};continue;}
   if(!path){valid=false;break;}
   if(['f','f*','B','B*','S'].includes(last)&&t.length===1&&path.ops.length){path.paint=last;paths.push(path);path=null;continue;}
   if(last==='h'&&t.length===1){path.ops.push(['Z']);path.rawPdfOps.push(['Z']);continue;}
   const op={m:'M',l:'L',c:'C'}[last],arity={m:2,l:2,c:6}[last];
   if(!op||t.length!==arity+1||!t.slice(0,-1).every(v=>numeric.test(v))){valid=false;break;}
   path.rawPdfOps.push([op,...t.slice(0,-1).map(Number)]);
   path.ops.push([op,...t.slice(0,-1).map((v,i)=>i%2?pageH-Number(v)/PT:Number(v)/PT)]);
  }
  scopes.push(valid&&!path&&paths.length?paths:null);
 }
 return scopes;
}
function iconErrorV95(expected,actual,exactPrivate=false){
 if(!actual||expected.length!==actual.length)return Infinity;let error=0;
 for(let i=0;i<expected.length;i++){const a=expected[i],b=actual[i];if(a.cap!==b.cap||a.join!==b.join||a.paint!==b.paint||a.ops.length!==b.ops.length||Math.abs(a.miter-b.miter)>1e-5||a.fillPaint!==b.fillPaint||a.strokePaint!==b.strokePaint)return Infinity;if(exactPrivate&&(a.rawPdfWidth!==b.rawPdfWidth||a.rawPdfMiter!==b.rawPdfMiter||a.rawPdfOps.length!==b.rawPdfOps.length))return Infinity;error=Math.max(error,Math.abs(a.width-b.width));
  for(let j=0;j<a.ops.length;j++){const e=a.ops[j],p=b.ops[j];if(e[0]!==p[0]||e.length!==p.length)return Infinity;for(let k=1;k<e.length;k++){if(exactPrivate&&a.rawPdfOps[j][k]!==b.rawPdfOps[j][k])return Infinity;error=Math.max(error,Math.abs(e[k]-p[k]));}}
 }
 return error;
}

export function extractPdfGeometryV31(bytes,pageHeightMm){const text=new TextDecoder().decode(bytes),rects=[],lines=[],texts=[];let m;const media=/\/MediaBox\s*\[\s*0\s+0\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\]/.exec(text);const page=media?{w:num(media[1])/PT,h:num(media[2])/PT}:{w:NaN,h:NaN};const rr=/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+re\s+([fS])\b/g;while((m=rr.exec(text))){const x=num(m[1])/PT,yb=num(m[2])/PT,w=num(m[3])/PT,h=num(m[4])/PT;rects.push({x,y:num(pageHeightMm)-yb-h,w,h,paint:m[5]});}const lr=/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+m\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+l\s+S\b/g;while((m=lr.exec(text)))lines.push({x1:num(m[1])/PT,y1:num(pageHeightMm)-num(m[2])/PT,x2:num(m[3])/PT,y2:num(pageHeightMm)-num(m[4])/PT});const tr=/BT\s+\/F\d+\s+(-?\d+(?:\.\d+)?)\s+Tf\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+Td\s*\(/g;while((m=tr.exec(text)))texts.push({sizeMm:num(m[1])/PT,x:num(m[2])/PT,baselineY:num(pageHeightMm)-num(m[3])/PT});return{page,rects,lines,texts,text,icons:extractNativeIconsV95(text,pageHeightMm)};}

export function previewGeometryProbesV31(state){
  const geo=generateGeometry(state.structure),visible=(state.elements||[]).filter(e=>!(e.type==='notice'&&!isPackageNoticeVisible(state.variables||{}))),rects=[],texts=[],outlineRects=[],lines=[],rotations=[],icons=[];
  let outlinedTextVerified=0,ttfOutlineBlocked=0;
  const outline=Boolean(state.exportOptions?.outlineText),fontMode=String(state.exportOptions?.fontMode||'technical');
  for(const el of visible){
    const rr=resolveElementRect(el,geo),x=rr.absX,y=rr.absY,rotation=num(el.r);
    if(el.type==='icon'){if(!el.hidden&&!state.hiddenGroups?.marks)icons.push({id:el.id,exactPrivate:el.icon===PERSONAL_HANDLING_TYPE_V96,paths:expectedIconV95(el,x,y,geo.height)});continue;}
    if(Math.abs(rotation)>.001&&!boxInkLineV105(state,el))rotations.push({id:el.id,rotation});
    if(['barcode-qr-group','shape'].includes(el.type))rects.push({id:el.id,x,y,w:num(el.w),h:num(el.h),kind:el.type});
    else if(['text','notice'].includes(el.type)&&!outline)texts.push({id:el.id,x:x+3,baselineY:y+num(el.fontSize,4.5)*1.15,sizeMm:Math.max(3,num(el.fontSize,4.5)*PT)/PT});
    else if(['text','notice'].includes(el.type)&&outline){
      if(fontMode==='technical'){
        const content=renderTemplate(el.template||'',state.variables||{}),glyphRects=vectorTextRects(content,x+3,y,num(el.fontSize,4.5),{bold:Boolean(el.bold)}),samples=sampleKeyRects(glyphRects);
        samples.forEach((r,i)=>outlineRects.push({id:`${el.id}-outline-${i+1}`,elementId:el.id,x:r.x,y:r.y,w:r.w,h:r.h,kind:'outlined-text-keypoint'}));outlinedTextVerified++;
      }else ttfOutlineBlocked++;
    }else if(boxInkLineV105(state,el))lines.push({id:el.id,...lineEndpointsV105(el,x,y),kind:'artwork-line'});
    else if(el.type==='line')lines.push({id:el.id,x1:x,y1:y,x2:x+num(el.w),y2:y+num(el.h),kind:'artwork-line'});
  }
  const dielineSets=[['CUT',geo.cutLines,geo.cutCurves],['CREASE',geo.creaseLines,geo.creaseCurves],['PERF',geo.perfLines,geo.perfCurves],['GLUE',geo.glueLines,geo.glueCurves]];for(const [kind,raw,curves] of dielineSets)for(const l of uniqueLines([...(raw||[]),...flattenCurves(curves||[],32)]))lines.push({id:`${kind}-${lines.length}`,x1:num(l.x1),y1:num(l.y1),x2:num(l.x2),y2:num(l.y2),kind});
  return{geo,page:{w:geo.width,h:geo.height},rects,texts,outlineRects,lines,rotations,icons,crossPanelExcluded:visible.filter(e=>e.type==='cross-panel-artwork').length,outlinedTextVerified,ttfOutlineBlocked};
}

function lineError(a,b){const direct=Math.max(Math.abs(a.x1-b.x1),Math.abs(a.y1-b.y1),Math.abs(a.x2-b.x2),Math.abs(a.y2-b.y2)),reverse=Math.max(Math.abs(a.x1-b.x2),Math.abs(a.y1-b.y2),Math.abs(a.x2-b.x1),Math.abs(a.y2-b.y1));return Math.min(direct,reverse);}
function nearestLine(expected,candidates){let best=null;for(const c of candidates){const error=lineError(expected,c);if(!best||error<best.error)best={candidate:c,error};}return best;}

export function geometryAcceptanceFromProductionPdfV31(state,pdfBytes,{toleranceMm=.2}={}){
  const preview=previewGeometryProbesV31(state),pdf=extractPdfGeometryV31(pdfBytes,preview.geo.height),checks=[];const add=(id,kind,error,detail='')=>checks.push({id,kind,error,ok:Number.isFinite(error)&&error<=toleranceMm,detail});
  add('page','page',Math.max(Math.abs(preview.page.w-pdf.page.w),Math.abs(preview.page.h-pdf.page.h)),`${preview.page.w.toFixed(3)}×${preview.page.h.toFixed(3)} mm`);
  for(const r of preview.rotations)add(`rotation-${r.id}`,'rotation',Infinity,`${r.id} rotation ${r.rotation}° is not represented by the current Production PDF serializer; fail-closed.`);
  const unused=new Set(pdf.icons.map((_,i)=>i));
  if(preview.icons.length||pdf.icons.length)add('native-handling-count','icon-count',preview.icons.length===pdf.icons.length?0:Infinity,preview.icons.length+' expected / '+pdf.icons.length+' native scopes');
  for(const icon of preview.icons){let best=-1,error=Infinity;for(const i of unused){const e=iconErrorV95(icon.paths,pdf.icons[i],icon.exactPrivate);if(e<error){best=i;error=e;}}if(best>=0)unused.delete(best);add(icon.id,'native-handling-path',error,best>=0?icon.paths.length+' painted paths / all native endpoints, controls, stroke and paint checked'+(icon.exactPrivate?' / exact private PDF grid and paint order':''):'No native handling geometry match');}
  const strokeRects=pdf.rects.filter(r=>r.paint==='S'),fillRects=pdf.rects.filter(r=>r.paint==='f');
  for(const p of preview.rects){const hit=nearest(p,strokeRects,['x','y','w','h']);add(p.id,p.kind,hit?.error??Infinity,hit?`PDF ${hit.candidate.x.toFixed(3)},${hit.candidate.y.toFixed(3)} ${hit.candidate.w.toFixed(3)}×${hit.candidate.h.toFixed(3)}`:'No stroked rect match');}
  for(const p of preview.texts){const hit=nearest(p,pdf.texts,['x','baselineY','sizeMm']);add(p.id,'text-anchor',hit?.error??Infinity,hit?`PDF anchor ${hit.candidate.x.toFixed(3)},${hit.candidate.baselineY.toFixed(3)} mm`:'No text anchor match');}
  for(const p of preview.outlineRects){const hit=nearest(p,fillRects,['x','y','w','h']);add(p.id,p.kind,hit?.error??Infinity,hit?`PDF outlined glyph key rect ${hit.candidate.x.toFixed(3)},${hit.candidate.y.toFixed(3)} ${hit.candidate.w.toFixed(3)}×${hit.candidate.h.toFixed(3)}`:'No outlined glyph key rect match');}
  if(preview.ttfOutlineBlocked)add('ttf-outline-readback','outlined-text',Infinity,`${preview.ttfOutlineBlocked} TTF outlined text element(s) cannot yet be independently read back as glyph paths; Production is blocked instead of silently excluding them.`);
  for(const p of preview.lines){const hit=nearestLine(p,pdf.lines);add(p.id,p.kind,hit?.error??Infinity,hit?`PDF line error ${hit.error.toFixed(4)} mm`:'No line match');}
  const failed=checks.filter(x=>!x.ok),maxError=checks.reduce((m,x)=>Number.isFinite(x.error)?Math.max(m,x.error):Infinity,0);return{ok:failed.length===0,toleranceMm,maxErrorMm:maxError,probeCount:checks.length,failedCount:failed.length,checks,failed,crossPanelExcluded:preview.crossPanelExcluded,outlinedTextVerified:preview.outlinedTextVerified,ttfOutlineBlocked:preview.ttfOutlineBlocked,note:'Compares Preview mm geometry with coordinates parsed from the final Production PDF. Technical outlined text is measured from final PDF glyph paint rectangles. Native handling paths are verified with all endpoints, cubic controls, stroke, paint and count; private icons also match exact encoded PDF coordinate/stroke/miter grid and paint order. Unsupported rotation and unverified TTF outline paths fail closed.'};
}
