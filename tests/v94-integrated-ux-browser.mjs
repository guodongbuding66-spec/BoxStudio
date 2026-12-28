import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {startPreview,PREVIEW_URL} from '../scripts/local-preview/serve-preview.mjs';
if(!process.argv[2]||!process.argv[3])throw Error('Usage: node tests/v94-integrated-ux-browser.mjs CHROME PREVIOUS_DIST [NEXT_DIST]');
const allDirs=[['r12',resolve(process.argv[3])],['r13',resolve(process.argv[4]||'dist')]];const dirs=process.env.R94_BASELINE_ONLY==='1'?allDirs.slice(0,1):process.env.R94_CANDIDATE_ONLY==='1'?allDirs.slice(1):allDirs;
const out=resolve('artifacts/v94-integrated-ux');await mkdir(out,{recursive:true});
const results=[],checks=[],errors=[];const check=(x,m)=>{assert.ok(x,m);checks.push(m);console.log('CHECK',m);};
const browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let server;const stop=async()=>{if(server){server.closeAllConnections();await new Promise(r=>server.close(r));server=null;}};
const settle=async p=>{await p.evaluate(()=>document.fonts?.ready);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await new Promise(r=>setTimeout(r,250));};
const metrics=async(p,route)=>p.evaluate(route=>{
 const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return Object.fromEntries(['x','y','width','height','top','right','bottom','left'].map(k=>[k,Math.round(r[k]*100)/100]));};
 const q=s=>document.querySelector(s),vis=e=>!!e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&rect(e).width>1&&rect(e).height>1;
 const main=q(route==='box'?'.workspace>.main':'.v67-mark-main'),shell=q(route==='box'?'.canvas-wrap':'.v67-mark-stage'),svg=q(route==='box'?'#designSvg':'.v67-mark-board svg');
 const cs=shell&&getComputedStyle(shell);const m=rect(main),v=rect(shell),s=rect(svg);
 const buttons=[...document.querySelectorAll('button')].filter(vis);const measure=buttons.map(e=>{const c=getComputedStyle(e),r=rect(e);return{label:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,64),w:r.width,h:r.height,fs:c.fontSize,radius:c.borderRadius,disabled:e.disabled,icon:e.querySelector('svg.v67-icon')?.getAttribute('stroke-width')||null};});
 const cnt=k=>[...document.querySelectorAll('[data-size="'+k+'"],[data-structure="'+k+'"]')].filter(e=>vis(e)&&!e.readOnly&&!e.disabled&&e.type!=='range').length;
 // margins measured against actual scrollport. Horizontal fit excludes scrollbar.
 const physical=v&&shell?{left:v.left+shell.clientLeft,right:v.left+shell.clientLeft+shell.clientWidth,top:v.top+shell.clientTop,bottom:v.top+shell.clientTop+shell.clientHeight}:null; const area=physical&&m?{left:Math.max(physical.left,m.left,0),right:Math.min(physical.right,m.right,innerWidth),top:Math.max(physical.top,m.top,0),bottom:Math.min(physical.bottom,m.bottom,innerHeight)}:physical;
 const margins=area&&s?{left:s.left-area.left,right:area.right-s.right,top:s.top-area.top,bottom:area.bottom-s.bottom}:null;
 return{route,viewport:[innerWidth,innerHeight],main:m,canvas:v,scrollport:area,svg:s,margins,header:rect(q('.topbar')),overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,counts:{buttons:buttons.length,smallUnder32:measure.filter(e=>e.h<32).length,fonts:Object.fromEntries([...new Set(measure.map(x=>x.fs))].sort().map(k=>[k,measure.filter(x=>x.fs===k).length])),radii:Object.fromEntries([...new Set(measure.map(x=>x.radius))].sort().map(k=>[k,measure.filter(x=>x.radius===k).length]))},structureEditable:{length:cnt('length'),width:cnt('width'),height:cnt('height'),thickness:cnt('thickness')},selectedStyle:measure.find(x=>x.label.includes('结构'))||null,shellOverflow:cs?.overflow,buttons:measure};
 },route);
