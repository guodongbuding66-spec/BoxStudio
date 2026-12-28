import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {qrFixture,intruder,expectedPhysical} from './v106-generated-qr-fixture.mjs';
const baseline=process.argv[4]==='baseline',out=resolve('artifacts/v106-generated-qr/'+(baseline?'r24':'r25')),root=resolve(process.argv[3]||'.');
await mkdir(out,{recursive:true});await writeFile(out+'/expected.json',JSON.stringify(expectedPhysical(),null,2));
const server=createPreviewServer(root);await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),checks=[],errors=[],ck=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m);};
try{for(const w of baseline?[1440]:[1440,390]){
 const ctx=await b.createBrowserContext(),p=await ctx.newPage(),native=await nativeDownloadsV74(b,ctx,await mkdtemp('/tmp/r25-qr-dl-')),alerts=[];p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{alerts.push(d.message());console.log('dialog',d.message());await d.dismiss();});await p.setViewport({width:w,height:w===390?844:980,isMobile:w===390,hasTouch:w===390});
 await p.goto('http://127.0.0.1:'+server.address().port+'/box');await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);
 const setup=async(s)=>p.evaluate(async state=>{const {sourceDielineV84}=await import('/src/impositionV84.js');const ed=window.BoxStudioEditor;ed.commitState(state);ed.navigate('editor','Design');ed.fitCanvas();let doc=sourceDielineV84(state).doc;return {width:doc.width,height:doc.height};},s);
 const click=async sel=>{await p.waitForSelector(sel,{visible:true});const h=await p.$(sel);await h.scrollIntoView();if(w===390)await h.tap();else await h.click();await h.dispose();};
 const fill=async(sel,v)=>{await p.locator(sel).fill(String(v));await p.$eval(sel,e=>e.dispatchEvent(new Event('input',{bubbles:true})));};
 const save=async(name,sel,file)=>{let bytes=await native.capture(name,()=>click(sel));await writeFile(out+'/'+file,bytes);ck(bytes.length>200,file+' downloaded via '+sel);return bytes;};
 const doc=await setup(qrFixture()),direct=async(label)=>{for(const [sel,name,ext] of [['#exportSvg','boxstudio-production.svg','svg'],['#exportPdf','boxstudio-production-1to1.pdf','pdf']]){await click('[data-v63-stage="Export"]');await save(name,sel,label+'.'+ext);}};
 await direct('direct-'+w);
 const openSheet=async(rot)=>{await click('[data-v77-workbench]');await click('dialog [data-download]');await click('dialog [data-v84-imposition]');
 let v=rot?{width:Math.ceil(doc.height*2+30),height:Math.ceil(doc.width+30),quantity:30}:{width:Math.ceil(doc.width+20),height:Math.ceil(doc.height+20),quantity:1};for(const [k,val]of Object.entries({...v,margin:5,gap:4,bleed:0,gripper:3}))await fill('[data-v84-input="'+k+'"]',val);await click('input[name=v84-orientation][value="'+(rot?'rotate':'original')+'"]');await p.select('select[data-v86-mode]','artwork');};
 const sheet=async(label,rotate)=>{await openSheet(rotate);await p.waitForFunction(()=>document.querySelector('[data-v86-print-status]')?.textContent.includes('已配准'));if(await p.$('input[data-v84-confirm]:not(:checked)'))await click('input[data-v84-confirm]');if(await p.$eval('[data-v86-ack-wrap]',e=>!e.hidden)&&!await p.$eval('[data-v86-ack]',e=>e.checked))await click('[data-v86-ack]');await p.waitForSelector('[data-v87-ink-pdf]:not([disabled])');const n=Number(await p.$eval('[data-v84-count]',e=>e.textContent));ck(rotate?n===2:n===1,label+' correct sheet count '+n);const rep=JSON.parse(await save('boxstudio-'+n+'up-registration.json','[data-v86-export=json]',label+'.json'));ck(rep.placements.every(p=>p.rotation===(rotate?90:0)),label+' placement rotations');await save('boxstudio-'+n+'up-print-artwork.svg','[data-v86-export=artwork]',label+'.svg');await save('boxstudio-imposed-artwork.pdf','[data-v87-ink-pdf]',label+'.pdf');await click('.v84-imposition-dialog header button');};
 if(!baseline&&w===1440){await sheet('sheet1',false);await sheet('sheet90',true);}
 const bad=qrFixture();bad.elements.push(intruder);await setup(bad);
 if(baseline){await sheet('intrusion',false);}
 else{await click('[data-v63-stage="Export"]');await click('#exportSvg');ck(alerts.at(-1)?.includes('stroke-near-A'),w+' direct SVG blocks stroke in margin');alerts.length=0;await click('#exportPdf');ck(alerts.at(-1)?.includes('stroke-near-A'),w+' direct PDF blocks stroke in margin');
 await openSheet(false);await p.waitForFunction(()=>document.querySelector('[data-v86-print-status]')?.textContent.includes('stroke-near-A'));ck(await p.$eval('[data-v87-ink-pdf]',e=>e.disabled),w+' registered PDF disabled for stroke in margin');await p.screenshot({path:out+'/blocked-'+w+'.png'});await click('.v84-imposition-dialog header button');}
 await native.dispose();await ctx.close();
 }ck(!errors.length,'no uncaught errors');await writeFile(out+'/browser.json',JSON.stringify({checks,errors},null,2));}finally{await b.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
