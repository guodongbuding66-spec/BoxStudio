// Optional print typography controls. Values are relative to the authored
// font size, so scaling an object, group, or personal specimen scales geometry
// naturally. Omitted fields keep prior V76/V79 appearance and saved schema.
export const RICH_ADVANCED_KEYS_V92=Object.freeze(['trackingV92','baselineV92','scriptV92']);
export function validateAdvancedRunV92(r){
 if(r.trackingV92!==undefined&&(!Number.isInteger(r.trackingV92)||r.trackingV92< -500||r.trackingV92>1000))throw Error('片段字距须为 -500–1000（1/1000 em）。');
 if(r.baselineV92!==undefined&&(!Number.isInteger(r.baselineV92)||r.baselineV92< -1000||r.baselineV92>1000))throw Error('片段基线偏移须为 -1000–1000（1/1000 em）。');
 if(r.scriptV92!==undefined&&!['normal','super','sub'].includes(r.scriptV92))throw Error('上下标选项无效。');
 return r;
}
export function validateParagraphV92(s){
 if(s.paragraphSpacingV92!==undefined&&(!Number.isInteger(s.paragraphSpacingV92)||s.paragraphSpacingV92<0||s.paragraphSpacingV92>300))throw Error('额外段间距须为 0–300% 基准字号。');
 return s;
}
export function advancedTypographyV92(el,s=el?.textStyleV76||{}){
 return Boolean(s.paragraphSpacingV92||(el?.textRunsV77||[]).some(r=>r.trackingV92!==undefined||r.baselineV92||r.scriptV92&&r.scriptV92!=='normal'));
}
export function effectiveTypographyV92(style,baseLetterSpacing=0){
 validateAdvancedRunV92(style);
 const nominalSize=Number(style.fontSize),script=style.scriptV92||'normal',scale=script==='normal'?1:.66,fontSize=nominalSize*scale;
 const baselineShiftMm=nominalSize*((style.baselineV92||0)/1000+(script==='super'?.35:script==='sub'?-.22:0));
 const trackingMm=style.trackingV92===undefined?baseLetterSpacing:fontSize*style.trackingV92/1000;
 return{nominalSize,fontSize,baselineShiftMm,trackingMm,script};
}
let segmenter;
export function graphemeRangesV92(text){
 text=String(text);if(typeof Intl.Segmenter==='function'){segmenter??=new Intl.Segmenter('und',{granularity:'grapheme'});return Array.from(segmenter.segment(text),v=>({start:v.index,end:v.index+v.segment.length,text:v.segment}));}
 let i=0;return[...text].map(c=>{const start=i;i+=c.length;return{start,end:i,text:c};});
}
export function expandGraphemeRangeV92(text,start,end){
 if(end<=start)return{start,end};
 for(const g of graphemeRangesV92(text)){if(start>g.start&&start<g.end)start=g.start;if(end>g.start&&end<g.end)end=g.end;}
 return{start,end};
}
export function normalizeAdvancedTextV92(text,el){
 const source=String(text);if(!source.includes('\r'))return{text:source,el};
 const offsets=new Array(source.length+1);let out='';for(let i=0;i<source.length;i++){offsets[i]=out.length;if(source[i]==='\r'){out+='\n';if(source[i+1]==='\n'){offsets[i+1]=out.length;i++;}}else out+=source[i];}offsets[source.length]=out.length;
 const runs=(el.textRunsV77||[]).map(r=>({...r,start:offsets[r.start],end:offsets[r.end]})).filter(r=>r.end>r.start);
 return{text:out,el:{...el,textRunsV77:runs}};
}
