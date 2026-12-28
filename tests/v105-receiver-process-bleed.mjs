import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {fixtureV105,stockV105} from './receiver-process-bleed-fixture-v105.mjs';
import {registerFontV74} from '../src/fontSystemV74.js';
import {generateGeometry} from '../src/geometry.js';
import {buildSingleArtworkSvgV86,buildImposedArtworkV86} from '../src/imposedArtworkV86.js';
import {dielineDocumentFromStateV38} from '../src/dielineCadV38.js';
import {artworkPdfFromSvgV88} from '../src/artworkPdfV88.js';
import {artworkPdfFromSvgV87,renderRegisteredArtworkPdfV87} from '../src/artworkPdfV87.js';
import {buildDxfV38} from '../src/productionExportV38.js';import{imposedDocumentV84}from'../src/impositionV84.js';
import {barcodeGroupLayoutV70} from '../src/barcodeGroupV70.js';import {barcodeLayout} from '../src/barcode.js';import {qrSvgRects} from '../src/qrcode.js';import {generatedCodeLayoutV72} from '../src/codeGeneratorV72.js';
import {createCmykTransformV88} from '../src/iccCmykV88.js';
const out='artifacts/v105-receiver-process-bleed';await mkdir(out,{recursive:true});const profileBytes=await readFile('tests/fixtures/cmyk-v88-synthetic-test.icc'),font=await readFile('assets/fonts-v74/lato-400.ttf'),opts={profileBytes,profileName:'synthetic-test.icc'};registerFontV74('lato',400,font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength));
const state=fixtureV105(),before=structuredClone(state),d=dielineDocumentFromStateV38(state),source=buildSingleArtworkSvgV86(state,{bleed:.5}),stock=stockV105,sheet=buildImposedArtworkV86(state,d,stock,{actualBleed:.5,acceptWarnings:true}),tests=[];
const ck=(v,msg)=>{assert.ok(v,msg);tests.push(msg);},bad=async(fn,pattern,label)=>{await assert.rejects(fn,pattern);tests.push(label);};
for(const [mode,entry] of [['single',source],['sheet',sheet]]){
 const dxf=buildDxfV38(mode==='single'?d:imposedDocumentV84(d,stock,{acceptWarnings:true}).doc);await writeFile(out+'/'+mode+'.dxf',dxf);await writeFile(out+'/'+mode+'.svg',entry.svg);
 const rgb=await artworkPdfFromSvgV87(entry);ck(rgb.report.rgb&&!rgb.report.receiverProcessV103,'RGB does not advertise process plates: '+mode);await writeFile(out+'/'+mode+'-rgb.pdf',rgb.bytes);
 for(const technicalCodesKOnly of [false,true]){
 const body=await artworkPdfFromSvgV88(entry,{...opts,technicalCodesKOnly}),r=body.report,h=r.receiverProcessV103,k=technicalCodesKOnly?'k':'icc';
 ck(h.schema==='boxstudio.receiver-process-v103'&&h.profileSha256===r.profileSha256&&r.cmyk&&!r.rgb&&!r.pdfX&&r.iccProfileEmbedded,'ICCBased process report '+mode+'/'+k);
 ck(h.slotCount===4&&h.actualBleedMm===.5&&h.clipRule==='evenodd'&&h.sourceClipOperations===5&&h.printedClipOperations===5*r.placements.length&&h.inkFreeHolePolicy==='geometric-clip-no-paint','real per-object/placement clip ledger '+mode+'/'+k);
 ck(h.technicalCodeMode===(technicalCodesKOnly?'process-k-only':'icc-converted')&&h.printedTechnicalObjects===2*r.placements.length&&(!technicalCodesKOnly||r.technicalCodePolicy.quietZoneKnockout&&r.technicalCodePolicy.overprintDisabled),'native code audit '+mode+'/'+k);
 const b=h.authoredBleedV105;
 ck(b.actualBleedMm===.5&&b.coreCount===4&&b.minimumRequiredCoreMm===1&&b.authoredInkOnly&&b.physicalCutUnchanged&&b.sourceOuterClipOperations===2&&b.sourceTrimIsolationOperations===2&&b.printedOuterClipOperations===2*r.placements.length&&b.printedTrimIsolationOperations===b.printedOuterClipOperations,'actual positive-bleed process clip ledger '+mode+'/'+k);
 ck(r.placements.length===(mode==='single'?1:4)&&r.placements.every(p=>p.rotation===(mode==='single'?0:90)),'rigid placements '+mode+'/'+k);
 await writeFile(out+'/'+mode+'-'+k+'.pdf',body.bytes);await writeFile(out+'/'+mode+'-'+k+'.json',JSON.stringify(r,null,2));}
}
const g=generateGeometry(state.structure),p=g.panelMap.base,q=state.elements.find(e=>e.id==='code'),combo=state.elements.find(e=>e.id==='pair'),qr=generatedCodeLayoutV72(q),Q=qr.rects[0],L=barcodeGroupLayoutV70(combo),bar=barcodeLayout(combo.barcodeType,combo.barcodeValue,L.bw,L.bh),B=bar.bars[0],cqr=qrSvgRects(combo.qrValue,L.qrSide,L.qrSide),rc=cqr.rects.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number),qx=combo.x+combo.w-L.pad-L.qrSide;
const sample=(id,x,y,kind)=>({id,x:p.x+x,y:p.y+y,kind});
const samples=[sample('qr-black',q.x+Q.x+Q.w/2,q.y+Q.y+Q.h/2,'black'),sample('qr-quiet',q.x+qr.module*2,q.y+qr.module*2,'quiet'),sample('bar-black',combo.x+L.pad+B.x+B.w/2,combo.y+L.pad+B.h/2,'black'),sample('bar-quiet',combo.x+L.pad+bar.unit*3,combo.y+L.pad+L.bh/2,'quiet'),sample('paired-qr-black',qx+rc[0]+rc[2]/2,combo.y+L.pad+rc[1]+rc[3]/2,'black'),sample('paired-qr-quiet',qx+cqr.cell*2,combo.y+L.pad+cqr.cell*2,'quiet'),sample('bar-divider',qx-L.gap/2,combo.y+L.pad+L.bh/2,'divider')];
await writeFile(out+'/sample-points.json',JSON.stringify(samples,null,2));
await bad(()=>artworkPdfFromSvgV88(source,{...opts,nativeCmykTransparency:true}),/透明/, 'unverified native transparency rejected');
await bad(()=>artworkPdfFromSvgV88(source,{...opts,namedSpotAssignments:[{objectId:'blue',inkName:'Receiver Orange',alternateCmyk:[0,0.5,1,0],tint:1,overprint:false}]}),/专色/,'unverified named spot rejected');
await bad(()=>renderRegisteredArtworkPdfV87(source,null,{technicalCodesKOnly:true}),/RGB/,'single-K cannot drift into RGB');
const stale=await createCmykTransformV88(opts);stale.dispose();await bad(()=>renderRegisteredArtworkPdfV87(source,stale),/ICC/,'disposed transform rejected');
const forged=await createCmykTransformV88(opts);try{forged.profileBytes[0]^=1;await bad(()=>renderRegisteredArtworkPdfV87(source,forged),/ICC/,'changed ICC bytes rejected');}finally{forged.dispose();}
for(const mutate of [x=>x.report.receiverSlotsV102.slots.pop(),x=>x.svg=x.svg.replace('data-v102-receiver-clip="true"',''),x=>x.report.actualBleedMm=1,x=>x.report.objects[1].receiverClearanceV102.perSlot[0].distanceMm+=1,x=>x.svg=x.svg.replace('clip-path="url(#v86-outside-trim)"','clip-path="url(#v86-trim)"'),x=>x.report.receiverSlotsV102.bleedV104.cores[0].boundsMm.w-=.1]){
 const x=structuredClone(source);mutate(x);await bad(()=>artworkPdfFromSvgV88(x,opts),/插孔/,'unbound source/physical geometry rejected');}
