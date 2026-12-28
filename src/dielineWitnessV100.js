// Minimal, metadata-free geometric witness for the existing deterministic
// native BoxStudio structural PDF + DXF serializers. This proves internal
// consistency of the submitted bytes, not a trusted source or factory approval.
import {buildDielinePdfV38,buildDxfV38} from './productionExportV38.js';
import {measureDielineV84} from './impositionV84.js';
export const DIELINE_WITNESS_SCHEMA_V100='boxstudio.dieline-geometry-witness-v100';
const enc=new TextEncoder(),types=['CUT','CREASE','PERF','GLUE'];
const fail=s=>{throw Error('结构几何复核：'+s);};
const finite=(n,limit=1e6)=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=limit;
const round=n=>Number(Number(n).toFixed(4));
const exactKeys=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const bytesEqual=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function makeDielineWitnessV100(doc){
 const nodes=[],map=new Map();
 const node=id=>{if(map.has(id))return map.get(id);const p=nodeById.get(id);if(!p)fail('刀线节点缺失。');const i=nodes.length;map.set(id,i);nodes.push([p.x,p.y]);return i;};
 const nodeById=new Map(doc.nodes.map(n=>[n.id,n]));
 const edges=doc.edges.filter(e=>types.includes(e.lineType)).map(e=>{
  const row=[e.lineType,node(e.a),node(e.b),e.curve||'line'];
  if(e.curve==='cubic')row.push(e.c1.x,e.c1.y,e.c2.x,e.c2.y);
  else if(e.curve==='arc')row.push(e.arc.rx,e.arc.ry,e.arc.rotation,!!e.arc.largeArc,!!e.arc.sweep);
  return row;
 });
 const witness={schema:DIELINE_WITNESS_SCHEMA_V100,board:[doc.width,doc.height],nodes,edges};
 decodeDielineWitnessV100(witness);
 return witness;
}
export function decodeDielineWitnessV100(w){
 if(!exactKeys(w,['schema','board','nodes','edges'])||w.schema!==DIELINE_WITNESS_SCHEMA_V100||
 !Array.isArray(w.board)||w.board.length!==2||!w.board.every(n=>finite(n,20000)&&n>0)||
 !Array.isArray(w.nodes)||!w.nodes.length||w.nodes.length>4000||!Array.isArray(w.edges)||!w.edges.length||w.edges.length>2000)fail('几何见证格式或规模无效。');
 const nodes=w.nodes.map((p,i)=>{if(!Array.isArray(p)||p.length!==2||!p.every(n=>finite(n)))fail('节点坐标无效。');return{id:'n'+i,x:p[0],y:p[1]};});
 const used=new Set();
 const edges=w.edges.map((v,i)=>{
  if(!Array.isArray(v)||!types.includes(v[0])||!v.slice(1,3).every(n=>Number.isInteger(n)&&n>=0&&n<nodes.length)||v[1]===v[2])fail('刀线类型或引用无效。');
  const e={id:'e'+i,lineType:v[0],a:'n'+v[1],b:'n'+v[2],curve:v[3]};used.add(v[1]);used.add(v[2]);
  if(v[3]==='line'&&v.length===4)return e;
  if(v[3]==='cubic'&&v.length===8&&v.slice(4).every(n=>finite(n)))return{...e,c1:{x:v[4],y:v[5]},c2:{x:v[6],y:v[7]}};
  if(v[3]==='arc'&&v.length===9&&v.slice(4,7).every(n=>finite(n))&&v[4]>0&&v[5]>0&&typeof v[7]==='boolean'&&typeof v[8]==='boolean')return{...e,arc:{rx:v[4],ry:v[5],rotation:v[6],largeArc:v[7],sweep:v[8]}};
  fail('刀线曲线参数无效。');
 });
 if(used.size!==nodes.length)fail('几何见证含未使用节点。');
 return{schema:'boxstudio-dieline-v38',width:w.board[0],height:w.board[1],nodes,edges,panels:[],zones:{bleed:[],safe:[],glue:[]}};
}
export function verifyDielineWitnessV100(w,review,pdf,dxf){
 const doc=decodeDielineWitnessV100(w),m=measureDielineV84(doc),r=review;
 if(m.validation.errors.length||m.all.minX<-.001||m.all.minY<-.001||m.all.maxX>doc.width+.001||m.all.maxY>doc.height+.001)fail('见证结构刀线超界或无效。');
 const counts=types.map(k=>m.types[k].count),reported=types.map(k=>r?.counts?.[k]),nativeCurves=types.reduce((n,k)=>n+m.types[k].curves,0);
 if(!same(counts,reported)||r.edgeCount!==m.edgeCount||r.nativeCurveCount!==nativeCurves||
 !same([round(doc.width),round(doc.height)],[r?.boardMm?.w,r?.boardMm?.h])||
 !same([round(m.cut.minX),round(m.cut.minY),round(m.cut.width),round(m.cut.height)],[r?.cutMm?.x,r?.cutMm?.y,r?.cutMm?.w,r?.cutMm?.h]))fail('见证实际刀线范围、数量或画板与清单不同。');
 const names=types.map(k=>r?.spots?.[k]);if(!exactKeys(r.spots,types)||names.some(x=>typeof x!=='string'||!/^[A-Za-z][A-Za-z0-9_.-]{0,39}$/.test(x)||/^(all|none|cyan|magenta|yellow|black)$/i.test(x))||new Set(names.map(x=>x.toLowerCase())).size!==4)fail('四个加工专色名称无效。');
 if(!bytesEqual(pdf,buildDielinePdfV38(doc,{spotNames:r.spots})))fail('PDF/AI 实际加工路径或专色与几何见证不同。');
 if(!bytesEqual(dxf,enc.encode(buildDxfV38(doc))))fail('DXF 实际毫米路径、图层或曲线与几何见证不同。');
 return{status:'native-geometry-verified',edgeCount:m.edgeCount,nativeCurveCount:nativeCurves};
}
