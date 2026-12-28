import assert from 'node:assert/strict';import {mkdir,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {modelGalleryInspectionV107,modelGalleryProjectionV107,modelGalleryRowsV107,modelGallerySvgV107} from '../src/modelGalleryV107.js';
import {INSPECT_VIEWS_V108,inspectorFrameV108,inspectorPanelsV108,inspectorNetV108,inspectorFoldV108} from '../src/modelInspectorV108.js';
import {buildDielineSvgV38,buildDxfV38,buildDielinePdfV38} from '../src/productionExportV38.js';
const out='artifacts/v108-model-inspector',checks=[],ck=(v,m)=>{assert.ok(v,m);checks.push(m)},sha=x=>createHash('sha256').update(x).digest('hex');await mkdir(out,{recursive:true});
const rows=modelGalleryRowsV107();ck(rows.length===39,'Preserve 39 default native families');
for(const row of rows){
 const base=modelGalleryInspectionV107(row.id),before=JSON.stringify(base.state),svg=modelGallerySvgV107(base,'2d'),ids=inspectorPanelsV108(base).map(p=>p.id);
 ck(new Set(ids).size===ids.length&&ids.length===base.meshes.panels.length,'Real stable native faces: '+row.id);
 for(const at of [0,37,100]){
 const f=inspectorFrameV108(base,at);ck(f.progress===at&&f.bounds.every(v=>v>=0&&Number.isFinite(v)),row.id+' physical frame '+at);
 assert.deepEqual(inspectorPanelsV108(f).map(x=>x.id),ids);
 for(const [view] of INSPECT_VIEWS_V108){const p=modelGalleryProjectionV107(f,view),s=inspectorFoldV108(f,view,ids[0]);ck(p.panels.length===ids.length&&p.panels.every(q=>q.rings.flat().every(r=>r.every(Number.isFinite)))&&s.includes('data-v108-fold-locator="'+ids[0]+'"'),row.id+' '+at+' '+view);}
 const overlay=inspectorNetV108(f,ids[0]);ck(overlay.replace(/<g data-v108-net-overlay="true">.*?<\/g>/,'')===svg,row.id+' unchanged native 2D content beneath overlay');
 }
 ck(JSON.stringify(base.state)===before,row.id+' no project mutation');
}
const mail=modelGalleryInspectionV107('mailer-150010'),mailTop=modelGalleryProjectionV107(mail,'top').panels.map(p=>p.panel);ck(mailTop.indexOf('lid')>mailTop.indexOf('left-wing')&&mailTop.indexOf('lid')>mailTop.indexOf('right-wing'),'Actual coplanar lid drawn over backing leaves in top view');ck(JSON.stringify(inspectorFrameV108(mail,100).bounds)===JSON.stringify([300,60,200]),'Corrected 150010 nominal rigid axis range');
const m=modelGalleryInspectionV107('fefco-0427'),native=[buildDielineSvgV38(m.doc,{includeZones:false}),buildDxfV38(m.doc),buildDielinePdfV38(m.doc)],a=inspectorFrameV108(m,0),b=inspectorFrameV108(m,100);
const p=inspectorPanelsV108(b).find(p=>p.id==='base');
ck(p.holes===4&&p.rings.length===5,'0427 literal four holes not filled by overlay');
const independently=Math.abs(p.rings[0].reduce((a,v,i)=>{const o=p.rings[0][(i+1)%p.rings[0].length];return a+v[0]*o[1]-v[1]*o[0]},0))/2-p.rings.slice(1).map(r=>Math.abs(r.reduce((a,v,i)=>{const o=r[(i+1)%r.length];return a+v[0]*o[1]-v[1]*o[0]},0))/2).reduce((a,b)=>a+b,0);
ck(Math.abs(p.area-independently)<.001,'Independent area from actual holes');
ck(JSON.stringify(a.bounds)!==JSON.stringify(b.bounds),'Actual physical frame changes bounds');
const views=INSPECT_VIEWS_V108.map(([v])=>inspectorFoldV108(b,v,'lid'));ck(new Set(views.map(sha)).size===5,'Five true distinct native projections');ck(inspectorFoldV108(b,'top','lid')!==inspectorFoldV108(a,'top','lid'),'Actual folded and flat geometry differ');
for(const bad of [-1,101,NaN,Infinity])assert.throws(()=>inspectorFrameV108(m,bad),/0–100/);assert.throws(()=>inspectorFoldV108(b,'unknown'),/视角/);checks.push('Malformed view/progress rejected, no fake projection');
assert.deepEqual(native.map(sha),[buildDielineSvgV38(m.doc,{includeZones:false}),buildDxfV38(m.doc),buildDielinePdfV38(m.doc)].map(sha));checks.push('All native production bytes unchanged after preview operations');
for(const [view] of INSPECT_VIEWS_V108)await writeFile(out+'/'+view+'.svg',inspectorFoldV108(b,view,'lid'));
await writeFile(out+'/net.svg',inspectorNetV108(b,'base'));await writeFile(out+'/model.json',JSON.stringify({checks,defaultFamilyCount:rows.length,actual0427Base:p,unfoldedBounds:a.bounds,foldedBounds:b.bounds,productionHashes:native.map(sha)},null,2));console.log('PASS R27 actual inspector model',checks.length);
