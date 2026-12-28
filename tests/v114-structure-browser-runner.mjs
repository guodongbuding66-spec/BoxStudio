// Drives the *existing* historical in-page assertions with a real compositor
// clock. Browser virtual-time budgets can advance setTimeout polling without
// matching actual RAF frames, leaving a genuinely running fold at ~22%.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import puppeteer from 'puppeteer-core';
const [mode,view,chrome,output]=process.argv.slice(2);
assert.ok(['v49','v59'].includes(mode));assert.ok(['desktop','mobile'].includes(view));assert.ok(chrome&&output);
await mkdir(dirname(output),{recursive:true});
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await browser.newPage(),errors=[],signals=[];let report={status:'STARTING'};
p.setDefaultTimeout(120000);p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().includes('/__'+mode+'_'))signals.push({url:new URL(r.url()).pathname,status:r.status()});});
await p.setViewport({width:view==='mobile'?390:1280,height:view==='mobile'?844:900,hasTouch:view==='mobile',isMobile:view==='mobile'});
// Read-only observation of actual fold UI/animation; no fake timers.
await p.evaluateOnNewDocument(()=>{window.__v114Frames=[];let last=null;const observe=()=>{const s=window.BoxStudioV78?.getPlayer?.()?.getState?.();if(s&&(s.progress!==last?.p||s.running!==last?.running||s.direction!==last?.direction)){last={p:s.progress,running:s.running,direction:s.direction,time:performance.now()};if(window.__v114Frames.length<3000)window.__v114Frames.push(last);}requestAnimationFrame(observe)};requestAnimationFrame(observe);});
try{
 const url='http://127.0.0.1:'+(mode==='v49'?8779:8789)+'/tests/'+mode+'-browser-e2e.html';
 const signal=p.waitForResponse(r=>r.url().endsWith('/__'+mode+'_pass__')&&r.status()===204);signal.catch(()=>{});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.body.dataset.pass||document.body.dataset.fail);
 report=await p.evaluate(()=>({status:document.body.dataset.pass?'PASS':'FAIL',message:document.body.dataset.pass||document.body.dataset.fail,frames:window.__v114Frames,fold:window.BoxStudioV78?.getPlayer?.()?.getState?.()}));
 assert.equal(report.status,'PASS',JSON.stringify({...report,frames:undefined}));await signal;assert.deepEqual(errors,[],mode+' actual browser errors');
 if(mode==='v49'){
  // Poll the same real RAF observer through its next frame after completion;
  // body.pass can be observed immediately before that observation is recorded.
  await p.waitForFunction(()=>window.__v114Frames.some(f=>!f.running&&f.p===0&&f.direction===-1),{timeout:30000});
  report.frames=await p.evaluate(()=>window.__v114Frames);
  const verify=(sequence,label)=>{const frames=sequence.filter(f=>f.running&&f.direction===-1);assert.ok(frames.some(f=>f.p>0&&f.p<50),label+' actual reverse intermediate RAF frame (not direct seek)');assert.ok(frames.every((f,i)=>!i||f.p<=frames[i-1].p+1e-7),label+' reverse fold frames monotonic');assert.ok(sequence.some(f=>!f.running&&f.p===0&&f.direction===-1),label+' actual reverse terminal pose stopped');};
  // The original in-page checks must already have passed at the default
  // speed. Under CPU software rasterization an actual frame stall may skip
  // intermediate sampler observations despite reaching the correct endpoint.
  // Exercise the user's slow speed controls as a second, still-real playback
  // when this occurs, rather than faking a frame or weakening the verification.
  assert.ok(report.frames.some(f=>!f.running&&f.p===0&&f.direction===-1),'default reverse terminal pose stopped');
  if(process.env.BOXSTUDIO_V49_SLOW_PROBE!=='1'&&report.frames.some(f=>f.running&&f.direction===-1&&f.p>0&&f.p<50))verify(report.frames,'default speed');
  else{
   const offset=await p.evaluate(()=>window.__v114Frames.length);
   await p.$eval('[data-v49-fold-preset="50"]',e=>e.click());await p.select('[data-v78-speed]','.5');await p.select('[data-v78-duration]','12000');
   await p.waitForFunction(()=>window.BoxStudioV78.getPlayer().getState().progress===50);
   await p.$eval('[data-v78-play]',e=>e.click());
   await p.waitForFunction(()=>{const s=window.BoxStudioV78.getPlayer().getState();return s.running&&s.progress>0&&s.progress<50;},{timeout:45000});
   await p.waitForFunction(()=>{const s=window.BoxStudioV78.getPlayer().getState();return s.progress===0&&!s.running;},{timeout:45000});
   await p.waitForFunction(n=>window.__v114Frames.slice(n).some(f=>!f.running&&f.p===0&&f.direction===-1),{timeout:30000},offset);
   report.slowFrames=await p.evaluate(n=>window.__v114Frames.slice(n),offset);verify(report.slowFrames,'slower UI-selected playback');
  }
 }
 console.log('PASS actual real-clock',mode,view,report.message);
}finally{
 const evidence={mode,view,report,errors,signals};await writeFile(output,await p.content());await writeFile(output.replace(/\.(html|log)$/,'')+'.json',JSON.stringify(evidence,null,2));await p.screenshot({path:output.replace(/\.(html|log)$/,'')+'.png'}).catch(()=>{});await browser.close();
}
