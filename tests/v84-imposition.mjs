import assert from 'node:assert/strict';
import {netDocument} from '../src/dielineBenchV82.js';
import {dielineDocumentFromGeometryV38,validateDielineDocumentV38} from '../src/dielineCadV38.js';
import {defaultState} from '../src/model.js';
import {nativeArcForDxfV43} from '../src/curvedGeometryV43.js';
import {sourceDielineV84,measureDielineV84,initialStockV84,normalizeStockV84,planImpositionV84,imposedDocumentV84,exportImpositionV84,reportImpositionV84,previewImpositionV84} from '../src/impositionV84.js';
let checks=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;},ok=(a,m)=>{assert.ok(a,m);checks++;},close=(a,b,e=.00001,m='')=>ok(Math.abs(a-b)<=e,m+' '+a+' != '+b),throws=(fn,re)=>{assert.throws(fn,re);checks++;};
const doc=netDocument({width:80,height:50,faces:[{parent:'base',side:'top',depth:20},{parent:'base',side:'bottom',depth:20}]});
const prior=structuredClone(doc),m=measureDielineV84(doc),s={width:180,height:290,margin:5,gripper:0,bleed:1,gap:2,orientation:'mixed',quantity:1000};
eq([doc.width,doc.height],[90,100],'artboard size includes margins');eq([m.cut.width,m.cut.height],[80,90],'actual net bounds exclude artboard border');eq(m.types.CUT,{count:8,lengthMm:340,curves:0});eq(m.types.CREASE,{count:2,lengthMm:160,curves:0});
eq(m.validation.errors,[]);eq(m.validation.warnings,[]);
const plan=planImpositionV84(m,s);
eq(plan.alternatives,{original:4,rotate:3,mixed:5});eq(plan.count,5);eq(plan.rotated,1);eq(plan.stockSheets,200);eq(plan.extraBoxes,0);close(plan.purchaseAreaM2,10.44);close(plan.envelopeUsage,.7266108812260536);
eq([plan.env.width,plan.env.height],[82.24,92.24]);
function verifyPlan(p){
 ok(p.envelopeUsage<=1+1e-8,'occupancy cannot exceed sheet');
 ok(p.alternatives.mixed>=Math.max(p.alternatives.original,p.alternatives.rotate),'mixed covers both pure layouts');
 for(const a of p.placements){ok(a.x>=p.usable.x-1e-7&&a.y>=p.usable.y-1e-7&&a.x+a.w<=p.usable.x+p.usable.width+1e-7&&a.y+a.h<=p.usable.y+p.usable.height+1e-7,'all tiles within available stock');}
 for(let i=0;i<p.placements.length;i++)for(let j=i+1;j<p.placements.length;j++){
  const a=p.placements[i],b=p.placements[j],g=p.settings.gap-1e-6;
  if(!(a.x+a.w+g<=b.x||b.x+b.w+g<=a.x||a.y+a.h+g<=b.y||b.y+b.h+g<=a.y))throw Error('tiles overlap or violate gap');
 }checks++;
}
verifyPlan(plan);
const pure0=planImpositionV84(m,{...s,orientation:'original'}),pure90=planImpositionV84(m,{...s,orientation:'rotate'});
eq(pure0.count,4);eq(pure90.count,3);ok(pure0.placements.every(x=>x.rotation===0),'paper direction locked');ok(pure90.placements.every(x=>x.rotation===90));
const largeGap=planImpositionV84(m,{...s,gap:40});ok(largeGap.count<5);const gripper=planImpositionV84(m,{...s,gripper:60});ok(gripper.count<5);eq(gripper.usable.y,65);verifyPlan(gripper);
eq(planImpositionV84(m,{...s,width:50,height:50}).count,0);throws(()=>imposedDocumentV84(doc,{...s,width:50,height:50}),/无可放置/);
for(const junk of [{gap:-1},{width:''},{height:Infinity},{quantity:1.5},{quantity:0},{orientation:'random'}])throws(()=>normalizeStockV84({...s,...junk}),/需在|请选择/);
throws(()=>planImpositionV84(m,{...s,margin:300}),/耗尽/);
const actual=imposedDocumentV84(doc,s);eq(actual.doc.edges.length,doc.edges.length*5);eq(actual.doc.nodes.length,doc.nodes.length*5);eq(actual.doc.width,180);eq(actual.doc.height,290);eq(actual.doc.zones,{bleed:[],safe:[],glue:[]});
const nodeMap=new Map(actual.doc.nodes.map(n=>[n.id,n])),sourceMap=new Map(doc.nodes.map(n=>[n.id,n]));for(const p of actual.plan.placements)for(const e of doc.edges){
 const a=sourceMap.get(e.a),b=sourceMap.get(e.b),A=nodeMap.get('copy-'+p.number+'-'+e.a),B=nodeMap.get('copy-'+p.number+'-'+e.b);
 close(Math.hypot(B.x-A.x,B.y-A.y),Math.hypot(b.x-a.x,b.y-a.y),.001,'rigid transform preserves line length');
}
eq(validateDielineDocumentV38(actual.doc).errors,[]);
const svg=exportImpositionV84(doc,s,'svg'),pdf=new TextDecoder().decode(exportImpositionV84(doc,s,'pdf')),dxf=exportImpositionV84(doc,s,'dxf');
ok(svg.includes('width="180.000mm" height="290.000mm"'));eq((svg.match(/<path /g)||[]).length,50);ok(!/layer-BLEED|layer-SAFE|<text|<rect/.test(svg),'clean SVG excludes guides and text');ok(pdf.startsWith('%PDF-1.7'));ok(pdf.includes('/MediaBox [0 0 510.236 822.047]'),'exact page physical size');eq((pdf.match(/ SCN /g)||[]).length,50);ok(pdf.includes('/Separation /CutContour'));eq((dxf.match(/\n0\nLINE\n/g)||[]).length,50);ok(dxf.includes('$INSUNITS\n70\n4\n'));ok(!dxf.includes('0\nLINE\n8\nBLEED\n'),'DXF guides are not entities');
const preview=previewImpositionV84(doc,plan);eq((preview.match(/<use /g)||[]).length,5);ok(preview.includes('matrix(0 1 -1 0'));ok(preview.includes('imposition-tile'));ok(!svg.includes('imposition-tile'),'preview-only guides not in production file');
const rep=JSON.parse(reportImpositionV84(m,plan,'test'));eq(rep.imposition.count,5);ok(rep.limitations.some(x=>x.includes('不是异形最优套料')));
eq(doc,prior,'calculator, preview and all export formats do not mutate source');
const draft=sourceDielineV84({...defaultState,dielineV38:doc});eq(draft.doc,doc);ok(draft.doc!==doc);eq(draft.source,'CAD 草稿');
const fresh=sourceDielineV84(defaultState);ok(fresh.doc.edges.length>0);
const stock=initialStockV84(m,2.7);eq(stock.bleed,2.7);eq(stock.orientation,'original');
// Real native arc and cubic extrema, negative source origin and a curved cut contour.
const curveDoc=dielineDocumentFromGeometryV38({width:120,height:100,template:'curve-test',structure:{bleed:2,safe:2},panels:[],
 cutCurves:[{type:'A',kind:'CUT',x1:-20,y1:10,x2:20,y2:10,rx:20,ry:20,rotation:37,sweep:1,largeArc:0},{type:'C',kind:'CUT',x1:20,y1:40,c1x:10,c1y:80,c2x:-10,c2y:80,x2:-20,y2:40}],
 cutLines:[{x1:20,y1:10,x2:20,y2:40},{x1:-20,y1:40,x2:-20,y2:10}],creaseLines:[{x1:-20,y1:10,x2:20,y2:10}]});