async function frameSample(p,click){
 await p.evaluate(()=>{window.__r94frames=[];window.__r94t=performance.now();const sample=t=>{window.__r94frames.push(t-window.__r94t);if(t-window.__r94t<450)requestAnimationFrame(sample);};requestAnimationFrame(sample);});
 const t=Date.now();await click();await settle(p);
 const frames=await p.evaluate(()=>window.__r94frames||[]);const gaps=frames.slice(1).map((v,i)=>v-frames[i]);
 return{clickAndSettlingWallMs:Date.now()-t,frameCount:frames.length,firstSampleMs:frames[0]??null,maxFrameGapMs:gaps.length?Math.max(...gaps):null,frames};
}
try{
 for(const [rev,dir] of dirs){
  server=await startPreview({root:dir});
  for(const [width,height,touch] of [[1440,960,false],[1280,800,false],[390,844,true]]){
   for(const route of ['box','marks']){
    const ctx=await browser.createBrowserContext();const p=await ctx.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(rev+' '+route+' '+width+': '+e.message));await p.setViewport({width,height,hasTouch:touch,isMobile:false});
    await p.goto(PREVIEW_URL+'/'+route,{waitUntil:'domcontentloaded'});await p.waitForSelector(route==='box'?'#designSvg':'.v67-mark-board');await settle(p);
    const initial=await metrics(p,route);await p.screenshot({path:out+'/'+rev+'-'+route+'-'+width+'.png'});const row={rev,width,height,route,initial};
    if(rev==='r13'){
     check(initial.overflow<=2,'R13 '+route+' '+width+' viewport has no horizontal document overflow');
     if(route==='box'&&width===1440){check(initial.main.width>=720,'R13 default paper working area >=720px at 1440');check(Object.values(initial.structureEditable).every(n=>n===1),'R13 one visible editable length/width/height/thickness field each');}
     if(route==='box'&&width>=1280){check(initial.margins&&Math.min(initial.margins.left,initial.margins.right,initial.margins.top,initial.margins.bottom)>=-2,'R13 paper '+width+' complete initial dieline within scrollport');}
    }
    if(width===1440&&route==='box'){
     const before=await p.evaluate(()=>{const e=window.BoxStudioEditor;return{structure:e.getState().structure,elements:e.getState().elements,index:e.getHistory().index};});
     row.focusTiming=await frameSample(p,()=>p.click('[data-v69-focus-toggle]'));row.focus=await metrics(p,route);await p.screenshot({path:out+'/'+rev+'-box-1440-focus.png'});await p.keyboard.press('Escape');await settle(p);
     const after=await p.evaluate(()=>{const e=window.BoxStudioEditor;return{structure:e.getState().structure,elements:e.getState().elements,index:e.getHistory().index};});if(rev==='r13'){check(row.focus.main.width>=1000,'R13 focus mode main >=1000px');assert.deepEqual(after,before);check(true,'R13 focus toggles preserve exact structure and elements and undo index');}
    }
    if(route==='marks'){
     const open=p.locator('[data-v92-palette-open]');await p.waitForSelector('[data-v92-palette-open]',{visible:true});row.paletteTiming=await frameSample(p,()=>touch?p.tap('[data-v92-palette-open]'):open.click());await p.waitForSelector('.v92-command-dialog[open]');row.searchFocused=await p.$eval('[data-v92-command-query]',e=>e===document.activeElement);await p.screenshot({path:out+'/'+rev+'-marks-'+width+'-palette.png'});await p.keyboard.press('Escape');await p.waitForSelector('.v92-command-dialog',{hidden:true});if(rev==='r13')check(row.searchFocused,'R13 marks '+width+' command opens and focuses real search');
    }
    if(rev==='r13'&&width===390){
      const sel=route==='box'?'[data-v94-mobile-panel="left"]':'[data-mark-mobile-library]';await p.waitForSelector(sel,{visible:true});await p.tap(sel);await settle(p);row.mobilePanel=await metrics(p,route);await p.screenshot({path:out+'/r13-'+route+'-390-mobile-panel.png'});
      if(route==='box')check(Object.values(row.mobilePanel.structureEditable).every(n=>n===1),'R13 mobile actual panel opener exposes a single editable size form');
      else {await p.waitForSelector('dialog[open] .v67-library');check(await p.$eval('dialog[open] .v67-library',e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0),'R13 marks actual mobile panel opener exposes resources');await p.keyboard.press('Escape');await p.waitForSelector('dialog[open]',{hidden:true});}
      await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);row.reducedMotion=await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);check(row.reducedMotion,'R13 '+route+' reduced-motion preference observed');
     }
    results.push(row);await p.close();await ctx.close();console.log('OBSERVED',rev,route,width,JSON.stringify({main:initial.main?.width,margins:initial.margins,overflow:initial.overflow,controls:initial.counts.buttons,editable:initial.structureEditable}));
   }
  }
  await stop();
 }
 check(errors.length===0,'No uncaught application errors: '+errors.join(';'));
 await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,results,errors,timingNote:'Measured observations in software Chromium; not hardware FPS or performance certification.'},null,2));console.log('PASS integrated UX',checks.length);
}catch(e){await writeFile(out+'/results.json',JSON.stringify({status:'FAIL',checks,results,errors,problem:String(e)},null,2));throw e;}finally{await browser.close();await stop();}
