import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {defaultWindowV89,windowTargetsV89} from '../src/physicalWindowV89.js';
import {buildWindowInkClipV90,verifiedWindowKnifeV90,validateWindowBleedV91,windowEditorArtworkV90,windowPanelTextureClipV90} from '../src/windowInkV90.js';
import {buildWindowBleedRecordV91,roundedRectanglePathV91} from '../src/windowBleedV91.js';
import {dielineDocumentFromStateV38} from '../src/dielineCadV38.js';
import {measureDielineV84,imposedDocumentV84} from '../src/impositionV84.js';
import {buildSingleArtworkSvgV86,buildImposedArtworkV86,buildArtworkSourceV86} from '../src/imposedArtworkV86.js';
import {buildDxfV38,buildDielineSvgV38} from '../src/productionExportV38.js';
import {parsePathV87,pathBoundsV87} from '../src/artworkPdfGeometryV87.js';
import {artworkPdfFromSvgV87} from '../src/artworkPdfV87.js';
import {registerFontV74} from '../src/fontSystemV74.js';
import {defaultState} from '../src/model.js';
const font=await readFile(new URL('../assets/fonts-v74/lato-400.ttf',import.meta.url));registerFontV74('lato',400,font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength));
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++},throws=(f,r)=>{assert.throws(f,r);checks++},near=(a,b,e=.002)=>ok(Math.abs(a-b)<=e,`${a} ≠ ${b}`);
const mm=n=>Math.round(n*1000)/1000;
function fixture(template='sleeve-carton',options={}){
 const structure=defaultsForTemplate(template),g0=generateGeometry(structure);structure.windowV89={...defaultWindowV89(g0,options.panelId),...options};const geo=generateGeometry(structure),report=geo.physicalWindowV89,p=geo.panelMap[report.panelId],state={...structuredClone(defaultState),structure,elements:[],hiddenGroups:{marks:false}};
 state.elements.push({id:'blue',type:'production-polygon',panelId:p.id,group:'artwork',points:[[-12,-12],[p.w+12,-12],[p.w+12,p.h+12],[-12,p.h+12]],fillColor:'#257bd1'});
 if(geo.panelMap.back&&p.id!=='back'){const back=geo.panelMap.back;state.elements.push({id:'green',type:'production-polygon',panelId:back.id,group:'artwork',points:[[-12,-12],[back.w+12,-12],[back.w+12,back.h+12],[-12,back.h+12]],fillColor:'#238c44'});}
 delete state.dielineV38;return{state,geo,p,doc:dielineDocumentFromStateV38(state),report};
}
// Independent signed-distance field for a rounded rectangle; verifies every
// emitted cubic and line sample against the intended mathematical offset.
function sdf(p,b,r){const qx=Math.abs(p[0]-(b.x+b.w/2))-(b.w/2-r),qy=Math.abs(p[1]-(b.y+b.h/2))-(b.h/2-r);return Math.hypot(Math.max(0,qx),Math.max(0,qy))+Math.min(Math.max(qx,qy),0)-r;}
function pathSamples(d){const samples=[],ops=parsePathV87(d);let pos=[0,0],start=[0,0];for(const [op,...a]of ops){if(op==='M'){pos=start=a;samples.push(pos);}else if(op==='L'||op==='Z'){const v=op==='Z'?start:a;for(let i=1;i<=16;i++)samples.push(pos.map((x,k)=>x+(v[k]-x)*i/16));pos=v;}else if(op==='C'){const c1=a.slice(0,2),c2=a.slice(2,4),end=a.slice(4,6);for(let i=1;i<=32;i++){const t=i/32,u=1-t;samples.push(pos.map((v,k)=>v*u**3+3*u*u*t*c1[k]+3*u*t*t*c2[k]+t**3*end[k]));}pos=end;}}return samples;}
const boundCheck=(path,b)=>{const q=pathBoundsV87(parsePathV87(path));near(q.minX,b.x);near(q.minY,b.y);near(q.maxX,b.x+b.w);near(q.maxY,b.y+b.h);};
let cases=0;
for(const template of ['sleeve-carton','four-panel-sleeve'])for(const panel of windowTargetsV89(generateGeometry(defaultsForTemplate(template))))for(const radius of [0,2,8])for(const bleed of [.1,1,2,3,10]){
 cases++;const{state,geo,doc,report:w}=fixture(template,{panelId:panel.id,radius}),old=structuredClone(state),knife=verifiedWindowKnifeV90(geo,doc),m=measureDielineV84(doc),z=buildSingleArtworkSvgV86(state,{bleed:0}),s=buildSingleArtworkSvgV86(state,{bleed}),r=s.report.physicalWindowV90,k=r.bleedV91,b=w.bounds,o=knife.outerRect;
 ok(o,'closed axis-aligned rectangular outer verified');eq(s.report.clipping,'verified-cut-window-authored-bleed');eq(s.report.actualBleedMm,bleed);eq(r.actualBleedMm,bleed);eq(k.actualBleedMm,bleed);eq(r.holePathD,z.report.physicalWindowV90.holePathD);eq(r.holePathD,knife.holePath());eq(k.innerCoreRadiusMm,Math.max(0,radius-bleed));
 eq(k.innerCoreBoundsMm,{x:mm(b.x+bleed),y:mm(b.y+bleed),w:mm(b.w-2*bleed),h:mm(b.h-2*bleed)});eq(k.outerBleedBoundsMm,{x:mm(o.x-bleed),y:mm(o.y-bleed),w:mm(o.w+2*bleed),h:mm(o.h+2*bleed)});eq(k.outerBleedRadiusMm,bleed);eq(k.coreExcluded,true);ok(k.authoredInkOnly&&k.trimGeometryUnchanged);
 eq(r.clipPathD,k.outerTrimPathD+' '+k.innerCorePathD);eq(k.outerRingPathD,k.outerBleedPathD+' '+k.outerTrimPathD);ok(validateWindowBleedV91(w,r,bleed,{outerBoundsMm:o}));boundCheck(k.innerCorePathD,k.innerCoreBoundsMm);boundCheck(k.outerBleedPathD,k.outerBleedBoundsMm);
 const innerErr=Math.max(...pathSamples(k.innerCorePathD).map(p=>Math.abs(sdf(p,b,radius)+bleed))),outerErr=Math.max(...pathSamples(k.outerBleedPathD).map(p=>Math.abs(sdf(p,o,0)-bleed)));ok(innerErr<=r.curveClipToleranceMm&&outerErr<=r.curveClipToleranceMm,`offset errors ${innerErr} ${outerErr}`);
 ok(s.svg.includes('data-v91-window-outer-bleed="true"')&&s.svg.includes('data-v91-window-outer-ring="true"')&&s.svg.includes('data-v90-window-clip="true"'));
 ok(s.svg.includes('width="'+mm(doc.width)+'mm" height="'+mm(doc.height)+'mm" viewBox="0 0 '+mm(doc.width)+' '+mm(doc.height)+'"'),'source artboard unchanged');
 ok(s.svg.includes('d="'+k.innerCorePathD)||s.svg.includes(k.innerCorePathD));ok(!/<mask\b|fill="#fff"|layer-CUT/i.test(s.svg),'no mask/white patch/structural layer');eq(state,old);eq(measureDielineV84(dielineDocumentFromStateV38(state)).cut,m.cut);
 eq(z.report.actualBleedMm,0);ok(!z.report.physicalWindowV90.bleedV91);ok(z.report.physicalWindowV90.clipPathD.endsWith(knife.holePath()));
 ok(windowEditorArtworkV90(geo,'<g/>').includes(knife.holePath()));ok(windowPanelTextureClipV90(geo,panel.id).includes(knife.holePath(-geo.panelMap[panel.id].x,-geo.panelMap[panel.id].y)),'2D/3D actual trim unaffected by print bleed');
}
const {state,geo,p,doc,report}=fixture('sleeve-carton',{width:80,height:60,x:40,y:30,radius:8});const before=structuredClone(state),m=measureDielineV84(doc),stock={width:540,height:620,margin:5,gripper:3,gap:4,quantity:100,orientation:'rotate',method:'rectangular',bleed:3};
const valid=buildSingleArtworkSvgV86(state,{bleed:3});const win=valid.report.physicalWindowV90,outer=verifiedWindowKnifeV90(geo,doc).outerRect;
for(const change of [
 r=>r.actualBleedMm=4,r=>r.clipPathD='M 0 0 Z',r=>r.bleedV91.innerCoreBoundsMm.w++,r=>r.bleedV91.innerCoreRadiusMm++,r=>r.bleedV91.outerBoundsMm.w++,r=>r.bleedV91.outerBleedPathD='M 0 0 Z',r=>r.bleedV91.outerRingPathD='M 0 0 Z',r=>r.bleedV91.authoredInkOnly=false,r=>r.bleedV91.coreExcluded=false,r=>r.bleedV91.actualBleedMm=2
]){const bad=structuredClone(win);change(bad);throws(()=>validateWindowBleedV91(report,bad,3,{outerBoundsMm:outer}),/出血/);}
for(const b of [-1,.01,10.01,3.0001])throws(()=>buildSingleArtworkSvgV86(state,{bleed:b}),/出血/);
throws(()=>buildSingleArtworkSvgV86(fixture('mailer-150010').state,{bleed:3}),/只支持实际裁切 0 mm/);
throws(()=>buildSingleArtworkSvgV86(fixture('side-seal-rsc').state,{bleed:3}),/只支持实际裁切 0 mm/);
throws(()=>buildSingleArtworkSvgV86(fixture('sleeve-carton',{width:10,height:10,x:30,y:30,radius:0}).state,{bleed:4.6}),/核心塌陷|不足 1 mm/);
throws(()=>buildSingleArtworkSvgV86(fixture('sleeve-carton',{radius:3.05}).state,{bleed:3}),/圆角小于 0.1 mm/);
throws(()=>buildImposedArtworkV86(state,doc,{...stock,bleed:2},{actualBleed:3}),/出血大于拼版预留/);
const badCad=structuredClone(state);badCad.dielineV38=structuredClone(doc);badCad.dielineV38.nodes[0].x+=1;throws(()=>buildSingleArtworkSvgV86(badCad,{bleed:3}),/CAD 草稿/);
const finish=structuredClone(state);finish.elements[0].printFinishV79={type:'gold',depth:.1};throws(()=>buildSingleArtworkSvgV86(finish,{bleed:3,separateFinishes:true}),/局部工艺/);
const badText=structuredClone(state);badText.elements.push({id:'critical',type:'text',group:'artwork',panelId:p.id,x:report.x+1,y:report.y+1,w:12,h:8,r:0,template:'BOX',fontSize:3,fontIdV74:'lato'});throws(()=>buildSingleArtworkSvgV86(badText,{bleed:3}),/开窗安全范围/);
// Recalculate the expected no-window behavior and prior V86 positive bleed path.
const normal=structuredClone(state);delete normal.structure.windowV89;const oldInk=buildSingleArtworkSvgV86(normal,{bleed:3});eq(oldInk.report.clipping,'verified-cut-with-authored-bleed');ok(!oldInk.report.physicalWindowV90);
await mkdir('artifacts/v91-window-bleed/model',{recursive:true});
for(const orientation of ['original','rotate','mixed']){
 const s={...stock,orientation},out=buildImposedArtworkV86(state,doc,s,{actualBleed:3}),knife=imposedDocumentV84(doc,s),pdf=await artworkPdfFromSvgV87(out);
 ok(out.plan.count>=4);eq(out.report.placements.map(x=>x.matrix),knife.plan.placements.map(x=>x.matrix));eq(out.report.physicalWindowV90,win);eq((buildDxfV38(knife.doc).match(/\nARC\n/g)||[]).length,4*out.plan.count);eq(pdf.report.physicalWindowV90,win);eq(pdf.report.resources.physicalWindowClipOperations,out.report.objects.length);
 if(orientation==='original')ok(out.plan.placements.every(x=>x.rotation===0));if(orientation==='rotate')ok(out.plan.placements.every(x=>x.rotation===90));if(orientation==='mixed')ok(out.plan.placements.some(x=>x.rotation===0)&&out.plan.placements.some(x=>x.rotation===90));
 await writeFile('artifacts/v91-window-bleed/model/'+orientation+'.svg',out.svg);await writeFile('artifacts/v91-window-bleed/model/'+orientation+'.pdf',pdf.bytes);await writeFile('artifacts/v91-window-bleed/model/'+orientation+'-report.json',JSON.stringify(out.report,null,2));await writeFile('artifacts/v91-window-bleed/model/'+orientation+'-knife.dxf',buildDxfV38(knife.doc));
}
for(const forged of [
 {...valid,svg:valid.svg.replace('data-v91-window-outer-ring="true"','data-v91-window-outer-ring="false"')},
 {...valid,svg:valid.svg.replace(win.bleedV91.innerCorePathD,'M 0 0 L 1 0 L 1 1 Z')},
 {...valid,svg:valid.svg.replace('clip-path="url(#v86-outside-trim)"','clip-path="url(#v86-trim)"')}
]){await assert.rejects(artworkPdfFromSvgV87(forged),/窗口|开窗|出血|裁切|剪裁/);checks++;}
const singlePdf=await artworkPdfFromSvgV87(valid);eq(singlePdf.report.physicalWindowV90,win);await writeFile('artifacts/v91-window-bleed/model/single.pdf',singlePdf.bytes);await writeFile('artifacts/v91-window-bleed/model/single.svg',valid.svg);await writeFile('artifacts/v91-window-bleed/model/single-report.json',JSON.stringify(valid.report,null,2));
eq(state,before);console.log('PASS V91 window bleed:',checks,'checks;',cases,'supported rectangle/window offsets; native paths + independent SDF, physical trim unchanged, actual 0°/90°/mixed and RGB PDF');
