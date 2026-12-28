import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {defaultState} from '../src/model.js';import {openNetProject} from '../src/dielineBenchV82.js';import {generateGeometry} from '../src/geometry.js';import {createArtworkPathV86,pathCornerV86} from '../src/artworkPathV86.js';import {createCompoundV87,rectangleNodesV87,ellipseNodesV87} from '../src/compoundPathV87.js';import {registerFontV74} from '../src/fontSystemV74.js';
import {buildSingleArtworkSvgV86,buildImposedArtworkV86} from '../src/imposedArtworkV86.js';
import {artworkPdfFromSvgV88} from '../src/artworkPdfV88.js';import {artworkPdfFromSvgV87} from '../src/artworkPdfV87.js';
import {normalizeNamedSpotAssignmentsV91} from '../src/namedSpotInksV91.js';
import {namedSpotFixtureV91,namedSpotWindowFixtureV91,namedSpotV91,orangeV91,blueV91} from './v91-named-spot-fixture.mjs';
const out='artifacts/v91-named-spot';await mkdir(out,{recursive:true});
const font=await readFile('assets/fonts-v74/lato-400.ttf');registerFontV74('lato',400,font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength));const profileBytes=await readFile('tests/fixtures/cmyk-v88-synthetic-test.icc'),opts={profileBytes,profileName:'CC0 synthetic test ICC',technicalCodesKOnly:true,renderingIntent:'relative'};
const {state,assignments,points,regions}=namedSpotFixtureV91(defaultState),before=structuredClone(state),doc=state.dielineV38,src=buildSingleArtworkSvgV86(state,{doc});
const native=await artworkPdfFromSvgV88(src,{...opts,namedSpotAssignments:assignments}),p=native.report.namedSpotPolicy;
assert.equal(p.mode,'process-plus-named-spots');assert.equal(p.inkCount,2);assert.equal(p.objectCount,7);assert.equal(p.placementCount,1);assert.equal(p.printedObjectCount,7);
assert.deepEqual(p.assignments.map(({sourceType,paintOperations,...row})=>row),assignments);assert.ok(p.assignments.every(x=>x.paintOperations===1));assert.ok(p.processOverprintDisabled&&p.opm===0&&!native.report.pdfX&&!native.report.nativeCmykTransparency);
const sheet=buildImposedArtworkV86(state,doc,{width:400,height:670,margin:5,gripper:3,bleed:1,gap:2,orientation:'rotate',quantity:500,method:'rectangular'},{actualBleed:0}),imposed=await artworkPdfFromSvgV88(sheet,{...opts,namedSpotAssignments:assignments});
assert.equal(sheet.plan.count,4);assert.ok(imposed.report.placements.every(p=>p.rotation===90));assert.deepEqual(imposed.report.placements.map(p=>p.matrix),sheet.plan.placements.map(p=>p.matrix));assert.equal(imposed.report.namedSpotPolicy.printedObjectCount,28);
const ordinary=await artworkPdfFromSvgV88(src,opts);assert.equal(ordinary.report.namedSpotPolicy.enabled,false);assert.ok((await artworkPdfFromSvgV87(src)).bytes.length>1000);assert.deepEqual(state,before);
for(const [name,pdf] of [['single',native],['rotated',imposed],['default',ordinary]]){await writeFile(out+'/'+name+'.pdf',pdf.bytes);await writeFile(out+'/'+name+'-report.json',JSON.stringify(pdf.report,null,2));}
await writeFile(out+'/fixture.json',JSON.stringify({points,regions,assignments},null,2));await writeFile(out+'/single-rgb.svg',src.svg);
for(const variant of [
 [Object.assign({},assignments[0],{inkName:'Cyan'})],[Object.assign({},assignments[0],{inkName:'CutContour'})],[Object.assign({},assignments[0],{inkName:'All'})],[Object.assign({},assignments[0],{tint:0})],[Object.assign({},assignments[0],{overprint:'true'})],[Object.assign({},assignments[0],{alternateCmyk:[0,0,0,0]})],[Object.assign({},assignments[0],{objectId:'legacy-combo'})],[Object.assign({},assignments[0],{objectId:'unknown'})],[assignments[0],{...assignments[0]}],[assignments[0],{...assignments[3],alternateCmyk:[.1,.2,.3,.4]}],[assignments[0],{...assignments[3],inkName:'brand blue'}]
])await assert.rejects(()=>artworkPdfFromSvgV88(src,{...opts,namedSpotAssignments:variant}),/专色/);
await assert.rejects(()=>artworkPdfFromSvgV88(src,{...opts,namedSpotAssignments:assignments,nativeCmykTransparency:true}),/不可同时/);
const bad=structuredClone(src);bad.svg=bad.svg.replace('fill="#3755bb"','fill="#3755bb88"');await assert.rejects(()=>artworkPdfFromSvgV88(bad,{...opts,namedSpotAssignments:assignments}),/透明/);
const w=namedSpotWindowFixtureV91(defaultState),windowSrc=buildSingleArtworkSvgV86(w.state),wpdf=await artworkPdfFromSvgV88(windowSrc,{...opts,namedSpotAssignments:w.assignments});
assert.ok(wpdf.report.physicalWindowV90?.strictClip&&wpdf.report.resources.physicalWindowClipOperations===wpdf.report.objects.length);
await writeFile(out+'/window.pdf',wpdf.bytes);await writeFile(out+'/window-report.json',JSON.stringify(wpdf.report,null,2));await writeFile(out+'/window-fixture.json',JSON.stringify({points:w.points,regions:w.regions,assignments:w.assignments},null,2));
// Native solid path, compound hole, shape fill+stroke and line: explicit
// single-object ink assignment preserves the actual Bézier/evenodd shape.
let paths=openNetProject(defaultState,{width:100,height:80,faces:[{parent:'base',side:'right',depth:20}]}),g=generateGeometry(paths.structure),panel=g.panelMap.base;
paths.elements=[
 {id:'under',type:'production-polygon',group:'artwork',panelId:'base',points:[[5,5],[95,5],[95,75],[5,75]],fillColor:'#00ffff',zIndex:0},
 {id:'stroke-shape',type:'shape',group:'artwork',panelId:'base',x:8,y:8,w:20,h:12,r:0,fill:'#d83262',zIndex:1},
 {id:'native-line',type:'line',group:'artwork',panelId:'base',x:8,y:29,w:20,h:10,r:0,zIndex:2}
];
paths=createArtworkPathV86(paths,g,'base',[pathCornerV86([35,8]),pathCornerV86([57,8]),{kind:'smooth',p:[46,25],in:[57,25],out:[35,25]}],{closed:true,id:'native-path',style:{fill:'#df7641',stroke:'#73311f',strokeWidth:1}});
paths=createArtworkPathV86(paths,g,'base',rectangleNodesV87(62,35,30,32),{closed:true,id:'badge',style:{fill:'#7541a3',stroke:'none',strokeWidth:.1}});
paths=createArtworkPathV86(paths,g,'base',ellipseNodesV87(77,51,6),{closed:true,id:'hole',style:{fill:'#111111',stroke:'none',strokeWidth:.1}});
paths=createCompoundV87(paths,g,['badge','hole'],{operation:'subtract',baseId:'badge',makeId:()=> 'spot-compound'});
const pathAssignments=[namedSpotV91('stroke-shape',orangeV91,.6,false),namedSpotV91('native-line',blueV91,.7,true),namedSpotV91('native-path',orangeV91,.8,false),namedSpotV91(paths.selectedId,blueV91,.5,false)],pathPdf=await artworkPdfFromSvgV88(buildSingleArtworkSvgV86(paths),{...opts,namedSpotAssignments:pathAssignments});
assert.ok(pathPdf.report.resources.cubicSegments>=4);assert.equal(pathPdf.report.namedSpotPolicy.assignments.find(x=>x.objectId==='stroke-shape').paintOperations,2);
await writeFile(out+'/native-types.pdf',pathPdf.bytes);await writeFile(out+'/native-types-report.json',JSON.stringify(pathPdf.report,null,2));
const pp=(id,x,y,cmyk,orange=0,blue=0,rgb=null)=>({id,x:panel.x+x,y:panel.y+y,cmyk,orange,blue,rgb});
await writeFile(out+'/native-types-fixture.json',JSON.stringify({points:[pp('solid shape fill',18,14,'zero',.6),pp('actual spot stroke',8,14,'zero',.6),pp('actual diagonal line',18,34,'icc',0,.7,[0,255,255]),pp('native cubic path inside',46,13,'zero',.8),pp('compound ring',65,51,'zero',0,.5),pp('compound true hole reveals underlying process',77,51,'icc',0,0,[0,255,255])],regions:[]},null,2));
await assert.rejects(()=>artworkPdfFromSvgV88(src,{...opts,namedSpotAssignments:assignments,structuralSpotNames:{CUT:'brand_blue'}}),/自定义结构/);
const forged=structuredClone(src),obj=forged.report.objects.findIndex(o=>o.id===assignments[0].objectId)+1;forged.svg=forged.svg.replaceAll('href="#v86-object-'+obj+'"','href="#v86-object-1"');await assert.rejects(()=>artworkPdfFromSvgV88(forged,{...opts,namedSpotAssignments:assignments}),/引用不是本人/);
console.log('PASS actual named Separation two paints, explicit print behavior, 4x90, K-only combined, real physical window, invalid assignments blocked',p);
