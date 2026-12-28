// Document RGB harmony, not an export filter. Geometry, ink identity and technical
// content remain outside this operation. Source definitions and actual links move together.
import {hex} from './colorSourcePlanV105.js';
import {swatchRowsV104,validateMarkSwatchesV104} from './markSwatchesV104.js';
import {masterMarkActiveV100} from './masterMarkV100.js';
import {syncMarkFacesV74} from './markFacesV74.js';
import {boxInkRowsV105,validateBoxInkStylesV105} from './boxInkStylesV105.js';
const fail=m=>{throw Error(m);},clamp=n=>Math.max(0,Math.min(1,n));
function adjustment(a){
 const read=(k,limit)=>{const v=a?.[k];if(!Number.isInteger(v)||Math.abs(v)>limit)fail('请输入范围内的整数：色相 −180～180°，饱和度和明度 −100～100 个百分点。');return v||0;};
 return {h:read('h',180),s:read('s',100),l:read('l',100)};
}
// HSL of encoded sRGB, not linear RGB, a perceptual space or device ink.
// Neutrals stay neutral under hue/saturation; a lightness change can move them.
export function shiftRgbV106(color,input){
 color=hex(color);const a=adjustment(input);if(!a.h&&!a.s&&!a.l)return color;
 const [r,g,b]=color.slice(1).match(/../g).map(x=>parseInt(x,16)/255),hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo,l=(hi+lo)/2;
 const L=clamp(l+a.l/100),S=d?clamp(d/(1-Math.abs(2*l-1))+a.s/100):0;
 const h=!d?0:hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4,H=((h+a.h/60)%6+6)%6;
 const C=(1-Math.abs(2*L-1))*S,X=C*(1-Math.abs(H%2-1)),m=L-C/2;
 return '#'+[[C,X,0],[X,C,0],[0,C,X],[0,X,C],[X,0,C],[C,0,X]][Math.floor(H)].map(n=>Math.round(255*clamp(n+m)+1e-12).toString(16).padStart(2,'0')).join('');
}
export function prepareHarmonyV106(doc,g){
 const mark=doc?.schema==='boxstudio-standalone-mark';let rows,sources,active;
 if(mark){
  if(masterMarkActiveV100(doc))fail('客户主模板不允许批量改色。');
  validateMarkSwatchesV104(doc);rows=swatchRowsV104(doc);sources=doc.markSwatchesV104||[];active=doc.activeMarkFaceV74||'front';
  const guards=new Map();
  for(const face of ['front','side']){
   const els=face===active?doc.elements:doc.markFacesV74?.[face]?.elements||[],ids=new Set();
   for(const e of els){if(!e?.id||ids.has(e.id))fail('同一唛面存在缺失或重复的对象编号。');ids.add(e.id);
    if(e.type==='notice'||/{{|}}/.test(e.template||'')||e.critical||e.brandMasterV86||e.assetIdV74||e.spotName||e.separateFinish||e.printFinishV79?.type&&e.printFinishV79.type!=='none')guards.set(JSON.stringify([face,e.id]),'变量、提示或受保护图文');
   }
  }
  rows=rows.map(r=>({...r,guard:r.guard||guards.get(JSON.stringify([r.face,r.id]))||''}));
 }else{
  if(!doc?.structure||!g?.panelMap)fail('无法定位当前纸盒工程的印刷面。');
  validateBoxInkStylesV105(doc);rows=boxInkRowsV105(doc,g);sources=doc.boxSwatchesV105||[];active=doc.structure.template;
 }
 const bySource=new Map(sources.map(s=>[s.id,[]]));for(const r of rows)if(bySource.has(r.source))bySource.get(r.source).push(r);
 // Snapshot-independent primitives only: preview may never mutate a source or a row.
 const sourceList=sources.map(({id,name,color})=>({id,name,color}));
 return {sources:sourceList,propose(input){
  const a=adjustment(input),ids=input.ids;if(!Array.isArray(ids)||ids.length<2||ids.length>40||new Set(ids).size!==ids.length||ids.some(id=>!bySource.has(id)))fail('请明确勾选至少两个不同的文档色样。');
  const wanted=new Set(ids),entries=[];let changes=0,overrides=0,updated=0;
  for(const source of sourceList.filter(s=>wanted.has(s.id))){
   const to=shiftRgbV106(source.color,a),different=to!==source.color,positions=[];let kept=0;
   for(const r of bySource.get(source.id)){
    if(r.status!=='linked'){kept++;continue;}
    if(different&&r.guard)fail('整组未写入：'+source.name+' · '+(r.faceLabel||(r.face==='front'?'正唛':'侧唛'))+' / '+r.id+'（'+r.guard+'）。');
    if(different)positions.push({face:r.face,id:r.id,n:r.n});
   }
   if(different)updated++;changes+=positions.length;overrides+=kept;entries.push({...source,to,positions,kept});
  }
  if(!updated)fail('所选源色没有变化。灰色没有色相；可调整明度。');
  return {scope:mark?'marks':'box',project:doc.projectId||doc.projectName,active,request:{...a,ids:entries.map(e=>e.id)},entries,updated,changes,overrides};
 }};
}
export function applyHarmonyV106(doc,g,preview){
 const p=prepareHarmonyV106(doc,g).propose(preview.request);
 if(JSON.stringify(p)!==JSON.stringify(preview))fail('预览已过期，请重新预览。');
 const mark=p.scope==='marks',s=mark?syncMarkFacesV74(doc):structuredClone(doc),sources=mark?s.markSwatchesV104:s.boxSwatchesV105;
 const objects=a=>new Map(a.map(e=>[e.id,e])),boards=mark?Object.fromEntries(Object.entries(s.markFacesV74).map(([f,b])=>[f,objects(b.elements)])):null,els=mark?null:objects(s.elements);
 for(const src of p.entries){if(src.to===src.color)continue;sources.find(v=>v.id===src.id).color=src.to;
  for(const pos of src.positions){const e=(mark?boards[pos.face]:els).get(pos.id),link={id:src.id,last:src.to};
   if(pos.n>=-1){
    // Two independent objects/ranges can share an identical style instance.
    if(pos.n===-1)e.textStyleV76={...e.textStyleV76,color:src.to,colorLinkV104:link};
    else{e.textRunsV77=e.textRunsV77.slice();e.textRunsV77[pos.n]={...e.textRunsV77[pos.n],color:src.to,colorLinkV104:link};}
   }else{const k=pos.n===-2?'fill':'stroke';if(e.type==='artwork-path-v86')e.pathPaintV86={...e.pathPaintV86,[k]:src.to};else e[k]=src.to;e.paintLinksV105={...e.paintLinksV105,[k]:link};}
  }
 }
 if(mark)s.elements=structuredClone(s.markFacesV74[p.active].elements);
 return s;
}
