import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {auditAutoLockBottomV101 as audit} from '../src/autoLockAuditV101.js';
import {dielineDocumentFromGeometryV38 as documentFor,insertNodeOnEdgeV38} from '../src/dielineCadV38.js';
import {generateGeometry,defaultsForTemplate} from '../src/geometry.js';
import {buildFoldGraph} from '../src/foldgraph.js';
import {buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';
import {foldedMeshesV71} from '../src/threeExportV71.js';
import {defaultState} from '../src/model.js';
const out='artifacts/v101-autolock-audit',s=defaultsForTemplate('auto-lock-bottom'),g=generateGeometry(s),doc=documentFor(g),codes=r=>r.issues.map(e=>e.code),hash=x=>createHash('sha256').update(x).digest('hex');
let checks=0,cases=0;function ok(v,h){assert.ok(v,h);checks++;}
await mkdir(out,{recursive:true});
for(const [L,W,H] of [[25,20,15],[25,300,16],[300,20,300],[45.5,51.25,30.75],[90,90,90],[120,60,180],[180,90,45],[500,310,400]])for(const sizeType of ['internal','external','manufacturing'])for(const compensation of [false,true])for(const thickness of [.15,.5,1.1])for(const shape of [{},{flapTaper:4,notch:2,shoulder:2,cornerRadius:1}]){
 const d=documentFor(generateGeometry({...s,length:L,width:W,height:H,sizeType,compensation,thickness,...shape})),keep=JSON.stringify(d),r=audit(d);cases++;
 ok(r.blocked&&codes(r).length===4&&r.flaps.length===4,'four distinct structural findings');
 ok(r.flaps.every(f=>f.closedCutIsland&&f.areaMm2>0&&f.cutHingeMm>0&&f.outlineEdgeIds.length===4),'four proof-carrying lower CUT cycles');
 ok(r.flaps.every((f,i)=>{const p=d.panels.find(p=>p.id===f.panelId),width=p.w,depth=p.h,inset=Math.min(width*.32,depth*.55);return Math.abs(f.cutHingeMm-(width-2*inset))<.00001&&Math.abs(f.areaMm2-(width-inset)*depth)<.001}),'independent parametric area/root width');
 ok(!r.lowerGlueEdgeIds.length&&!r.lowerGlueZoneIds.length,'side-seam glue not misidentified as bonded base');
 ok(JSON.stringify(d)===keep,'audit is read-only');
}
const r=audit(doc);
for(const [i,v] of [21.78,63.9325,21.78,63.9325].entries())ok(r.flaps[i].cutHingeMm===v,'real default root overlap mm');
const original=JSON.stringify(doc),f=r.flaps[1],cut=f.cutEdgeIds[0],split=insertNodeOnEdgeV38(doc,cut,.43).doc;
ok(audit(split).flaps[1].closedCutIsland&&Math.abs(audit(split).flaps[1].cutHingeMm-f.cutHingeMm)<1e-5,'split at existing native CAD node');
const extra=structuredClone(doc);extra.edges.push({...doc.edges.find(e=>e.id===cut),id:'duplicate'});ok(audit(extra).flaps[1].cutHingeMm===f.cutHingeMm,'overlap is union, duplicates do not inflate mm');
const open=structuredClone(doc);open.edges=open.edges.filter(e=>e.id!==cut);
ok(!audit(open).flaps[1].closedCutIsland&&!audit(open).flaps[1].cutHingeMm&&audit(open).flaps.filter(f=>f.closedCutIsland).length===3,'missing edge invalidates actual CUT ring without suppressing neighboring findings');
const curved=structuredClone(doc),edge=curved.edges.find(e=>e.id===cut);edge.curve='cubic';edge.c1={x:145,y:260};edge.c2={x:170,y:261};ok(!audit(curved).flaps[1].closedCutIsland&&!audit(curved).flaps[1].cutHingeMm,'curved CAD replacement not mistaken for original collinear cut');
const sham=structuredClone(doc);sham.metadata.autoLockVerified=true;sham.edges.push({...doc.edges.find(e=>e.id===f.outlineEdgeIds[2]),id:'paper-glue',lineType:'GLUE'});ok(!codes(audit(sham)).includes('AUTOLOCK_NO_BOTTOM_GLUE')&&codes(audit(sham)).includes('AUTOLOCK_MECHANISM_UNVERIFIED'),'possible glue mark suppresses no-mark finding; flags/line still do not verify paired bonds');
const changed=structuredClone(doc);changed.panels=[];ok(codes(audit(changed)).join('/')==='AUTOLOCK_MECHANISM_UNVERIFIED','do not fabricate measured evidence when panel mapping absent');
const other=structuredClone(doc);other.template='imported';ok(audit(other)===null&&audit(null)===null,'unrelated and imported structures not presumed crash bottom');
const renamed=structuredClone(doc);renamed.edges.forEach((e,i)=>e.id='real'+i);ok(audit(renamed).flaps.every(f=>f.cutEdgeIds.every(id=>id.startsWith('real'))),'actual IDs are discovered');
const graph=buildFoldGraph(g),bottomNodes=graph.nodes.filter(n=>/^bottom-/.test(n.id)),bottomHinges=graph.edges.filter(e=>/^bottom-/.test(e.to));
ok(bottomNodes.length===4&&bottomHinges.length===4&&bottomHinges.every(e=>e.hinge.orientation==='horizontal'),'3D records four single-piece bottom rectangles and four horizontal hinges, no diagonal glue-pair joints');
const st={...structuredClone(defaultState),structure:s,elements:[]},meshes=p=>foldedMeshesV71(st,g,graph,{progress:p}),flat=meshes(0),folded=meshes(100);const sample=a=>a.panels.find(x=>x.nodeId===f.panelId);
ok(sample(flat).points.length===4&&sample(folded).points.length===4&&JSON.stringify(sample(flat).points)!==JSON.stringify(sample(folded).points),'folded mesh really moves but neither pose resolves detached CUT trap or glue pair');
ok(JSON.stringify(doc)===original,'fixture preserved');
const witness={fit:'native-R19-forensic-only; not a downloadable manufacturing file',defaults:{L:s.length,W:s.width,H:s.height,thickness:s.thickness},fixture:doc.template,findings:r,foldGraph:{totalNodes:graph.nodes.length,totalHinges:graph.edges.length,bottomHinges:bottomHinges.map(e=>({from:e.from,to:e.to,orientation:e.hinge.orientation}))}};
// Parse actual native PDF spot strokes and DXF LINE pairs independently;
// never offer rejected serializer bytes as production files.
const stripped={...doc,zones:{bleed:[],safe:[],glue:[]}},dxf=buildDxfV38(stripped),pdf=buildDielinePdfV38(stripped),txt=new TextDecoder().decode(pdf);
const DX=[...dxf.matchAll(/^0\nLINE\n8\n(\w+)\n10\n([^\n]+)\n20\n([^\n]+)\n30\n[^\n]+\n11\n([^\n]+)\n21\n([^\n]+)/gm)].map(m=>({type:m[1],xy:m.slice(2).map(Number)})),PDF=[...txt.matchAll(/^q \/CS(\w+) CS .*? d ([\d.-]+) ([\d.-]+) m ([\d.-]+) ([\d.-]+) l S Q$/gm)].map(m=>{const [x,y,X,Y]=m.slice(2).map(v=>Number(v)*25.4/72);return{type:m[1],xy:[x,doc.height-y,X,doc.height-Y]}}),node=new Map(doc.nodes.map(n=>[n.id,n]));
for(const [name,parsed] of [['DXF',DX],['PDF',PDF]]){ok(parsed.length===43,'43 native strokes in '+name);for(const e of doc.edges){const p=node.get(e.a),q=node.get(e.b),xy=[p.x,p.y,q.x,q.y];ok(parsed.some(l=>l.type===e.lineType&&xy.every((v,i)=>Math.abs(v-l.xy[i])<.001)),name+' actual positive-length native line '+e.id);}}
witness.native={dxf:{bytes:Buffer.byteLength(dxf),sha256:hash(dxf),strokes:DX.length},pdf:{bytes:pdf.length,sha256:hash(pdf),strokes:PDF.length}};
// Captured independently from the restored R19 tree, before any R20 changes.
witness.r19Reference={docSha256:'183470340b4649f461f73f8ab68138ec2b4060396b40a48aff563ad58fbeb95c',pdfSha256:'58d84741a3cf6d99c22c2770f85644222b91a6011355310e771e93dbff8e8f72',dxfSha256:'cb598f5b07d84173ee86cb191edc1395040f60d2d53b5dfa4199cdf074ec3f3e'};
ok(hash(JSON.stringify(doc))===witness.r19Reference.docSha256,'whole V38 document byte-identical to R19');
ok(hash(pdf)===witness.r19Reference.pdfSha256&&hash(dxf)===witness.r19Reference.dxfSha256,'historical forensic serializations byte-identical to R19');
await writeFile(out+'/model.json',JSON.stringify({...witness,sizeCases:cases,checks},null,2)+'\n');console.log(JSON.stringify({cases,checks,native:witness.native}));
