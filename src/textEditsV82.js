import {expandGraphemeRangeV92,graphemeRangesV92,RICH_ADVANCED_KEYS_V92,validateAdvancedRunV92} from './typographyV92.js';
// All offsets in the project are source UTF-16 offsets, not rendered glyph offsets.
const high = c => c >= 0xd800 && c <= 0xdbff;
const low = c => c >= 0xdc00 && c <= 0xdfff;
const split = (s,i) => i>0 && i<s.length && high(s.charCodeAt(i-1)) && low(s.charCodeAt(i));
export function selectionV82(text,start,end){
  start=Math.max(0,Math.min(start,text.length)); end=Math.max(start,Math.min(end,text.length));
  if(split(text,start))start--; if(split(text,end))end++;
  ({start,end}=expandGraphemeRangeV92(text,start,end));
  for(const m of text.matchAll(/{{\s*\w+\s*}}/g)){
    const lo=m.index,hi=lo+m[0].length;
    if(start<hi&&end>lo){start=Math.min(start,lo);end=Math.max(end,hi);}
  }
  return expandGraphemeRangeV92(text,start,end);
}
function spans(styles){
  const runs=[]; let current=null;
  for(let i=0;i<styles.length;i++){
    const value=styles[i];
    if(value===current)continue;
    if(value)runs.push({...value,start:i,end:i+1});
    if(current)runs[runs.length-(value?2:1)].end=i;
    current=value;
  }
  if(current)runs.at(-1).end=styles.length;
  return runs;
}
// A known old selection disambiguates edits to repeated characters; IME,
// paste, autocorrect and programmatic updates fall back to a minimal splice.
export function editRunsV82(before,after,runs,selection=null){
  if(before===after)return runs||[];
  let a=0,b=before.length,c=after.length,matched=false;
  if(selection && Number.isInteger(selection.start) && Number.isInteger(selection.end) &&
       selection.start>=0 && selection.start<=selection.end && selection.end<=b){
    const x=selection.start,y=selection.end,z=after.length-(before.length-y);
    if(z>=x && before.slice(0,x)===after.slice(0,x) && before.slice(y)===after.slice(z)){
      [a,b,c]=[x,y,z];matched=true;
    }
  }
  if(!matched){
    while(a<b && a<c && before[a]===after[a])a++;
    while(b>a && c>a && before[b-1]===after[c-1]){b--;c--;}
  }
  if(split(before,a)||split(after,a))a--;
  if(split(before,b)||split(after,c)){b++;c++;}
  const old=Array(before.length).fill(null);
  for(const r of runs||[])old.fill(r,r.start,r.end);
  // Insertions continue the preceding style; at a run's very start the
  // new content stays outside. Replacing a selection inherits its first style.
  const inherited=b>a?old[a]:(a>0?old[a-1]:null);
  const styles=old.slice(0,a).concat(Array(Math.max(0,c-a)).fill(inherited||null),old.slice(b));
  for(const g of graphemeRangesV92(after))styles.fill(styles[g.start],g.start,g.end);
  for(const m of after.matchAll(/{{\s*\w+\s*}}/g))styles.fill(styles[m.index],m.index,m.index+m[0].length);
  return spans(styles);
}
export function replaceStyleV82(runs,range,newStyle){
  const out=[];
  for(const r of runs||[]){
    if(r.end<=range.start||r.start>=range.end)out.push(r);
    else {if(r.start<range.start)out.push({...r,end:range.start});if(r.end>range.end)out.push({...r,start:range.end});}
  }
  if(newStyle)out.push({...newStyle,...range});
  return out.sort((a,b)=>a.start-b.start);
}
import {FONTS_V79} from './fontCatalogV79.js';
const baseKeys=['fontId','fontWeightV79','fontSize','color','bold','italic','underline','strike'],keys=[...baseKeys,...RICH_ADVANCED_KEYS_V92];
const stylesEqual=(a,b)=>keys.every(k=>a[k]===b[k])&&a.colorLinkV104?.id===b.colorLinkV104?.id&&a.colorLinkV104?.last===b.colorLinkV104?.last&&a.colorLinkV104?.override===b.colorLinkV104?.override;
const fullStyle=(v,base)=>{
 const o={...base,...v};o.fontWeightV79=Number(v.fontWeightV79)||(typeof v.bold==='boolean'?(v.bold?700:400):base.fontWeightV79);
 const available=FONTS_V79.find(f=>f.id===o.fontId)?.weights||[400,700];if(!available.includes(o.fontWeightV79))o.fontWeightV79=available[0];
 o.bold=o.fontWeightV79>=700;
 const out=Object.fromEntries(baseKeys.map(k=>[k,o[k]]));
 const link=v.colorLinkV104||(!Object.hasOwn(v,'color')&&base.colorLinkV104);if(link)out.colorLinkV104={...link};
 if(o.trackingV92!==undefined&&o.trackingV92!==null)out.trackingV92=o.trackingV92;
 if(o.baselineV92!==undefined&&o.baselineV92!==null&&o.baselineV92!==0)out.baselineV92=o.baselineV92;
 if(o.scriptV92!==undefined&&o.scriptV92!==null&&o.scriptV92!=='normal')out.scriptV92=o.scriptV92;
 validateAdvancedRunV92(out);return out;
};
export function patchRichSelectionV83(runs,range,base,patch){
  const out=replaceStyleV82(runs,range),segments=[range.start,range.end];
  for(const r of runs||[])if(r.start<range.end&&r.end>range.start){segments.push(Math.max(r.start,range.start),Math.min(r.end,range.end));}
  const points=Array.from(new Set(segments)).sort((a,b)=>a-b);
  for(let i=1;i<points.length;i++){
    const start=points[i-1],end=points[i],old=(runs||[]).find(r=>r.start<=start&&r.end>=end);
    const before=fullStyle(old||{},base),updated=fullStyle({...before,...patch,...(Object.hasOwn(patch,'bold')&&!Object.hasOwn(patch,'fontWeightV79')?{fontWeightV79:patch.bold?700:400}:{})},base);
    if(before.colorLinkV104&&updated.color.toLowerCase()!==before.color.toLowerCase())updated.colorLinkV104={...before.colorLinkV104,override:true};
    out.push({...updated,start,end});
  }
  const sorted=out.sort((a,b)=>a.start-b.start),merged=[];
  for(const r of sorted){const last=merged.at(-1);if(last&&last.end===r.start&&stylesEqual(fullStyle(last,base),fullStyle(r,base)))merged[merged.length-1]={...last,end:r.end};else merged.push(r);}
  return merged;
}
export function richStylesAtV83(runs,range,base){
 const segments=[range.start,range.end];for(const r of runs||[])if(r.start<range.end&&r.end>range.start)segments.push(Math.max(r.start,range.start),Math.min(r.end,range.end));
 const points=Array.from(new Set(segments)).sort((a,b)=>a-b),styles=points.slice(0,-1).map(a=>fullStyle((runs||[]).find(r=>r.start<=a&&a<r.end)||{},base));
 return {first:styles[0]||fullStyle({},base),mixed:keys.filter(k=>styles.some(s=>s[k]!==styles[0]?.[k]))};
}
