import {TEXT_PRESETS_ALL_V82} from './textPresetsV77.js';
import {textStyleV76} from './textLayoutV76.js';
// Original editorial recipes, composed from the repository's existing licensed
// fonts and editable text. These are placeholders, not actual product claims.
const s=(text,font='lato',scale=1,opts={})=>({text,font,scale,...opts});
const source=[
 ['volume-index','容量计量索引','center',15,'#214948',[
  [s('VOLUME INDEX','mono',.52,{trackingV92:125,color:'#667976'})],
  [s('125','manrope',1.35,{weight:700}),s(' cm','lato',.76),s('3','lato',.76,{scriptV92:'super'})],
  [s('容量 / 规格待确认','sans-sc',.51,{trackingV92:30})]]],
 ['formula-notes','配方符号档案','left',18,'#303953',[
  [s('FORMULA NOTES','mono',.55,{trackingV92:130,color:'#7a6b88'})],
  [s('H','lato',1.13,{weight:700}),s('2','lato',1.13,{scriptV92:'sub'}),s('O  /  CO','lato',1.13,{weight:700}),s('2','lato',1.13,{scriptV92:'sub'})],
  [s('原料说明：待填写','sans-sc',.55)]]],
 ['dimension-card','精密尺寸卡','left',12,'#1e4560',[
  [s('DIMENSION / RECORD','mono',.55,{trackingV92:65})],
  [s('12.0','barlow',1.3,{weight:700}),s(' × ','lato',.65),s('4.5','barlow',1.3,{weight:700}),s(' mm','lato',.6,{baselineV92:100})],
  [s('技术参数 · 需实测','sans-sc',.52,{color:'#5d788b'})]]],
 ['sample-exponent','科学计量卡','right',25,'#273f47',[
  [s('MEASURE  /  03','mono',.54,{trackingV92:90})],
  [s('4 × 10','playfair',1.18,{weight:700}),s('2','playfair',1.18,{scriptV92:'super',color:'#af6640'})],
  [s('样本数值 / 待确认','sans-sc',.52)]]],
 ['batch-variable','变量批次标签','left',15,'#324656',[
  [s('BATCH RECORD','mono',.55,{trackingV92:110})],
  [s('SKU  ','barlow',.75,{weight:700,color:'#8b693c'}),s('{{sku}}','mono',.68,{trackingV92:20,weight:700})],
  [s('日期 / 批次待填写','sans-sc',.52)]]],
 ['edition-number','编号收藏签','center',25,'#563b4c',[
  [s('E D I T I O N','josefin',.58,{trackingV92:130,color:'#8a687a'})],
  [s('No.','playfair',.85,{baselineV92:180}),s(' 027','playfair',1.35,{weight:700})],
  [s('WORKSHOP / ARCHIVE','lato',.5,{trackingV92:90})]]],
 ['field-signature','田野编辑签','left',28,'#345342',[
  [s('F I E L D  N O T E S','lato',.56,{trackingV92:60,color:'#957b51'})],
  [s('山间笔记','serif-sc',1.24,{weight:700,trackingV92:70})],
  [s('STUDIO / 01','mono',.51,{trackingV92:120})]]],
 ['storage-reference','条件说明签','left',12,'#27485c',[
  [s('STORAGE REFERENCE','mono',.52,{trackingV92:90})],
  [s('T = [   ]','barlow',1.22,{weight:700}),s(' °C','lato',.68,{baselineV92:160,color:'#b36e43'})],
  [s('条件以实际说明为准','sans-sc',.52)]]],
 ['paper-meter','纸材定量签','right',20,'#5b4b3c',[
  [s('PAPER / MATERIAL','mono',.53,{trackingV92:90,color:'#8b795e'})],
  [s('120','bitter',1.3,{weight:700}),s(' g/m','lato',.7),s('2','lato',.7,{scriptV92:'super'})],
  [s('纸材 / 批次待填写','sans-sc',.52)]]],
 ['vertical-colophon','竖排纸品题签','center',20,'#35465b',[
  [s('纸上风景','serif-sc',1.08,{trackingV92:70,weight:700})],
  [s('系列 01','sans-sc',.58,{trackingV92:120,color:'#907452'})]],'vertical-rl']
];
export const TEXT_PRESETS_ADVANCED_V92=Object.freeze(source.map(([id,name,align,gap,color,rows,direction='horizontal'])=>Object.freeze({id:'type92-'+id,name,category:'精密排版 · V92',text:rows.map(row=>row.map(v=>v.text).join('')).join('\n'),font:rows[0][0].font,color,advancedV92:{align,gap,color,rows,direction}})));
export const TEXT_PRESETS_ALL_V92=Object.freeze([...TEXT_PRESETS_ALL_V82,...TEXT_PRESETS_ADVANCED_V92]);
const round=n=>Math.round(n*100)/100;
const visualUnits=text=>Array.from(text.replace(/{{\s*sku\s*}}/g,'KF210215US-02PM-001')).reduce((a,c)=>a+(/\p{Script=Han}|[\u3000-\u303f\uff00-\uffef]/u.test(c)?1:c===' '? .34:.7),0);
export function advancedTextSpecimenV92(p,w,h){
 const r=p.advancedV92;if(!r)throw Error('精密文字预设无效。');
 const vertical=r.direction==='vertical-rl',maxLine=Math.max(...r.rows.map(row=>row.reduce((n,q)=>n+q.scale*(q.scriptV92&&q.scriptV92!=='normal' ? .66 : 1)*(visualUnits(q.text)+Math.max(0,q.trackingV92||0)/1000*Array.from(q.text).length),0))),
   cross=r.rows.reduce((n,row)=>n+Math.max(1,...row.map(q=>q.scale))*1.28,0)+Math.max(0,r.rows.length-1)*r.gap/100,fs=round(Math.max(1.8,Math.min(9,(vertical?h-3:w-9)/Math.max(1,maxLine),(vertical?w-9:h-4)/Math.max(1,cross))));
 let at=0;const textRunsV77=[];
 const template=r.rows.map((row,i)=>{if(i)at++;return row.map(q=>{const start=at;at+=q.text.length;const weight=q.weight||400;
  textRunsV77.push({start,end:at,fontId:q.font,fontWeightV79:weight,fontSize:Math.max(1,round(fs*q.scale)),bold:weight>=700,italic:false,underline:false,strike:false,color:q.color||r.color,...(q.trackingV92!==undefined?{trackingV92:q.trackingV92}:{}),...(q.baselineV92!==undefined?{baselineV92:q.baselineV92}:{}),...(q.scriptV92?{scriptV92:q.scriptV92}:{})});return q.text;}).join('');}).join('\n');
 return{template,w,h,fontIdV74:p.font,fontSize:fs,fontWeightV79:400,bold:false,textStyleV76:textStyleV76({align:r.align,direction:r.direction,verticalAlign:'center',color:r.color,lineHeight:1.12,paragraphSpacingV92:r.gap}),textRunsV77};
}
