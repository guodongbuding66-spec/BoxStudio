// An object owns its materialized RGB values. A source only affects explicitly
// linked channels in this carton, never a color match, layer, or production ink.
import {hex,styleLink,validateColorSources,colorSourcePlan} from './colorSourcePlanV105.js';
const fail=m=>{throw Error(m);}, own=(o,k)=>Object.hasOwn(o,k), pathType='artwork-path-v86';
function paintLink(e,k){return e.paintLinksV105?.[k]?styleLink({colorLinkV104:e.paintLinksV105[k]}):null;}
export function validateBoxInkStylesV105(s){
 validateColorSources(s.boxSwatchesV105);
 for(const e of s.elements){
  styleLink(e.textStyleV76);for(const r of e.textRunsV77||[])styleLink(r);
  if(!own(e,'paintLinksV105'))continue;
  const links=e.paintLinksV105;if(!['shape',pathType].includes(e.type)||e.type==='shape'&&links?.stroke||!links||typeof links!=='object'||Array.isArray(links)||Object.keys(links).some(k=>!['fill','stroke'].includes(k)||!links[k]))fail('图文通道色样链接损坏。');
  for(const k of Object.keys(links))paintLink(e,k);
 }
}
export function boxInkRowsV105(s,g){
 const rows=[],sources=new Map((s.boxSwatchesV105||[]).map(v=>[v.id,v])),seen=new Set();
 for(const e of s.elements){
  if(!e?.id||seen.has(e.id))fail('图文对象编号缺失或重复；不能定位颜色。');seen.add(e.id);
  const p=g.panelMap[e.panelId],face=e.panelId,faceLabel=({front:'正面',back:'背面',left:'左侧',right:'右侧',lid:'盒盖',base:'底面'})[face]||p?.label||face;
  const guard=!p||p.kind==='glue'||/^glue/i.test(face)?'非印刷面':e.locked||s.lockedGroups?.[e.group]||s.lockedGroups?.marks?'已锁定':e.hidden||s.hiddenGroups?.[e.group]||s.hiddenGroups?.marks?'不可见':e.boxGroupV85?'组内对象':e.critical||(e.printFinishV79?.type&&e.printFinishV79.type!=='none')||e.separateFinish||e.brandMasterV86||e.assetIdV74||e.patternIdV76||e.v61PanelFill||e.spotName||e.personalHandlingV96?'受保护图文':'';
  const add=(n,raw,link,sample,part,extra='')=>{
   const sw=link&&sources.get(link.id),valid=typeof raw==='string'&&/^#[0-9a-f]{6}$/i.test(raw);
   if(!valid&&!link)return;const color=valid?hex(raw):null,status=!link?'local':!sw?'missing':!link.override&&link.last===color&&sw.color===color?'linked':'override';
   rows.push({key:JSON.stringify([face,e.id,n]),face,faceLabel,id:e.id,n,part,sample:String(sample??'').slice(0,68),color,status,source:link?.id||'',guard:guard||extra||(valid?'':'非实色通道')});
  };
  if(e.type==='text'||e.type==='notice'){
   const t=String(e.template??''),extra=e.type==='notice'||/{{|}}/.test(t)?'变量或提示文字':!e.fontIdV74||!e.textStyleV76?'未启用内置排版':'';
   add(-1,e.textStyleV76?.color||'#111111',styleLink(e.textStyleV76),t,'文字基础色',extra);for(const [i,r] of (e.textRunsV77||[]).entries())add(i,r.color,styleLink(r),t.slice(r.start,r.end),'片段 '+(i+1),extra);
  }else if(e.type===pathType||e.type==='shape'){
   const path=e.type===pathType,paint=path?e.pathPaintV86:e,extra=e.shape&&e.shape!=='rect'?'非普通矩形':'';
   for(const [n,k] of [[-2,'fill'],[-3,'stroke']]){const link=paintLink(e,k);if(!path&&k==='stroke'&&!link)continue;
    add(n,paint?.[k],link,e.label||e.name||(path?'原生贝塞尔路径':'实色矩形'),k==='stroke'?'路径描边':path?'路径填充':'矩形填充',extra||(!path&&k==='stroke'?'固定描边':'')||(path&&!e.pathClosedV86&&k==='fill'?'开放路径':''));
   }
  }
 }
 return rows;
}
export function planBoxInkStyleV105(s,g,cmd){
 if(!s?.structure||s.schema==='boxstudio-standalone-mark')fail('仅支持当前纸盒工程。');validateBoxInkStylesV105(s);
 return colorSourcePlan({project:s.projectId||s.projectName,active:s.structure.template,swatches:s.boxSwatchesV105||[],rows:boxInkRowsV105(s,g)},cmd);
}
export function applyBoxInkStyleV105(s,g,preview){
 const p=planBoxInkStyleV105(s,g,preview.draft);if(JSON.stringify(p)!==JSON.stringify(preview))fail('文档已更改，请重新确认。');
 const next=structuredClone(s),{op,id,name,color}=p.draft;next.boxSwatchesV105??=[];const list=next.boxSwatchesV105,i=list.findIndex(x=>x.id===id),v=color||p.old?.color,by=new Map(next.elements.map(e=>[e.id,e]));
 if(op==='create')list.push({id,name,color});else if(op==='edit')list[i]={id,name,color};else if(op==='delete')list.splice(i,1);
 for(const r of p.changes){const e=by.get(r.id);let newLink,style,k;if(op!=='detach')newLink=op==='override'?{id,last:p.old.color,override:true}:{id,last:v};
  if(r.n>=-1){if(r.n===-1)style=e.textStyleV76={...e.textStyleV76};else{e.textRunsV77=e.textRunsV77.slice();style=e.textRunsV77[r.n]={...e.textRunsV77[r.n]};}if(!newLink)delete style.colorLinkV104;else{style.color=v;style.colorLinkV104=newLink;}}
  else{k=r.n===-2?'fill':'stroke';const links={...e.paintLinksV105};if(!newLink)delete links[k];else{links[k]=newLink;if(e.type===pathType)e.pathPaintV86={...e.pathPaintV86,[k]:v};else e[k]=v;}if(Object.keys(links).length)e.paintLinksV105=links;else delete e.paintLinksV105;}
 }
 return next;
}

// Clipboard leaves remain visually identical in another carton; only follow sources
// actually present in the destination. Document backup restores the entire source set.
export function resolvePastedBoxInkV105(el,s){
 const valid=new Set((s.boxSwatchesV105||[]).map(x=>x.id));validateBoxInkStylesV105({elements:[el]});
 for(const st of [el.textStyleV76,...(el.textRunsV77||[])])if(st?.colorLinkV104&&!valid.has(st.colorLinkV104.id))delete st.colorLinkV104;
 if(el.paintLinksV105){for(const [k,link] of Object.entries(el.paintLinksV105))if(!valid.has(link.id))delete el.paintLinksV105[k];if(!Object.keys(el.paintLinksV105).length)delete el.paintLinksV105;}
 return el;
}
