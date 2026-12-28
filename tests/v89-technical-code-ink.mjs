// Actual source artwork -> native ICC + explicit DeviceCMYK technical code objects.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {defaultState} from '../src/model.js';
import {registerFontV74} from '../src/fontSystemV74.js';
import {buildSingleArtworkSvgV86,buildImposedArtworkV86} from '../src/imposedArtworkV86.js';
import {artworkPdfFromSvgV87} from '../src/artworkPdfV87.js';
import {artworkPdfFromSvgV88} from '../src/artworkPdfV88.js';
import {technicalFixtureV89} from './v89-technical-code-fixture.mjs';
if(import.meta.url===new URL(process.argv[1],'file:').href){
 const out='artifacts/v89-technical-code-ink';await mkdir(out,{recursive:true});
 const font=await readFile('assets/fonts-v74/lato-400.ttf');registerFontV74('lato',400,font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength));
 const {state,samples,regions}=technicalFixtureV89(defaultState),source=buildSingleArtworkSvgV86(state,{doc:state.dielineV38}),before=structuredClone(state),profileBytes=await readFile('tests/fixtures/cmyk-v88-synthetic-test.icc'),opt={profileBytes,profileName:'synthetic test-only ICC',renderingIntent:'relative'};
 const def=await artworkPdfFromSvgV88(source,opt),k=await artworkPdfFromSvgV88(source,{...opt,technicalCodesKOnly:true});
 assert.equal(def.report.technicalCodesKOnly,false);assert.equal(def.report.technicalCodePolicy.mode,'icc-converted');assert.equal(k.report.technicalCodePolicy.mode,'process-k-only');assert.equal(k.report.technicalCodesKOnly,true);
 assert.equal(k.report.technicalCodePolicy.objectCount,3);assert.equal(k.report.technicalCodePolicy.placementCount,1);assert.equal(k.report.technicalCodePolicy.printedObjectCount,3);
 assert.equal(k.report.technicalCodePolicy.overprintDisabled,true);assert.equal(k.report.technicalCodePolicy.quietZoneKnockout,true);
 assert.deepEqual(k.report.technicalCodePolicy.objects.map(o=>[o.id,o.knockoutRects,o.outlinedLabels]),[['legacy-combo',2,1],['generated-128',1,1],['generated-qr',1,0]]);
 assert.ok(k.report.technicalCodePolicy.objects.every(o=>o.moduleRects>0));assert.equal(k.report.colorConversionStats.vectorColors,3);assert.ok(def.report.colorConversionStats.vectorColors>k.report.colorConversionStats.vectorColors);assert.equal(k.report.pdfX,false);
 const settings={width:400,height:670,margin:5,gripper:3,bleed:1,gap:2,orientation:'rotate',quantity:500,method:'rectangular'},sheet=buildImposedArtworkV86(state,state.dielineV38,settings,{actualBleed:0}),imposed=await artworkPdfFromSvgV88(sheet,{...opt,technicalCodesKOnly:true}),imposedDefault=await artworkPdfFromSvgV88(sheet,opt);
 assert.ok(sheet.plan.count>=2&&sheet.plan.placements.every(p=>p.rotation===90));assert.deepEqual(imposed.report.placements.map(p=>p.matrix),sheet.plan.placements.map(p=>p.matrix));assert.equal(imposed.report.technicalCodePolicy.printedObjectCount,3*sheet.plan.count);assert.deepEqual(state,before);
 for(const [name,pdf] of [['single-k',k],['single-default',def],['rotated-k',imposed],['rotated-default',imposedDefault]]){await writeFile(out+'/'+name+'.pdf',pdf.bytes);await writeFile(out+'/'+name+'-report.json',JSON.stringify(pdf.report,null,2));}
 await writeFile(out+'/single-rgb.svg',source.svg);await writeFile(out+'/sample-points.json',JSON.stringify({samples,regions,placements:imposed.report.placements},null,2));
 const bad=structuredClone(source);bad.svg=bad.svg.replace('data-v89-code-role="module"','data-v89-code-role="bad"');await assert.rejects(()=>artworkPdfFromSvgV88(bad,{...opt,technicalCodesKOnly:true}),/未知编码着色角色/);
 await assert.rejects(()=>artworkPdfFromSvgV88(source,{...opt,technicalCodesKOnly:'true'}),/必须显式/);
 const layer=structuredClone(state);layer.elements=layer.elements.filter(e=>e.type!=='barcode-qr-group');layer.elements[0].zIndex=99;
 const overlapped=buildSingleArtworkSvgV86(layer,{doc:layer.dielineV38});
 await assert.rejects(()=>artworkPdfFromSvgV88(overlapped,{...opt,technicalCodesKOnly:true}),/留白可能被后绘制图文/);
 assert.ok((await artworkPdfFromSvgV88(overlapped,opt)).bytes.length>1000);assert.ok((await artworkPdfFromSvgV87(source)).bytes.length>1000);
 console.log('PASS opt-in single K, exact code roles, same ordinary ICC, no silent overlap, '+sheet.plan.count+' rotated placements',imposed.report.technicalCodePolicy);
}
