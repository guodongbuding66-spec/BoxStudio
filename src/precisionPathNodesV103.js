// Plan from face-space millimetres. A preview is not project data or printable ink.
import {visibleArtworkPathV86,pathNodesPanelV86,repackArtworkPathV86,assertArtworkPathV86} from './artworkPathV86.js';
const fail=s=>{throw Error(s);},tol=0.000002;
function source(s,g,id){
 const e=s.elements.find(e=>e.id===id);
 if(!visibleArtworkPathV86(e,s)||s.selectedId!==id)fail('请先选中一个可见的面内印刷路径。');
 if(e.locked||s.lockedGroups?.[e.group])fail('印刷路径或图层已锁定。');
 assertArtworkPathV86(e,g);return e;
}
const stamp=(e,p)=>JSON.stringify([e.id,e.panelId,e.boxGroupV85,e.x,e.y,e.w,e.h,e.r,e.pathNodesV86,e.pathClosedV86,e.pathPaintV86,p.x,p.y,p.w,p.h,p.points]);
export function currentPathPlanV103(e,g,plan){const p=g?.panelMap?.[e?.panelId];return !!p&&e?.id===plan?.id&&stamp(e,p)===plan.source;}
export function planPathNodesV103(s,g,id,{indices,axis='x',operation='key',key,value}={}){
 const e=source(s,g,id),nodes=pathNodesPanelV86(e);
 if(!Array.isArray(indices)||indices.length<2||indices.length>nodes.length||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||!nodes[i]))fail('请选择至少两个不同的有效锚点。');
 if(!['x','y'].includes(axis)||!['key','coordinate','distribute','spacing'].includes(operation))fail('未知的节点操作或物理轴。');
 const a=axis==='x'?0:1,ids=[...indices].sort((i,j)=>nodes[i].p[a]-nodes[j].p[a]||i-j),lo=nodes[ids[0]].p[a],hi=nodes[ids.at(-1)].p[a];
 if(operation==='key'&&!ids.includes(key))fail('基准锚点必须在选集中。');
 if(['coordinate','spacing'].includes(operation)&&(!Number.isFinite(value)||Math.abs(value)>1e5||operation==='spacing'&&value<=0))fail('请输入有效毫米值，定距间隔须大于零。');
 if(operation==='distribute'&&ids.length<3)fail('两端固定等距至少需要三个锚点。');
 const next=structuredClone(nodes),moves=ids.map((index,rank)=>{
  const n=nodes[index],v=operation==='key'?nodes[key].p[a]:operation==='coordinate'?value:operation==='spacing'?lo+rank*value:rank===ids.length-1?hi:lo+(hi-lo)*rank/(ids.length-1);
  const delta=v-n.p[a],to=[...n.p];if(Math.abs(delta)>tol){for(const part of ['p','in','out'])next[index][part][a]+=delta;to[a]=v;}
  return {index,from:[...n.p],to,delta:to[a]-n.p[a]};
 });
 const moved=moves.filter(m=>m.delta!==0).length;if(!moved)fail('锚点已在目标位置，无需应用。');
 const candidate=repackArtworkPathV86(e,next);assertArtworkPathV86(candidate,g);
 return {id,recipe:{indices:[...indices],axis,operation,key,value},source:stamp(e,g.panelMap[e.panelId]),moves,moved,candidate};
}
export function applyPathNodesV103(s,g,plan){
 const e=source(s,g,plan?.id);if(!currentPathPlanV103(e,g,plan))fail('路径或印刷面已改变，请重新预览。');
 const fresh=planPathNodesV103(s,g,e.id,plan.recipe),next=structuredClone(s);
 next.elements[next.elements.findIndex(x=>x.id===e.id)]=fresh.candidate;return next;
}
