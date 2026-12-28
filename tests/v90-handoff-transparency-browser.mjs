import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {createReadStream} from 'node:fs';
import {mkdir,writeFile,mkdtemp,rm,readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';import {nativeDownloadsV74} from './native-download-v74.mjs';
import {verifyHandoffV86,handoffRevisionV86} from '../src/productionHandoffV86.js';
import {readPackageZipV81,packageShaV81} from '../src/projectPackageV81.js';
const root=resolve('.'),out=resolve('artifacts/v90-handoff-transparency'),temp=await mkdtemp(resolve(tmpdir(),'bs-v90-alpha-')),checks=[],errors=[];
const profile=resolve('tests/fixtures/cmyk-v88-synthetic-test.icc'),profileHash=await packageShaV81(await readFile(profile));
await mkdir(out,{recursive:true});
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg'};
const server=createServer((req,res)=>{const p=new URL(req.url,'http://local').pathname,file=resolve(root,'.'+(['/','/marks','/box'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,page,native;const check=(x,m)=>{assert.ok(x,m);checks.push(m);console.log('CHECK',m);};
const ready=()=>page.waitForFunction(()=>!document.querySelector('[data-v86-refresh]')?.disabled&&['warning','error','pass'].includes(document.querySelector('[data-v86-badge]')?.dataset.tone));
const blocked=()=>page.$eval('[data-v86-download]',x=>x.disabled);
const checkList=()=>page.$eval('[data-v86-check-list]',x=>x.textContent);
try{
 browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await browser.createBrowserContext();page=await ctx.newPage();native=await nativeDownloadsV74(browser,ctx,temp);
 page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:960});await page.goto('http://127.0.0.1:'+server.address().port+'/box');await page.waitForFunction(()=>window.BoxStudioV86Handoff);
 await page.evaluate(async()=>{
  const [{openNetProject},{processArtworkFileV60}]=await Promise.all([import('/src/dielineBenchV82.js'),import('/src/artworkImageV60.js')]);let s=openNetProject(window.BoxStudioEditor.getState(),{width:100,height:90,faces:[{parent:'base',side:'right',depth:24}]});s.projectName='原生 CMYK 透明组候选';s.projectId='v90-alpha-handoff';s.elements=[];s.exportOptions.pdfxMode='off';
  // Blue underlay, red alpha image overlapping its right half, transparent right half of PNG.
  s.elements.push({id:'base-color',type:'production-polygon',group:'artwork',panelId:'base',points:[[8,16],[65,16],[65,75],[8,75]],fillColor:'#204ddb'});
  const c=document.createElement('canvas');c.width=c.height=256;const cx=c.getContext('2d');cx.fillStyle='#e02a24';cx.fillRect(0,0,128,256);cx.fillStyle='rgba(224,42,36,.5)';cx.fillRect(128,0,128,128);
  const f=new File([await new Promise(r=>c.toBlob(r))],'test-alpha.png',{type:'image/png'}),asset=await processArtworkFileV60(f);
  s.elements.push({id:'alpha-image',type:'image',group:'artwork',panelId:'base',x:35,y:35,w:40,h:40,r:0,fit:'stretch',opacity:.5,...asset});window.BoxStudioEditor.commitState(s);window.BoxStudioEditor.navigate('editor','Design');
 });
 const before=await handoffRevisionV86(await page.evaluate(()=>window.BoxStudioEditor.getState()));
 await page.evaluate(()=>window.BoxStudioV86Handoff.open());await ready();
 await page.locator('[data-v87-artwork-pdf]').click();await ready();await page.select('[data-v88-color-mode]','cmyk');await ready();
 await (await page.$('[data-v88-icc]')).uploadFile(profile);await ready();
 check(!(await page.$eval('[data-v90-native-alpha]',e=>e.checked))&&await page.$eval('[data-v86-errors]',e=>Number(e.textContent)>0)&&await blocked(),'Actual transparent project fails closed with default CMYK opaque policy');
 await page.locator('[data-v90-native-alpha]').click();await ready();
 check(await page.$eval('[data-v86-errors]',e=>e.textContent)==='0','Explicit transparency option accepts verified actual alpha PNG: '+await checkList());
 check(await page.$eval('[data-v90-alpha-info]',e=>e.textContent.includes('隔离透明组'))&&(await checkList()).includes('原生 CMYK 透明混合'),'Live handoff clearly labels native CMYK blend group and physical review');
 check(await blocked(),'Physical print review must be acknowledged');
 await page.screenshot({path:out+'/alpha-ready.png'});
 await page.locator('[data-v86-accept]').click();await page.waitForSelector('[data-v86-download]:not([disabled])');
 const zip=await native.capture('boxstudio-production-handoff.zip',()=>page.locator('[data-v86-download]').click(),120000),v=await verifyHandoffV86(zip),f=readPackageZipV81(zip),report=JSON.parse(new TextDecoder().decode(f.get('review/report.json'))),pdf=f.get('artwork/print.pdf'),p=report.outputArtworkPdfV87.renderer.cmykTransparencyPolicy;
 check(v.manifest.nativeCmykTransparency&&v.manifest.colorProfile.sha256===profileHash&&p.profileSha256===profileHash,'Real browser ZIP binds original ICC SHA and opted-in native alpha PDF');
 check(p.sourceIsolated&&p.pageIsolated&&p.softMaskImages>0&&p.blendSpace==='ICCBased-CMYK','Actual renderer reported isolated CMYK blend + image softmask');
 check(await handoffRevisionV86(await page.evaluate(()=>window.BoxStudioEditor.getState()))===before,'Renderer preference leaves actual project unchanged');
 await writeFile(out+'/handoff.zip',zip);await writeFile(out+'/artwork.pdf',pdf);await writeFile(out+'/report.json',JSON.stringify(report,null,2));await writeFile(out+'/artwork.svg',f.get('artwork/print.svg'));
 await page.locator('[data-v90-native-alpha]').click();await ready();check(await blocked()&&!(await page.$eval('[data-v86-accept]',e=>e.checked))&&Number(await page.$eval('[data-v86-errors]',e=>e.textContent))>0,'Turning off native alpha invalidates prior download, fails closed');
 await page.select('[data-v88-color-mode]','rgb');await ready();check(await page.$eval('[data-v86-errors]',e=>e.textContent)==='0'&&await page.$eval('[data-v90-native-alpha]',e=>e.disabled),'RGB fallback explicit, alpha remains valid; CMYK control disabled');
 check(!errors.length,'No uncaught application errors '+errors.join(';'));
 await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,errors},null,2));console.log('PASS V90 actual CMYK alpha handoff browser',checks.length);
}finally{await native?.dispose();await browser?.close();server.closeAllConnections();server.close();await rm(temp,{recursive:true,force:true});}
