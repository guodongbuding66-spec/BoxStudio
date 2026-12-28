import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {dielineDocumentFromGeometryV38,validateDielineDocumentV38} from '../src/dielineCadV38.js';
import {defaultState} from '../src/model.js';
import {buildFoldGraph} from '../src/foldgraph.js';
import {buildTextureProofModel} from '../src/threeArtworkProof.js';
import {buildFoldTransformsV50} from '../src/threeArtworkProofV50.js';
import {foldedMeshesV71,encodeGlbV71} from '../src/threeExportV71.js';
import {buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';
import {prepareDielineBundleV93} from '../src/dielineBundleV93.js';
import {verifyDielineWitnessV100} from '../src/dielineWitnessV100.js';
const out='artifacts/v101-corrugated',records=[],blocked=[],old=[],advanced=[],enc=new TextEncoder();await mkdir(out,{recursive:true});
let count=0;const check=(b,m)=>{assert.ok(b,m);count++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);count++;},near=(a,b,m,tol=4e-5)=>{assert.ok(Math.abs(a-b)<tol,m+': '+a+' != '+b);count++;};
const state=s=>({...structuredClone(defaultState),projectName:'Synthetic structure verification',structure:s,dielineV38:null,variables:{sku:'TEST-R20'},elements:[]});
const key=(a,b)=>[a,b].map(v=>Math.round(v*1e6)).join(','),sig=l=>[key(l.x1,l.y1),key(l.x2,l.y2)].sort().join('|');
const transform=(g,m,[x,y])=>{const a=x-g.width/2,b=g.height/2-y;return[0,1,2].map(i=>m[4*i]*a+m[4*i+1]*b+m[4*i+3]);};
function loopsOf(doc){
 const cuts=doc.edges.filter(e=>e.lineType==='CUT'),adj=new Map();
 for(const e of cuts)for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){const row=adj.get(a)||[];row.push(b);adj.set(a,row);}
 check([...adj.values()].every(v=>v.length===2),'closed CUT only: every vertex degree exactly two');
 const seen=new Set(),loops=[];for(const root of adj.keys()){if(seen.has(root))continue;let prev=null,cur=root,pts=[];
  while(!seen.has(cur)){seen.add(cur);pts.push(cur);let next=adj.get(cur).find(k=>k!==prev);prev=cur;cur=next;}eq(cur,root,'cycle closes on its own root');loops.push(pts);}
 return loops;
}
const centroid=q=>[0,1,2].map(i=>q.reduce((n,p)=>n+p[i],0)/q.length);
const area2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function inTri(p,a,b,c){const vs=[area2(a,b,p),area2(b,c,p),area2(c,a,p)];return vs.every(v=>v>=-1e-8)||vs.every(v=>v<=1e-8);}
for(const id of ['fefco-0427','fefco-0203']){
 const s0=defaultsForTemplate(id),legacy={...s0};delete legacy.topologyRevisionV101;const og=generateGeometry(legacy),od=dielineDocumentFromGeometryV38(og),oi=validateDielineDocumentV38(od);
 const was=id.endsWith('0427')?['e5/e17','e7/e20']:['e5/e10','e9/e11','e11/e16','e18/e22','e20/e24','e24/e28'];
 eq(oi.errors.map(x=>x.edgeIds.join('/')),was,'R19 original contacts survive intact');old.push({id,errors:oi.errors.map(x=>({edges:x.edgeIds,mm:x.pointMm,kind:x.contactKind})),warnings:oi.warnings.map(x=>x.code)});
 await assert.rejects(()=>prepareDielineBundleV93(state(legacy)),/crosses/);count++;
 const dims=[null,[225,127,42,1.5],[95,58,26,.8],[193.45,113.2,64.31,2.37],[420,260,105,4],[162,162,50,1.7]];
 for(const d of dims)for(const mode of d?['internal','external','manufacturing']:['internal']){
   const s={...s0,sizeType:mode,...(d?{length:d[0],width:d[1],height:d[2],thickness:d[3]}:{})},g=generateGeometry(s),st=state(s),doc=dielineDocumentFromGeometryV38(g),report=validateDielineDocumentV38(doc),graph=buildFoldGraph(g),mdl=buildTextureProofModel(st,g,graph);
   eq(report.issues,[],'no crossing, duplicate, or open knife');const loops=loopsOf(doc);
   eq(loops.length,id.endsWith('0427')?5:1,'1 outer ring + correct number of physical holes');
   const creases=new Set(g.creaseLines.map(sig)),cuts=new Set(g.cutLines.map(sig));
   eq(g.cutLines.length,cuts.size,'unique knives');eq(creases.size,graph.edges.length,'one score per hinge');
   check([...creases].every(x=>!cuts.has(x)),'no CUT over any crease');
   check(graph.edges.every(e=>!e.hinge.fallback&&e.source==='parent'&&creases.has(sig(e.hinge))),'each actual hinge coincides with a complete physical score');
   eq(graph.edges.length,graph.nodes.length-1,'whole blank is connected by scores');
   eq(mdl.stats.fallbackTriangulations,0,'no fallback meshes');eq(mdl.stats.seamWarnings,0,'UV seam maps');eq(mdl.stats.uvOutside,0,'all UV points belong to a face');
   const flat=foldedMeshesV71(st,g,graph,{progress:0}),folded=foldedMeshesV71(st,g,graph,{progress:100}),transforms=buildFoldTransformsV50(graph,g,100);
   check(flat.panels.flatMap(p=>p.points).every(p=>Math.abs(p[2])<1e-5)||g.foldRoot==='front','flat body in its presentation surface');
   check(folded.panels.every(p=>p.points.every(q=>q.every(Number.isFinite))),'non-degenerate poses');
   const p=await prepareDielineBundleV93(st),pdf=buildDielinePdfV38(p.doc,{spotNames:p.review.spots}),dxf=enc.encode(buildDxfV38(p.doc));
   eq(verifyDielineWitnessV100(p.witness,p.review,pdf,dxf).status,'native-geometry-verified','real PDF/DXF bytes reconstructed from independent witness');
   const {L,W,H,T}=g.manufacturing;
   if(id.endsWith('0427')){
    const {sockets,tongueDepthMm,layerPitchMm}=g.corrugatedV101,base=g.panelMap.base,uv=mdl.panels.find(x=>x.nodeId==='base').uvMap;
    eq(g.flapPanels.filter(x=>x.role==='tuck-ear').length,2,'eared apron');eq(sockets.length,4,'four individual receiver apertures');eq(uv.boundaries.length,5,'through-hole mesh');
    near(uv.windowMeshAreaMm2,base.w*base.h-sockets.reduce((n,r)=>n+r.w*r.h,0),'solid face area subtracts all four slots');
    for(const slot of sockets){
      const mid=[slot.x+slot.w/2,slot.y+slot.h/2];check(uv.triangles.every(t=>!inTri(mid,...t.map(i=>uv.points[i]))),'no triangle paints over receiver');
      const panel=g.panelMap[slot.side+'-inner'],side=slot.side==='left'?-1:1,tipX=side===-1?panel.x:panel.x+panel.w;
      const tip=transform(g,transforms.get(panel.id),[tipX,slot.centerY]),hole=transform(g,transforms.get('base'),mid);
      near(tip[0],hole[0],'return tab registered in X');near(tip[1],hole[1],'return tab registered in Y');near(tip[2]-hole[2],tongueDepthMm,'tip passes through base surface');
      const plan=[slot.side,'back-'+slot.side+'-tab','lid-ear-'+slot.side,'tuck-ear-'+slot.side,slot.side+'-inner'];
      const x=plan.map(k=>centroid(folded.panels.find(x=>x.panelId===k).points)[0]);for(let j=1;j<x.length;j++)near(Math.abs(x[j]-x[j-1]),layerPitchMm,'independent layer centre pitch');check(layerPitchMm>T,'ideal separated layers exceed caliper');
    }
    const lid=folded.panels.find(p=>p.panelId==='lid'),baseCenter=centroid(folded.panels.find(p=>p.panelId==='base').points);
    near(Math.abs(centroid(lid.points)[2]-baseCenter[2]),H,'lid lands at vertical H');
   }else{
    const flaps=g.flapPanels;check(flaps.length===8&&flaps.every(p=>Math.abs(p.h-W)<2e-5),'all eight flaps reach W, not the former half-depth');
    for(const end of ['top','bottom']){const row=flaps.filter(p=>p.id.startsWith(end)).sort((a,b)=>a.x-b.x);
     for(let j=1;j<4;j++)near(row[j].x-(row[j-1].x+row[j-1].w),g.corrugatedV101.slotMm,'3 real width channels per end');
     const p=folded.panels.find(p=>p.panelId===end+'-front'),b=folded.panels.find(p=>p.panelId===end+'-back');
     // Opposing major flaps fully cover same footprint in the ideal centre-plane
     // preview; contact, stack offsets and board compression are NOT simulated.
     for(const k of [0,1,2]){near(Math.min(...p.points.map(q=>q[k])),Math.min(...b.points.map(q=>q[k])),'full overlap minima');near(Math.max(...p.points.map(q=>q[k])),Math.max(...b.points.map(q=>q[k])),'full overlap maxima');}
    }
   }
   if(!d){
    const glb=encodeGlbV71(folded,{name:'synthetic-'+id,thicknessMm:T}),dv=new DataView(glb.buffer,glb.byteOffset,glb.byteLength),json=JSON.parse(new TextDecoder().decode(glb.subarray(20,20+dv.getUint32(12,true))));
    eq(dv.getUint32(0,true),0x46546c67,'actual binary GLB');eq(json.meshes.length,graph.nodes.length,'every face mesh in actual GLB');
    if(id.endsWith('0427')){const face=json.meshes.find(v=>v.name==='base');check(face.primitives.length>=3,'actual GLB base includes outward, inward, and cut-edge material geometry');}
    for(const [name,data] of [['dieline.pdf',pdf],['dieline.dxf',dxf],['folded.glb',glb]])await writeFile(out+'/'+id+'-'+name,data);
   }
   records.push({id,mode,input:[s.length,s.width,s.height,s.thickness],mm:{L,W,H,T},loops:loops.length,faces:graph.nodes.length,hinges:graph.edges.length,counts:p.review.counts,pdfSha256:createHash('sha256').update(pdf).digest('hex'),dxfSha256:createHash('sha256').update(dxf).digest('hex')});
 }
}
for(const draft of [{flapTaper:8},{notch:6},{relief:4},{cornerRadius:3},{flapTaper:8,notch:6,relief:4,shoulder:10,cornerRadius:3}]){
 const s=state({...defaultsForTemplate('fefco-0427'),...draft}),q=await prepareDielineBundleV93(s);check(!q.warnings.some(r=>r.severity==='error'),'advanced shape retains independent structural gate');
 const g=generateGeometry(s.structure);check(g.panelMap['tuck-ear-left'].parent==='lid-tuck'&&g.panelMap['tuck-ear-right'].parent==='lid-tuck'&&g.panels.length===19,'advanced edits preserve both editable wing IDs & actual crease connections');
 if(draft.notch)check(g.panelMap['lid-tuck'].points.filter(p=>Math.abs(p[1]-g.panelMap['lid-tuck'].y-draft.notch)<1e-6).length===2,'3D apron outline includes physical notch corners');
 if(draft.shoulder)check(q.warnings.some(w=>w.code==='CUT_OPEN_ENDPOINTS'),'intentional shoulder score release slit warning retained');
 advanced.push({draft,warnings:q.warnings.map(w=>w.code),counts:q.review.counts});
}
for(const [id,dim] of [['fefco-0203',{length:60,width:140,height:50}],['fefco-0427',{length:65,width:60,height:25,thickness:12}]]){
 const st=state({...defaultsForTemplate(id),...dim}),d=dielineDocumentFromGeometryV38(generateGeometry(st.structure)),r=validateDielineDocumentV38(d);
 check(r.errors.some(e=>e.code==='CORRUGATED_FIT_V101'),'infeasible setup is not a manufacturing candidate');await assert.rejects(()=>prepareDielineBundleV93(st),/四格式结构包/);count++;blocked.push({id,dim,errors:r.errors.map(e=>[e.code,e.detail])});
}
await writeFile(out+'/model.json',JSON.stringify({checks:count,fixtures:records.length,records,legacy:old,blocked,advanced},null,2));
console.log('PASS R20 corrugated: '+count+' checks, '+records.length+' size/mode fixtures; '+advanced.length+' advanced paths, '+blocked.length+' infeasible setups refused.');
