import assert from 'node:assert/strict';import {mkdir,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';import {defaultState} from '../src/model.js';
import {createLegacyCalibrationV88} from '../src/legacyCalibrationV88.js';import {basisProofV109,basisReadingV109,planBasisChangeV109} from '../src/dimensionBasisV109.js';
import {dielineDocumentFromStateV38 as docFn} from '../src/dielineCadV38.js';import {buildDielineSvgV38 as svg,buildDielinePdfV38 as pdf,buildDxfV38 as dxf} from '../src/productionExportV38.js';
import {imposedDocumentV84} from '../src/impositionV84.js';import {buildProjectPackageV81,inspectProjectPackageV81} from '../src/projectPackageV81.js';import {commitStructureDraftV83} from '../src/structureControlsV83.js';
const out=resolve('artifacts/v109-dimension-basis/native');await mkdir(out,{recursive:true});let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;},ok=a=>{assert.ok(a);checks++;},fail=fn=>{assert.throws(fn);checks++;},axes=['L','W','H'],keys=['length','width','height'],vec=o=>axes.map(k=>o[k]),map=(o,f)=>Object.fromEntries(axes.map((k,i)=>[k,f(o[k],i)])),r=n=>Math.round(n*1000)/1000;
const stock={width:1350,height:1350,margin:7,gripper:6,bleed:1,gap:4,orientation:'rotate',quantity:8},pkg=s=>({...structuredClone(defaultState),structure:s,elements:[],selectedId:null});
const doc=s=>docFn({structure:s}),sig=d=>({nodes:d.nodes,edges:d.edges,extent:[d.width,d.height]}),files=d=>({svg:svg(d),pdf:pdf(d),dxf:dxf(d)});
const previous=process.argv[2],old=previous?await Promise.all(['dielineCadV38','productionExportV38','impositionV84'].map(n=>import(pathToFileURL(resolve(previous,'src/'+n+'.js'))))):null;
let cases=0,nativeChecks=0,rotated=0;
for(const t of ['mailer-150010','side-seal-rsc'])for(const off of [0,1]){
 let s=defaultsForTemplate(t);if(off){s.length+=12.125;s.width+=9.375;s.height+=2.125;}const g=generateGeometry(s),ref=basisReadingV109(s),D=ref.values;
 fail(()=>basisReadingV109(s,'internal'));fail(()=>basisProofV109(s,'external'));fail(()=>planBasisChangeV109(s,'manufacturing','reinterpret'));
 const inner=map(D,(v,i)=>r(v-[2.25,1.875,1.5][i])),outer=map(D,(v,i)=>r(v+[3.5,2.25,1.125][i]));
 const sample=createLegacyCalibrationV88(s,g.structure,D,{inside:inner,basis:D,external:outer},'R28 合成验收 · 非工厂实测'),frozen=JSON.stringify(sample);
 const size=t==='side-seal-rsc'?{...stock,width:4400,height:4400}:stock;const sd=doc(sample),im=imposedDocumentV84(sd,size,{acceptWarnings:true});ok(im.plan.placements.length>=2&&im.plan.placements.every(p=>p.rotation===90));rotated+=im.plan.placements.length;
 const basefiles=[files(sd),files(im.doc)];
 if(old){const od=old[0].dielineDocumentFromStateV38({structure:sample}),odocs=[od,old[2].imposedDocumentV84(od,size,{acceptWarnings:true}).doc];for(let i=0;i<2;i++){for(const [k,fn] of Object.entries({svg:old[1].buildDielineSvgV38,pdf:old[1].buildDielinePdfV38,dxf:old[1].buildDxfV38})){eq(fn(odocs[i]),basefiles[i][k]);nativeChecks++;}}}
 for(const origin of ['manufacturing','internal','external']){
  const original=planBasisChangeV109(sample,origin,'equivalent').next,orig=basisReadingV109(original,origin).values;
  for(const target of ['internal','external','manufacturing']){
   const physical=basisReadingV109(original,target);for(const unit of ['mm','in']){const proof=basisProofV109(original,target,unit);eq(vec(proof.values),vec(physical.values));eq((proof.svg.match(/data-axis=/g)||[]).length,3);eq((proof.svg.match(/data-edge-id=/g)||[]).length,sd.edges.length);eq(vec(proof.reference),vec(D));}
   const conv=planBasisChangeV109(original,target);eq(conv.after,D);eq(conv.geometryChanged,false);const ud=doc(conv.next),ui=imposedDocumentV84(ud,size,{acceptWarnings:true}).doc;eq(sig(ud),sig(sd));eq(sig(ui),sig(im.doc));for(const [i,dd] of [ud,ui].entries())for(const [k,data] of Object.entries(files(dd))){eq(data,basefiles[i][k]);nativeChecks++;}
   const re=planBasisChangeV109(original,target,'reinterpret');eq(re.inputAfter,orig);eq(vec(re.after),axes.map(k=>r(D[k]+orig[k]-physical.values[k])));const res=doc(re.next);eq(JSON.stringify(sig(res))!==JSON.stringify(sig(sd)),origin!==target);const checked=basisReadingV109(re.next,target);for(const [i,span] of checked.references.entries()){eq(r(span.h?span.w:span.height),re.after[axes[i]]);}
   eq(commitStructureDraftV83(pkg(original),conv.next).variables,pkg(original).variables);const name=[t,off,origin,target].join('-');
   if(origin==='manufacturing'&&t==='mailer-150010'){const rr=imposedDocumentV84(res,size,{acceptWarnings:true});for(const [i,dd] of [res,rr.doc].entries())for(const [ext,body] of Object.entries(files(dd)))await writeFile(resolve(out,name+'-'+(i?'sheet':'single')+'.'+ext),body);await writeFile(resolve(out,name+'.json'),JSON.stringify({size:re.after,plans:rr.plan.placements,imposed:[rr.doc.width,rr.doc.height],single:[res.width,res.height],panels:generateGeometry(re.next).panels.map(({id,x,y,w,h})=>({id,x,y,w,h}))}));}
   cases++;
  }
 }
 eq(JSON.stringify(sample),frozen);fail(()=>basisReadingV109({...sample,thickness:sample.thickness+.1},'external'));fail(()=>basisReadingV109({...sample,length:sample.length*2},'internal'));
 const changed=planBasisChangeV109(sample,'external','reinterpret'),p=await inspectProjectPackageV81((await buildProjectPackageV81('box',pkg(changed.next),()=>null)).bytes);eq(p.state.structure.legacyCalibrationV88,sample.legacyCalibrationV88);eq(basisReadingV109(p.state.structure,'external').values,D);
}
fail(()=>basisReadingV109(defaultsForTemplate('display-tray')));fail(()=>basisReadingV109(defaultsForTemplate('mailer-150010'),'toString'));fail(()=>planBasisChangeV109(defaultsForTemplate('mailer-150010'),'manufacturing','wrong'));const result={checks,cases,nativeByteChecks:nativeChecks,baselineCompared:!!old,rotatedPlacementsInFourReferenceCases:rotated};await writeFile(resolve(out,'summary.json'),JSON.stringify(result,null,2));console.log('PASS R28 dimension basis',result);
