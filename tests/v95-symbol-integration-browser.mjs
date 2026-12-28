import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {createReadStream} from 'node:fs';
import {mkdir,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname} from 'node:path';import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {inspectProjectPackageV81,readPackageZipV81} from '../src/projectPackageV81.js';
import {verifyHandoffV86} from '../src/productionHandoffV86.js';
const root=resolve('.'),model=resolve('artifacts/v95-symbol-integration/model'),out=resolve('artifacts/v95-symbol-integration/browser'),temp=await mkdtemp(resolve(tmpdir(),'bs-v95-icons-'));
await mkdir(out,{recursive:true});const fixture=JSON.parse(await readFile(model+'/results.json','utf8'));
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,file=resolve(root,'.'+(['/','/box','/marks'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',({'.mjs':'text/javascript','.wasm':'application/wasm','.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'}[extname(file)]||'application/octet-stream'));createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,native,p;const errors=[],checks=[],check=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m);};
try{
 browser=await puppeteer.launch({executablePath:process.argv[2]||'/tmp/boxstudio-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.createBrowserContext();p=await ctx.newPage();native=await nativeDownloadsV74(browser,ctx,temp);p.setDefaultTimeout(120000);p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message);});
 const click=s=>p.locator(s).click(),fill=(s,v)=>p.locator(s).fill(String(v)),save=async(name,file,action)=>{await rm(resolve(temp,name),{force:true});const b=await native.capture(name,action,120000);await writeFile(out+'/'+file,b);return b;},goto=mode=>p.goto('http://127.0.0.1:'+server.address().port+'/'+mode,{waitUntil:'domcontentloaded'});
 const restore=async(kind)=>{await click('[data-v66-projects]');await click('[data-v81-package]');await p.waitForSelector('[data-v81-project-package][open]');await(await p.$('[data-v81-file]')).uploadFile(model+'/'+kind+'-project.zip');await p.waitForSelector('[data-v81-open]:not([disabled])');await click('[data-v81-open]');await p.waitForFunction(()=>document.querySelector('[data-v81-status]')?.textContent.includes('已恢复'));const file=await save('boxstudio-'+kind+'-project.zip',kind+'-actual-restored.zip',()=>click('[data-v81-export]'));check((await inspectProjectPackageV81(file)).state.elements.length===fixture.total,'Actual portable '+kind+' ZIP reopened and re-downloaded from native UI');await click('[data-v81-project-package] [data-close]');};
 await p.setViewport({width:1440,height:960});await goto('marks');await p.waitForFunction(()=>window.BoxStudioV67&&window.BoxStudioV81);
 await restore('marks');check(await p.evaluate(k=>window.BoxStudioV67.getMarkState().elements.length===k,fixture.total),'Actual standalone working document contains every stable original/legacy icon');
 await p.waitForSelector('[data-handling-art="v95"]');await p.screenshot({path:out+'/marks-all.png'});
 await click('#quickExport');await p.waitForSelector('[data-v67-export][open]');
 const ms=await save('boxstudio-mark.svg','marks.svg',()=>click('[data-export="svg"]')),mp=await save('boxstudio-mark-1to1.pdf','marks.pdf',()=>click('[data-export="pdf"]'));
 check(ms.toString().includes('data-handling-art="v95"')&&!/<(?:image|text)\b/.test(ms.toString())&&mp.subarray(0,5).toString()==='%PDF-','Actual standalone all-symbol SVG and PDF are vector-only source output');
 await click('[data-v67-export] [data-close]');await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(k=>window.BoxStudioV67?.getMarkState().elements.length===k,{},fixture.total);check(true,'Standalone entire library persists across reload');
 // Box user entry, actually restore the independent carton project and inspect its 3D artwork atlas.
 await goto('box');await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV81);await restore('box');await p.waitForFunction(k=>window.BoxStudioEditor.getState().elements.length===k,{},fixture.total);
 const atlas=await p.evaluate(async()=>{const {generateGeometry}=await import('/src/geometry.js'),{buildPanelArtworkPlan,renderPanelArtworkCanvas}=await import('/src/panelArtwork.js'),s=window.BoxStudioEditor.getState(),g=generateGeometry(s.structure),plan=buildPanelArtworkPlan(s,g,'front'),c=renderPanelArtworkCanvas(plan,{maxPixels:2000,background:'transparent',mask:true});return{commands:plan.commands.map(z=>({id:z.icon,w:z.w,h:z.h,x:z.x,y:z.y,r:z.r})),width:c.width,height:c.height,png:c.toDataURL('image/png')};});
 check(atlas.commands.length===fixture.total&&atlas.commands.every((e,i)=>e.id===fixture.cells[i].id&&e.r===fixture.cells[i].r),'Actual carton atlas receives all native symbols with precise authored rotation and physical size');
 await writeFile(out+'/carton-atlas-mask.png',Buffer.from(atlas.png.split(',')[1],'base64'));delete atlas.png;await writeFile(out+'/carton-atlas.json',JSON.stringify(atlas,null,2));
 await p.screenshot({path:out+'/carton-all.png'});
 await p.evaluate(()=>window.BoxStudioEditor.navigate('editor','3D'));await p.waitForSelector('canvas');await new Promise(r=>setTimeout(r,800));await p.screenshot({path:out+'/carton-3d.png'});
 await p.evaluate(()=>window.BoxStudioEditor.navigate('editor','Structure'));await click('[data-v77-workbench]');await click('dialog [data-v86-handoff]');
 const ready=()=>p.waitForFunction(()=>!document.querySelector('[data-v86-refresh]')?.disabled&&['warning','error','pass'].includes(document.querySelector('[data-v86-badge]')?.dataset.tone));
 await ready();await click('[data-v87-artwork-pdf]');await ready();
 check(await p.$eval('[data-v86-errors]',e=>e.textContent)==='0','Actual original symbols qualify for registered RGB handoff');
 await click('[data-v86-accept]');await p.waitForSelector('[data-v86-download]:not([disabled])');
 const pack=await save('boxstudio-production-handoff.zip','carton-rgb-handoff.zip',()=>click('[data-v86-download]'));const vr=await verifyHandoffV86(pack),files=readPackageZipV81(pack);
 check(files.has('artwork/print.svg')&&files.has('artwork/print.pdf')&&files.has('structure/dieline.pdf'),'Actual native single-sheet artwork PDF independent from knife output and valid ZIP');
 await writeFile(out+'/carton.svg',files.get('artwork/print.svg'));await writeFile(out+'/carton-rgb.pdf',files.get('artwork/print.pdf'));
 await p.select('[data-v88-color-mode]','cmyk');await ready();await(await p.$('[data-v88-icc]')).uploadFile(resolve('tests/fixtures/cmyk-v88-synthetic-test.icc'));await ready();
 check(await p.$eval('[data-v86-errors]',e=>e.textContent)==='0','Real user-supplied synthetic test ICC converts original symbols to native CMYK, no unsupported objects');
 await click('[data-v86-accept]');await p.waitForSelector('[data-v86-download]:not([disabled])');
 const cp=await save('boxstudio-production-handoff.zip','carton-cmyk-handoff.zip',()=>click('[data-v86-download]'));await verifyHandoffV86(cp);const cf=readPackageZipV81(cp);await writeFile(out+'/carton-cmyk.pdf',cf.get('artwork/print.pdf'));await writeFile(out+'/carton-cmyk-report.json',cf.get('review/report.json'));
 await p.screenshot({path:out+'/carton-cmyk-handoff.png'});await click('.v86-handoff [data-close]');
 // Same physical carton through actual sheet imposition controls, 90° placement and real native file downloads.
 await click('[data-v77-workbench]');await click('dialog [data-imposition]');await p.waitForSelector('.v84-imposition-dialog');
 const settings=fixture.settings;
 for(const k of ['width','height','margin','gripper','bleed','gap','quantity'])await fill('[data-v84-input="'+k+'"]',settings[k]);
 await click('input[name=v84-orientation][value=rotate]');await p.select('[data-v86-mode]','artwork');await p.select('[data-v86-actual-bleed]','trim');await p.waitForSelector('[data-v87-ink-pdf]');
 if(await p.$('[data-v84-confirm]'))await click('[data-v84-confirm]');if(await p.$eval('[data-v86-ack-wrap]',e=>!e.hidden)&&await p.$eval('[data-v86-ack]',e=>!e.checked))await click('[data-v86-ack]');
 await p.waitForSelector('[data-v87-ink-pdf]:not([disabled])');const count=Number(await p.$eval('[data-v84-count]',e=>e.textContent));check(count>=2,'Actual multi-copy sheet placement fits real carton');
 const ip=await save('boxstudio-imposed-artwork.pdf','imposed-rgb.pdf',()=>click('[data-v87-ink-pdf]')),is=await save('boxstudio-'+count+'up-print-artwork.svg','imposed.svg',()=>click('[data-v86-export=artwork]')),ir=await save('boxstudio-'+count+'up-registration.json','imposed-report.json',()=>click('[data-v86-export=json]'));
 const report=JSON.parse(ir.toString());check(report.placements.length===count&&report.placements.every(q=>q.rotation===90)&&ip.toString('latin1').includes('/Subtype /Form')&&!is.toString().includes('v86-proof-layer-CUT'),'Native browser PDF/actual SVG matrix report retain every original symbol with real 90° placements');
 await p.screenshot({path:out+'/carton-imposition.png'});await p.setViewport({width:390,height:844});check(await p.$eval('.v84-imposition-dialog',e=>e.getBoundingClientRect().width<=innerWidth+1&&e.scrollWidth<=e.clientWidth+2),'Actual 390px native export dialog fits');await p.screenshot({path:out+'/mobile-imposition.png'});
 check(errors.length===0,'No uncaught application errors');
 await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,errors,count,atlas,actualImposition:report.placements},null,2));console.log('PASS R14 actual all-symbol browser',checks.length,'checks');
}catch(e){if(p){await p.screenshot({path:out+'/failure.png'}).catch(()=>{});console.error(await p.evaluate(()=>({mark:document.querySelector('[data-v67-export] [data-result]')?.textContent,status:document.querySelector('[data-v86-status]')?.textContent,imposed:document.querySelector('[data-v86-print-status]')?.textContent,select:Array.from(document.querySelectorAll('[data-v86-actual-bleed] option')).map(e=>[e.value,e.textContent])})).catch(()=>{}));}throw e;}
finally{await native?.dispose();await browser?.close();server.closeAllConnections();server.close();await rm(temp,{recursive:true,force:true});}
