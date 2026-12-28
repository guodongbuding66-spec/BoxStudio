import {buildProductionPdfV39} from '../src/productionPdfV39.js';
import {buildProductionPdfV19} from '../src/exportV19.js';
import {buildArtworkSourceV86} from '../src/imposedArtworkV86.js';
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {TEMPLATE_DEFAULTS,defaultsForTemplate,generateGeometry,normalizeStructure} from '../src/geometry.js';
import {defaultState,stateForTemplate} from '../src/model.js';
import {structureRevisionV101,mergeStructureDefaultsV101} from '../src/structureRevisionV101.js';
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from '../src/dielineCadV38.js';
import {handoffGeometrySignatureV86} from '../src/productionHandoffV86.js';
import {buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';
import {assertAuditedStructureExportV101,assertNativeStructureDocV101} from '../src/structureProductionGateV101.js';
import {buildProductionPdf,buildMultiPagePdf,buildDxf} from '../src/export.js';import {buildProductionPdfV23} from '../src/productionPdfV23.js';
import {applyDielineV77} from '../src/dielineApplyV77.js';import {prepareTemplateStateV47} from '../src/productExperienceV47.js';
import {prepareDielineBundleV93} from '../src/dielineBundleV93.js';import {verifyDielineWitnessV100} from '../src/dielineWitnessV100.js';
import {buildProjectPackageV81,inspectProjectPackageV81} from '../src/projectPackageV81.js';
import {editStructureV83} from '../src/structureControlsV83.js';
const sha=x=>createHash('sha256').update(x).digest('hex'),check=(x,m)=>{assert.ok(x,m);checks.push(m);console.log('CHECK',m);},checks=[];
const fixture=JSON.parse(readFileSync(new URL('./fixtures/r19-legacy-structural-baseline.json',import.meta.url),'utf8')),seed=structure=>{const s=structuredClone(defaultState);s.structure=structuredClone(structure);s.elements=[];s.projectName='Synthetic structural revision';s.projectId='synthetic-r20';s.dielineV38=null;return s;};
for(const row of fixture){
 const s=seed(row.structure),d=dielineDocumentFromStateV38(s),validated=validateDielineDocumentV38(d);
 check(sha(handoffGeometrySignatureV86(d))===row.geometry&&sha(buildDielinePdfV38(d))===row.pdfDiagnostic&&sha(buildDxfV38(d))===row.dxfDiagnostic,'Historic '+row.key+' exact geometry & raw diagnostic bytes match frozen R19; not approval');
 check(!validated.ok&&row.errors.every(e=>validated.errors.some(q=>q.code===e.code&&q.detail===e.detail)),'Historic original structural blockers preserved '+row.key);
 assert.throws(()=>assertAuditedStructureExportV101(s),/已阻止/);assert.throws(()=>assertNativeStructureDocV101(d),/已阻止/);
 assert.throws(()=>buildProductionPdf(s),/已阻止/);assert.throws(()=>buildMultiPagePdf([s]),/已阻止/);assert.throws(()=>buildDxf(s),/已阻止/);assert.throws(()=>buildProductionPdfV23(s),/已阻止/);assert.throws(()=>applyDielineV77(s,d),/已阻止/);check(true,'Seven structure file/production/CAD apply entrances fail closed '+row.key);
 const pkg=await buildProjectPackageV81('box',s,async()=>null),loaded=(await inspectProjectPackageV81(pkg.bytes)).state;
 check(!Object.hasOwn(loaded.structure,'topologyRevisionV101')&&sha(handoffGeometrySignatureV86(dielineDocumentFromStateV38(loaded)))===row.geometry,'Actual old project ZIP restores unmarked geometry '+row.key);
}
for(const id of ['fefco-0427','fefco-0203']){
 const s=seed(defaultsForTemplate(id)),d=dielineDocumentFromStateV38(s);check(s.structure.topologyRevisionV101===1&&structureRevisionV101(s.structure)==='revised'&&validateDielineDocumentV38(d).ok,'New explicit topology version valid '+id);
 check(prepareTemplateStateV47(defaultState,id).structure.topologyRevisionV101===1&&stateForTemplate(id).structure.topologyRevisionV101===1,'New real quick-start and template generator carry revision '+id);
 const legacy=fixture.find(x=>x.key===id).structure;check(!Object.hasOwn(mergeStructureDefaultsV101(defaultsForTemplate(id),legacy),'topologyRevisionV101')&&!Object.hasOwn(normalizeStructure(legacy),'topologyRevisionV101'),'Reading or normalizing legacy never upgrades it '+id);
 check(editStructureV83(s.structure,'length',s.structure.length+10).topologyRevisionV101===1&&!Object.hasOwn(editStructureV83(legacy,'length',legacy.length+10),'topologyRevisionV101'),'Dimension edit preserves each intended revision '+id);
 const pkg=await buildProjectPackageV81('box',s,async()=>null),loaded=(await inspectProjectPackageV81(pkg.bytes)).state;check(loaded.structure.topologyRevisionV101===1&&sha(handoffGeometrySignatureV86(dielineDocumentFromStateV38(loaded)))===sha(handoffGeometrySignatureV86(d)),'Actual new project archive preserves explicit geometry '+id);
 assert.throws(()=>normalizeStructure({...s.structure,topologyRevisionV101:'1'}),/修订版本/);check(true,'Unknown or forged marker fails explicitly '+id);
 assert.throws(()=>applyDielineV77(s,d),/原生修订/);check(true,'Cannot replace revised native folding relationships by generic CAD apply '+id);
}
const cover=seed(defaultsForTemplate('fefco-0427'));cover.elements=[{id:'fill',type:'shape',group:'artwork',panelId:'base',x:0,y:0,w:100,h:100,r:0,fill:'#f00'}];const art=buildArtworkSourceV86(cover);check(art.ok&&art.report.receiverSlotsV102?.status==='verified', 'R21 modern 0427 receiver-slot artwork now separately clipped, old serializers still blocked');assert.throws(()=>buildProductionPdf(cover),/四个真实插孔/);assert.throws(()=>buildProductionPdfV23(cover),/四个真实插孔/);assert.throws(()=>buildMultiPagePdf([cover]),/四个真实插孔/);assert.throws(()=>buildProductionPdfV19(cover),/四个真实插孔/);assert.throws(()=>buildProductionPdfV39(cover),/四个真实插孔/);check(true,'Legacy artwork PDF routes cannot bypass receiver-slot restriction');
const accepted=[],blocked=[];
for(const id of Object.keys(TEMPLATE_DEFAULTS)){const s=seed(defaultsForTemplate(id));let p;try{p=await prepareDielineBundleV93(s);}catch(e){blocked.push([id,e.message]);continue;}assert.equal(verifyDielineWitnessV100(p.witness,p.review,buildDielinePdfV38(p.doc,{spotNames:p.review.spots}),new TextEncoder().encode(buildDxfV38(p.doc))).status,'native-geometry-verified');accepted.push(id);}
check(accepted.length===38&&blocked.map(x=>x[0]).sort().join(',')==='auto-lock-bottom,imported','38 of 39 parameterized defaults pass native structure V2; only unverified auto-lock and empty import blocked (not factory certification)');
console.log('PASS R20 revision continuity and actual gates',checks.length, JSON.stringify({accepted,blocked}));
