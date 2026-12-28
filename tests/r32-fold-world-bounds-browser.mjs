import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';

const out='artifacts/r32-fold-world-bounds';
await mkdir(out,{recursive:true});
const report={status:'RUNNING',browser:null,cases:[],witness:null};
const save=()=>writeFile(out+'/report.json',JSON.stringify(report,null,2));
await save();
const srv=createPreviewServer(resolve(process.argv[3]||'.'));
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
let browser,page,current;
const player='[data-v78-player="sidebar"]',sel=player+' [data-v78-progress]';
const tol=2e-6;
function closeTo(a,b,limit,message){
 assert.ok(Number.isFinite(a)&&Math.abs(a-b)<limit,message+': '+JSON.stringify({actual:a,expected:b,limit}));
}
function contains(outer,inner,message){
 for(let axis=0;axis<3;axis++){
  assert.ok([outer.min[axis],outer.max[axis],inner.min[axis],inner.max[axis]].every(Number.isFinite),message+' finite axis '+axis);
  assert.ok(outer.min[axis]<=inner.min[axis]+tol&&outer.max[axis]>=inner.max[axis]-tol,message+' axis '+axis+': '+JSON.stringify({outer,inner}));
 }
}
async function take(){
 return page.evaluate(async()=>{
  // Two real compositor callbacks after the input event, not virtual time.
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const {physicalDebugV79,livePhysicalContextV110}=await import('/src/studioLightingV74.js'),d=physicalDebugV79(),c=document.querySelector('[data-v58-mini3d-host] canvas');
  return{render:c?.dataset.renderer,fold:c?.dataset.fold,range:document.querySelector('[data-v78-player="sidebar"] [data-v78-progress]')?.value,actual:d?.progress,deltaY:d?.bounds.max[1]-d?.bounds.min[1],broadY:d?.conservativeBounds.max[1]-d?.conservativeBounds.min[1],thickness:d?.thicknessMm/d?.span,model:window.BoxStudioEditor.getState().foldProgress,live:livePhysicalContextV110(),diagnostic:d&&{bounds:d.bounds,conservativeBounds:d.conservativeBounds,frontTriangles:d.frontTriangles,center:d.center,span:d.span,upAxis:d.upAxis,primaryLift:d.primaryLift,thicknessMm:d.thicknessMm,panels:d.panels}};
 });
}
async function waitPose(progress){
 await page.waitForFunction(async progress=>{
  const {physicalDebugV79,livePhysicalContextV110}=await import('/src/studioLightingV74.js'),d=physicalDebugV79(),canvas=document.querySelector('[data-v58-mini3d-host] canvas');
  return livePhysicalContextV110()&&d?.progress===progress&&canvas?.dataset.renderer==='physical-webgl'&&canvas?.dataset.fold===String(progress)&&document.querySelector('[data-v78-player="sidebar"] [data-v78-progress]')?.value===String(progress)&&window.BoxStudioEditor.getState().foldProgress===progress;
 },{timeout:75000},progress);
}
async function proof(snapshot,progress){
 return page.evaluate(async({snapshot,progress})=>{
  const [{generateGeometry},{buildFoldGraph},{foldedMeshesV71}]=await Promise.all([import('/src/geometry.js'),import('/src/foldgraph.js'),import('/src/threeExportV71.js')]),s=window.BoxStudioEditor.getState(),g=generateGeometry(s.structure),m=foldedMeshesV71(s,g,buildFoldGraph(g),{progress}),d=snapshot.diagnostic;
  // Independent model geometry at the requested pose, not the rendered bounding box.
  const errors=d.frontTriangles.flatMap(t=>{
   const panel=m.panels.find(p=>p.nodeId===t.id);if(!panel)throw new Error('Unknown panel '+t.id);
   return panel.uvMap.triangles[0].map((i,k)=>{
    const q=panel.points[i].map((v,j)=>(v-d.center[j]+panel.normal[j]*d.thicknessMm/2)/d.span),expected=d.upAxis==='Z'?[q[0],-q[2]+d.primaryLift,q[1]]:[q[0],q[1]+d.primaryLift,q[2]];
    return{panel:t.id,vertex:k,expected,actual:t.positions[k],error:Math.hypot(...expected.map((v,j)=>v-t.positions[k][j]))};
   });
  });
  return{panels:m.panels.length,ids:d.frontTriangles.map(t=>t.id),modelIds:m.panels.map(p=>p.nodeId),vertices:errors.length,maxError:Math.max(...errors.map(e=>e.error)),errors};
 },{snapshot,progress});
}
async function collectPose(name,progress,isFlat=false){
 await waitPose(progress);
 const pose={progress,samples:[],proofs:[]};current[name]=pose;
 // Collect before asserting; retain numeric evidence on any failed condition.
 for(let i=0;i<3;i++){pose.samples.push(await take());await save();}
 await page.screenshot({path:out+'/'+current.name+'-'+name+'.png'});
 for(const sample of pose.samples){pose.proofs.push(await proof(sample,progress));await save();}
 for(const sample of pose.samples){
  assert.equal(sample.render,'physical-webgl');assert.equal(sample.live,true);
  assert.equal(sample.fold,String(progress));assert.equal(sample.range,String(progress));assert.equal(sample.actual,progress);assert.equal(sample.model,progress);
  contains(sample.diagnostic.conservativeBounds,sample.diagnostic.bounds,'Actual conservative bounds enclose exact world vertices');
  if(isFlat){assert.ok(sample.thickness>0,'Flat paper has physical thickness');closeTo(sample.deltaY,sample.thickness,1e-6,'Exact unfolded thickness');}
  else assert.ok(sample.deltaY>.1,'Actual partially folded mesh');
  for(const k of ['min','max'])for(let axis=0;axis<3;axis++)closeTo(sample.diagnostic.bounds[k][axis],pose.samples[0].diagnostic.bounds[k][axis],tol,'Stable exact '+k+' axis '+axis);
 }
 for(const p of pose.proofs){
  assert.equal(p.panels,13);assert.equal(p.vertices,39);
  assert.equal(new Set(p.ids).size,13);assert.deepEqual([...p.ids].sort(),[...p.modelIds].sort());
  assert.ok(p.maxError<tol,'All 39 actual world vertices independently agree: '+p.maxError);
 }
 console.log('PASS',current.name,name,JSON.stringify({values:pose.samples.map(s=>({deltaY:s.deltaY,broadY:s.broadY,thickness:s.thickness})),maxVertexError:Math.max(...pose.proofs.map(p=>p.maxError))}));
}
try{
 browser=await puppeteer.launch({headless:true,executablePath:process.argv[2]||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 report.browser=await browser.version();await save();
 for(const [width,height] of [[1440,960],[390,844]]){
  const context=await browser.createBrowserContext();
  current={name:'viewport-'+width,width,height,errors:[]};report.cases.push(current);
  page=await context.newPage();const activeCase=current;page.on('pageerror',e=>activeCase.errors.push(e.message));page.setDefaultTimeout(75000);
  await page.setViewport({width,height,deviceScaleFactor:1,isMobile:width===390,hasTouch:width===390});
  await page.goto('http://127.0.0.1:'+srv.address().port+'/box');await page.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV80);
  await page.evaluate(async()=>{const {createArtworkProjectV71}=await import('/src/designTemplatesV71.js');const s=createArtworkProjectV71(window.BoxStudioEditor.getState(),'series-v80-3-2',{templateId:'straight-tuck-end'});s.foldProgress=35;window.BoxStudioEditor.commitState(s);window.BoxStudioEditor.setFoldViewProgress(35);window.BoxStudioEditor.navigate('editor','Structure');});
  if(width===390){
   const toggle='[data-v94-mobile-panel=preview]';
   await page.waitForSelector(toggle,{visible:true});
   if(await page.$eval(toggle,e=>e.getAttribute('aria-pressed')!=='true'))await page.tap(toggle);
   await page.waitForFunction(()=>document.querySelector('[data-v83-pane=preview]')?.dataset.v83Open==='true');
  }
  await page.waitForSelector(sel,{visible:true});
  await collectPose('before',35);
  await page.$eval(sel,e=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});
  await collectPose('flat',0,true);

  // Same production helper as the live renderer diagnostic, deterministic
  // detached triangle. An occupied triangle is NOT its local bounding rectangle.
  if(!report.witness){
   report.witness=await page.evaluate(async()=>{
    const [THREE,{physicalWorldBoundsV115}]=await Promise.all([import('/vendor/three/three.module.min.js'),import('/src/studioLightingV74.js')]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,2,0,0,0,1,0],3));
    const mat=new THREE.MeshBasicMaterial(),mesh=new THREE.Mesh(g,mat),parent=new THREE.Group();parent.add(mesh);
    parent.position.set(3,-2,5);mesh.rotation.z=Math.PI/4;
    // No manual matrix update. Production helper must update ancestors.
    try{return physicalWorldBoundsV115(mesh);}finally{g.dispose();mat.dispose();}
   });await save();
   const w=report.witness,r=Math.SQRT1_2;
   const expected={min:[3-r,-2,5],max:[3+2*r,-2+2*r,5]},broadExpected={min:[3-r,-2,5],max:[3+2*r,-2+3*r,5]};
   for(const k of ['min','max'])for(let axis=0;axis<3;axis++){
    closeTo(w.bounds[k][axis],expected[k][axis],1e-9,'Analytic exact triangle '+k+' axis '+axis);
    closeTo(w.conservativeBounds[k][axis],broadExpected[k][axis],1e-9,'Analytic rectangle '+k+' axis '+axis);
   }
   contains(w.conservativeBounds,w.bounds,'Triangle witness enclosure');
   closeTo(w.conservativeBounds.max[1]-w.bounds.max[1],r,1e-9,'Deterministic conservative excess');
   console.log('PASS analytic rotated local triangle witness',JSON.stringify(w));
  }
  // Cold reopen at the persisted 0% pose builds the mesh in its own frame.
  // It may legitimately give an equal conservative and exact AABB.
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV80);
  if(width===390){
   const toggle='[data-v94-mobile-panel=preview]';await page.waitForSelector(toggle,{visible:true});
   if(await page.$eval(toggle,e=>e.getAttribute('aria-pressed')!=='true'))await page.tap(toggle);
   await page.waitForFunction(()=>document.querySelector('[data-v83-pane=preview]')?.dataset.v83Open==='true');
  }
  await collectPose('cold-flat',0,true);
  assert.deepEqual(current.errors,[]);
  await context.close();page=null;
 }
 report.status='PASS';await save();
 console.log('PASS actual partial-to-flat bounds in two viewports, 39 unique independent vertices per pose and analytic witness');
}catch(error){
 report.status='FAIL';report.failure={message:error.message,stack:error.stack};
 if(page){
  try{current.failureLastFrame=await take();}catch(e){current.failureLastFrameError=e.message;}
  await page.screenshot({path:out+'/failure-'+(current?.name||'startup')+'.png'}).catch(e=>{report.screenshotError=e.message;});
 }
 await save();throw error;
}finally{
 if(browser)await browser.close();srv.closeAllConnections();await new Promise(r=>srv.close(r));
}