const cm=measureDielineV84(curveDoc);close(cm.cut.minX,-20);close(cm.cut.minY,-10);close(cm.cut.maxY,70);eq([cm.cut.width,cm.cut.height],[40,80]);eq(cm.types.CUT.curves,2);ok(cm.types.CUT.lengthMm>162);
const cs={...s,width:280,height:230,orientation:'rotate',gripper:9},cp=planImpositionV84(cm,cs);
ok(cp.count>1);verifyPlan(cp);const transformed=imposedDocumentV84(curveDoc,cs);
const sourceArc=curveDoc.edges.find(e=>e.curve==='arc'),tArc=transformed.doc.edges.find(e=>e.curve==='arc');eq(tArc.arc.rotation,127);eq(tArc.arc.rx,sourceArc.arc.rx);eq(tArc.arc.sweep,sourceArc.arc.sweep);
const curvedSvg=exportImpositionV84(curveDoc,cs,'svg'),curvedDxf=exportImpositionV84(curveDoc,cs,'dxf'),curvedPdf=new TextDecoder().decode(exportImpositionV84(curveDoc,cs,'pdf'));
// DXF ARC angles are globally measured (include a nonzero SVG axis rotation).
for(const sweep of [0,1])for(const largeArc of [0,1]){
 const raw={x1:0,y1:3,x2:9,y2:8,rx:10,ry:10,rotation:37,sweep,largeArc};
 const a=nativeArcForDxfV43(raw),pt=t=>[a.cx+a.r*Math.cos(t*Math.PI/180),a.cy+a.r*Math.sin(t*Math.PI/180)],first=pt(a.start),last=pt(a.end);
 const start=sweep?[raw.x1,raw.y1]:[raw.x2,raw.y2],end=sweep?[raw.x2,raw.y2]:[raw.x1,raw.y1];
 close(first[0],start[0]);close(first[1],start[1]);close(last[0],end[0]);close(last[1],end[1]);
}
eq((curvedSvg.match(/ A /g)||[]).length,cp.count);eq((curvedSvg.match(/ C /g)||[]).length,cp.count);eq((curvedDxf.match(/\n0\nARC\n/g)||[]).length,cp.count);eq((curvedDxf.match(/\n0\nSPLINE\n/g)||[]).length,cp.count);ok(curvedPdf.includes(' c S Q'),'curves retained as native PDF cubic');
const warning=structuredClone(doc);warning.edges.push({...warning.edges[0],id:'duplicate'});ok(measureDielineV84(warning).validation.warnings.length>0);throws(()=>imposedDocumentV84(warning,s),/核对/);ok(imposedDocumentV84(warning,s,{acceptWarnings:true}).doc.edges.length>0);
const broken=structuredClone(doc);broken.edges[0].a='missing';throws(()=>measureDielineV84(broken),/断开/);
const crossing=structuredClone(doc);crossing.nodes.push({id:'cx1',x:0,y:0},{id:'cx2',x:90,y:100});crossing.edges.push({id:'cross',a:'cx1',b:'cx2',lineType:'CUT',curve:'line'});ok(measureDielineV84(crossing).validation.errors.length>0);throws(()=>imposedDocumentV84(crossing,s,{acceptWarnings:true}),/结构错误/);
const tiny=measureDielineV84(netDocument({width:2,height:2,faces:[]})),overflow=planImpositionV84(tiny,{...s,width:5000,height:5000,bleed:0,gap:0});ok(overflow.count>overflow.limit&&overflow.overLimit);eq(overflow.placements.length,overflow.limit);throws(()=>imposedDocumentV84(netDocument({width:2,height:2,faces:[]}),{...s,width:5000,height:5000,bleed:0,gap:0}),/上限/);
for(let k=0;k<70;k++){const p=planImpositionV84(m,{...s,width:50+(k*31)%800,height:50+(k*47)%650,margin:k%12,gripper:k%7,bleed:k%6,gap:k%15,orientation:['original','rotate','mixed'][k%3]});verifyPlan(p);if(!p.overLimit)eq(p.count,p.placements.length);}
console.log('PASS V84 structure imposition:',checks,'checks; 5-up vs 4/3; native vectors, physical bounds, checks, no mutation');
