// BoxStudio original single-page, single-piece comparison. No project/storage access.
import {modelGalleryInspectionV107,modelGallerySvgV107} from './modelGalleryV107.js';
const strict=(value,min,max,label)=>{
 if(!['string','number'].includes(typeof value)||String(value).trim()===''||!Number.isFinite(Number(value))||Number(value)<min||Number(value)>max)throw Error(label+'范围为 '+min+'–'+max+' mm。');
 return Number(value);
};
export const COMPARE_DEFAULTS_V111=Object.freeze({length:240,width:160,height:50,sheetW:700,sheetH:500,margin:10,rotate:false});
export function compareInputV111(v){
 const length=strict(v.length,25,2000,'长'),width=strict(v.width,20,2000,'宽'),height=strict(v.height,15,2000,'高'),sheetW=strict(v.sheetW,10,5000,'纸宽'),sheetH=strict(v.sheetH,10,5000,'纸高'),margin=strict(v.margin,0,500,'单边预留');
 if(2*margin>=Math.min(sheetW,sheetH))throw Error('预留后纸张没有可用宽度或高度。');
 if(typeof v.rotate!=='boolean')throw Error('纸纹方向选项无效。');
 return{length,width,height,sheetW,sheetH,margin,rotate:v.rotate};
}
export function pageFitV111(w,h,{sheetW,sheetH,margin,rotate}){
 if(![w,h,sheetW,sheetH,margin].every(Number.isFinite)||Math.min(w,h,sheetW,sheetH)<=0||margin<0||2*margin>=Math.min(sheetW,sheetH)||typeof rotate!=='boolean')throw Error('无效页面或纸张。');
 const u=sheetW-2*margin,v=sheetH-2*margin;
 // Prefer 0 degrees when both fit. State exactly which component is short/surplus.
 const plan=r=>({angle:r?90:0,xLeft:u-(r?h:w),yLeft:v-(r?w:h)});
 const native=plan(false),turned=plan(true),ok=p=>Math.min(p.xLeft,p.yLeft)>=-1e-8;
 const chosen=ok(native)||!rotate?native:ok(turned)?turned:Math.max(-native.xLeft,-native.yLeft)<=Math.max(-turned.xLeft,-turned.yLeft)?native:turned;
 return{...chosen,fits:ok(chosen)};
}
export function compareCandidatesV111(ids,raw){
 if(!Array.isArray(ids)||ids.length<2||ids.length>3||new Set(ids).size!==ids.length)throw Error('对照须选 2–3 个不同的盒型。');
 const v=compareInputV111(raw);return ids.map(id=>{try{
 const m=modelGalleryInspectionV107(id,{length:v.length,width:v.width,height:v.height,sizeType:'manufacturing'}),s=m.state.structure;
 if(s.length!==v.length||s.width!==v.width||s.height!==v.height||s.sizeType!=='manufacturing')throw Error('引擎没有采用输入的制造尺寸。');
 if(!m.check.ok)throw Error('原生刀线需核验 · '+m.check.errors.length+' 项。');
 const w=m.doc.width,h=m.doc.height,fit=pageFitV111(w,h,v);
 const quick=Object.fromEntries(['length','width','height','sizeType','materialId','flute','thickness'].map(k=>[k,s[k]]));
 return{id,ok:true,w,h,panels:m.meshes.panels.length,fit,quick,material:m.paper.name,net:modelGallerySvgV107(m,'2d')};
 }catch(e){return{id,ok:false,error:String(e.message||e)};}});
}
export function compareViewportV111(rows,v){
 const ww=rows.filter(r=>r.ok).map(r=>r.fit.angle?r.h:r.w),hh=rows.filter(r=>r.ok).map(r=>r.fit.angle?r.w:r.h);
 const w=Math.max(v.sheetW,...ww),h=Math.max(v.sheetH,...hh),pad=Math.max(w,h)*.035;
 return[-w/2-pad,-h/2-pad,w+pad*2,h+pad*2];
}
export function compareDiagramV111(row,v,view){
 if(!row.ok)return '';
 const {w,h,fit}=row;
 // Keep original native line 'd' and its coordinates. The outer stage alone gives a common metric scale.
 const net=row.net.replace(/^<svg[^>]*>/,'<g class="v111-native">').replace(/<\/svg>$/,'</g>');
 const rect=(width,height,cl)=>'<rect class="'+cl+'" x="'+(-width/2)+'" y="'+(-height/2)+'" width="'+width+'" height="'+height+'"/>';
 return '<svg class="v111-stage" role="img" aria-label="同尺度整幅刀版与纸张" viewBox="'+view.join(' ')+'">'+rect(v.sheetW,v.sheetH,'v111-stock')+rect(v.sheetW-2*v.margin,v.sheetH-2*v.margin,'v111-live')+'<g transform="rotate('+fit.angle+')">'+rect(w,h,'v111-page')+'<g transform="translate('+(-w/2)+' '+(-h/2)+')">'+net+'</g></g></svg>';
}
