import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {personalPathTopologyV98 as top,movePersonalPathAnchorV98 as moveA,movePersonalPathHandleV98 as moveH,splitPersonalPathSegmentV98 as split,deletePersonalPathAnchorV98 as del,personalPathSegmentPointV98 as at,personalPathNormalizedToMmV98 as mm,personalPathMmToNormalizedV98 as norm,PERSONAL_PATH_MAX_OPS_V98 as MAX} from '../src/personalPathNodesV98.js';
const out='artifacts/v98-path-nodes';await mkdir(out,{recursive:true});
let checks=0,samples=0,maxDeviation=0,maxStorageDeviation=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;},no=(f,m)=>{assert.throws(f,e=>e?.code==='PERSONAL_PATH_NODES_BLOCKED_V98',m);checks++;};
const freeze=ops=>Object.freeze(ops.map(o=>Object.freeze(o.slice()))),point=(x,y)=>({x,y}),find=(rows,id)=>rows.find(x=>x.id===id),approx=(a,b,t=1e-13)=>ok(Math.abs(a-b)<=t,'expected '+a+' ~ '+b),samePoint=(a,b,t=1e-13)=>{approx(a.x,b.x,t);approx(a.y,b.y,t);};
const round10=ops=>ops.map(([o,...v])=>[o,...v.map(n=>+n.toFixed(10))]);

// Compound path: outer explicit return-to-M+Z, independent reverse-wound
// hole with implicit Z edge, and open path that coincidentally returns to M.
const original=freeze([
 ['M',.14,.15],['C',.24,.08,.58,.08,.72,.16],['C',.86,.28,.83,.67,.69,.78],['L',.28,.79],['C',.1,.72,.08,.3,.14,.15],['Z'],
 ['M',.34,.34],['L',.34,.62],['L',.56,.62],['L',.56,.34],['Z'],
 ['M',.19,.9],['C',.3,.86,.45,.95,.63,.9],['L',.19,.9]
]);
const before=JSON.stringify(original),T=top(original);eq(T.ops,original);eq(T.canonicalized,false);eq(T.subpaths.map(s=>s.closed),[true,true,false]);eq(T.subpaths.map(s=>s.anchorIds.length),[4,4,3]);
const start=find(T.anchors,'a:0');eq(start.aliasOpIndex,4);eq(start.incomingHandleId,'h:4:2');eq(start.outgoingHandleId,'h:1:1');eq(start.incomingSegmentId,'s:4');eq(start.outgoingSegmentId,'s:1');
const zeroZ=find(T.segments,'s:5');ok(zeroZ.zeroLength&&!zeroZ.splittable);eq(zeroZ.fromAnchorId,'a:0');eq(zeroZ.toAnchorId,'a:0');
const close=find(T.segments,'s:10');ok(close.splittable&&!close.zeroLength);eq(close.fromAnchorId,'a:9');eq(close.toAnchorId,'a:6');
eq(find(T.anchors,'a:11').aliasOpIndex,null);eq(find(T.anchors,'a:13').x,find(T.anchors,'a:11').x);eq(find(T.anchors,'a:13').incomingSegmentId,'s:13');eq(find(T.anchors,'a:13').outgoingSegmentId,null);
// Alias start movement shifts exact endpoint(s) and both actual adjacent handles.
const moved=moveA(original,'a:0',{x:.18,y:.19});eq(moved[0],['M',.18,.19]);eq(moved[4].slice(-2),[.18,.19]);eq(moved[5],['Z']);
approx(moved[1][1],.28);approx(moved[1][2],.12);eq(moved[1].slice(3),original[1].slice(3));approx(moved[4][3],.12);approx(moved[4][4],.34);eq(moved[4].slice(1,3),original[4].slice(1,3));
eq(moved.slice(6),original.slice(6));eq(top(moved).anchors.length,T.anchors.length);eq(JSON.stringify(original),before,'editing frozen input leaves data byte-identical');
const adjacent=moveA(original,'a:1',{x:.70,y:.20});approx(adjacent[1][3],.56);approx(adjacent[1][4],.12);eq(adjacent[1].slice(-2),[.70,.20]);approx(adjacent[2][1],.84);approx(adjacent[2][2],.32);eq(adjacent[2].slice(3),original[2].slice(3));
const handle=moveH(original,'h:2:2',{x:.79,y:.62});eq(handle[2].slice(3,5),[.79,.62]);eq(handle[2].slice(-2),original[2].slice(-2));eq(handle[2].slice(1,3),original[2].slice(1,3));eq(handle.slice(0,2),original.slice(0,2));eq(handle.slice(3),original.slice(3));
const openEnd=moveA(original,'a:13',{x:.24,y:.91});eq(openEnd[11],original[11]);eq(openEnd[13],['L',.24,.91]);eq(top(openEnd).subpaths.at(-1).closed,false);
const hole=moveA(original,'a:6',{x:.33,y:.37});eq(hole[6],['M',.33,.37]);eq(hole[9],original[9]);eq(hole[10],['Z']);samePoint(find(top(hole).segments,'s:10').end,point(.33,.37));eq(hole.slice(0,6),original.slice(0,6));
const noChange=moveA(original,'a:0',{x:.14,y:.15});eq(noChange,original);ok(noChange!==original&&noChange[0]!==original[0]);
const implicit=freeze([['M',.1,.2],['L',.4,.2],['L',.4,.5],['Z'],['L',.12,.7],['C',.2,.75,.35,.74,.45,.7],['M',.8,.8],['M',.6,.6],['Z']]);
const I=top(implicit);ok(I.canonicalized);eq(I.ops[4],['M',.1,.2]);eq(I.subpaths.map(x=>x.closed),[true,false,false,true]);eq(I.subpaths.map(x=>x.empty),[false,false,true,true]);ok(!I.anchors.some(x=>x.opIndex===7||x.opIndex===8));
const movedImplicit=moveA(implicit,'a:4',{x:.13,y:.25});eq(movedImplicit.slice(0,4),implicit.slice(0,4));eq(movedImplicit[4],['M',.13,.25]);eq(movedImplicit[5],implicit[4]);
eq(top(moveA(implicit,'a:4',{x:.1,y:.2})).canonicalized,true,'no-op leaves original implicit source bytes');
no(()=>top([['M',.1,.1],['L',.2,.2],['Z'],['Z']]),'explicit unsupported repeated Z no silent rewrite');
const strokeLoop=freeze([['M',.4,.4],['C',.5,.2,.7,.7,.4,.4],['Z']]);
const slMoved=moveA(strokeLoop,'a:0',{x:.42,y:.46});eq(slMoved[0],['M',.42,.46]);eq(slMoved[1].slice(-2),[.42,.46]);approx(slMoved[1][1],.52);approx(slMoved[1][2],.26);approx(slMoved[1][3],.72);approx(slMoved[1][4],.76);eq(slMoved[2],['Z']);

