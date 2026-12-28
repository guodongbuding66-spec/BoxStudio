import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {mkdir,writeFile,mkdtemp,rm,readFile} from 'node:fs/promises';
import {resolve,extname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {verifyHandoffV86,handoffRevisionV86} from '../src/productionHandoffV86.js';
import {readPackageZipV81,packageShaV81} from '../src/projectPackageV81.js';
const root=resolve('.'),out=resolve('artifacts/v88-handoff-icc'),temp=await mkdtemp(resolve(tmpdir(),'boxstudio-v88-icc-')),checks=[],errors=[];
const profile=process.argv[3]||process.env.BOXSTUDIO_TEST_CMYK_PROFILE;if(!profile)throw Error('Pass a real or explicitly synthetic authorized CMYK printer/output ICC fixture as the third argument.');
const profileFile=resolve(profile),profileBytes=await readFile(profileFile),profileHash=await packageShaV81(profileBytes);
await mkdir(out,{recursive:true});await writeFile(temp+'/invalid.icc',new Uint8Array(256));
const server=createServer((req,res)=>{const p=new URL(req.url,'http://local').pathname,file=resolve(root,'.'+(['/','/marks','/box'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream'));createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,page,native;const check=(x,m)=>{assert.ok(x,m);checks.push(m);console.log('CHECK',m);};
const ready=()=>page.waitForFunction(()=>!document.querySelector('[data-v86-refresh]')?.disabled&&['warning','error','pass'].includes(document.querySelector('[data-v86-badge]')?.dataset.tone));
const blocked=()=>page.$eval('[data-v86-download]',x=>x.disabled);
const checkList=()=>page.$eval('[data-v86-check-list]',x=>x.textContent);
async function open(){await page.evaluate(()=>window.BoxStudioV86Handoff.open());await ready();}
async function mode(){await page.locator('[data-v87-artwork-pdf]').click();await ready();await page.select('[data-v88-color-mode]','cmyk');await ready();}
async function file(p){await(await page.$('[data-v88-icc]')).uploadFile(p);await ready();}
try{
 browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.createBrowserContext();page=await ctx.newPage();native=await nativeDownloadsV74(browser,ctx,temp);
 page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:960});await page.goto('http://127.0.0.1:'+server.address().port+'/box');await page.waitForFunction(()=>window.BoxStudioV86Handoff);
 await page.evaluate(async()=>{
  const [{openNetProject},{createArtworkPathV86,pathCornerV86},{generateGeometry},{processArtworkFileV60}]=await Promise.all([import('/src/dielineBenchV82.js'),import('/src/artworkPathV86.js'),import('/src/geometry.js'),import('/src/artworkImageV60.js')]);
  let s=openNetProject(window.BoxStudioEditor.getState(),{width:100,height:90,faces:[{parent:'base',side:'right',depth:24}]});s.projectName='独立 ICCBased CMYK 生产交接';s.projectId='v88-cmyk-handoff';s.elements=[];s.exportOptions.pdfxMode='off';
  const poly=(id,x,y,w,h,color)=>({id,type:'production-polygon',group:'artwork',panelId:'base',points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fillColor:color});
  s.elements.push(poly('red-polygon',8,8,22,18,'#dd2030'),{id:'blue-legacy-shape',type:'shape',group:'artwork',panelId:'base',x:35,y:8,w:22,h:18,r:0,fill:'#204ddb'});
  const c=document.createElement('canvas');c.width=c.height=256;const cx=c.getContext('2d');cx.fillStyle='#eba51e';cx.fillRect(0,0,256,256);const f=new File([await new Promise(r=>c.toBlob(r))],'opaque-source.png',{type:'image/png'}),asset=await processArtworkFileV60(f);
  s.elements.push({id:'opaque-orange-image',type:'image',group:'artwork',panelId:'base',x:8,y:38,w:24,h:24,r:0,fit:'stretch',opacity:1,...asset});
  s=createArtworkPathV86(s,generateGeometry(s.structure),'base',[pathCornerV86([42,40]),{kind:'smooth',p:[59,53],in:[55,49],out:[63,57]},pathCornerV86([77,40]),pathCornerV86([77,62]),pathCornerV86([42,62])],{closed:true,id:'green-native-path',style:{fill:'#239e55',stroke:'#239e55',strokeWidth:.1}});
  window.BoxStudioEditor.commitState(s);window.BoxStudioEditor.navigate('editor','Design');
 });
 const revision=async()=>handoffRevisionV86(await page.evaluate(()=>window.BoxStudioEditor.getState()));
 const before=await revision();
 await open();await mode();
 check(await blocked()&&(await checkList()).includes('ICC'),'Actual CMYK selection without profile disables candidate and explains missing ICC');
 await file(temp+'/invalid.icc');check(await blocked()&&await page.$eval('[data-v86-errors]',e=>Number(e.textContent)>0),'Actual invalid ICC bytes block CMYK, not silent RGB replacement');
 await file(profileFile);
 const errorsText=await checkList();
 check(await page.$eval('[data-v86-errors]',e=>e.textContent)==='0','Real selected ICC converts actual artwork: '+errorsText);
 check(await page.$eval('[data-v88-profile-info]',e=>e.textContent.includes('已绑定本次输出')),'Actual source profile metadata visibly verified');
 check(await page.$eval('[data-v88-ink-stats]',e=>!e.hidden&&e.textContent.includes('观察总墨量最大')&&e.textContent.includes('非整页叠印')),'Actual converted ink sample observation presented without claiming press total');
 check(await page.$eval('[data-v86-files]',e=>e.textContent.includes('ICCBased CMYK')),'Delivery explicitly declares independent CMYK artwork PDF');
 check(await blocked(),'Warnings require acknowledgement before real ZIP download');
 await page.screenshot({path:out+'/01-icc-ready.png'});
 await page.locator('[data-v86-accept]').click();await page.waitForSelector('[data-v86-download]:not([disabled])');
 const actualZip=await native.capture('boxstudio-production-handoff.zip',()=>page.locator('[data-v86-download]').click(),120000);
 const v=await verifyHandoffV86(actualZip),f=readPackageZipV81(actualZip),report=JSON.parse(new TextDecoder().decode(f.get('review/report.json'))),pdf=f.get('artwork/print.pdf');
 check(v.manifest.artworkPdfColorMode==='cmyk'&&v.manifest.colorProfile.sha256===profileHash&&v.manifest.colorProfile.name===basename(profileFile),'Native user-downloaded ZIP verifies exact selected profile bytes hash');
 check(report.outputArtworkPdfV87.renderer.iccBased===true&&report.outputArtworkPdfV87.renderer.colorSpace==='CMYK'&&report.outputArtworkPdfV87.renderer.pdfX===false,'Actual renderer report does not claim PDF/X');
 const pdfText=new TextDecoder('latin1').decode(pdf);
 check(pdfText.includes('/ICCBased')&&/\/N\s+4\b/.test(pdfText)&&!pdfText.includes('/GTS_PDFXVersion'),'Actual PDF uses four-channel ICCBased resource and no PDF/X marker');
 check(f.has('structure/dieline.pdf')&&f.has('artwork/print.svg')&&f.has('proof/registration-review.svg'),'Separate structural PDF, original SVG, registration proof retained');
 check(await revision()===before,'Selecting local ICC and exporting does not alter project content');
 await writeFile(out+'/artwork.pdf',pdf);await writeFile(out+'/handoff.zip',actualZip);await writeFile(out+'/report.json',JSON.stringify(report,null,2));
 await page.screenshot({path:out+'/02-cmyk-complete.png'});
 // Switch back to RGB; prior acknowledged candidate must be reset.
 await page.select('[data-v88-color-mode]','rgb');await ready();check(await blocked()&&await page.$eval('[data-v88-icc-controls]',e=>e.hidden)&&await page.$eval('[data-v86-files]',e=>!e.textContent.includes('ICCBased CMYK')),'Switch to RGB invalidates old CMYK acknowledgement and hides unused profile controls');
 await page.locator('.v86-handoff [data-close]').click();
 // An actual semi-transparent image must fail closed in the current supported CMYK subset.
 await page.evaluate(()=>{const e=window.BoxStudioEditor,s=e.getState();s.elements.find(x=>x.id==='opaque-orange-image').opacity=.5;e.commitState(s);});
 await open();await mode();await file(profileFile);
 check(await blocked()&&await page.$eval('[data-v86-errors]',e=>Number(e.textContent)>0),'Actual transparent artwork is explicitly unsupported in CMYK and cannot download stale opaque PDF: '+await checkList());
 await page.select('[data-v88-color-mode]','rgb');await ready();check(await page.$eval('[data-v86-errors]',e=>e.textContent)==='0','Same transparent source remains usable in independent RGB PDF mode');
 await page.screenshot({path:out+'/03-rgb-alternative.png'});
 check(errors.length===0,'No uncaught app errors: '+errors.join(';'));
 await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,errors,profileHash,profileName:basename(profileFile),manifest:v.manifest},null,2));console.log('PASS V88 real ICC handoff browser',checks.length);
}finally{await native?.dispose();await browser?.close();server.closeAllConnections();server.close();await rm(temp,{recursive:true,force:true});}
