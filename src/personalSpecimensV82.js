import {FONT_IDS_V79,fontFaceKeyV79,fontWeightV79} from './fontCatalogV79.js';
import {validateRichRunsV77} from './richTextLayoutV77.js';
import {textStyleV76} from './textLayoutV76.js';
import {artworkPrimitivesV74} from './artworkLibraryV74.js';
import {patternSettingsV76} from './patternLibraryV76.js';
import {advancedTextSpecimenV92} from './textPresetsV92.js';
import {RICH_ADVANCED_KEYS_V92} from './typographyV92.js';
const KEY='boxstudio-personal-specimens-v82';
const finite=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,structuredClone(o[k])]));
const raster=s=>typeof s==='string'&&s.length<=2_400_000&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(s);
export function specimenV82(e){
  if(!e||!finite(e.w,4,1500)||!finite(e.h,4,1500))throw Error('请选择可复用的文字、矢量、底纹或图片。');
  const base={w:e.w,h:e.h,type:e.type};
  if(e.type==='text'||e.type==='notice'){
    if(typeof e.template!=='string'||!e.template.trim()||e.template.length>3000||!finite(e.fontSize,1,80))throw Error('文字内容或字号超出预设范围。');
    const style=textStyleV76(pick(e.textStyleV76||{},[...Object.keys(textStyleV76()),'paragraphSpacingV92']));
    const font=e.fontIdV74||'sans-sc',weight=fontWeightV79(e);
    if(!FONT_IDS_V79.has(font))throw Error('文字字体不在当前字体库中。');
    fontFaceKeyV79(font,weight,style);
    const runs=validateRichRunsV77((e.textRunsV77||[]).map(r=>pick(r,['start','end','fontId','fontWeightV79','fontSize','color','bold','italic','underline','strike',...RICH_ADVANCED_KEYS_V92])),e.template);
    return {...base,type:'text',template:e.template,fontIdV74:font,fontWeightV79:weight,fontSize:e.fontSize,bold:weight>=700,textStyleV76:style,textRunsV77:runs};
  }
  if(e.type==='shape'&&(e.assetIdV74||e.patternIdV76)){
    const obj={...base,...pick(e,['assetIdV74','preserveColorsV79','paletteV79','fillColor','patternIdV76','tileSizeV76','backgroundV76'])};
    if(obj.assetIdV74)artworkPrimitivesV74(obj);else patternSettingsV76(obj);
    if(typeof e.attributionV79==='string')obj.attributionV79=e.attributionV79.slice(0,1500);
    return obj;
  }
  if(e.type==='image'){
    if(!raster(e.src)||e.pdfSrc&&!raster(e.pdfSrc))throw Error('仅支持小于 2.4 MB 的本地内嵌 PNG、JPG 或 WebP 素材。');
    if(!['contain','cover','stretch',undefined].includes(e.fit)||!finite(e.opacity??1,0,1))throw Error('图片参数无效。');
    const obj={...base,...pick(e,['src','pdfSrc','pixelWidth','pixelHeight','fit','opacity','pdfMatte','pdfTransparencyFlattened']),mime:e.src.slice(5,e.src.indexOf(';'))};
    if(typeof e.attributionV79==='string')obj.attributionV79=e.attributionV79.slice(0,1500);
    return obj;
  }
  throw Error('请选择文字、图库矢量、底纹或内嵌图片。');
}
export function readShelfV82(storage){
  const raw=storage.getItem(KEY);if(!raw)return [];
  let arr;try{arr=JSON.parse(raw);}catch{throw Error('本地素材库损坏，未覆盖已有收藏。');}
  if(!Array.isArray(arr)||arr.length>60||arr.some(p=>!p||typeof p.id!=='string'||!/^user-[\w-]+$/.test(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>55))throw Error('本地素材库格式无效。');
  return arr.map(p=>({...p,specimen:specimenV82(p.specimen),category:p.specimen.type==='text'?'我的文字':'我的素材'}));
}
export function saveSpecimenV82(storage,name,el,id='user-'+crypto.randomUUID()){
  const clean=String(name||'').trim().slice(0,55);if(!clean)throw Error('请先填写预设名称。');
  const rows=readShelfV82(storage),specimen=specimenV82(el);
  if(rows.length>=60)throw Error('本地素材库最多保存 60 项。');
  const row={id,name:clean,category:specimen.type==='text'?'我的文字':'我的素材',specimen},raw=JSON.stringify([...rows,row]);
  if(raw.length>3_000_000)throw Error('素材库超过 3 MB，请先移除较大的自有图片。');
  storage.setItem(KEY,raw);return row;
}
export function deleteSpecimenV82(storage,id){const rows=readShelfV82(storage);storage.setItem(KEY,JSON.stringify(rows.filter(p=>p.id!==id)));}
export function textSpecimenV82(p,w,h){
  if(p.advancedV92)return advancedTextSpecimenV92(p,w,h);
  const [first,...more]=p.text.split('\n');const fs=Math.max(2.3,Math.min(8,(w-6)/Math.max(12,first.length)*1.45,h/(more.length+2)));
  const base={template:p.text,w,h,fontIdV74:p.font,fontSize:fs,bold:true,textStyleV76:textStyleV76({align:p.align||'center',verticalAlign:'center',color:p.color,lineHeight:p.layout?1.25:1.45}),textRunsV77:[]};
  const titleFirst=p.layout!=='eyebrow';
  if(!titleFirst){base.fontSize=fs*.54;base.bold=false;}
  let cursor=first.length+1;
  more.forEach((line,i)=>{
    const headline=!titleFirst&&i===0;
    const run={start:cursor,end:cursor+line.length,fontId:headline?'serif-sc':'sans-sc',fontSize:Math.max(1,fs*(headline?1.1:(i===0&&p.layout ? .6 : .45))),color:i===0&&p.accent?p.accent:p.color,bold:headline,italic:false,underline:false,strike:false};
    base.textRunsV77.push(run);cursor+=line.length+1;
  });return base;
}
const PREF_KEY='boxstudio-specimen-preferences-v83';
export function readSpecimenPrefsV83(storage){
 try{const o=JSON.parse(storage.getItem(PREF_KEY)||'{}'),clean=rows=>Array.isArray(rows)?Array.from(new Set(rows.filter(v=>typeof v==='string'&&v.length<=100))).slice(0,120):[];return{favorites:clean(o?.favorites),recent:clean(o?.recent)};}catch{return{favorites:[],recent:[]};}
}
export function favoriteSpecimenV83(storage,id){
 const o=readSpecimenPrefsV83(storage);o.favorites=o.favorites.includes(id)?o.favorites.filter(v=>v!==id):[id,...o.favorites].slice(0,120);storage.setItem(PREF_KEY,JSON.stringify(o));return o;
}
export function rememberSpecimenV83(storage,id){
 const o=readSpecimenPrefsV83(storage);o.recent=[id,...o.recent.filter(v=>v!==id)].slice(0,24);storage.setItem(PREF_KEY,JSON.stringify(o));return o;
}
export function fitSpecimenV83(p,frame,{fit=false}={}){
 const aw=frame.w,ah=frame.h;
 if(!Number.isFinite(aw)||!Number.isFinite(ah)||aw<4||ah<4)throw Error('当前印刷面空间不足。');
 if(!p.specimen){
  const w=Math.min(120,aw),h=Math.min(54,ah);if(w<22||h<12)throw Error('当前印刷面太小。');
  return {...textSpecimenV82(p,w,h),type:'text'};
 }
 const e=structuredClone(p.specimen),factor=Math.min(1,aw/e.w,ah/e.h);
 if(factor<1&&!fit)throw Error('预设大于当前印刷面，可启用自动缩小或切换目标面。');
 if(factor<1){
   e.w*=factor;e.h*=factor;
   if(e.w<4||e.h<4)throw Error('缩小后尺寸过小。');
   if(e.type==='text'){
     e.fontSize=Math.max(1,e.fontSize*factor);
     e.textRunsV77=e.textRunsV77.map(r=>({...r,fontSize:Math.max(1,r.fontSize*factor)}));
     e.textStyleV76.letterSpacing*=factor;
   }else if(e.patternIdV76)e.tileSizeV76=Math.max(2,(e.tileSizeV76??24)*factor);
 }
 return specimenV82(e);
}
