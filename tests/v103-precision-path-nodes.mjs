import assert from 'node:assert/strict';import {mkdir,writeFile} from 'node:fs/promises';
import {defaultState,cloneState} from '../src/model.js';import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {createArtworkPathV86,pathCornerV86,transformArtworkPathV86,pathNodesPanelV86} from '../src/artworkPathV86.js';
import {planPathNodesV103 as plan,applyPathNodesV103 as apply} from '../src/precisionPathNodesV103.js';
let checks=0,worst=0;const ok=(x,m)=>{assert.ok(x,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},no=(fn)=>{assert.throws(fn);checks++;},approx=(a,b)=>{const d=Math.abs(a-b);worst=Math.max(worst,d);ok(d<2e-5,'expected '+a+' ~ '+b);};
const base=cloneState(defaultState);base.structure=defaultsForTemplate('straight-tuck-end');base.elements=[];const g=generateGeometry(base.structure),id='r22-node-test';
const points=[[24,30],[37,55],[51,37],[63,80],[73,63]],nodes=points.map(([x,y],i)=>i%2?pathCornerV86([x,y]):{p:[x,y],in:[x-2,y-3],out:[x+2,y+3],kind:'smooth'});
for(const closed of [false,true])for(const rotation of [0,-22,27,90]){
 let s=createArtworkPathV86(base,g,'front',nodes,{id,closed});s=transformArtworkPathV86(s,g,id,{r:rotation});const e=s.elements[0],old=pathNodesPanelV86(e),before=JSON.stringify(s);
 for(const indices of [[4,0,2],[1,3,0,4]])for(const axis of ['x','y'])for(const operation of ['key','coordinate','distribute','spacing']){
  const a=axis==='x'?0:1,ordered=[...indices].sort((i,j)=>old[i].p[a]-old[j].p[a]||i-j),min=old[ordered[0]].p[a],max=old[ordered.at(-1)].p[a],value=operation==='spacing'?6.125:47.375,key=indices[0];
  const p=plan(s,g,id,{indices,axis,operation,value,key}),out=apply(s,g,p),n=out.elements[0],result=pathNodesPanelV86(n);eq(JSON.stringify(s),before);eq(n.r,rotation);eq(n.pathClosedV86,closed);eq(n.pathPaintV86,e.pathPaintV86);eq(out.structure,s.structure);eq(p.moves.length,indices.length);
  for(let i=0;i<old.length;i++){const r=ordered.indexOf(i),dest=r===-1?old[i].p[a]:operation==='key'?old[key].p[a]:operation==='coordinate'?value:operation==='distribute'?min+(max-min)*r/(indices.length-1):min+value*r;
   eq(result[i].kind,old[i].kind);for(const part of ['p','in','out']){approx(result[i][part][a],old[i][part][a]+dest-old[i].p[a]);approx(result[i][part][1-a],old[i][part][1-a]);}
  }
 }
}
const s=createArtworkPathV86(base,g,'front',nodes,{id}),recipe={indices:[0,1,2],axis:'x',operation:'coordinate',value:48},p=plan(s,g,id,recipe);
for(const change of [{indices:[0]},{indices:[0,1,1]},{indices:[0,9]},{indices:[NaN,2]},{axis:'z'},{operation:'grid'},{operation:'key',key:4},{operation:'spacing',value:0},{operation:'distribute',indices:[1,2]},{value:Infinity},{value:999}])no(()=>plan(s,g,id,{...recipe,...change}));
for(const arg of [{hidden:true},{locked:true},{r:2}]){const m=structuredClone(s);Object.assign(m.elements[0],arg);no(()=>apply(m,g,p));}for(const f of ['lockedGroups','hiddenGroups']){const m=structuredClone(s);m[f]={marks:true};no(()=>apply(m,g,p));}
const staleGeo=structuredClone(g);staleGeo.panelMap.front.x+=.5;no(()=>apply(s,staleGeo,p));
const same=createArtworkPathV86(base,g,'front',[[24,25],[42,25],[55,25]].map(pathCornerV86),{id});no(()=>plan(same,g,id,{indices:[0,1],operation:'key',axis:'y',key:1}));no(()=>plan(same,g,id,{indices:[0,1],operation:'key',axis:'x',key:1}));
const modified=structuredClone(s);modified.projectName='unrelated edit';eq(apply(modified,g,p).projectName,'unrelated edit');p.candidate.x+=998;const clean=apply(s,g,p);ok(clean.elements[0].x<100,'untrusted preview drawing ignored at apply');
const out='artifacts/v103-precision-path-nodes';await mkdir(out,{recursive:true});await writeFile(out+'/model-report.json',JSON.stringify({checks,worstErrorMm:worst,rotations:[0,-22,27,90],closedAndOpen:true},null,2));console.log('PASS V103 precision path model',checks,'checks; worst error',worst,'mm');
