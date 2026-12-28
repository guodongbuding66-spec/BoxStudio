import assert from 'node:assert/strict';
import {netDocument} from '../src/dielineBenchV82.js';
import {dielineDocumentFromGeometryV38} from '../src/dielineCadV38.js';
import {measureDielineV84,planImpositionV84,imposedDocumentV84,exportImpositionV84,previewImpositionV84,reportImpositionV84} from '../src/impositionV84.js';
import {analyzeContourV85,polygonDistanceV85,polygonAreaV85,verifyContourLayoutV85} from '../src/contourNestingV85.js';
let checks=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;},ok=(v,m)=>{assert.ok(v,m);checks++;},close=(a,b,t=.00001)=>ok(Math.abs(a-b)<=t,a+' != '+b),throws=(fn,re)=>{assert.throws(fn,re);checks++;};
const polygonDoc=(pts,extra={})=>dielineDocumentFromGeometryV38({width:150,height:150,template:'contour-test',structure:{bleed:1,safe:1},panels:[],cutLines:pts.map((p,i)=>({x1:p[0],y1:p[1],x2:pts[(i+1)%pts.length][0],y2:pts[(i+1)%pts.length][1]})),...extra});
const fixture=netDocument({width:80,height:50,faces:[{parent:'base',side:'top',depth:20},{parent:'base',side:'bottom',depth:20}]});
const rectangular={width:180,height:290,margin:5,gripper:0,bleed:1,gap:2,orientation:'original',quantity:1000,method:'rectangular'};
function checkFiles(doc,s,count,rotations){
 const m=measureDielineV84(doc),p=planImpositionV84(m,s);eq(p.count,count);eq(p.placements.map(x=>x.rotation),rotations);
 const svg=exportImpositionV84(doc,s,'svg'),pdf=new TextDecoder().decode(exportImpositionV84(doc,s,'pdf')),dxf=exportImpositionV84(doc,s,'dxf'),report=JSON.parse(reportImpositionV84(m,p,'test source'));
 const expected=doc.edges.filter(e=>['CUT','CREASE','PERF','GLUE'].includes(e.lineType)).length*count;
 eq((svg.match(/<path /g)||[]).length,expected,'every source edge repeated exactly');
 eq((pdf.match(/ SCN /g)||[]).length,expected);eq((dxf.match(/\n0\nLINE\n/g)||[]).length,expected);
 ok(!/<text|<rect|<polygon|layer-BLEED|imposition-contour/.test(svg),'no preview marks in vectors');
 ok(svg.includes('width="'+s.width.toFixed(3)+'mm" height="'+s.height.toFixed(3)+'mm"'),'physical SVG dimensions');
 ok(pdf.includes('/MediaBox [0 0 '+(s.width*72/25.4).toFixed(3)+' '+(s.height*72/25.4).toFixed(3)+']'),'physical PDF dimensions');
 ok(dxf.includes('$INSUNITS\n70\n4\n'),'DXF millimetres');
 eq(report.imposition.count,count);eq(report.imposition.settings.orientation,s.orientation);eq(report.imposition.placements.map(x=>x.rotation),rotations);
 eq(report.imposition.stockSheets,Math.ceil(s.quantity/count));return{p,report};
}
checkFiles(fixture,rectangular,4,[0,0,0,0]);checkFiles(fixture,{...rectangular,orientation:'rotate'},3,[90,90,90]);checkFiles(fixture,{...rectangular,orientation:'mixed'},5,[0,0,0,0,90]);
const fm=measureDielineV84(fixture),rf=planImpositionV84(fm,{...rectangular,method:'contour'});
eq(rf.count,4);eq(rf.packingMethod,'rectangular');ok(rf.nesting.fallbackReason.includes('矩形裁切'));
const concave=netDocument({width:30,height:30,faces:[{parent:'base',side:'right',depth:70},{parent:'base',side:'bottom',depth:70}]});
const initial=structuredClone(concave),cm=measureDielineV84(concave);
ok(cm.contour.eligible);eq(cm.contour.shape,'concave');eq(cm.contour.points.length,6);close(cm.contour.areaMm2,5100);eq(cm.validation.errors,[]);
const settings={width:160,height:160,margin:5,gripper:3,bleed:1,gap:2,orientation:'original',quantity:1000,method:'contour'};
const old=planImpositionV84(cm,{...settings,method:'rectangular'});eq(old.count,1);
for(const orientation of ['original','rotate','mixed']){
 const s={...settings,orientation},p=planImpositionV84(cm,s),rotations=p.placements.map(x=>x.rotation);
 eq(p.rectangularCount,1);eq(p.packingMethod,'contour');eq(p.count,2);eq(p.nesting.added,1);ok(p.nesting.verification.verified);eq(p.nesting.verification.checkedPairs,1);
 eq(p.nesting.verification.requiredCutDistanceMm,4.24);ok(p.nesting.verification.minCutDistanceMm>=4.24);
 const first=p.placements[0],second=p.placements[1],overlap=Math.min(first.x+first.w,second.x+second.w)-Math.max(first.x,second.x)>0&&Math.min(first.y+first.h,second.y+second.h)-Math.max(first.y,second.y)>0;ok(overlap,'actual bounding boxes overlap, not a rectangular grid disguised as contours');
 ok(polygonDistanceV85(first.contour,second.contour)>=4.24,'real non-overlapping exact contours');
 eq(p.envelopeUsage,null);close(p.netContourUsage,10200/25600);eq(p.stockSheets,500);close(p.purchaseAreaM2,12.8);
 if(orientation==='original')ok(rotations.every(x=>x===0));if(orientation==='rotate')ok(rotations.every(x=>x===90));
 const {report}=checkFiles(concave,s,2,rotations);eq(report.imposition.packingMethod,'contour');ok(report.limitations[0].includes('不是异形最优套料'));
 const doc=imposedDocumentV84(concave,s).doc;const actual=doc.nodes;eq(doc.edges.length,concave.edges.length*2);
 const originalNodes=new Map(concave.nodes.map(n=>[n.id,n]));for(const r of p.placements)for(const n of concave.nodes){const a=actual.find(x=>x.id==='copy-'+r.number+'-'+n.id),raw=originalNodes.get(n.id),m=r.matrix;close(a.x,m[0]*raw.x+m[2]*raw.y+m[4],.001);close(a.y,m[1]*raw.x+m[3]*raw.y+m[5],.001);}
 const preview=previewImpositionV84(concave,p);eq((preview.match(/<polygon /g)||[]).length,2);eq((preview.match(/<use /g)||[]).length,2);
 const overlapFake=structuredClone(p.placements);overlapFake[1].matrix=overlapFake[0].matrix.slice();throws(()=>verifyContourLayoutV85(cm.contour,overlapFake,p.usable,s,s.bleed+.12),/碰撞|净距/);
 const outside=structuredClone(p.placements);outside[0].matrix[4]-=500;throws(()=>verifyContourLayoutV85(cm.contour,outside,p.usable,s,s.bleed+.12),/越出/);
 const mirrored=structuredClone(p.placements);mirrored[0].matrix[0]=-1;throws(()=>verifyContourLayoutV85(cm.contour,mirrored,p.usable,s,s.bleed+.12),/刚性/);
}
eq(concave,initial,'no source mutations');
const tri=polygonDoc([[-15,-15],[85,-15],[-15,85]]),tm=measureDielineV84(tri),tp=planImpositionV84(tm,{...settings,width:170,height:170,gripper:0,orientation:'mixed'});
eq(tm.contour.shape,'convex');close(tm.contour.areaMm2,5000);eq(tp.packingMethod,'contour');eq([tp.rectangularCount,tp.count],[1,2]);ok(tp.nesting.verification.minCutDistanceMm>=4.24);
ok(imposedDocumentV84(tri,{...settings,width:170,height:170,gripper:0,orientation:'mixed'}).doc.edges.length===6);
const increased=planImpositionV84(cm,{...settings,bleed:7,gap:8});ok(increased.count<=2);if(increased.packingMethod==='contour')ok(increased.nesting.verification.minCutDistanceMm>=22.24);const tooLarge=planImpositionV84(cm,{...settings,gripper:65});ok(tooLarge.count===0);
const fallback=(doc,re)=>{const m=measureDielineV84(doc),p=planImpositionV84(m,settings);ok(!m.contour.eligible);ok(re.test(m.contour.reason),m.contour.reason);eq(p.packingMethod,'rectangular');ok(p.nesting.fallbackReason);};
const open=structuredClone(concave);open.edges.splice(open.edges.findIndex(e=>e.lineType==='CUT'),1);fallback(open,/闭合|断开/);
const dup=structuredClone(concave);dup.edges.push({...dup.edges.find(e=>e.lineType==='CUT'),id:'dup'});fallback(dup,/重复/);
const curve=structuredClone(concave),ce=curve.edges.find(e=>e.lineType==='CUT'),a=curve.nodes.find(n=>n.id===ce.a),b=curve.nodes.find(n=>n.id===ce.b);ce.curve='cubic';ce.c1={x:a.x+1,y:a.y};ce.c2={x:b.x-1,y:b.y};const legacyCurve=measureDielineV84(curve);ok(!legacyCurve.contour.eligible&&/圆弧或 Bézier/.test(legacyCurve.contour.reason));ok(legacyCurve.complexContour.eligible,'V85 still rejects curves; V87 independently proves valid cubic');const curvePlan=planImpositionV84(legacyCurve,settings);ok(curvePlan.count>=curvePlan.rectangularCount);if(curvePlan.packingMethod==='contour')eq(curvePlan.nesting.kind,'complex');else ok(curvePlan.nesting.fallbackReason);
const bridge=structuredClone(concave);bridge.nodes.push({id:'bi-a',x:95,y:25},{id:'bi-b',x:25,y:95});bridge.edges.push({id:'bridge',a:'bi-a',b:'bi-b',lineType:'CREASE',curve:'line'});fallback(bridge,/加工线越出/);
const cross=polygonDoc([[0,0],[100,100],[0,100],[100,0]]);fallback(cross,/自交/);
const hole=structuredClone(concave),holePts=[[12,12],[18,12],[18,18],[12,18]];hole.nodes.push(...holePts.map((q,i)=>({id:'h'+i,x:q[0],y:q[1]})));for(let i=0;i<4;i++)hole.edges.push({id:'h-e'+i,a:'h'+i,b:'h'+((i+1)%4),curve:'line',lineType:'CUT'});const legacyHole=measureDielineV84(hole);ok(!legacyHole.contour.eligible&&/多个裁切/.test(legacyHole.contour.reason));ok(legacyHole.complexContour.eligible&&legacyHole.complexContour.holeCount===1);ok(legacyHole.complexContour.holesReserved);const holePlan=planImpositionV84(legacyHole,settings);if(holePlan.packingMethod==='contour')ok(holePlan.nesting.verification.holesReserved);else ok(holePlan.nesting.fallbackReason);
const sq=(x,y,w)=>[{x,y},{x:x+w,y},{x:x+w,y:y+w},{x,y:y+w}];eq(polygonDistanceV85(sq(0,0,10),sq(2,2,3)),0);eq(polygonDistanceV85(sq(0,0,10),sq(10,0,4)),0);close(polygonDistanceV85(sq(0,0,10),sq(13,0,4)),3);close(polygonAreaV85(sq(0,0,10)),100);
throws(()=>planImpositionV84(cm,{...settings,method:'made-up'}),/算法无效/);
const bounded=planImpositionV84(cm,{...settings,width:5000,height:5000});eq(bounded.packingMethod,'rectangular');ok(bounded.nesting.fallbackReason.includes('搜索上限'));
for(let i=0;i<15;i++){const s={...settings,width:130+17*i,height:130+(i*31)%170,margin:i%8,gripper:i%5,bleed:(i%4)+.1,gap:i%7,orientation:['original','rotate','mixed'][i%3]},p=planImpositionV84(cm,s);ok(p.count>=p.rectangularCount,'never replace baseline by worse plan');if(p.packingMethod==='contour'){const v=verifyContourLayoutV85(cm.contour,p.placements,p.usable,s,s.bleed+.12);ok(v.verified);ok(v.minCutDistanceMm>=v.requiredCutDistanceMm-.001);}}
console.log('PASS V85 actual contour nesting:',checks,'checks; 4/3/5 all four exports, concave 1→2 with locked angles, convex 1→2, precise safety + fallback');