const staleReport=structuredClone(source);staleReport.report.receiverProcessV103={status:'verified',mode:'spoof'};
ck(!(await artworkPdfFromSvgV87(staleReport)).report.receiverProcessV103,'RGB never inherits a supplied process declaration');ck((await artworkPdfFromSvgV88(staleReport,opts)).report.receiverProcessV103.mode==='opaque-icc-cmyk','ICC generates its own process declaration');
const semitransparent=structuredClone(source);semitransparent.svg=semitransparent.svg.replace('fill="#257bd1"','fill="#257bd180"');await bad(()=>artworkPdfFromSvgV88(semitransparent,opts),/透明/,'actual partially transparent ink rejected instead of flattened');
const changed=structuredClone(source);changed.svg=changed.svg.replace('data-v89-code-role="module"','data-v89-code-role="tampered"');await bad(()=>artworkPdfFromSvgV88(changed,{...opts,technicalCodesKOnly:true}),/未知编码着色角色/,'broken native code proof rejected');
const zero=buildSingleArtworkSvgV86(state);ck(zero.report.receiverSlotsV102.outerPathD===source.report.receiverSlotsV102.outerPathD&&JSON.stringify(zero.report.receiverSlotsV102.slots)===JSON.stringify(source.report.receiverSlotsV102.slots)&&JSON.stringify(zero.report.receiverSlotsV102.clipPathD)!==JSON.stringify(source.report.receiverSlotsV102.clipPathD),'physical edge positions unchanged; print cores actually eroded');
ck((await artworkPdfFromSvgV88(zero,opts)).report.receiverProcessV103.authoredBleedV105===undefined,'zero-bleed retains original process schema');
const critical=structuredClone(state);critical.elements=critical.elements.filter(e=>['code','name','pair'].includes(e.id));const c=await artworkPdfFromSvgV88(buildSingleArtworkSvgV86(critical,{bleed:.5}),{...opts,technicalCodesKOnly:true});ck(c.report.receiverProcessV103.authoredBleedV105.sourceOuterClipOperations===0,'critical-only positive bleed creates no extra print passes');
assert.deepEqual(state,before);tests.push('source state unchanged');await writeFile(out+'/model.json',JSON.stringify({status:'PASS',tests},null,2));console.log('PASS '+tests.length+' receiver process model checks');
