import assert from 'node:assert/strict';
import {defaultState} from '../src/model.js';
import {defaultsForTemplate,generateGeometry,calibrationReportV88} from '../src/geometry.js';
import {createLegacyCalibrationV88} from '../src/legacyCalibrationV88.js';
import {buildProjectPackageV81,inspectProjectPackageV81} from '../src/projectPackageV81.js';
import {prepareHandoffV86,buildHandoffV86,verifyHandoffV86,handoffGeometrySignatureV86} from '../src/productionHandoffV86.js';
const check=(v,m)=>{assert.ok(v,m);console.log('CHECK',m);};
for(const box of ['side-seal-rsc','mailer-150010']){
 let s=structuredClone(defaultState);s.structure=defaultsForTemplate(box);delete s.dielineV38;
 const initial=await prepareHandoffV86(s,{mode:'structure'}),g=generateGeometry(s.structure),raw=calibrationReportV88(s.structure,g).current;
 check(initial.ok&&initial.review.legacyDimensionCalibration.current.estimatedInside===null&&initial.review.legacyDimensionCalibration.current.estimatedOutside===null,box+' no sample means no estimated finished inside/outside');
 assert.deepEqual(initial.review.legacyDimensionCalibration.current.actualCreaseBasis,raw.actualCreaseBasis);
 const measured={inside:{},basis:raw.actualCreaseBasis,external:{}};
 for(const k of ['L','W','H']){measured.inside[k]=Math.round((measured.basis[k]-1)*1000)/1000;measured.external[k]=Math.round((measured.basis[k]+2)*1000)/1000;}
 s.structure=createLegacyCalibrationV88(s.structure,g.structure,measured.basis,measured,'合成验收样本 · 非实际印厂');
 const p=await prepareHandoffV86(s,{mode:'structure'}),r=p.review.legacyDimensionCalibration;
 check(p.ok&&r.current.modelActive&&r.sample.label.includes('合成'),box+' explicit synthetic sample activated; reported as estimate');
 assert.deepEqual(r.current.estimatedInside,measured.inside);assert.deepEqual(r.current.estimatedOutside,measured.external);
 check(handoffGeometrySignatureV86(initial.struct.active)===handoffGeometrySignatureV86(p.struct.active),box+' calibration application unchanged structural geometry');
 const z=await buildHandoffV86(p,{acceptWarnings:true}),v=await verifyHandoffV86(z.bytes,{expectedManifestSha256:z.manifestSha256});
 assert.deepEqual(v.manifest.review.legacyDimensionCalibration,r);
 check(v.manifest.review.legacyDimensionCalibration.current.modelActive&&p.checks.some(c=>c.code==='DIMENSION_CALIBRATION_V88'&&c.severity==='warning'),box+' real candidate manifest includes only estimated sample dimensions and explicit review warning');
 const portable=await buildProjectPackageV81('box',s,()=>{throw Error('Unexpected fixture attachment')});const reopened=(await inspectProjectPackageV81(portable.bytes)).state;assert.deepEqual(reopened.structure.legacyCalibrationV88,s.structure.legacyCalibrationV88);check(calibrationReportV88(reopened.structure).current.modelActive,box+' editable project ZIP keeps sample and active calibration');
 const stale=structuredClone(s);stale.structure.thickness+=.5;const t=await prepareHandoffV86(stale,{mode:'structure'}),st=t.review.legacyDimensionCalibration.current;
 check(st.stale&&!st.modelActive&&!st.estimatedInside&&!st.estimatedOutside&&st.actualCreaseBasis,box+' thickness change invalidates estimates while keeping actual fold basis');
}
console.log('PASS V88 calibrated structural handoff 12 checks plus exact geometry/metadata equality');