function independentCubic(a,b,c,d,t){const u=1-t;return point(u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y);}
const cOpsPoints=(a,o)=>[a,point(o[1],o[2]),point(o[3],o[4]),point(o[5],o[6])];
function testCubic(source,t){
 const result=split(source,'s:1',t),one=cOpsPoints(point(source[0][1],source[0][2]),source[1]),
  left=cOpsPoints(one[0],result[1]),right=cOpsPoints(left[3],result[2]),stored=round10(result),leftStored=cOpsPoints(one[0],stored[1]),rightStored=cOpsPoints(leftStored[3],stored[2]);
 eq(result.length,source.length+1);eq(result[2].slice(-2),source[1].slice(-2));eq(result.slice(3),source.slice(2));eq(top(result).anchors.find(a=>a.id==='a:1')?.x,result[1][5]);
 for(let j=0;j<=40;j++){
  const u=j/40,ref=independentCubic(...one,u),q=u<=t?independentCubic(...left,u/t):independentCubic(...right,(u-t)/(1-t)),r=u<=t?independentCubic(...leftStored,u/t):independentCubic(...rightStored,(u-t)/(1-t)),d=Math.hypot(q.x-ref.x,q.y-ref.y),ds=Math.hypot(r.x-ref.x,r.y-ref.y);
  maxDeviation=Math.max(maxDeviation,d);maxStorageDeviation=Math.max(maxStorageDeviation,ds);samples++;ok(d<2e-15,'pointwise exact subdivision');ok(ds<2e-10,'ten-decimal record precision');
 }
}
let seed=12345678;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return +(0.1+0.8*seed/4294967296).toFixed(10);};
for(let i=0;i<145;i++){
 const x=rand(),y=rand(),c=freeze([['M',x,y],['C',rand(),rand(),rand(),rand(),i%5===0?x:rand(),i%5===0?y:rand()],...(i%3===0?[['Z']]:[])]);
 for(const t of [.13,.333,.5,.83])testCubic(c,t);
}
const splitClose=split(original,'s:10',.25);eq(splitClose.length,original.length+1);eq(splitClose[10][0],'L');approx(splitClose[10][1],.505);approx(splitClose[10][2],.34);eq(splitClose[11],['Z']);eq(splitClose.slice(12),original.slice(11));eq(top(splitClose).subpaths[1].closed,true);ok(top(splitClose).anchors.some(a=>a.id==='a:10'));
const splitTail=split(original,'s:4',.4);eq(splitTail[5].slice(-2),original[0].slice(-2));eq(splitTail[6],['Z']);eq(find(top(splitTail).anchors,'a:0').aliasOpIndex,5);
const closingPoint=at(original,'s:10',.25);samePoint(closingPoint,point(.505,.34));
const linear=freeze([['M',.1,.1],['L',.9,.5],['L',.9,.8]]);
const joined=split(linear,'s:1',.5);samePoint(point(joined[1][1],joined[1][2]),point(.5,.3));eq(joined[2],linear[1]);eq(find(top(joined).anchors,'a:1').deletable,true);eq(del(joined,'a:1'),linear);
const closingLine=[['M',.2,.2],['L',.8,.2],['L',.8,.8],['L',.2,.8],['Z']];const splitZ=split(closingLine,'s:4',.5);eq(splitZ[4],['L',.2,.5]);eq(splitZ[5],['Z']);eq(find(top(splitZ).anchors,'a:4').deletable,true);eq(del(splitZ,'a:4'),closingLine);
const corner=[['M',.1,.1],['L',.5,.3000000001],['L',.9,.5]];ok(!find(top(corner).anchors,'a:1').deletable);no(()=>del(corner,'a:1'),'subtle intended corner not erased');
no(()=>del(original,'a:0'));no(()=>del(original,'a:1'));no(()=>del(original,'a:13'));no(()=>del(linear,'a:1'),'actual corner');
no(()=>split(original,'s:5',.5));no(()=>split(original,'s:1',0));no(()=>split(original,'s:1',1));no(()=>split(original,'s:1',NaN));no(()=>split(linear,'s:1',1e-14));no(()=>split(original,'s:1',1e-14));
no(()=>moveA(original,'a:999',point(.2,.2)));no(()=>moveH(original,'h:2:9',point(.2,.2)));no(()=>moveA(original,'a:0',point(Infinity,.2)));no(()=>moveH(original,'h:1:1',point(0,21)));no(()=>moveA(original,'a:0',point(-.5,.2)));
no(()=>moveA(linear,'a:1',point(.1,.1)),'new degenerate line');const nearClosed=[['M',.1,.1],['L',.8,.1],['L',.8,.8],['L',.1,.1000000001],['Z']];no(()=>moveA(nearClosed,'a:3',point(.1,.1)),'cannot merge even near-closed distinct anchor');
const degeneratingC=[['M',.3,.3],['C',.3,.3,.5,.5,.3,.3]];no(()=>moveH(degeneratingC,'h:1:2',point(.3,.3)),'new degenerate cubic');
const existingZero=[['M',.2,.2],['L',.2,.2],['L',.5,.5]];eq(find(top(existingZero).segments,'s:1').splittable,false);no(()=>split(existingZero,'s:1'));
for(const invalid of [[],[['L',0,0]],[['M',.2,.3],['Q',1,2,3,4]],[['M',0,0],['C',1,2,3]],[['M',0,0],['L',NaN,0]],[['M',0,0],['L',21,0]],[['M',0,0]]])no(()=>top(invalid));
const full=[['M',.1,.1],...Array.from({length:MAX-1},(_,i)=>['L',i%2?.3:.6,i%2?.4:.7])];eq(top(full).segments.length,MAX-1);no(()=>split(full,'s:1'));no(()=>top([...full,['L',.4,.5]]));
for(const b of [{w:40,h:40},{w:48,h:30},{w:30,h:48},{w:.2,h:10}, {width:123.45,height:67.89}]){
 for(const q of [point(0,0),point(1,1),point(.34657291,.8987531),point(-.1,1.02)]){
  samePoint(norm(mm(q,b),b),q,1e-12);
 }
}
eq(mm(point(.5,.5),{w:48,h:30}),point(24,15));eq(mm(point(0,0),{w:48,h:30}),point(9,0));eq(mm(point(1,1),{w:30,h:48}),point(30,39));
no(()=>mm(point(.2,.2),{w:0,h:30}));no(()=>norm(point(Infinity,0),{w:40,h:40}));no(()=>mm(point(.2,.2),{w:1e7,h:1e-8}));
eq(JSON.stringify(original),before,'all rejected actions left the frozen original unchanged');

