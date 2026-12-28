import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {defaultState} from '../src/model.js';
import {defaultWindowV89,windowTargetsV89} from '../src/physicalWindowV89.js';
import {verifiedWindowKnifeV90,windowEditorArtworkV90,windowBoundsDistanceV90,WINDOW_INK_SCHEMA_V90} from '../src/windowInkV90.js';
import {dielineDocumentFromStateV38} from '../src/dielineCadV38.js';
import {buildArtworkSourceV86,buildSingleArtworkSvgV86,buildImposedArtworkV86} from '../src/imposedArtworkV86.js';
import {buildDxfV38,buildDielineSvgV38,buildDielinePdfV38} from '../src/productionExportV38.js';
import {imposedDocumentV84,measureDielineV84} from '../src/impositionV84.js';
import {buildPanelArtworkPlan} from '../src/panelArtwork.js';
import {buildTextureProofModel} from '../src/threeArtworkProof.js';
import {buildFoldGraph} from '../src/foldgraph.js';
import {parsePathV87,pathBoundsV87} from '../src/artworkPdfGeometryV87.js';
import {artworkPdfFromSvgV87} from '../src/artworkPdfV87.js';
import {registerFontV74} from '../src/fontSystemV74.js';
const bytes=await readFile(new URL('../assets/fonts-v74/lato-400.ttf',import.meta.url));registerFontV74('lato',400,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
let checks=0,cases=0,unsupported=0;const ok=(v,m)=>{assert.ok(v,m);checks++},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++},throws=(f,r)=>{assert.throws(f,r);checks++},near=(a,b,e=.002)=>ok(Math.abs(a-b)<=e,`${a} ≠ ${b}`);
const make=(template,options={})=>{const structure=defaultsForTemplate(template),g=generateGeometry(structure);structure.windowV89={...defaultWindowV89(g,options.panelId),...options};const geo=generateGeometry(structure),p=geo.panelMap[structure.windowV89.panelId];const state={...structuredClone(defaultState),structure,elements:[{id:'background',type:'shape',panelId:p.id,group:'artwork',x:0,y:0,w:p.w,h:p.h,r:0,fill:'#257bd1',v61PanelFill:true}],hiddenGroups:{marks:false}};delete state.dielineV38;return{state,geo,p,doc:dielineDocumentFromStateV38(state)}};
for(const template of ['side-seal-rsc','mailer-150010','fefco-0427','straight-tuck-end','reverse-tuck-end','sleeve-carton','four-panel-sleeve']){
 const g0=generateGeometry(defaultsForTemplate(template));for(const target of windowTargetsV89(g0))for(const radius of [0,4]){
  cases++;const{state,geo,p,doc}=make(template,{panelId:target.id,radius}),before=structuredClone(state),report=geo.physicalWindowV89,knife=verifiedWindowKnifeV90(geo,doc);eq(knife.edgeIds.length,radius?8:4);
  const path=knife.holePath(),ops=parsePathV87(path),b=pathBoundsV87(ops);near(b.minX,report.bounds.x);near(b.maxX,report.bounds.x+report.bounds.w);near(b.minY,report.bounds.y);near(b.maxY,report.bounds.y+report.bounds.h);eq(ops[0][0],'M');eq(ops.at(-1)[0],'Z');ok(radius?ops.filter(x=>x[0]==='C').length>=4:ops.every(x=>x[0]!=='C'));
  const ed=windowEditorArtworkV90(geo,'<g id="artwork-layer"/>');ok(ed.includes(path)&&ed.includes('clip-rule="evenodd"')&&!ed.includes('fill="#fff"'));
  const plan=buildPanelArtworkPlan(state,geo,p.id),model=buildTextureProofModel(state,geo,buildFoldGraph(geo)).panels.find(q=>q.panelId===p.id);ok(plan.windowClipPathV90&&plan.windowClipPathV90.includes(knife.holePath(-p.x,-p.y)));eq(model.uvMap.boundaries.length,2);
  const out=buildArtworkSourceV86(state,{doc});if(template==='fefco-0427'){unsupported++;eq(out.ok,false);ok(out.errors.some(e=>/四个真实插孔/.test(e.message)));continue;}
  eq(out.ok,true,JSON.stringify(out.errors));const r=out.report.physicalWindowV90;eq(r.schema,WINDOW_INK_SCHEMA_V90);eq(r.status,'verified');eq(r.holePathD,path);eq(r.boundsMm,report.bounds);eq(r.radiusMm,radius);eq(r.clipRule,'evenodd');eq(r.knifeLoopEdgeCount,knife.edgeIds.length);eq(r.actualBleedMm,0);
  eq(r.outerBoundary,['sleeve-carton','four-panel-sleeve'].includes(template)?'verified-linear-cut':'mapped-panel-cut-bounds');
  ok(out.defs.includes('d="'+r.clipPathD+'" clip-rule="evenodd" fill-rule="evenodd" data-v90-window-clip="true"'));ok(out.body.includes('url(#v86-trim)'));ok(!out.defs.includes('fill="#fff"'),'no white hole overlay');ok(out.report.warnings.some(x=>x.code==='WINDOW_NATIVE_CLIP'));
  const single=buildSingleArtworkSvgV86(state);ok(single.svg.includes(r.holePathD));ok(!single.svg.includes('layer-CUT'));eq(state,before,'source unchanged');
 }
}
const{state,geo,p,doc}=make('sleeve-carton',{radius:8});const win=geo.physicalWindowV89,base=structuredClone(state);
const text={id:'word',type:'text',group:'artwork',panelId:p.id,x:6,y:7,w:20,h:10,r:0,template:'BOX',fontSize:4,fontIdV74:'lato'};
const code={id:'generated-code',type:'generated-code',group:'artwork',panelId:p.id,x:5,y:5,w:20,h:20,r:0,codeType:'qrcode',codeValue:'BOX123',codeShowText:false};
for(const e of [text,code]){let s=structuredClone(base);s.elements.push(e);const good=buildArtworkSourceV86(s);eq(good.ok,true,JSON.stringify(good.errors));ok(good.report.objects.find(q=>q.id===e.id).windowClearanceV90.passed);for(const x of [win.x+5,win.x-e.w-1]){s.elements[1]={...e,x,y:win.y+2};const bad=buildArtworkSourceV86(s);eq(bad.ok,false);ok(bad.errors.some(q=>/开窗安全范围/.test(q.message)),JSON.stringify(bad.errors));eq(bad.body,'');}}
const rsc=make('side-seal-rsc',{x:300,y:34,width:400,height:110,radius:8}),mark={id:'barcode',type:'barcode-qr-group',group:'marks',panelId:rsc.p.id,x:15,y:15,w:250,h:80,r:0,barcodeValue:'ABC123',qrValue:'BOX123',barcodeType:'CODE39',lockAspect:true};
rsc.state.elements.push(mark);let rscGood=buildArtworkSourceV86(rsc.state);eq(rscGood.ok,true,JSON.stringify(rscGood.errors));ok(rscGood.report.objects.find(x=>x.id==='barcode').windowClearanceV90.passed);rsc.state.elements[1].x=245;eq(buildArtworkSourceV86(rsc.state).ok,false);
const finish=structuredClone(base);finish.elements[0].printFinishV79={type:'gold',depth:.1};for(const separateFinishes of [false,true])throws(()=>buildSingleArtworkSvgV86(finish,{separateFinishes}),/局部工艺版/);
throws(()=>buildSingleArtworkSvgV86(make('mailer-150010').state,{bleed:.1}),/只支持实际裁切 0 mm/);
const bad=structuredClone(base);bad.structure.windowV89.width=9999;throws(()=>buildSingleArtworkSvgV86(bad),/开窗/);
const stale=structuredClone(base);stale.dielineV38=structuredClone(doc);stale.dielineV38.nodes[0].x+=1;throws(()=>buildSingleArtworkSvgV86(stale),/CAD 草稿/);
const modified=structuredClone(doc);const arc=modified.edges.find(e=>e.curve==='arc');arc.arc.sweep=!arc.arc.sweep;throws(()=>buildSingleArtworkSvgV86(base,{doc:modified}),/CAD 草稿/);
const metadata=structuredClone(doc);metadata.metadata.physicalWindowV89.radius+=1;throws(()=>buildSingleArtworkSvgV86(base,{doc:metadata}),/开窗记录/);
const sourceNoWindow=structuredClone(base);delete sourceNoWindow.structure.windowV89;const forged=dielineDocumentFromStateV38(sourceNoWindow);forged.metadata.physicalWindowV89=geo.physicalWindowV89;throws(()=>buildSingleArtworkSvgV86(sourceNoWindow,{doc:forged}),/声明开窗/);
const stock={width:540,height:620,margin:5,gripper:3,bleed:2,gap:4,quantity:100,method:'rectangular'};
const artifact=await mkdir('artifacts/v90-window-artwork/model',{recursive:true});
for(const orientation of ['original','rotate','mixed']){
 const settings={...stock,orientation},out=buildImposedArtworkV86(base,doc,settings),knife=imposedDocumentV84(doc,settings),expected=orientation==='mixed'?5:4;
 eq(out.plan.count,expected);eq(out.report.placements.map(q=>q.matrix),knife.plan.placements.map(q=>q.matrix));eq(out.report.physicalWindowV90.outerBoundary,'verified-linear-cut');eq((buildDxfV38(knife.doc).match(/\nARC\n/g)||[]).length,4*expected);ok(out.svg.includes('data-v90-window-clip')&&!out.svg.includes('v86-proof-layer-CUT'));ok(out.proof.includes('v86-proof-layer-CUT'));
 if(orientation==='mixed'){ok(out.plan.placements.some(q=>q.rotation===0)&&out.plan.placements.some(q=>q.rotation===90));}
 const pdf=await artworkPdfFromSvgV87(out);ok(pdf.bytes.length>1000);eq(pdf.report.physicalWindowV90,out.report.physicalWindowV90);eq(pdf.report.resources.physicalWindowClipOperations,out.report.objects.length);if(orientation==='mixed'){await writeFile('artifacts/v90-window-artwork/model/mixed.pdf',pdf.bytes);await writeFile('artifacts/v90-window-artwork/model/mixed.svg',out.svg);await writeFile('artifacts/v90-window-artwork/model/mixed-report.json',JSON.stringify(out.report,null,2));}
}
const contour=buildImposedArtworkV86(base,doc,{...stock,orientation:'mixed',method:'contour'});ok(contour.plan.count>=1);ok(contour.plan.packingMethod==='rectangular'||contour.plan.nesting.analysis.holeCount>=1);
const single=buildSingleArtworkSvgV86(base),singlePdf=await artworkPdfFromSvgV87(single);eq(singlePdf.report.physicalWindowV90,single.report.physicalWindowV90);await writeFile('artifacts/v90-window-artwork/model/single.svg',single.svg);await writeFile('artifacts/v90-window-artwork/model/single.pdf',singlePdf.bytes);
eq(windowBoundsDistanceV90({minX:0,minY:0,maxX:2,maxY:2},{x:5,y:6,w:1,h:1}),5);
console.log('PASS V90 physical window artwork:',checks,'checks,',cases,'window panel/radius cases;',unsupported,'new 0427 receiver-slot artwork cases explicitly blocked; actual RGB single / 0° / 90° / mixed native PDF');
