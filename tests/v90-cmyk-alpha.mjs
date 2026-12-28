import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {defaultState} from '../src/model.js';
import {registerFontV74} from '../src/fontSystemV74.js';
import {buildSingleArtworkSvgV86,buildImposedArtworkV86} from '../src/imposedArtworkV86.js';
import {artworkPdfFromSvgV88} from '../src/artworkPdfV88.js';
import {artworkPdfFromSvgV87} from '../src/artworkPdfV87.js';
import {transparencyFixtureV90} from './v90-cmyk-alpha-fixture.mjs';
const out='artifacts/v90-cmyk-alpha';await mkdir(out,{recursive:true});
const font=await readFile('assets/fonts-v74/lato-400.ttf');registerFontV74('lato',400,font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength));
const {state,points,codeSamples,regions}=await transparencyFixtureV90(defaultState),before=structuredClone(state),doc=state.dielineV38,src=buildSingleArtworkSvgV86(state,{doc}),profileBytes=await readFile('tests/fixtures/cmyk-v88-synthetic-test.icc'),opts={profileBytes,profileName:'CC0 synthetic test ICC',nativeCmykTransparency:true,technicalCodesKOnly:true,renderingIntent:'relative'};
await assert.rejects(()=>artworkPdfFromSvgV88(src,{...opts,nativeCmykTransparency:false}),/透明/);
await assert.rejects(()=>artworkPdfFromSvgV88(src,{...opts,nativeCmykTransparency:'true'}),/显式选择/);
const native=await artworkPdfFromSvgV88(src,opts);const t=native.report.cmykTransparencyPolicy;
assert.ok(t.enabled&&t.used&&t.profileSha256===native.report.profileSha256&&t.sourceIsolated&&t.pageIsolated&&t.defaultCmykRemappedToProfile&&t.normalBlendOnly&&!t.flattened);
assert.equal(t.softMaskImages,1);assert.equal(t.softMaskGradients,2);assert.equal(t.transparentImagePlacements,2);assert.ok(t.constantAlphaPaints>=3);
assert.equal(native.report.technicalCodePolicy.objectCount,3);assert.equal(native.report.pdfX,false);
const opts2={...opts,technicalCodesKOnly:false},sheet=buildImposedArtworkV86(state,doc,{width:400,height:670,margin:5,gripper:3,bleed:1,gap:2,orientation:'rotate',quantity:500,method:'rectangular'},{actualBleed:0}),imposed=await artworkPdfFromSvgV88(sheet,opts);
assert.equal(sheet.plan.count,4);assert.ok(imposed.report.placements.every(p=>p.rotation===90));assert.deepEqual(imposed.report.placements.map(p=>p.matrix),sheet.plan.placements.map(p=>p.matrix));
const rgb=await artworkPdfFromSvgV87(src);assert.ok(rgb.bytes.length>1000);assert.deepEqual(state,before);
for(const [name,pdf] of [['single',native],['rotated',imposed],['single-no-k',await artworkPdfFromSvgV88(src,opts2)]]){await writeFile(out+'/'+name+'.pdf',pdf.bytes);await writeFile(out+'/'+name+'-report.json',JSON.stringify(pdf.report,null,2));}
await writeFile(out+'/single-rgb.svg',src.svg);await writeFile(out+'/single-rgb.pdf',rgb.bytes);
await writeFile(out+'/fixture.json',JSON.stringify({points,codeSamples,regions},null,2));
// Additional faithful registered geometry case for overall group + fill/stroke
// object opacity: keep original registration, alter only the internal native
// group alpha in the tested source fixture, not a claimed editable UI feature.
const group=structuredClone(src),shapeDef=group.svg.match(/<g id="v86-object-(\d+)"><g transform="[^"]+"><rect[^>]+fill="#11223380"[^>]*\/>/);
assert.ok(shapeDef);const tagged=shapeDef[0],alter=tagged.replace('<g transform=','<g opacity="0.5" transform=');group.svg=group.svg.replace(tagged,alter);
const isolated=await artworkPdfFromSvgV88(group,opts);assert.ok(isolated.report.cmykTransparencyPolicy.isolatedObjectGroups>=1);await writeFile(out+'/group.pdf',isolated.bytes);await writeFile(out+'/group-report.json',JSON.stringify(isolated.report,null,2));
const object=structuredClone(src);object.svg=object.svg.replace(tagged,tagged.replace('<rect ','<rect opacity="0.5" '));const isolatedObject=await artworkPdfFromSvgV88(object,opts);assert.ok(isolatedObject.report.cmykTransparencyPolicy.isolatedObjectGroups>=1);await writeFile(out+'/object.pdf',isolatedObject.bytes);await writeFile(out+'/object-report.json',JSON.stringify(isolatedObject.report,null,2));
const bad=structuredClone(src);bad.svg=bad.svg.replace('fill-opacity="0.5"','fill-opacity="0.5" mix-blend-mode="multiply"');await assert.rejects(()=>artworkPdfFromSvgV88(bad,opts),/不支持 SVG 属性/);
console.log('PASS native ICC CMYK normal alpha, actual RGBA, varying color & alpha gradients, isolated overall group, technical K, four exact rotated copies',t);
