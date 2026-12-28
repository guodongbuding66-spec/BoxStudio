import assert from 'node:assert/strict';import validator from 'gltf-validator';
import {defaultsForTemplate,generateGeometry,TEMPLATE_DEFAULTS} from '../src/geometry.js';
import {actionableTemplatesV47,prepareTemplateStateV47} from '../src/productExperienceV47.js';
import {buildFoldGraph} from '../src/foldgraph.js';import {foldedMeshesV71,encodeGlbV71} from '../src/threeExportV71.js';import {buildTextureProofModel} from '../src/threeArtworkProof.js';
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from '../src/dielineCadV38.js';import {buildDielineSvgV38,buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';
import {analyzeContourV85} from '../src/contourNestingV85.js';import {sourceDielineV84} from '../src/impositionV84.js';import {dimensionsSummaryV83,editStructureV83} from '../src/structureControlsV83.js';import {applyDielineV77} from '../src/dielineApplyV77.js';import {defaultState} from '../src/model.js';import {dimensionSummaryV48} from '../src/productExperienceV48.js';
import {mkdir,writeFile} from 'node:fs/promises';
const art='artifacts/v93-tapered-tray/model';await mkdir(art,{recursive:true});
let checks=0,accepted=0,rejected=0;const ok=(v,m)=>{assert.ok(v,m);checks++},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++},near=(a,b,t=1e-6)=>ok(Math.abs(a-b)<t,a+' != '+b),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),dist=(a,b)=>Math.hypot(...sub(a,b)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const base=defaultsForTemplate('tapered-glue-tray'),state=s=>({...structuredClone(defaultState),structure:s,elements:[]});
eq(actionableTemplatesV47().length,39);eq(Object.keys(TEMPLATE_DEFAULTS).length,40);const prepared=prepareTemplateStateV47(defaultState,base.template);eq(prepared.elements,[]);eq(prepared.syncDimensions,false);eq(prepared.structure.sizeType,'manufacturing');
eq(dimensionsSummaryV83(base).inside,null);eq(dimensionsSummaryV83(base).external,null);eq(dimensionSummaryV48(base.template).external,null);assert.throws(()=>editStructureV83(base,'sizeType','external'));checks++;
function loop(doc){const adj=new Map;for(const e of doc.edges.filter(e=>e.lineType==='CUT')){for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){if(!adj.has(a))adj.set(a,[]);adj.get(a).push(b);}}ok([...adj.values()].every(e=>e.length===2),'closed CUT degrees');const seen=new Set,queue=[[...adj.keys()][0]];while(queue.length){const a=queue.pop();if(seen.has(a))continue;seen.add(a);queue.push(...adj.get(a));}eq(seen.size,adj.size,'single CUT loop');}
function area(p){return Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2)}
function verify(s){
 const g=generateGeometry(s),doc=dielineDocumentFromStateV38({structure:s}),report=validateDielineDocumentV38(doc),r=g.taperedTrayV93,{L,W}=r.baseMm,H=r.verticalHeightMm,d=r.flareMm,graph=buildFoldGraph(g),m=foldedMeshesV71(state(s),g,graph,{progress:100}),flat=foldedMeshesV71(state(s),g,graph,{progress:0}),mid=foldedMeshesV71(state(s),g,graph,{progress:47});
 eq(g.panels.length,9);eq(doc.metadata.taperedTrayV93,r);eq(report.stats.cut,28);eq(report.stats.crease,8);eq(report.errors,[]);eq(report.warnings,[]);loop(doc);
 const contour=analyzeContourV85(doc);ok(contour.eligible,JSON.stringify(contour));near(contour.areaMm2,g.panels.reduce((n,p)=>n+area(p.points),0),.004);
 eq(graph.edges.length,8);eq(graph.edges.filter(e=>e.hinge.orientation==='diagonal').length,s.flareV93===0?0:4);ok(graph.edges.every(e=>e.hinge&&!e.hinge.fallback));const proof=buildTextureProofModel(state(s),g,graph);eq(proof.stats.panels,9);eq(proof.stats.uvOutside,0);eq(proof.stats.seamWarnings,0);eq(proof.stats.fallbackTriangulations,0);
 const byId=Object.fromEntries(m.panels.map(p=>[p.panelId,p])),basePanel=byId.base,center=[basePanel.points.reduce((n,p)=>n+p[0],0)/4,basePanel.points.reduce((n,p)=>n+p[1],0)/4];near(Math.max(...basePanel.points.map(p=>p[0]))-Math.min(...basePanel.points.map(p=>p[0])),L);near(Math.max(...basePanel.points.map(p=>p[1]))-Math.min(...basePanel.points.map(p=>p[1])),W);
 const wallNames=['back','right','front','left'],top=[];for(const id of wallNames){const p=byId[id],a=p.points.filter(q=>Math.abs(q[2]+H)<1e-6),b=p.points.filter(q=>Math.abs(q[2])<1e-6);eq(a.length,2);eq(b.length,2);top.push(...a);for(const q of b)ok(basePanel.points.some(t=>dist(q,t)<1e-6));}
 near(Math.max(...top.map(p=>p[0]))-Math.min(...top.map(p=>p[0])),L+2*d);near(Math.max(...top.map(p=>p[1]))-Math.min(...top.map(p=>p[1])),W+2*d);
 for(const p of top)eq(top.filter(q=>dist(p,q)<1e-6).length,2,'every top corner mates with adjacent wall');
 // Neighbor trapezoid plane and horizontal bounds at the exact tab height.
 for(const tab of g.panels.filter(p=>p.kind==='glue')){const target=byId[tab.matesV93],normal=target.normal,A=target.points[0];for(const q of byId[tab.id].points){near(dot(sub(q,A),normal),0);const t=-q[2]/H;ok(t>=0&&t<=1);near(Math.abs(q[0]-center[0]),L/2+t*d);ok(Math.abs(q[1]-center[1])<=W/2+t*d+1e-6);}}
 for(let i=0;i<flat.panels.length;i++)for(let j=0;j<flat.panels[i].points.length;j++){const k=(j+1)%flat.panels[i].points.length;near(dist(flat.panels[i].points[j],flat.panels[i].points[k]),dist(mid.panels[i].points[j],mid.panels[i].points[k]));}
 return{g,doc,m};
}
for(const [L,W,H] of [[25,20,15],[100,60,25],[160,110,45],[200,120,90],[500,320,110],[70,35,150]])for(const ratio of [0,.2,.4,.6])for(const frac of [.15,.5,.9]){
 const d=Math.min(80,H*.6)*ratio/.6,glue=Math.max(2,Math.min(30,W*.35,H*.35)*frac),structure={...base,length:L,width:W,height:H,flareV93:d,glue};
 try{generateGeometry(structure);}catch(e){ok(/相交|间距不足|验证范围/.test(e.message));rejected++;continue;}verify(structure);accepted++;
}
ok(accepted>=45&&rejected>0,JSON.stringify({accepted,rejected}));
for(const invalid of [{sizeType:'external'},{compensation:true},{flareV93:28},{glue:20},{glue:1},{thickness:4},{length:NaN},{flareV93:27,glue:12}]){assert.throws(()=>generateGeometry({...base,...invalid}));checks++;}
const {doc,m}=verify(base);assert.throws(()=>applyDielineV77(state(base),doc),/斜铰链/);checks++;eq(sourceDielineV84({...state(base),dielineV38:{schema:'boxstudio-dieline-v38',width:111}}).doc.metadata.taperedTrayV93,doc.metadata.taperedTrayV93);
const svg=buildDielineSvgV38(doc),pdf=buildDielinePdfV38(doc),dxf=buildDxfV38(doc),glb=encodeGlbV71(m,{thicknessMm:.5});ok(!/NaN|undefined/.test(svg));eq((svg.match(/<g id="layer-CUT"[^>]*>(.*?)<\/g>/s)[1].match(/<path /g)||[]).length,28);ok(Buffer.from(pdf).toString().startsWith('%PDF'));eq((dxf.match(/\nLINE\n/g)||[]).length,36);eq((await validator.validateBytes(glb)).issues.numErrors,0);
for(const [ext,data]of [['svg',svg],['pdf',pdf],['dxf',dxf],['glb',glb],['json',JSON.stringify(doc,null,2)]])await writeFile(art+'/tray.'+ext,data);
console.log('PASS V93 tapered tray: '+checks+' checks; '+accepted+' valid fixture combinations, '+rejected+' intentionally rejected unsafe/out-of-range, native CUT loop and true folded corner mates.');
