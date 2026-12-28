// Handoff option/report/manifest unit contract. Stub renderer solely to
// verify the integration's fail-closed metadata binding; actual LittleCMS,
// PDF rendering and file bytes are tested separately in browser + LCMS tests.
import assert from 'node:assert/strict';
import {defaultState} from '../src/model.js';
import {openNetProject} from '../src/dielineBenchV82.js';
import {prepareHandoffV86,buildHandoffV86,verifyHandoffV86,HANDOFF_ICC_LIMIT_V88} from '../src/productionHandoffV86.js';
import {packageShaV81,readPackageZipV81} from '../src/projectPackageV81.js';
import {zipStoredV74} from '../src/zipStoredV74.js';
const enc=new TextEncoder(),dec=new TextDecoder(),checks=[];
const check=(x,m)=>{assert.ok(x,m);checks.push(m);console.log('CHECK',m);};
let s=openNetProject(defaultState,{width:70,height:55,faces:[{parent:'base',side:'right',depth:30}]});
s.elements.push({id:'v88-contract-only',type:'production-polygon',group:'artwork',panelId:'base',points:[[5,5],[45,5],[40,30],[5,30]],fillColor:'#9846ae'});
const source=new Uint8Array(128);source[0]=88;
const selected={mode:'design',includeArtworkPdf:true,artworkPdfColorMode:'cmyk',iccProfile:{name:'private-folder/output-example.icc',bytes:source},renderingIntent:'perceptual',blackPointCompensation:true};
let invocation=null;
const stub={artworkPdfFromSvgV88:async(result,profile)=>{
 invocation={result,profile};
 return {bytes:enc.encode('%PDF-1.7\n% INTEGRATION CONTRACT ONLY NOT A RENDERABLE PDF'),report:{colorSpace:'CMYK',iccBased:true,pdfX:false,outputIntent:false,profileName:profile.profileName,profileSha256:await packageShaV81(profile.profileBytes),renderingIntent:profile.renderingIntent,blackPointCompensation:profile.blackPointCompensation}};
}};
const deps={artworkPdfCmyk:stub};
const missing=await prepareHandoffV86(s,{...selected,iccProfile:null},deps);
check(!missing.ok&&missing.errors.some(x=>x.code==='ARTWORK_PDF_BLOCKED')&&!missing.artworkPdf&&invocation===null,'Missing ICC explicitly blocks CMYK; no renderer called and no silent RGB fallback');
const badIntent={...selected,renderingIntent:'absolute',blackPointCompensation:true};
await assert.rejects(prepareHandoffV86(s,badIntent,deps),/色度/);check(true,'Unsupported absolute BPC rejected explicitly');
const oversized=await prepareHandoffV86(s,{...selected,iccProfile:{name:'oversize.icc',bytes:new Uint8Array(HANDOFF_ICC_LIMIT_V88+1)}},deps);
check(!oversized.ok&&invocation===null,'Oversized source rejected before renderer');
const result=await prepareHandoffV86(s,selected,deps);
check(result.ok&&invocation.result.svg===result.artwork&&invocation.result.report===result.artworkReport,'Approved CMYK adapter uses same actual artwork source');
check(invocation.profile.profileName==='output-example.icc'&&invocation.profile.profileBytes!==source&&invocation.profile.profileBytes[0]===88,'File name sanitized, exact bytes copied, not path or original mutable reference');
const meta=result.artworkPdfReport.colorProfile;
check(meta.sha256===await packageShaV81(source)&&meta.renderingIntent==='perceptual'&&meta.blackPointCompensation===true,'Profile hash, intent and BPC bound to exact selected file');
check(!result.options.iccProfile&&!result.state.iccProfile,'Raw input ICC not stored in project or options report');
const zip=await buildHandoffV86(result,{acceptWarnings:true}),verified=await verifyHandoffV86(zip.bytes,{expectedManifestSha256:zip.manifestSha256});
const entries=readPackageZipV81(zip.bytes),report=JSON.parse(dec.decode(entries.get('review/report.json')));
check(verified.manifest.artworkPdfColorMode==='cmyk'&&verified.manifest.colorProfile.sha256===meta.sha256&&report.artworkPdfColorMode==='cmyk'&&report.colorProfile.sha256===meta.sha256,'Verified manifest and report identify ICC and CMYK');
check(![...entries.keys()].some(k=>/\.ic[cm]$/i.test(k)),'No separate user-supplied profile exposed as extra attachment; actual PDF may embed its selected ICC');
check(dec.decode(entries.get('README.txt')).includes('ICCBased CMYK')&&!dec.decode(entries.get('README.txt')).includes('private-folder'),'Portable handoff document labels colour mode without private file path');
const wrongRender={artworkPdfFromSvgV88:async(r,p)=>{const a=await stub.artworkPdfFromSvgV88(r,p);a.report.profileSha256='0'.repeat(64);return a;}};
const wrong=await prepareHandoffV86(s,selected,{artworkPdfCmyk:wrongRender});check(!wrong.ok&&wrong.errors.some(x=>x.code==='ARTWORK_PDF_BLOCKED'),'Renderer ICC mismatch blocks handoff even if PDF was returned');
const bad=structuredClone(result);bad.options.renderingIntent='relative';await assert.rejects(buildHandoffV86(bad,{acceptWarnings:true}),/色彩/);check(true,'Input intent cannot be changed on prepared bytes without new rendering');
const m=new Map(entries),manifest=JSON.parse(dec.decode(m.get('manifest.json')));manifest.colorProfile.sha256='1'.repeat(64);const bytes=enc.encode(JSON.stringify(manifest));m.set('manifest.json',bytes);m.set('manifest.sha256',enc.encode(await packageShaV81(bytes)+'  manifest.json\n'));await assert.rejects(verifyHandoffV86(zipStoredV74([...m].map(([name,bytes])=>({name,bytes})))),/ICC/);check(true,'Rehashed tampered ICC declaration still fails cross-binding');
const model=await prepareHandoffV86(s,{mode:'structure',includeArtworkPdf:true,artworkPdfColorMode:'cmyk'},deps);check(model.ok&&model.options.artworkPdfColorMode==='none'&&!model.artworkPdf,'Structural-only excludes selected artwork mode without profile');
console.log('PASS V88 CMYK handoff integration contract (not actual renderer)',checks.length);
