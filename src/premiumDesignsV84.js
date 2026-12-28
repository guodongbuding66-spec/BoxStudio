import {createIndustryProjectV79} from './industryTemplatesV79.js';
import {fitPolygonTemplateV80} from './templateFitV80.js';
import {generateGeometry} from './geometry.js';
import {textStyleV76} from './textLayoutV76.js';

// Original design collection: named visual systems rather than recolored copies.
// Product descriptions and dimensions are sample briefs; users retain editable objects.
const briefs=[
 ['山窗','MOUNTAIN LEAF','food','春山茶礼','leaf','drawer-box',[210,120,55],'#F5F0E3','#50745D','#243E30','editorial'],
 ['昼白','DAYLIGHT','care','柔肤洁净皂','droplet','straight-tuck-end',[100,65,150],'#F2E7DF','#A96B5F','#452C29','seal'],
 ['深烘','EMBER ROAST','food','精品咖啡豆','coffee','auto-lock-bottom',[125,85,190],'#29251F','#C8A575','#F9F0DD','ribbon'],
 ['星棱','FACET','gift','轻奢首饰盒','gem','lid-base-box',[120,120,65],'#E8E5EF','#737298','#25253E','seal'],
 ['木语','SILENT WOOD','care','木质香氛','flower','reverse-tuck-end',[100,70,180],'#2C4039','#C2B083','#FFF3D9','editorial'],
 ['素器','OBJECT NO. 01','home','日用陶瓷','cup-soda','fefco-0427',[240,190,100],'#EBDFD0','#AC7454','#4D352B','ribbon'],
 ['字间','TYPE SPACE','office','书写文具套装','book-open','sleeve-carton',[180,125,45],'#E8EDF2','#516C91','#26384F','editorial'],
 ['速序','PULSE FORM','electronics','高速连接配件','plug','drawer-box',[170,110,50],'#122334','#68AAC2','#F0F7F9','technical'],
 ['光微','LUMEN LAB','electronics','便携摄影配件','camera','roll-end-lid-base-box',[200,150,85],'#E8EAE6','#4A6E6D','#263E3E','technical'],
 ['工研','FIELD STANDARD','hardware','五金工具套装','hammer','roll-lock-mailer',[280,150,60],'#EFE4CF','#8C5C2D','#41301D','technical'],
 ['月光','MOON NOTES','gift','季节礼物','gem','full-depth-lid-box',[205,155,70],'#3F3654','#D2B4A0','#FFF4E9','seal'],
 ['循环','RE:PAPER','shipping','环保邮寄包装','package','mailer-150010',[260,180,80],'#E5DAC1','#536A42','#2F3F25','ribbon']
];
export const PREMIUM_DESIGNS_V84=Object.freeze(briefs.map(([brandZh,brand,category,product,asset,recommendedTemplate,dims,background,accent,foreground,composition],i)=>Object.freeze({id:`premium-v84-${i}`,name:`${brandZh} · ${product}`,brand,brandZh,category,product,subtitle:product,series:'原创精选设计',variant:i,sku:`STUDIO-${String(i+1).padStart(2,'0')}`,background,accent,foreground,asset,composition,layout:({editorial:'frame',seal:'arch',technical:'band',ribbon:'diagonal'})[composition],sizeFactor:1,recommendedTemplate,dimensions:Object.freeze({length:dims[0],width:dims[1],height:dims[2]}),featuredV84:true})));
const poly=(id,panelId,fillColor,points)=>({id:`v84-${id}-${panelId}`,panelId,type:'production-polygon',group:'artwork',fillColor,points,zIndex:0});
function updateText(el,{x,y,w,h,fontSize,fontId='noto-sc-full',color,align='left',bold=false}){if(!el)return;Object.assign(el,{x,y,w,h:Math.max(h,fontSize*1.25),fontSize,fontIdV74:fontId,fontWeightV79:bold?700:400,bold,textStyleV76:textStyleV76({color,align,verticalAlign:'center',wrap:true,lineHeight:1.05}),zIndex:3});}
const circle=(cx,cy,r)=>Array.from({length:48},(_,i)=>[cx+Math.cos(i*Math.PI/24)*r,cy+Math.sin(i*Math.PI/24)*r]);
export function createPremiumDesignV84(current,preset,{templateId,title}={}){
 const chosen=templateId||preset.recommendedTemplate,next=createIndustryProjectV79(current,preset,{templateId:chosen,title,dimensions:chosen===preset.recommendedTemplate?preset.dimensions:undefined});
 const geo=generateGeometry(next.structure),brand=next.elements.find(e=>e.name==='品牌'),panel=geo.panelMap[brand?.panelId];
 // Every printed panel retains legible foreground; only the focus panel receives
 // the editorial composition. Irregular geometry uses the existing safe clipping.
 for(const e of next.elements.filter(e=>e.type==='text'))e.textStyleV76=textStyleV76({...e.textStyleV76,color:preset.foreground});
 if(!brand||!panel||panel.w<36||panel.h<34)return fitPolygonTemplateV80(next);
 const id=panel.id,els=next.elements.filter(e=>e.panelId===id),series=els.find(e=>e.name==='系列'),product=els.find(e=>e.name==='品名'),spec=els.find(e=>e.name==='规格'),asset=els.find(e=>e.assetIdV74),w=panel.w,h=panel.h,m=Math.max(4,Math.min(8,w*.07,h*.08)),innerW=w-2*m,fs=Math.max(2.2,Math.min(12,innerW/8,h*.105)),small=Math.max(1.2,fs*.48),{foreground:fg,accent,composition}=preset;
 next.elements=next.elements.filter(e=>e.id!=='v79-band-'+id);
 const text=(el,x,y,ww,hh,fontSize,opts={})=>updateText(el,{x,y,w:ww,h:hh,fontSize,color:fg,...opts});
 const a=(x,y,s,color=accent)=>{if(!asset)return;Object.assign(asset,{x,y,w:s,h:s,fillColor:color,zIndex:2,preserveColorsV79:false});};
 const box=(key,x,y,ww,hh,color)=>next.elements.push(poly(key,id,color,[[x,y],[x+ww,y],[x+ww,y+hh],[x,y+hh]]));
 if(composition==='editorial'){
  box('left-rule',m,h*.12,Math.max(.7,w*.009),h*.74,accent);const x=m+Math.max(3,w*.025),tw=w-x-m,sz=Math.min(w*.24,h*.30);
  text(series,x,h*.13,tw,h*.10,small,{fontId:'lato',bold:true});text(brand,x,h*.25,tw,h*.23,fs*1.16,{fontId:'noto-serif-full',bold:true});text(product,x,h*.57,tw*.63,h*.16,fs*.73);text(spec,x,h*.80,tw,h*.11,small);a(w-m-sz,h*.58,sz);box('rule-footer',x,h*.52,tw,Math.max(.55,h*.007),accent);
 }else if(composition==='seal'){
  const cx=w/2,cy=h*.41,r=Math.min(w*.17,h*.15);next.elements.push(poly('medallion',id,accent,circle(cx,cy,r)));const sz=r*1.12;a(cx-sz/2,cy-sz/2,sz,'#FFFFFF');text(series,m,h*.09,innerW,h*.10,small,{align:'center',fontId:'lato',bold:true});text(brand,m,h*.59,innerW,h*.18,fs,{align:'center',fontId:'noto-serif-full',bold:true});text(product,m,h*.77,innerW,h*.10,fs*.57,{align:'center'});text(spec,m,h*.89,innerW,h*.08,small*.85,{align:'center'});
 }else if(composition==='technical'){
  box('top-rule',0,0,w,h*.06,accent);box('bottom-rule',0,h*.91,w,h*.09,accent);const sz=Math.min(w*.22,h*.27);text(series,m,h*.12,innerW,h*.10,small,{fontId:'lato',bold:true});text(brand,m,h*.25,innerW*.7,h*.25,fs*1.12,{bold:true});text(product,m,h*.60,innerW,h*.16,fs*.72,{bold:true});text(spec,m,h*.80,innerW,h*.10,small);a(w-m-sz,h*.27,sz);box('data-rule',m,h*.55,innerW,Math.max(.65,h*.008),accent);
 }else{
  next.elements.push(poly('corner',id,accent,[[w*.73,0],[w,0],[w,h*.26]]));box('baseline',0,h*.92,w,h*.08,accent);const sz=Math.min(w*.29,h*.30);text(series,m,h*.11,innerW*.78,h*.10,small,{fontId:'lato',bold:true});text(brand,m,h*.25,innerW,h*.22,fs*1.13,{fontId:'noto-serif-full',bold:true});text(product,m,h*.63,innerW*.64,h*.17,fs*.73,{bold:true});text(spec,m,h*.84,innerW,h*.075,small*.9);a(w-m-sz,h*.53,sz);
 }
 return fitPolygonTemplateV80(next);
}
