import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
const [chrome,folder='.',mode='desktop',output='/tmp/r29-studio-proof']=process.argv.slice(2);
const dir=resolve(output,mode),srv=createPreviewServer(resolve(folder));await mkdir(dir,{recursive:true});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const lost=mode==='lost',fallback=mode==='fallback',touch=mode==='touch',baseline=mode==='r28';
const b=await puppeteer.launch({executablePath:chrome,protocolTimeout:480000,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding',...(fallback?['--disable-webgl']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])]});
const ctx=await b.createBrowserContext(),p=await ctx.newPage();p.setDefaultTimeout(120000);
const checks=[],ok=(v,t)=>{assert.ok(v,t);checks.push(t);console.log(mode,t);};
const click=async s=>{const h=await p.waitForFunction(async s=>{const e=[...document.querySelectorAll(s)].find(el=>!el.disabled&&el.getBoundingClientRect().width>1);if(!e)return false;e.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return e.isConnected&&e.contains(document.elementFromPoint(x,y))?{x,y}:false;},{polling:150},s),{x,y}=await h.jsonValue();await h.dispose();if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);};
const download=async(sel,filename,file)=>{const helper=await nativeDownloadsV74(b,ctx,await mkdtemp('/tmp/studio-v110-dl-'));try{const bytes=await helper.capture(filename,()=>click(sel),240000);assert.equal(bytes.subarray(1,4).toString(),'PNG');await writeFile(dir+'/'+file,bytes);}finally{await helper.dispose();}};
const state=()=>p.evaluate(()=>window.BoxStudioEditor.getState());
const open=async()=>{await click('[data-v71-scene-open]');await p.waitForFunction(expected=>document.querySelector('[data-v71-scene-canvas] canvas')?.dataset.renderer===expected,{polling:180},fallback?'software2d':'physical-webgl');};
const close=async()=>{await click('[data-v71-close]');await p.waitForFunction(()=>!document.querySelector('.v71-scene[open]'));};
try{
 if(lost)await p.evaluateOnNewDocument(()=>{const real=HTMLCanvasElement.prototype.getContext,gls=new Set();HTMLCanvasElement.prototype.getContext=function(type,...args){const context=real.call(this,type,...args);if(type==='webgl2'&&context)gls.add(context);return context;};window.loseSheetContext=()=>{for(const gl of gls)gl.getExtension('WEBGL_lose_context')?.loseContext();};});
 await p.setViewport({width:touch?390:1440,height:touch?844:900,hasTouch:touch,deviceScaleFactor:1});await p.goto('http://127.0.0.1:'+srv.address().port+'/box');await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);
 await p.evaluate(async({touch,fallback})=>{const {createArtworkProjectV71}=await import('/src/designTemplatesV71.js'),{sceneSettingsV71}=await import('/src/scene3dV71.js'),ed=window.BoxStudioEditor;
 const s=createArtworkProjectV71(ed.getState(),'brand-v86-terrace',{templateId:touch?'mailer-150010':'straight-tuck-end',title:'四向审样 · 原创禾岫茶'});
 s.sceneV71=sceneSettingsV71({preset:touch?'warm':'transparent',projection:touch?'orthographic':'perspective',yaw:touch?5.42:.37,pitch:touch?.72:.24,zoom:touch?.9:1.03,outputRatio:touch?'9:16':'4:3',outputLongEdge:1024,finish:'matte',roughness:.9,shadow:false,lightRig:'window',...(touch||fallback?{}:{studioCoatV109:{v:1,type:'silk',amount:47}})});s.page='editor';s.editorTab='Export';s.foldProgress=100;
 ed.commitState(s);localStorage.setItem('boxstudio-r29-user-sentinel',JSON.stringify({keep:'不碰用户数据'}));
 },{touch,fallback});
 const orig=await state();ok(orig.elements.length>0&&orig.structure.template===(touch?'mailer-150010':'straight-tuck-end'),'original editable design on requested structure');console.log(mode,orig.elements.length);
 if(baseline){
  // Independent R28 app: four separate sessions through original native PNG
  // action. No import or invocation of any R29 camera planner or composer.
  for(const [i,yaw] of [.37,.37+Math.PI/2,.37+Math.PI,.37-Math.PI/2].entries()){
   await p.evaluate(v=>{const e=window.BoxStudioEditor,s=e.getState();s.sceneV71={...s.sceneV71,yaw:v};e.commitState(s);},yaw);
   await open();ok(!await p.$('[data-sheet-open]'),'R28 original studio '+(i+1));await download('[data-v71-render]','boxstudio-scene.png','old-'+(i+1)+'.png');await close();ok(true,'R28 original native PNG '+(i+1));
  }
 }else{
  await open();const before=await state();const scene=await p.$eval('[data-v71-scene-canvas] canvas',el=>el.toDataURL());
  if(fallback){ok(await p.$eval('[data-sheet-open]',e=>e.disabled&&e.title.includes('WebGL 2')),'real no-WebGL compatibility canvas blocks four-view output');
   await p.$eval('[data-sheet-open]',e=>e.click());ok(!await p.$('.v110-sheet-dialog'),'no fake or partial dialog');}
  else if(lost){
   await p.evaluate(()=>{window.sheetLossObserver=new MutationObserver(()=>{if(!document.querySelector('.v110-tile canvas'))return;window.sheetLossObserver.disconnect();window.loseSheetContext();});window.sheetLossObserver.observe(document.body,{subtree:true,childList:true});});
   await click('[data-sheet-open]');await p.waitForFunction(()=>document.querySelector('[data-sheet-status]')?.textContent.startsWith('未生成'));
   ok(await p.$$eval('.v110-tile canvas',rows=>rows.length===0),'actual mid-sequence GPU context loss clears first photo');
   ok(await p.$eval('[data-sheet-export]',e=>e.disabled)&&await p.$$eval('[data-sheet-frame]',rows=>rows.every(e=>e.disabled)),'loss disables all five downloads');
   await click('[data-sheet-close]');ok(await p.$eval('[data-sheet-open]',e=>e.disabled),'lost context leaves sheet entry unavailable');
  }else{
   await click('[data-sheet-open]');await p.waitForFunction(()=>document.querySelector('[data-sheet-export]:enabled')||document.querySelector('[data-sheet-status]')?.textContent.includes('未生成'),{polling:250});
   ok(await p.$eval('[data-sheet-status]',e=>e.textContent.includes('4 张已就绪')),'four candidate photos completed');ok(await p.$$eval('.v110-tile canvas',nodes=>nodes.length===4&&nodes.every(x=>x.dataset.renderer==='physical-webgl')),'4 actual physical snapshots, no software fallback');
   const layout=await p.$eval('.v110-sheet-dialog',e=>({w:e.clientWidth,scroll:e.scrollWidth,targets:[...e.querySelectorAll('button')].map(x=>Math.round(x.getBoundingClientRect().height))}));await writeFile(dir+'/layout.json',JSON.stringify(layout));
   ok(layout.w===layout.scroll&&layout.targets.every(h=>h>=44),'dialog no horizontal scroll; all controls at least 44px');
   ok(await p.$$eval('.v110-tile',tiles=>tiles.every(t=>{const r=t.getBoundingClientRect(),c=t.firstElementChild.getBoundingClientRect(),b=t.nextElementSibling.getBoundingClientRect();return c.top>=r.top-.5&&c.bottom<=r.bottom+.5&&c.bottom<=b.top+.5&&getComputedStyle(t.firstElementChild).objectFit==='contain';})),'native aspect-ratio preview fully contained and clear of labels');
   await p.screenshot({path:dir+'/dialog.png',captureBeyondViewport:false});await download('[data-sheet-export]','boxstudio-four-view-sheet.png','sheet.png');ok(true,'actual native contact sheet download');
   for(let i=1;i<=4;i++){const id='0'+i;await download('[data-sheet-frame="'+id+'"]','boxstudio-view-'+id+'.png','view-'+i+'.png');ok(true,'actual native source PNG '+i);}
   assert.deepEqual(await state(),before);ok(true,'whole native project unchanged across all downloads');
   await click('[data-sheet-close]');await p.waitForFunction(()=>!document.querySelector('.v110-sheet-dialog'));ok(await p.$eval('[data-v71-scene-canvas] canvas',e=>e.toDataURL())===scene,'original displayed camera and full preview RGBA restored');ok(await p.evaluate(()=>document.activeElement.matches('[data-sheet-open]')),'keyboard focus restored to entry');
   if(!touch){
    await download('[data-v71-render]','boxstudio-scene.png','ordinary-after.png');ok(true,'ordinary native scene PNG remains available');
    // Block stale project state even when another programmatic editor surface changes it.
    await p.evaluate(()=>{const ed=window.BoxStudioEditor,s=ed.getState();s.projectName='外部已改名';ed.commitState(s);});
    await click('[data-sheet-open]');await p.waitForFunction(()=>document.querySelector('[data-sheet-status]')?.textContent.includes('未生成'));ok(await p.$eval('[data-sheet-export]',e=>e.disabled)&&await p.$$eval('.v110-tile canvas',a=>a.length===0),'stale project produces no sheet or tiles');await click('[data-sheet-close]');
   }
  }
  ok((await p.evaluate(()=>localStorage.getItem('boxstudio-r29-user-sentinel'))).includes('不碰用户数据'),'prior unrelated browser data untouched');
 }
 await writeFile(dir+'/checks.json',JSON.stringify({mode,checks},null,2));console.log('PASS',mode,checks.length);
}finally{await b.close();srv.closeAllConnections();await new Promise(r=>srv.close(r));}
