import assert from 'node:assert/strict';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {defaultWindowV89,windowTargetsV89,windowMeshV89,WINDOW_INK_BLOCK_V89} from '../src/physicalWindowV89.js';
import {buildFoldGraph} from '../src/foldgraph.js';
import {buildTextureProofModel} from '../src/threeArtworkProof.js';
import {foldedMeshesV71,encodeGlbV71} from '../src/threeExportV71.js';
import {boardSurfacesV77} from '../src/boardSurfaceV77.js';
import {corrugatedEdgeV80} from '../src/corrugatedGeometryV80.js';
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from '../src/dielineCadV38.js';
import {buildDielineSvgV38,buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';
import {buildDxf,pdfxCandidateIssues} from '../src/export.js';
import {buildSingleArtworkSvgV86} from '../src/imposedArtworkV86.js';
import {sourceDielineV84,measureDielineV84,imposedDocumentV84} from '../src/impositionV84.js';
import {commitStructureDraftV83,editStructureV83} from '../src/structureControlsV83.js';
import {applyDielineV77} from '../src/dielineApplyV77.js';
import {buildStructuralTopologyV39} from '../src/structuralTopologyV39.js';
import {buildFinishFilesV79} from '../src/finishExportV79.js';
import {defaultState} from '../src/model.js';
import {createLegacyCalibrationV88} from '../src/legacyCalibrationV88.js';
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++},throws=(f,r)=>{assert.throws(f,r);checks++};
const near=(a,b,e=1e-5)=>ok(Math.abs(a-b)<=e,`${a} ≠ ${b}`),area3=(a,b,c)=>{const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;};
const bytes=b=>new TextDecoder().decode(b),baseState=s=>({...structuredClone(defaultState),structure:s,elements:[],selectedId:null});
const pointInTri=(q,a,b,c)=>{const d=(u,v)=>((v[0]-u[0])*(q[1]-u[1])-(v[1]-u[1])*(q[0]-u[0]));return d(a,b)>=-1e-8&&d(b,c)>=-1e-8&&d(c,a)>=-1e-8;};
let cases=0;
for(const t of ['side-seal-rsc','mailer-150010','fefco-0427','straight-tuck-end','reverse-tuck-end','sleeve-carton','four-panel-sleeve']){
 const s=defaultsForTemplate(t),g0=generateGeometry(s),f0=buildFoldGraph(g0),doc0=dielineDocumentFromStateV38({structure:s});
 for(const p of windowTargetsV89(g0))for(const radius of [0,4]){
  cases++;const w={...defaultWindowV89(g0,p.id),radius},structure={...s,windowV89:w},state=baseState(structure),g=generateGeometry(structure),r=g.physicalWindowV89,geoPanel=g.panelMap[p.id],mesh=windowMeshV89(geoPanel);
  eq(r.status,'valid',r.reason);eq(g.width,g0.width);eq(g.height,g0.height);eq(g.manufacturing,g0.manufacturing);eq(buildFoldGraph(g),f0,'hinges/axes and graph unchanged');
  eq(g.cutLines.slice(0,g0.cutLines.length),g0.cutLines);eq(g.cutLines.length-g0.cutLines.length,4);eq((g.cutCurves||[]).length-(g0.cutCurves||[]).length,radius?4:0);
  const holeArea=w.width*w.height-(4-Math.PI)*radius*radius;near(r.removedAreaMm2,holeArea,.001);near(mesh.area,geoPanel.w*geoPanel.h-mesh.holeArea);
  ok(Math.abs(mesh.holeArea-holeArea)<=r.outlineLengthMm*.025,'mesh sagitta bound area');ok(mesh.triangles.every(tri=>!pointInTri([r.bounds.x+r.width/2,r.bounds.y+r.height/2],...tri.map(i=>mesh.points[i]))),'no triangle fills hole center');
  eq(mesh.boundaries.length,2);const proof=buildTextureProofModel(state,g,f0).panels.find(p=>p.panelId===w.panelId);near(proof.uvMap.windowMeshAreaMm2,mesh.area);
  for(const progress of [0,50,100]){const p3=foldedMeshesV71(state,g,f0,{progress}).panels.find(p=>p.panelId===w.panelId),sur=boardSurfacesV77(p3,s.thickness);near(p3.uvMap.triangles.reduce((n,t)=>n+area3(...t.map(i=>p3.points[i])),0),mesh.area,1e-4);eq(sur.find(x=>x.name==='edge').positions.length/18,mesh.boundaries.flat().length,'outer and inside hole edges only');}
  const doc=dielineDocumentFromStateV38(state),m=measureDielineV84(doc),notes=doc.metadata.physicalWindowV89;eq(notes.status,'valid');eq(doc.edges.length-doc0.edges.length,radius?8:4);
  const oldArcs=(doc0.edges||[]).filter(e=>e.curve==='arc').length;eq(doc.edges.filter(e=>e.curve==='arc').length-oldArcs,radius?4:0);const by=new Map(doc.nodes.map(n=>[n.id,n])),bb=r.bounds,inside=n=>n.x>=bb.x-.001&&n.x<=bb.x+bb.w+.001&&n.y>=bb.y-.001&&n.y<=bb.y+bb.h+.001,loop=doc.edges.filter(e=>e.lineType==='CUT'&&inside(by.get(e.a))&&inside(by.get(e.b)));eq(loop.length,radius?8:4);const degree=new Map();for(const e of loop)for(const id of [e.a,e.b])degree.set(id,(degree.get(id)||0)+1);ok([...degree.values()].every(x=>x===2)&&degree.size===loop.length,'window is an independent degree-two closed CUT ring');
  eq(m.validation.errors,validateDielineDocumentV38(doc).errors);ok(buildDielineSvgV38(doc).includes('data-curve="'+(radius?'arc':'line')+'"'));
  ok(bytes(buildDielinePdfV38(doc)).startsWith('%PDF-1.7'));eq((buildDxfV38(doc).match(/\nARC\n/g)||[]).length-oldArcs,radius?4:0);eq((buildDxf(state).match(/\nARC\n/g)||[]).length-oldArcs,radius?4:0);
  eq(pdfxCandidateIssues(state),[WINDOW_INK_BLOCK_V89]);throws(()=>buildSingleArtworkSvgV86(state),/没有可见印刷图文|源刀版存在结构错误/);throws(()=>applyDielineV77(state,doc),/开窗/);ok(!buildStructuralTopologyV39(state,{doc}).ok);
 }
}
const base=defaultsForTemplate('mailer-150010'),g0=generateGeometry(base),w=defaultWindowV89(g0,'lid'),structure={...base,windowV89:w},state=baseState(structure),good=generateGeometry(structure),doc=dielineDocumentFromStateV38(state);
for(const change of [{width:9999},{height:0},{x:-1},{y:1},{radius:1000},{radius:.1},{margin:100},{template:'side-seal-rsc'},{panelId:'glue'},{width:'abc'},{schema:'bad'}]){
 const bad=baseState({...base,windowV89:{...w,...change}}),g=generateGeometry(bad.structure),d=dielineDocumentFromStateV38(bad);
 eq(g.physicalWindowV89.status,'invalid');eq(g.cutLines,g0.cutLines);ok(validateDielineDocumentV38(d).errors.some(x=>x.code==='PHYSICAL_WINDOW_INVALID'));for(const build of [buildDielineSvgV38,buildDielinePdfV38,buildDxfV38])throws(()=>build(d),/开窗/);
}
throws(()=>editStructureV83(structure,'width',60),/开窗/);
const stale=baseState(base);stale.dielineV38=dielineDocumentFromStateV38(stale);stale.topologyV39={old:true};const c=commitStructureDraftV83(stale,structure);ok(!c.dielineV38&&!c.topologyV39);eq(sourceDielineV84({...state,dielineV38:stale.dielineV38}).doc.edges,doc.edges);
const cad=structuredClone(stale);cad.dielineV38.nodes[0].x+=5;throws(()=>commitStructureDraftV83(cad,structure),/刀版草稿/);ok(!commitStructureDraftV83(cad,structure,{replaceCad:true}).dielineV38);
const m=foldedMeshesV71(state,good,buildFoldGraph(good),{progress:100}),mesh=m.panels.find(p=>p.panelId==='lid'),glb=encodeGlbV71(m,{thicknessMm:base.thickness}),header=new DataView(glb.buffer),j=JSON.parse(bytes(glb.slice(20,20+header.getUint32(12,true))).trim());eq(j.nodes.find(x=>x.extras.panelId==='lid').name,mesh.label);ok(j.meshes.find(x=>x.name==='lid').primitives.length>=3);
const cor=corrugatedEdgeV80(mesh,base.thickness,{flutePitch:3,fluteLayers:1});ok(cor.positions.length>0&&cor.positions.every(Number.isFinite));ok(cor.positions.length/3>mesh.uvMap.boundaries.flat().length*6);
await assert.rejects(buildFinishFilesV79(state,good),/开窗/);checks++;
const installed={...state,dielineV38:doc},removed=commitStructureDraftV83(installed,base);eq(removed.structure,base);ok(!removed.dielineV38);
const plan=imposedDocumentV84(doc,{width:1600,height:1200,margin:10,gripper:10,gap:6,bleed:0,orientation:'mixed',method:'rectangular',quantity:4},{acceptWarnings:true});const copies=plan.plan.placements.length;ok(copies>=1);eq(plan.doc.edges.filter(x=>x.curve==='arc').length,copies*4);
const calibrated=createLegacyCalibrationV88(base,g0.structure,g0.legacyMeasurementV88.basis,{inside:{L:298,W:198,H:58},basis:g0.legacyMeasurementV88.basis,external:{L:303,W:204,H:63}},'合成样本');ok(generateGeometry(calibrated).legacyMeasurementV88.calibration.active);ok(!generateGeometry({...calibrated,windowV89:w}).legacyMeasurementV88.calibration.active);
console.log('PASS V89 physical window:',checks,'checks,',cases,'rectangular/rounded panel fixtures, native CUT & mesh + export fail-closed');
