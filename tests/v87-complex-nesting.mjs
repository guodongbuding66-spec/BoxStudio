import assert from 'node:assert/strict';
import {dielineDocumentFromGeometryV38} from '../src/dielineCadV38.js';
import {measureDielineV84,planImpositionV84,imposedDocumentV84,exportImpositionV84,previewImpositionV84,reportImpositionV84} from '../src/impositionV84.js';
import {analyzeComplexContourV87,verifyComplexLayoutV87,CURVE_TOLERANCE_V87} from '../src/complexContourV87.js';
let checks=0;const ok=(a,m)=>{assert.ok(a,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;},near=(a,b,t=.001)=>ok(Math.abs(a-b)<t,a+' != '+b),throws=(fn,re)=>{assert.throws(fn,re);checks++;};
const line=(x1,y1,x2,y2)=>({x1,y1,x2,y2}),arc=(x1,y1,x2,y2,rx,ry=rx,sweep=1,rotation=0)=>({type:'A',kind:'CUT',x1,y1,x2,y2,rx,ry,sweep,rotation,largeArc:0});
const ring=pts=>pts.map((a,i)=>line(...a,...pts[(i+1)%pts.length]));
const outerLines=[line(105,5,105,35),line(105,35,45,35),line(35,45,35,105),line(35,105,5,105),line(5,105,5,5)];
const roundedInside=arc(45,35,35,45,10,10,0);
const topCubic={type:'C',kind:'CUT',x1:5,y1:5,c1x:38,c1y:2,c2x:72,c2y:2,x2:105,y2:5};
const holeCurves=[arc(20,15,25,20,5),arc(25,20,20,25,5),arc(20,25,15,20,5),arc(15,20,20,15,5)];
const make=(lines,curves=[],extra={})=>dielineDocumentFromGeometryV38({template:'v87-native-fixture',width:120,height:120,structure:{bleed:1,safe:1},panels:[],cutLines:lines,cutCurves:curves,...extra});
const doc=make(outerLines,[topCubic,roundedInside,...holeCurves]),before=structuredClone(doc),m=measureDielineV84(doc),c=m.complexContour;
ok(!m.contour.eligible,'V85 straight-only gate is retained');ok(c.eligible,c.reason);eq(c.outerCount,1);eq(c.holeCount,1);eq(c.nativeCurves,6);eq(c.loops.length,2);eq(c.holesReserved,true);eq(c.toleranceMm,CURVE_TOLERANCE_V87);ok(c.formatErrorMm>0&&c.uncertaintyMm>c.toleranceMm);eq(c.loops.filter(l=>l.kind==='hole').length,1);near(c.loops.find(l=>l.kind==='hole').areaMm2,Math.PI*25);near(c.areaMm2,c.outerAreaMm2-Math.PI*25);
const s={width:164,height:164,margin:5,gripper:3,bleed:1,gap:2,orientation:'original',method:'contour',quantity:1000};
for(const orientation of ['original','rotate','mixed']){
 const settings={...s,orientation},p=planImpositionV84(m,settings);eq(p.rectangularCount,1);eq(p.count,2);eq(p.nesting.kind,'complex');eq(p.nesting.analysis.holeCount,1);ok(p.nesting.verification.minCutDistanceMm>=p.nesting.verification.requiredCutDistanceMm);eq(p.nesting.verification.distanceIsLowerBound,true);ok(p.placements.every(x=>x.holes.length===1&&x.contours.length===1));if(orientation==='original')ok(p.placements.every(x=>x.rotation===0));if(orientation==='rotate')ok(p.placements.every(x=>x.rotation===90));
 const [a,b]=p.placements;ok(Math.min(a.x+a.w,b.x+b.w)>Math.max(a.x,b.x)&&Math.min(a.y+a.h,b.y+b.h)>Math.max(a.y,b.y),'actual interlock overlapping boxes');
 const {doc:sheet,plan}=imposedDocumentV84(doc,settings,{acceptWarnings:true});ok(plan.nesting.verification.actualExportGeometry);eq(sheet.edges.length,doc.edges.length*2);const proof=verifyComplexLayoutV87(c,p.placements,p.usable,settings,settings.bleed+.12,{actualDoc:sheet});ok(proof.verification.verified);
 const svg=exportImpositionV84(doc,settings,'svg',{acceptWarnings:true}),pdf=new TextDecoder().decode(exportImpositionV84(doc,settings,'pdf',{acceptWarnings:true})),dxf=exportImpositionV84(doc,settings,'dxf',{acceptWarnings:true});
 eq((svg.match(/ A /g)||[]).length,10,'native ellipse/circle SVG arcs preserved');eq((svg.match(/ C /g)||[]).length,2,'native cubic SVG preserved');eq((dxf.match(/\n0\nARC\n/g)||[]).length,10);eq((dxf.match(/\n0\nSPLINE\n/g)||[]).length,2);ok(pdf.includes(' c S Q'));ok(svg.includes('width="164.000mm" height="164.000mm"'));ok(pdf.includes('/MediaBox [0 0 464.882 464.882]'));ok(dxf.includes('$INSUNITS\n70\n4\n'));ok(!/<polygon|<text|<rect|imposition-reserved-hole/.test(svg),'actual structure exports no preview markings');const preview=previewImpositionV84(doc,p);eq((preview.match(/<polygon class="imposition-reserved-hole"/g)||[]).length,2);ok(preview.includes('imposition-complex-contour'));const report=JSON.parse(reportImpositionV84(m,p));eq(report.imposition.nesting.analysis.holesReserved,true);ok(report.limitations[0].includes('结构孔全部保留'));eq(report.verificationStage.kind,'rounded-candidate-preview');const actualReport=JSON.parse(reportImpositionV84(m,plan));eq(actualReport.verificationStage.kind,'actual-export-geometry');ok(actualReport.imposition.nesting.verification.actualExportGeometry);
 const tampered=structuredClone(sheet);tampered.nodes[0].x+=.05;throws(()=>verifyComplexLayoutV87(c,p.placements,p.usable,settings,settings.bleed+.12,{actualDoc:tampered}),/旋转\/平移不一致/);
 const extra=structuredClone(sheet);extra.nodes.push({id:'rogue',x:0,y:0});throws(()=>verifyComplexLayoutV87(c,p.placements,p.usable,settings,settings.bleed+.12,{actualDoc:extra}),/额外/);
 const overlap=structuredClone(p.placements);overlap[1].matrix=overlap[0].matrix.slice();overlap[1].rotation=overlap[0].rotation;throws(()=>verifyComplexLayoutV87(c,overlap,p.usable,settings,settings.bleed+.12),/碰撞|刀隙/);
 const wrong=structuredClone(p.placements);wrong[0].matrix[0]=-.3;throws(()=>verifyComplexLayoutV87(c,wrong,p.usable,settings,settings.bleed+.12),/矩阵/);
}
eq(doc,before,'source native structure untouched');
// A small disconnected section from copy B is geometrically inside the CUT hole
// of copy A while their large outer shells are disjoint. Hole nesting MUST reject it.
const donut=make([...ring([[0,0],[60,0],[60,60],[0,60]]),...ring([[20,20],[40,20],[40,40],[20,40]]),...ring([[100,25],[110,25],[110,35],[100,35]])]);
const da=analyzeComplexContourV87(donut);ok(da.eligible,da.reason);eq([da.outerCount,da.holeCount],[2,1]);near(da.areaMm2,3300);near(da.outerAreaMm2,3700);
const ss={...s,width:600,height:160},u={x:5,y:8,width:590,height:147},at=(number,x,y)=>({number,rotation:0,matrix:[1,0,0,1,x,y]});
throws(()=>verifyComplexLayoutV87(da,[at(1,100,50),at(2,25,50)],u,ss,1.12),/孔洞保留不可套料/);
ok(verifyComplexLayoutV87(da,[at(1,100,50),at(2,300,50)],u,ss,1.12).verification.verified);
const tooClose=structuredClone(doc);const n=tooClose.nodes.find(n=>n.x===25&&n.y===20);n.x=110;const bad=analyzeComplexContourV87(tooClose);ok(!bad.eligible,'crossing/ambiguous curve geometry fails closed');
const open=structuredClone(doc);open.edges.pop();ok(!analyzeComplexContourV87(open).eligible);
const holeTouch=make([...ring([[0,0],[100,0],[100,100],[0,100]]),...ring([[0,30],[20,30],[20,60],[0,60]])]);ok(!analyzeComplexContourV87(holeTouch).eligible,'touching rings rejected');
const bridge=make([...ring([[0,0],[100,0],[100,100],[0,100]]),...ring([[40,40],[60,40],[60,60],[40,60]])],[],{creaseLines:[line(20,50,80,50)]});ok(!analyzeComplexContourV87(bridge).eligible,'processing line through structural hole not silently accepted');
const ellipse=make([], [arc(20,10,40,10,12,7,1,20),arc(40,10,20,10,12,7,1,20)]);const ell=analyzeComplexContourV87(ellipse);ok(ell.eligible,ell.reason);ok(ell.formatErrorMm>0);ok(ell.areaMm2>0);
const margin=planImpositionV84(m,{...s,gap:30});ok(margin.count>=margin.rectangularCount);if(margin.nesting?.kind==='complex')ok(margin.nesting.verification.minCutDistanceMm>=margin.nesting.verification.requiredCutDistanceMm);
const bounded=planImpositionV84(m,{...s,width:5000,height:5000});eq(bounded.packingMethod,'rectangular');ok(bounded.nesting.fallbackReason.includes('搜索上限'));
console.log('PASS V87 closed curve / multi-ring nesting:',checks,'checks; R/C native paths, holes reserved, physical lower-bound gap and independent actual export validator');
