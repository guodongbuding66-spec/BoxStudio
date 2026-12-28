import assert from 'node:assert/strict';
import {defaultState} from '../src/model.js';
import {TEMPLATE_DEFAULTS,defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {defaultWindowV89} from '../src/physicalWindowV89.js';
import {prepareDielineBundleV93} from '../src/dielineBundleV93.js';
import {verifyDielineWitnessV100,makeDielineWitnessV100} from '../src/dielineWitnessV100.js';
import {buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';
const enc=new TextEncoder(),dec=new TextDecoder(),checks=[];const check=(x,m)=>{assert.ok(x,m);checks.push(m);console.log('CHECK',m);};
function output(p){return[buildDielinePdfV38(p.doc,{spotNames:p.review.spots}),enc.encode(buildDxfV38(p.doc))];}
const accepted=[],blocked=[];
for(const key of Object.keys(TEMPLATE_DEFAULTS)){
 const s=structuredClone(defaultState);s.structure=defaultsForTemplate(key);delete s.structure.topologyRevisionV101; // freeze historical R19 default geometry; R20 new defaults have separate acceptance
 s.dielineV38=null;
 let p;try{p=await prepareDielineBundleV93(s);}catch(e){blocked.push([key,e.message]);continue;}
 const [pdf,dxf]=output(p);check(verifyDielineWitnessV100(p.witness,p.review,pdf,dxf).status==='native-geometry-verified','Independent exact PDF/DXF witness for '+key);accepted.push(key);
}
assert.equal(accepted.length,36);assert.deepEqual(blocked.map(x=>x[0]).sort(),['imported','fefco-0427','auto-lock-bottom','fefco-0203'].sort());check(true,'Three existing default structural intersection blockers + empty import remain fail-closed');
const s=structuredClone(defaultState);s.structure=defaultsForTemplate('sleeve-carton');s.structure.windowV89=defaultWindowV89(generateGeometry(s.structure));s.dielineV38=null;s.projectName='PRIVATE-NOT-IN-WITNESS';s.variables={secret:'PRIVATE-VARIABLE'};s.exportOptions.spotNames.CUT='KnifeX100';
const p=await prepareDielineBundleV93(s),[pdf,dxf]=output(p);check(verifyDielineWitnessV100(p.witness,p.review,pdf,dxf).nativeCurveCount===4,'Window four native contours and custom processing ink');
check(!JSON.stringify(p.witness).includes('PRIVATE')&&Object.keys(p.witness).sort().join(',')==='board,edges,nodes,schema','Witness carries only numeric geometry and whitelisted edge kinds, no user data');
const rejects=(w,r,f,g,expected)=>{assert.throws(()=>verifyDielineWitnessV100(w,r,f,g),expected);checks.push('reject '+expected);};
let changed=dec.decode(dxf).replace(/(0\nLINE\n8\nCUT\n10\n)([0-9.]+)/,(_,before,n)=>before+(Number(n)+1).toFixed(3));assert.notEqual(changed,dec.decode(dxf));rejects(p.witness,p.review,pdf,enc.encode(changed),/DXF 实际毫米路径/);
changed=dec.decode(pdf).replace(/( m )([0-9.\-]+)( )/,(_,pre,n,post)=>pre+(Number(n)+1).toFixed(3)+post);assert.notEqual(changed,dec.decode(pdf));rejects(p.witness,p.review,enc.encode(changed),dxf,/PDF\/AI 实际加工路径/);
const review=structuredClone(p.review);review.cutMm.w+=1;rejects(p.witness,review,pdf,dxf,/刀线范围/);
const q=structuredClone(p.witness);q.nodes[0][0]+=1;rejects(q,p.review,pdf,dxf,/几何复核/);
const w=structuredClone(p.witness);w.secret='anything';rejects(w,p.review,pdf,dxf,/格式/);
const k=structuredClone(p.witness);k.edges[0][1]=k.nodes.length;rejects(k,p.review,pdf,dxf,/引用/);
const n=structuredClone(p.witness);n.nodes[0][0]='12';rejects(n,p.review,pdf,dxf,/坐标/);
check(true,'Reject changed path coordinates even if file hashes were recomputed; reject invalid witness shape and false range');
console.log('PASS R19 structural witness',checks.length,'checks; inherited refused',JSON.stringify(blocked));
