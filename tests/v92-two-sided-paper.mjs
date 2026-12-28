import assert from 'node:assert/strict';
import validator from 'gltf-validator';
import {PAPER_PRESETS_V92,insideResponseV92,validateInsideV92} from '../src/paperTwoSideV92.js';
import {paperAppearanceV77,validatePaperV77,PAPER_PRESETS_ALL_V80} from '../src/paperMaterialsV77.js';
import {generateGeometry,defaultsForTemplate,TEMPLATE_DEFAULTS} from '../src/geometry.js';
import {buildFoldGraph} from '../src/foldgraph.js';
import {foldedMeshesV71,encodeGlbV71} from '../src/threeExportV71.js';
import {defaultState} from '../src/model.js';
import {legacyProcessV88} from '../src/legacyCalibrationV88.js';
import {corrugatedSectionPixelsV79,paperHeightPixelsV79} from '../src/paperTextureV79.js';
import {encodePaperLibrary,mergePaperLibrary} from '../src/dielineBenchV82.js';
import {exportResourcesV84,inspectResourcesV84,RESOURCE_KEYS_V84} from '../src/portableResourcesV84.js';
let checks=0;const check=(actual,expected)=>{assert.deepEqual(actual,expected);checks++;},ok=v=>{assert.ok(v);checks++;};
const signature=g=>JSON.stringify({width:g.width,height:g.height,panels:g.panels,lines:g.lines});
const fixtures=['sleeve-carton','straight-tuck-end','glued-tray','four-panel-sleeve'];
const linear=hex=>[1,3,5].map(i=>{const x=parseInt(hex.slice(i,i+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});
check(PAPER_PRESETS_V92.length,6);check(PAPER_PRESETS_ALL_V80.length,38);check(new Set(PAPER_PRESETS_ALL_V80.map(p=>p.id)).size,38);
const example=PAPER_PRESETS_V92[1];
const legacy=defaultsForTemplate('side-seal-rsc');ok(!Object.hasOwn(legacyProcessV88(legacy),'insideV92'));check(legacyProcessV88({...legacy,paperV77:example}).insideV92,JSON.stringify(example.insideV92));
for(const p of PAPER_PRESETS_V92){
 check(validatePaperV77(p).insideV92,p.insideV92);check(paperAppearanceV77({materialId:p.id}).insideV92,p.insideV92);
 check(insideResponseV92(p).roughness,p.insideV92.roughness);
 check(insideResponseV92(p).specular,p.insideV92.specular);
 const custom={...p,id:'custom-'+p.id};
 check(mergePaperLibrary([],encodePaperLibrary([custom])).rows[0].insideV92,p.insideV92);
 const mem=new Map([[RESOURCE_KEYS_V84.papers,JSON.stringify([custom])]]),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 const portable=await inspectResourcesV84((await exportResourcesV84(storage)).text);check(portable.data.papers[0].insideV92,p.insideV92);
}
for(const bad of [null,{}, {...example.insideV92,schema:'bad'},{...example.insideV92,coreColor:'red'},{...example.insideV92,roughness:.01},{...example.insideV92,specular:1.1},{...example.insideV92,finish:'gold'},{...example.insideV92,texture:{...example.insideV92.texture,kind:'corrugated'}},{...example.insideV92,texture:{...example.insideV92.texture,scale:0}},{...example.insideV92,texture:{...example.insideV92.texture,angle:181}},{...example.insideV92,texture:{...example.insideV92.texture,strength:NaN}}]){assert.throws(()=>validateInsideV92(bad));checks++;}
check(paperAppearanceV77({materialId:'sbs-paperboard'}).insideV92,undefined);const disabled={...example};delete disabled.insideV92;check(paperAppearanceV77({materialId:example.id,paperV77:disabled}).insideV92,undefined);
ok(corrugatedSectionPixelsV79(32,'#bbaaa0').some((v,i)=>v!==corrugatedSectionPixelsV79(32)[i]));
ok(paperHeightPixelsV79('laid',32,0).some((v,i)=>v!==paperHeightPixelsV79('laid',32,90)[i]));
for(const id of Object.keys(TEMPLATE_DEFAULTS)){
 const structure=defaultsForTemplate(id),g=generateGeometry(structure),draft={...structure,paperV77:{...example,thickness:structure.thickness}},next=generateGeometry(draft);
 check(signature(next),signature(g));
}
for(const id of fixtures){
 const structure={...defaultsForTemplate(id),materialId:example.id,paperV77:example},state={...structuredClone(defaultState),structure,elements:[]},geo=generateGeometry(structure),graph=buildFoldGraph(geo),meshes=foldedMeshesV71(state,geo,graph,{progress:0}),bytes=encodeGlbV71(meshes,{thicknessMm:structure.thickness,innerColor:example.inner,finish:example.finish}),dv=new DataView(bytes.buffer),len=dv.getUint32(12,true),gltf=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+len)));
 check(meshes.insideV92,example.insideV92);check(gltf.extras.insideV92,example.insideV92);
 for(const mesh of gltf.meshes){const [front,inside,edge]=mesh.primitives.map(p=>gltf.materials[p.material]);check(front.pbrMetallicRoughness.roughnessFactor,.25);check(inside.pbrMetallicRoughness.baseColorFactor,[...linear(example.inner),1]);check(inside.pbrMetallicRoughness.roughnessFactor,example.insideV92.roughness);check(inside.extensions.KHR_materials_specular.specularFactor,example.insideV92.specular);check(inside.extensions.KHR_materials_clearcoat.clearcoatFactor,.4);check(edge.pbrMetallicRoughness.baseColorFactor,[...linear(example.insideV92.coreColor),1]);}
 const report=await validator.validateBytes(bytes);check(report.issues.numErrors,0);
 const g0=generateGeometry({...structure,paperV77:disabled});check(signature(g0),signature(geo));
}
console.log('PASS V92 two-sided paper: '+checks+' checks, '+Object.keys(TEMPLATE_DEFAULTS).length+' structural templates unchanged, six original optical presets, independent PBR and portable preset validation.');
