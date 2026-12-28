// Linux-only diagnostic for the real R31 CI failure. No downloads, dependencies,
// system font changes or app-style workarounds. Create a temporary Fontconfig
// with installed Latin fonts only so CJK glyph widths cannot prop up controls.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,stat,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
if(process.platform!=='linux')throw Error('This isolated Fontconfig check requires Linux; run the ordinary v112 browser test on other platforms.');
const chrome=process.argv[2],root=resolve(process.argv[3]||'dist'),out=resolve(process.env.BOXSTUDIO_PREGLUE_ARTIFACTS||'artifacts/v112-preglue');assert.ok(chrome,'Supply a Chromium executable');
const directories=['/usr/share/fonts/truetype/liberation','/usr/share/fonts/truetype/liberation2','/usr/share/fonts/truetype/dejavu'],fonts=[];
for(const dir of directories){try{if((await stat(dir)).isDirectory())fonts.push(dir);}catch(e){if(e.code!=='ENOENT')throw e;}}
assert.ok(fonts.length,'No existing Latin DejaVu/Liberation font directory found; isolated fallback test cannot run.');
const temp=await mkdtemp(resolve(tmpdir(),'boxstudio-r32-fontconfig-')),config=resolve(temp,'fonts.conf'),cache=resolve(temp,'cache');await mkdir(cache);await mkdir(out,{recursive:true});
const esc=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
await writeFile(config,'<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">\n<fontconfig>'+fonts.map(d=>'<dir>'+esc(d)+'</dir>').join('')+'<cachedir>'+esc(cache)+'</cachedir><alias><family>sans-serif</family><prefer><family>DejaVu Sans</family><family>Liberation Sans</family></prefer></alias><alias><family>serif</family><prefer><family>DejaVu Serif</family><family>Liberation Serif</family></prefer></alias><alias><family>monospace</family><prefer><family>DejaVu Sans Mono</family><family>Liberation Mono</family></prefer></alias></fontconfig>');
const env={...process.env,FONTCONFIG_FILE:config},server=createPreviewServer(root),results=[];let browser;
const list=lang=>execFileSync('fc-list',[':lang='+lang,'family'],{encoding:'utf8',env}).trim();
try{
 assert.ok(list('en'),'The isolated config has no Latin fonts');assert.equal(list('zh'),'','The isolated config unexpectedly includes a Chinese font');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await puppeteer.launch({executablePath:chrome,env,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[];
 // Separate contexts keep the existing auto-fit/zoom behavior of the parent
 // workspace out of the draft-change test; no fields are excluded.
 for(const w of [390,320]){
 const ctx=await browser.createBrowserContext(),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(24000);await p.setViewport({width:w,height:844,hasTouch:true,isMobile:true});await p.goto('http://127.0.0.1:'+server.address().port+'/box');await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);await p.waitForSelector('#templateSelect');await p.select('#templateSelect','auto-lock-bottom');await p.waitForFunction(()=>window.BoxStudioEditor.getState().structure.template==='auto-lock-bottom');
 const click=async s=>{const h=await p.waitForSelector(s,{visible:true});await h.evaluate(e=>e.scrollIntoView({block:'center'}));await h.tap();await h.dispose();};
 if(await p.$eval('.workspace',e=>e.dataset.v94MobileLeft)!=='true')await click('[data-v94-mobile-panel="left"]');
 const original=await p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()));await click('[data-v112-study-open]');await p.waitForSelector('[data-v112-study-dialog][open]');await p.waitForFunction(()=>!!document.querySelector('[data-v112-study-style]')?.sheet);
 for(const [font,size] of [['system-ui','13px'],['Arial','12px'],['monospace','13px']]){
  // Exercise alternate real font metrics; do not change dimensions or layout.
  const sheet=await p.addStyleTag({content:'.v112-study button,.v112-study input{font-family:'+font+' !important;font-size:'+size+' !important}'});await p.evaluate(()=>document.fonts.ready);
  const targets=await p.$$eval('[data-v112-study-dialog] button,[data-v112-study-dialog] input',es=>es.map(e=>({label:e.getAttribute('aria-label')||e.textContent||e.dataset.studySize||e.type,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,font:getComputedStyle(e).fontFamily})));
  assert.ok(targets.every(s=>s.width>=44&&s.height>=44),w+' '+font+': '+JSON.stringify(targets.filter(s=>s.width<44||s.height<44)));
  assert.ok(await p.$$eval('[data-v112-study-dialog],[data-v112-study-dialog] main',es=>es.every(e=>e.scrollWidth<=e.clientWidth+1)),w+' '+font+' horizontal overflow');
  await click('[data-study-view="plan"]');assert.equal(await p.$eval('[data-study-view="plan"]',e=>e.getAttribute('aria-pressed')),'true');
  await click('[data-study-view="oblique"]');assert.equal(await p.$eval('[data-study-view="oblique"]',e=>e.getAttribute('aria-pressed')),'true');
  await click('[data-study-step="45"]');await click('[data-study-nudge="1"]');assert.equal(await p.$eval('[data-study-exact]',e=>e.value),'46');
  await click('[data-study-nudge="-1"]');assert.equal(await p.$eval('[data-study-exact]',e=>e.value),'45');
  results.push({width:w,font,size,targets});await sheet.evaluate(e=>e.remove());
 }
 await click('[data-study-close]');await p.waitForFunction(()=>!document.querySelector('[data-v112-study-dialog]'));assert.equal(await p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState())),original);await ctx.close();}
 assert.deepEqual(errors,[]);
 const all=results.flatMap(r=>r.targets);await writeFile(resolve(out,'no-cjk-fixed.json'),JSON.stringify({fonts:fonts.map(x=>x.split('/').at(-1)),results,minWidth:Math.min(...all.map(x=>x.width)),minHeight:Math.min(...all.map(x=>x.height)),errors},null,2));
 console.log('PASS '+all.length+' isolated Latin-font touch target measurements; '+results.length+' viewport/font groups; real touch clicks & unchanged project; no CJK fallback.');
}finally{await browser?.close();if(server.listening)await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});}
