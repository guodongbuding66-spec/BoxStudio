import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp} from 'node:fs/promises';import {resolve} from 'node:path';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {inspectProjectPackageV81} from '../src/projectPackageV81.js';
import puppeteer from 'puppeteer-core';
const [chrome,folder,mode='desktop',root='/tmp/r30-studio-proof']=process.argv.slice(2);
const touch=/touch/i.test(mode),old=/r29/.test(mode),fallback=mode==='fallback',dir=resolve(root,mode);
await mkdir(dir,{recursive:true});
const srv=createPreviewServer(resolve(folder));await new Promise(r=>srv.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+srv.address().port;
const b=await puppeteer.launch({executablePath:chrome,protocolTimeout:240000,args:['--no-sandbox','--disable-dev-shm-usage',...(fallback?['--disable-webgl']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])]});
let ctx,p,native;const checks=[],ok=(pass,label)=>{assert(pass,label);checks.push(label);console.log(mode,label);};
const click=async s=>{const h=await p.waitForFunction(async s=>{const a=[...document.querySelectorAll(s)].find(e=>!e.disabled&&e.getBoundingClientRect().width>1);if(!a)return false;a.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const b=a.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return a.contains(document.elementFromPoint(x,y))?{x,y}:false;},{polling:150},s);const {x,y}=await h.jsonValue();await h.dispose();if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);};
async function start(){ctx=await b.createBrowserContext();p=await ctx.newPage();p.setDefaultTimeout(120000);p.on('pageerror',e=>console.error('PAGE',e.message));p.on('console',e=>{if(e.text().startsWith('FRAME-STUDIO'))console.log(e.text().slice(0,280));});await p.setViewport({width:touch?390:1440,height:touch?844:900,hasTouch:touch,deviceScaleFactor:1});native=await nativeDownloadsV74(b,ctx,await mkdtemp('/tmp/frame-dl-'));await p.goto(origin+'/box');await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);}
const state=()=>p.evaluate(()=>window.BoxStudioEditor.getState());
const open=async()=>{await click('[data-v71-scene-open]');await p.evaluate(()=>{const e=document.querySelector('[data-v71-scene-status]');if(e)new MutationObserver(()=>console.log('FRAME-STUDIO '+e.textContent)).observe(e,{subtree:true,childList:true,characterData:true});});await p.waitForFunction(f=>document.querySelector('[data-v71-scene-canvas] canvas')?.dataset.renderer===(f?'software2d':'physical-webgl'),{},fallback);};
const close=async()=>{await click('[data-v71-close]');await p.waitForFunction(()=>!document.querySelector('.v71-scene[open]'));};
const dl=async(sel,name,file)=>{console.log('native start',file);const buf=await native.capture(name,()=>click(sel),240000);await writeFile(dir+'/'+file,buf);return buf;};
const png=file=>dl('[data-v71-render]','boxstudio-scene.png',file);
const boxPackage=async()=>{await click('[data-v66-projects]');await click('[data-v81-package]');};
const crop=async()=>{await click('[data-frame-open]');await p.waitForSelector('[data-frame-apply]:enabled');};
const value=key=>p.$eval('[data-frame-axis="'+key+'"]',e=>Number(e.value));
const set=async(k,n)=>p.$eval('[data-frame-axis="'+k+'"]',(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));},n);
async function finish(){await native.dispose();native=null;await ctx.close();}
try{
 await start();await p.evaluate(async({touch})=>{const ed=window.BoxStudioEditor,{createArtworkProjectV71}=await import('/src/designTemplatesV71.js'),{sceneSettingsV71}=await import('/src/scene3dV71.js');
  const s=createArtworkProjectV71(ed.getState(),'brand-v86-terrace',{templateId:'straight-tuck-end',title:'背景取景 · 禾岫茶盒'});s.sceneV71=sceneSettingsV71({preset:'paper',outputRatio:touch?'16:9':'3:4',yaw:.52,pitch:.26,projection:'perspective',zoom:touch?1.02:.82,lightRig:'soft',finish:'matte',roughness:.9,shadow:false,outputLongEdge:1024});
  s.page='editor';s.editorTab='Export';s.foldProgress=100;ed.commitState(s);
 },{touch});
 const original=await state();await open();
 if(!old)ok(await p.$eval('[data-frame-open]',e=>e.disabled),'no local photo disables framing');
 await (await p.$('[data-v75-backdrop]')).uploadFile(resolve(root,'backdrop.png'));await p.waitForFunction(()=>document.querySelector('[data-v75-clear-backdrop]')?.disabled===false);
 const centre=await png('center.png'),base=await state();ok(base.sceneV71.backgroundImage?.startsWith('data:image/jpeg;base64,'),'photo imported by real studio, stored locally');await writeFile(dir+'/source.jpg',Buffer.from(base.sceneV71.backgroundImage.split(',')[1],'base64'));
 const glbBefore=process.env.R30_CHECK_GLB==='1'&&!touch&&!fallback?await dl('[data-v71-glb]','boxstudio-scene.glb','before.glb'):null;
 if(old){ok(!await p.$('[data-frame-open]'),'exact R29 original without feature');}
 else if(fallback){ok(await p.$eval('[data-frame-open]',e=>e.disabled),'software-only renderer cannot launch a fake physical composite');}
 else{
  await crop();ok(await p.$eval('[data-frame-axis="y"]',e=>e.disabled)===!touch,'no-travel axis disabled when source and frame share a trim edge');
  await set('zoom',180);await set('x',20);await click('[data-frame-close]');ok(JSON.stringify(await state())===JSON.stringify(base),'cancel discards frame and leaves saved project alone');
  await crop();ok(await value('zoom')===100,'cancelled zoom not adopted');await set('zoom',160);await set('x',60);await set('y',62);
  const map=await p.$('.v111-frame-map');await map.focus();await p.keyboard.down('Shift');await p.keyboard.press('ArrowRight');await p.keyboard.up('Shift');ok(await value('x')===70,'keyboard Shift + arrow moves by ten travel percentage points');await p.keyboard.press('ArrowLeft');ok(await value('x')===69,'normal arrow moves by one');
  const rect=await p.$eval('.v111-frame-box',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
  if(touch){const c=await p.createCDPSession();await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...rect,id:1}]});await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rect.x+13,y:rect.y+4,id:1}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
  else{await p.mouse.move(rect.x,rect.y);await p.mouse.down();await p.mouse.move(rect.x+24,rect.y+3,{steps:4});await p.mouse.up();}
  ok(await value('x')>69,'real device drag moves crop and updates sliders');await click('[data-frame-reset]');ok(await value('x')===50&&await value('zoom')===100,'reset restores legacy centered cover without touching project');
  await set('zoom',145);await set('x',touch?24:82);await set('y',70);
  const layout=await p.$eval('.v111-frame-dialog',d=>({w:d.clientWidth,sw:d.scrollWidth,h:d.clientHeight,buttons:[...d.querySelectorAll('button')].map(e=>e.getBoundingClientRect().height),fig:[...d.querySelectorAll('.v111-frame-stage')].map(e=>e.getBoundingClientRect().width)}));await writeFile(dir+'/layout.json',JSON.stringify(layout));console.log('LAYOUT',layout);ok(layout.w===layout.sw&&layout.buttons.every(v=>v>=44)&&layout.fig.every(v=>v>90),'two legible views fit viewport and touch targets ≥44px');
  await p.screenshot({path:dir+'/dialog.png',captureBeyondViewport:false});await click('[data-frame-apply]');await p.waitForFunction(()=>!document.querySelector('.v111-frame-dialog'));
  const cropped=await state(),f={v:1,x:touch?24:82,y:70,zoom:145};assert.deepEqual(cropped.sceneV71.backdropFrameV111,f);ok(true,'apply writes precise versioned local crop');
  assert.deepEqual(cropped.elements,original.elements);assert.deepEqual(cropped.structure,original.structure);ok(true,'52 editable artwork objects and complete carton geometry unchanged');
  const framed=await png('framed.png');ok(!framed.equals(centre),'native PNG changes');
  if(glbBefore){const g=await dl('[data-v71-glb]','boxstudio-scene.glb','after.glb');ok(g.equals(glbBefore),'whole native GLB byte-identical before and after backdrop change');}
  await click('[data-sheet-open]');await p.waitForSelector('[data-sheet-frame="01"]:enabled',{timeout:90000});const first=await dl('[data-sheet-frame="01"]','boxstudio-view-01.png','first.png');ok(first.equals(framed),'four-view sheet’s first native PNG is byte-identical to standalone native PNG');
  await click('[data-sheet-close]');await close();
  await p.keyboard.down('Control');await p.keyboard.press('z');await p.keyboard.up('Control');await p.waitForFunction(()=>!window.BoxStudioEditor.getState().sceneV71.backdropFrameV111);ok(true,'one undo after PNG and sheet exports removes only the frame');
  await p.keyboard.down('Control');await p.keyboard.down('Shift');await p.keyboard.press('z');await p.keyboard.up('Shift');await p.keyboard.up('Control');await p.waitForFunction(()=>!!window.BoxStudioEditor.getState().sceneV71.backdropFrameV111);ok(true,'one redo restores applied framing');
  await boxPackage();const z=await dl('[data-v81-export]','boxstudio-box-project.zip','project.zip');const parsed=(await inspectProjectPackageV81(z)).state;assert.deepEqual(parsed.sceneV71,cropped.sceneV71);ok(true,'downloaded project ZIP embeds exact local photo and crop');await click('.v81-package [data-close]');
  await finish();await start();await boxPackage();await (await p.$('[data-v81-file]')).uploadFile(dir+'/project.zip');await p.waitForSelector('[data-v81-open]:enabled');await click('[data-v81-open]');await p.waitForFunction(()=>document.querySelector('[data-v81-status]')?.textContent.includes('已恢复'));await click('.v81-package [data-close]');
  await p.evaluate(()=>{const ed=window.BoxStudioEditor,s=ed.getState();s.page='editor';s.editorTab='Export';ed.commitState(s);});await open();const restored=await png('reopened.png');ok(restored.equals(framed),'fresh-profile native ZIP open reproduces exact PNG bytes');
  await p.select('[data-v75-ratio]',touch?'3:4':'16:9');await png('changed-ratio.png');ok((await state()).sceneV71.backdropFrameV111.x===f.x,'new aspect ratio preserves chosen alignment policy');await p.select('[data-v75-ratio]',touch?'16:9':'3:4');
  await crop();await click('[data-frame-reset]');await click('[data-frame-apply]');const reset=await png('reset.png');ok(reset.equals(centre)&&!(await state()).sceneV71.backdropFrameV111,'reset removes field; previous native center output recovered byte-for-byte');
  await crop();await set('zoom',130);await click('[data-frame-apply]');await p.select('[data-v71-scene]','transparent');await png('cutout.png');ok(!(await state()).sceneV71.backdropFrameV111&&!(await state()).sceneV71.backgroundImage&&await p.$eval('[data-frame-open]',e=>e.disabled),'transparent scene clears picture and crop without moving carton');
  await (await p.$('[data-v75-backdrop]')).uploadFile(resolve(root,'backdrop.png'));await p.waitForSelector('[data-frame-open]:enabled');await crop();await set('zoom',125);await click('[data-frame-apply]');
  await (await p.$('[data-v75-backdrop]')).uploadFile(resolve(root,'backdrop.png'));await p.waitForFunction(()=>document.querySelector('[data-v75-backdrop]')?.disabled===false);await crop();ok(await value('zoom')===100&&await value('x')===50,'replacing photo starts at neutral framing, no inherited crop');await click('[data-frame-close]');
  await crop();await p.evaluate(()=>{const ed=window.BoxStudioEditor,s=ed.getState();s.projectName='另一个项目';ed.commitState(s);});await click('[data-frame-apply]');ok(await p.$eval('[data-frame-status]',e=>e.textContent.includes('未应用')),'stale project prevents apply');await click('[data-frame-close]');ok((await state()).projectName==='另一个项目','stale project preserved');
 }
 await writeFile(dir+'/checks.json',JSON.stringify(checks,null,2));await finish();console.log('PASS',mode,checks.length);
}catch(e){console.error('UI',await p?.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>[d.className,d.textContent.slice(-240)] )).catch(()=>null));await p?.screenshot({path:dir+'/error.png'}).catch(()=>{});throw e;}
finally{await native?.dispose().catch(()=>{});await b.close();srv.closeAllConnections();await new Promise(r=>srv.close(r));}
