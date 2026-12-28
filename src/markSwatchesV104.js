// Document-owned named RGB styles. Native glyph colors remain materialized; exports need no resolver.
// Links live on the actual base/run style, not on fragile offsets, array indices or global object IDs.
import {masterMarkActiveV100} from './masterMarkV100.js';
import {isPackageNoticeVisible} from './variables.js';
import {syncMarkFacesV74} from './markFacesV74.js';
import {hex,styleLink,validateColorSources,colorSourcePlan} from './colorSourcePlanV105.js';
const fail=m=>{throw Error(m);};
export function validateMarkSwatchesV104(s){
 validateColorSources(s.markSwatchesV104);
 for(const e of s.elements||[]){styleLink(e.textStyleV76);if(Array.isArray(e.textRunsV77))for(const r of e.textRunsV77)styleLink(r);}
}
const faces=s=>['front','side'].map(face=>[face,face===(s.activeMarkFaceV74||'front')?s.elements:s.markFacesV74?.[face]?.elements||[]]);
const key=(f,i,n)=>JSON.stringify([f,i,n]);
export function swatchRowsV104(s){
 const sources=new Map((s.markSwatchesV104||[]).map(v=>[v.id,v])),rows=[];
 for(const [face,els] of faces(s))for(const e of els){
  if(!['text','notice'].includes(e.type))continue;
  const guard=masterMarkActiveV100(s)?'客户主模板':e.locked||s.lockedGroups?.[e.group]?'已锁定':e.hidden||s.hiddenGroups?.[e.group]||e.type==='notice'&&!isPackageNoticeVisible(s.variables)?'不可见':e.boxGroupV85?'组内对象':!e.fontIdV74||!e.textStyleV76?'非内置排版文字':'';
  const add=(st,n,sample)=>{const link=styleLink(st),sw=link&&sources.get(link.id),color=hex(st?.color||'#111111'),status=!link?'local':!sw?'missing':!link.override&&link.last===color&&sw.color===color?'linked':'override';rows.push({key:key(face,e.id,n),face,id:e.id,n,color,status,source:link?.id||'',sample:String(sample).slice(0,60),guard});};
  add(e.textStyleV76,-1,e.template);for(const [n,r] of (e.textRunsV77||[]).entries())add(r,n,e.template.slice(r.start,r.end));
 }
 return rows;
}
export function planMarkSwatchV104(s,cmd){
 if(!s||s.schema!=='boxstudio-standalone-mark'||masterMarkActiveV100(s))fail('当前文档不允许编辑普通唛头色样。');
 validateMarkSwatchesV104(s);return colorSourcePlan({project:s.projectId,active:s.activeMarkFaceV74||'front',swatches:s.markSwatchesV104||[],rows:swatchRowsV104(s)},cmd);
}
export function applyMarkSwatchV104(s,preview){
 const p=planMarkSwatchV104(s,preview.draft);if(JSON.stringify(p)!==JSON.stringify(preview))fail('文档已更改，请重新确认。');
 const next=syncMarkFacesV74(s),{op,id:sid,name,color}=p.draft;next.markSwatchesV104??=[];const a=next.markSwatchesV104,i=a.findIndex(v=>v.id===sid),value=color||p.old?.color;
 if(op==='create')a.push({id:sid,name,color});if(op==='edit')a[i]={id:sid,name,color};if(op==='delete')a.splice(i,1);
 const boards=Object.fromEntries(Object.entries(next.markFacesV74).map(([face,b])=>[face,new Map(b.elements.map(e=>[e.id,e]))]));
 for(const r of p.changes){const el=boards[r.face].get(r.id);let st;if(r.n===-1){st=el.textStyleV76={...el.textStyleV76};}else{el.textRunsV77=el.textRunsV77.slice();st=el.textRunsV77[r.n]={...el.textRunsV77[r.n]};}if(op==='detach')delete st.colorLinkV104;else if(op==='override'){st.color=value;st.colorLinkV104={...st.colorLinkV104,override:true};}else{st.color=value;st.colorLinkV104={id:sid,last:value};}}
 next.elements=structuredClone(next.markFacesV74[p.active].elements);return next;
}
