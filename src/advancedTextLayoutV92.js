// Same glyph outlines, font cache, HarfBuzz and bidi engine as legacy layout;
// only opt-in advanced typography uses this cluster-aware geometry. All
// consumers (SVG, PDFs, native atlas, editable project) share these commands.
import {glyphCommands} from './ttfOutline.js';
import {shapeRunV79,bidiLevelsV79,visualOrderV79} from './shapingV79.js';
import {fontWeightV79} from './fontCatalogV79.js';
import {effectiveTypographyV92,graphemeRangesV92} from './typographyV92.js';
const transform=(commands,fn)=>commands.map(c=>{const n={...c};for(const[a,b]of[['x','y'],['cx','cy'],['c1x','c1y'],['c2x','c2y']])if(a in c)[n[a],n[b]]=fn(c[a],c[b]);return n;});
const rect=(x,y,w,h)=>[{op:'M',x,y},{op:'L',x:x+w,y},{op:'L',x:x+w,y:y+h},{op:'L',x,y:y+h},{op:'Z'}];
const script=c=>/\p{Script=Arabic}/u.test(c)?'arabic':/\p{Script=Devanagari}/u.test(c)?'deva':/\p{Script=Han}|[\u3000-\u303f\uff00-\uffef]/u.test(c)?'han':/\p{Script=Latin}/u.test(c)?'latin':'common';
const invisible=c=>/[\u200c\u200d\u202a-\u202e\u2066-\u2069\n\r\t]/.test(c);
const bounds=commands=>{let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const c of commands)for(const[a,b]of[['x','y'],['cx','cy'],['c1x','c1y'],['c2x','c2y']])if(a in c){minX=Math.min(minX,c[a]);maxX=Math.max(maxX,c[a]);minY=Math.min(minY,c[b]);maxY=Math.max(maxY,c[b]);}return Number.isFinite(minX)?{minX,minY,maxX,maxY,w:maxX-minX,h:maxY-minY}:{minX:0,minY:0,maxX:0,maxY:0,w:0,h:0};};
export function layoutAdvancedTextV92(font,text,el,s,findFont){
 const vertical=s.direction==='vertical-rl',available=Math.max(.01,vertical?el.h:el.w-6),base={...s,fontId:el.fontIdV74,fontSize:el.fontSize||5,bold:!!el.bold,fontWeightV79:fontWeightV79(el)},styles=el.textRunsV77||[],levels=bidiLevelsV79(text),rows=[],paintRuns=[],glyphsV79=[],glyphsV92=[];
 const graphemes=graphemeRangesV92(text),byStart=new Map(graphemes.map(g=>[g.start,g])),byOffset=new Map();for(const g of graphemes)for(let i=g.start;i<g.end;i++)byOffset.set(i,g.start);
 const styleAt=i=>{const r=styles.find(r=>i>=r.start&&i<r.end);return r?{...base,...r,fontWeightV79:fontWeightV79(r)}:base;};
 function segments(start,end){
  const out=[];let lastScript='common';
  for(let i=start;i<end;){
   // A style boundary is never manufactured within a grapheme. Legacy
   // partial spans use the first source style of that grapheme in this mode.
   const g=byStart.get(i);if(!g||g.end>end)throw Error('文字换行或样式边界拆开了完整字素。');
   const style=styleAt(i),typo=effectiveTypographyV92(style,s.letterSpacing),f=style.fontId===el.fontIdV74&&fontWeightV79(style)===fontWeightV79(el)&&!!style.italic===!!base.italic?font:findFont(style.fontId,fontWeightV79(style),style),
     sc=script(g.text)==='common'?lastScript:script(g.text),level=vertical?0:levels[i]||0;
   if(!f)throw Error('片段字体尚未加载。');
   for(const c of [...g.text])if(!invisible(c)&&c.codePointAt(0)>32&&!f.cmap(c.codePointAt(0)))throw Error('所选字体缺少字符：'+c);
   const key=JSON.stringify([style.fontId,fontWeightV79(style),style.fontSize,style.color,!!style.italic,!!style.underline,!!style.strike,typo,level,sc]),last=out.at(-1);
   if(last?.key===key)last.end=g.end;else out.push({start:i,end:g.end,key,style,typo,f,level,script:sc});
   if(sc!=='common')lastScript=sc;i=g.end;
  }
  return out;
 }
 function shape(start,end){
  return segments(start,end).map(run=>{
   let glyphs;if(run.f.shaperV79)glyphs=shapeRunV79(run.f,text,{start:run.start,end:run.end,direction:s.direction,rtl:run.level%2===1,contextStart:start,contextEnd:end});
   else{
    if(['arabic','deva'].includes(run.script)||/\p{Mark}|[\u200c\u200d]/u.test(text.slice(run.start,run.end)))throw Error('复杂字素需要真实字形排版引擎，请等待字体加载。');
    let off=run.start;glyphs=[...text.slice(run.start,run.end)].map(c=>{const id=run.f.cmap(c.codePointAt(0))||0,cluster=off;off+=c.length;return{id,cluster,xAdvance:vertical?0:run.f.advance[id]??run.f.unitsPerEm*.5,yAdvance:vertical?-run.f.unitsPerEm:0,xOffset:0,yOffset:0};});if(run.level%2)glyphs.reverse();
   }
   const scale=run.typo.fontSize/run.f.unitsPerEm,groups=[];
   for(const glyph of glyphs){
    const cluster=byOffset.get(glyph.cluster)??glyph.cluster;
    if(cluster<run.start||cluster>=run.end||!Number.isFinite(vertical?glyph.yAdvance:glyph.xAdvance))throw Error('真实字形排版返回了无效的片段偏移。');
    let group=groups.at(-1);if(group?.cluster!==cluster){group={cluster,glyphs:[],advance:0,tracking:0};groups.push(group);}
    const advance=Math.abs(vertical?glyph.yAdvance:glyph.xAdvance)*scale;group.glyphs.push({...glyph,cluster,advance});group.advance+=advance;
   }
   for(const g of groups){
    // Tracking is applied once per visual shaped cluster (including
    // ligatures), never per combining glyph. A negative value cannot reverse
    // the cluster progression; zero-width controls add no spacing.
    g.tracking=g.advance>0?Math.max(Math.min(g.advance,run.typo.fontSize*.05),g.advance+run.typo.trackingMm)-g.advance:0;
   }
   return{...run,scale,groups,width:groups.reduce((v,g)=>v+g.advance+g.tracking,0)};
  });
 }
 const visual=parts=>vertical?parts:visualOrderV79(parts);
 const measure=parts=>{const order=visual(parts),last=order.flatMap(r=>r.groups).at(-1);return Math.max(0,order.reduce((n,r)=>n+r.width,0)-(last?.tracking||0));};
 function makeRow(start,end,soft,paragraphEnd){
  const parts=shape(start,end),size=Math.max(base.fontSize,...parts.map(r=>r.typo.nominalSize)),before=Math.max(0,...parts.map(r=>vertical?Math.max(0,r.typo.baselineShiftMm):Math.max(0,r.typo.baselineShiftMm+r.typo.fontSize-size))),after=Math.max(0,...parts.map(r=>-r.typo.baselineShiftMm));
  return{start,end,soft,paragraphEnd,parts,size,before,after,width:measure(parts)};
 }
 let cursor=0;
 for(const paragraph of text.split('\n')){
  const start=cursor,end=start+paragraph.length;cursor=end+1;
  if(!paragraph){rows.push(makeRow(start,end,false,true));continue;}
  const complete=shape(start,end),logical=new Map();
  for(const run of complete)for(const g of run.groups){const prior=logical.get(g.cluster);if(prior)throw Error('真实字形排版产生重复的字素分组。');logical.set(g.cluster,g);}
  const starts=[...new Set([start,...logical.keys(),end])].sort((a,b)=>a-b);
  // Greedy break at real shaped cluster boundaries. Recheck the reshaped
  // candidate line, which can have different advance in a joining script.
  let i=0;
  while(i<starts.length-1){
   if(!s.wrap){rows.push(makeRow(starts[i],end,false,true));break;}
   let j=i+1,advance=0;
   for(let k=i;k<starts.length-1;k++){
    const g=logical.get(starts[k])||{advance:0,tracking:0};
    if(k>i&&advance+g.advance>available+1e-6)break;
    advance+=g.advance+g.tracking;j=k+1;
   }
   let row=makeRow(starts[i],starts[j],j<starts.length-1,j===starts.length-1);
   while(row.width>available+1e-6&&j>i+1){j--;row=makeRow(starts[i],starts[j],true,false);}
   rows.push(row);i=j;
  }
 }
 let rowPosition=0;const lines=[];
 for(const [ri,row] of rows.entries()){
  const ordered=visual(row.parts),start=(vertical?0:3)+(s.align==='center'?(available-row.width)/2:s.align==='right'?available-row.width:0),spaceCount=ordered.reduce((n,r)=>n+r.groups.filter(g=>text[g.cluster]===' ').length,0),
    justify=s.align==='justify'&&row.soft&&spaceCount?Math.max(0,(available-row.width)/spaceCount):0,baseline=rowPosition+row.before+row.size,xColumn=el.w-3-rowPosition-row.before-row.size;
  let pen=start;for(const run of ordered){
   const {style,f,scale,typo}=run,slant=style.italic&&!f.italicV79?Math.tan(13*Math.PI/180):0;
   for(const group of run.groups){
    const origin=pen,extra=text[group.cluster]===' '?justify:0;
    for(const g of group.glyphs){
     let commands=transform(glyphCommands(f,g.id),(x,y)=>[(x+y*slant+g.xOffset)*scale,(y+g.yOffset)*-scale]);
     if(vertical){
      const b=bounds(commands),x=xColumn+typo.baselineShiftMm;
      commands=transform(commands,(xx,y)=>[xx+x+(row.size-b.w)/2-b.minX,y+pen]);
      if(!f.shaperV79){const bb=bounds(commands);commands=transform(commands,(xx,y)=>[xx,y+pen+(typo.fontSize-bb.h)/2-bb.minY]);}
     }else commands=transform(commands,(x,y)=>[x+pen,y+baseline-typo.baselineShiftMm]);
     if(commands.length)paintRuns.push({commands,color:style.color,fontId:style.fontId});
     glyphsV79.push({id:g.id,cluster:g.cluster,fontId:style.fontId,vertical,shaped:!!f.shaperV79});
     glyphsV92.push({id:g.id,cluster:g.cluster,row:ri,originMm:origin,baselineMm:vertical?xColumn+typo.baselineShiftMm:baseline-typo.baselineShiftMm,fontSizeMm:typo.fontSize,baselineShiftMm:typo.baselineShiftMm,trackingMm:group.tracking,script:typo.script,color:style.color});
     pen+=g.advance;
    }
    const thickness=Math.max(.12,typo.fontSize*.055),deco=[];
    // Decorations follow the actual shifted/scaled baseline and cover the
    // cluster, not trailing tracking. One rectangle per shaped cluster.
    if(group.advance>0){
     if(vertical){const x=xColumn+typo.baselineShiftMm;if(style.underline)deco.push(...rect(x+row.size+.08*typo.fontSize,origin,thickness,group.advance));if(style.strike)deco.push(...rect(x+row.size*.5,origin,thickness,group.advance));}
     else{const y=baseline-typo.baselineShiftMm;if(style.underline)deco.push(...rect(origin,y+typo.fontSize*.1,group.advance,thickness));if(style.strike)deco.push(...rect(origin,y-typo.fontSize*.32,group.advance,thickness));}
    }
    if(deco.length)paintRuns.push({commands:deco,color:style.color,fontId:style.fontId});
    pen+=group.tracking+extra;
   }
  }
  lines.push({text:text.slice(row.start,row.end),start:row.start,end:row.end,width:row.width,baseline:vertical?xColumn:baseline,soft:row.soft,paragraphEnd:row.paragraphEnd});
  rowPosition+=row.before+row.size*s.lineHeight+row.after+(row.paragraphEnd&&ri<rows.length-1?base.fontSize*(s.paragraphSpacingV92||0)/100:0);
 }
 if(!vertical){const b=bounds(paintRuns.flatMap(r=>r.commands)),dy=(s.verticalAlign==='center'?(el.h-b.h)/2:s.verticalAlign==='bottom'?el.h-b.h:0)-b.minY;for(const r of paintRuns)r.commands=transform(r.commands,(x,y)=>[x,y+dy]);for(const g of glyphsV92)g.baselineMm+=dy;for(const l of lines)l.baseline+=dy;}
 const commands=paintRuns.flatMap(r=>r.commands),b=bounds(commands);
 return{commands,paintRuns,bounds:b,runs:lines,lines:rows.length,color:s.color,style:s,glyphsV79,glyphsV92,advancedTypographyV92:true,overflow:b.minX<-.01||b.minY<-.01||b.maxX>el.w+.01||b.maxY>el.h+.01};
}