// Synthetic native render fixtures: true closed cubic, compound hole,
// implicit Z closing edge, and open return-to-start caps. Split all original
// nondegenerate segments at varying t, traversing from end to start so earlier
// op IDs remain stable. No user asset is involved.
const d=ops=>ops.map(([o,...v])=>o+(v.length?' '+v.join(' '):'')).join(' ');
const splitAll=raw=>{let current=clone(raw);const segments=top(raw).segments.filter(x=>x.splittable).reverse();for(const [i,s]of segments.entries())current=split(current,s.id,[.27,.5,.73][i%3]);return current;};
function clone(v){return v.map(x=>x.slice());}
const open=[['M',.10,.25],['C',.2,.08,.5,.5,.7,.3],['L',.7,.72],['C',.55,.9,.3,.6,.10,.25]];
const compound=clone(original.slice(0,11));
const implicitStroke=[['M',.14,.16],['L',.44,.16],['L',.44,.53],['Z'],['C',.14,.62,.65,.62,.82,.78]];
// Canonicalize implicit source once before splitting, so the stable IDs in
// the editing session refer to that same canonical path across all edits.
const panels=[
 {ops:compound,paint:'fill="#111111" fill-rule="evenodd" stroke="#244e82" stroke-width=".016" stroke-linejoin="miter"'},
 {ops:compound,paint:'fill="#2d7880" fill-rule="nonzero" stroke="#111111" stroke-width=".012" stroke-linejoin="round"'},
 {ops:open,paint:'fill="none" stroke="#c44935" stroke-width=".023" stroke-linecap="round" stroke-linejoin="round"'},
 {ops:implicitStroke,paint:'fill="none" stroke="#111111" stroke-width=".021" stroke-linecap="square" stroke-linejoin="miter"'}
];
const canonicalized=panels.map(z=>({...z,ops:top(z.ops).ops})),after=canonicalized.map(z=>({...z,ops:round10(splitAll(z.ops))}));
const render=items=>`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 2.04 2.04">${items.map((z,i)=>`<g transform="translate(${i%2*1.02} ${Math.floor(i/2)*1.02})"><path d="${d(z.ops)}" ${z.paint}/></g>`).join('')}</svg>`;
await writeFile(out+'/synthetic-original.svg',render(panels));await writeFile(out+'/synthetic-split.svg',render(after));await writeFile(out+'/synthetic-moved.svg',render([{...panels[0],ops:round10(moveA(compound,'a:0',point(.19,.19)))},panels[1],panels[2],panels[3]]));
await writeFile(out+'/model-results.json',JSON.stringify({status:'PASS',checks,samples,maxSubdivisionDeviation:maxDeviation,maxTenDecimalStorageDeviation:maxStorageDeviation,compoundSubpaths:3,maxOps:MAX,exactDecimalGridDelete:true},null,2));
console.log('PASS V98 path nodes:',checks,'checks;',samples,'subdivision samples; max math error',maxDeviation,'max stored 10-decimal error',maxStorageDeviation);
