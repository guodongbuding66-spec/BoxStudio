import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {qrFixture} from './v106-generated-qr-fixture.mjs';
const root=resolve(process.argv[3]||'dist'),out=resolve(process.argv[4]||'artifacts/v112-carton-qr'),checks=[];
await mkdir(out,{recursive:true});const server=createPreviewServer(root);await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ck=(v,n)=>{assert.ok(v,n);checks.push(n);console.log('PASS',n);};
try{for(const w of [1440,390]){
 const ctx=await b.createBrowserContext(),p=await ctx.newPage(),native=await nativeDownloadsV74(b,ctx,await mkdtemp('/tmp/cqr112-')),errors=[];p.setDefaultTimeout(18000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{console.log('DIALOG',d.message());await d.dismiss();});await p.setViewport({width:w,height:w===390?844:980,isMobile:w===390,hasTouch:w===390});await p.goto('http://127.0.0.1:'+server.address().port+'/box');await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);
 const s=qrFixture();s.elements=[];s.selectedId=null;s.projectName='R31 双面编码核样';await p.evaluate(x=>{const ed=window.BoxStudioEditor;ed.commitState(x);ed.navigate('editor','Design');ed.fitCanvas();},s);
 const click=async sel=>{const h=await p.waitForSelector(sel,{visible:true});await h.scrollIntoView();w===390?await h.tap():await h.click();await h.dispose();};
 const fill=(k,v)=>p.locator('.cqr112 [name="'+k+'"]').fill(String(v));
 const read=()=>p.evaluate(()=>window.BoxStudioEditor.getState());
 const open=async()=>{await click('[data-v77-workbench]');await click('[data-v112-carton-qr]');await p.waitForSelector('.cqr112 form');};
 const waitClosed=()=>p.waitForFunction(()=>!document.querySelector('.cqr112[open]'));
 const submit=async()=>{await click('[data-cqr-apply]:not(:disabled)');await waitClosed();};
 const disabled=()=>p.$eval('[data-cqr-apply]',e=>e.disabled);
 await open();ck(await disabled(),w+' blank payload blocks insertion');await fill('value','{{sku}}');ck(await disabled(),w+' variable payload blocked');await fill('value','R31-A-1234');await fill('x',24);await fill('y',24);ck(!await disabled(),w+' static face A ready');
 ck(await p.$eval('[data-cqr-face-map] svg',e=>e.querySelectorAll('g rect').length>70),w+' displayed actual module vectors');ck(await p.$eval('[data-cqr-status]',e=>e.textContent.includes('每格 1 mm')&&e.textContent.includes('各留白 4 mm')),w+' physical metrics');if(w===390)ck(await p.$$eval('.cqr112 select,.cqr112 input,.cqr112 button',els=>els.every(e=>e.getBoundingClientRect().height>=44&&e.getBoundingClientRect().width>=44)),w+' touch targets');
 await submit();let a=(await read()).elements[0];ck(a.x===24&&a.y===24&&a.panelId==='front'&&a.w===29,w+' committed exact front position');await open();ck(await p.$eval('.cqr112 [name=object]',e=>!!e.value),w+' selected existing QR by ID');await p.select('.cqr112 [name=object]','');await fill('value','R31-B-9876');await fill('x',24);await fill('y',24);ck(await disabled(),w+' projected collision blocks');await p.select('.cqr112 [name=face]','back');await fill('x',38);await fill('y',32);await submit();let both=(await read()).elements;ck(both.length===2&&both[1].panelId==='back',w+' different faces preserved');await open();await fill('value','TMP-EDIT');await fill('x',40);await submit();let edited=(await read()).elements;ck(edited[1].id===both[1].id&&edited[1].x===40&&edited[1].codeValue==='TMP-EDIT'&&JSON.stringify(edited[0])===JSON.stringify(both[0]),w+' in-place replace without sibling changes');await p.evaluate(()=>document.activeElement?.blur());await p.keyboard.down('Control');await p.keyboard.press('z');await p.keyboard.up('Control');ck(JSON.stringify((await read()).elements)===JSON.stringify(both),w+' one-step undo restores both');
 await open();await p.screenshot({path:out+'/author-'+w+'.png'});await p.evaluate(()=>{const ed=window.BoxStudioEditor,s=ed.getState();s.projectName+=' newer';ed.commitState(s);});await click('[data-cqr-apply]');ck(await p.$eval('[data-cqr-status]',e=>e.textContent.includes('项目')&&e.textContent.includes('变更')),w+' stale dialog refuses overwrite');await click('[data-cqr-close]');ck((await read()).projectName.endsWith(' newer'),w+' original concurrent project survives');
 for(const [sel,file,ext] of [['#exportSvg','boxstudio-production.svg','svg'],['#exportPdf','boxstudio-production-1to1.pdf','pdf']]){await click('[data-v63-stage="Export"]');const bytes=await native.capture(file,()=>click(sel));ck(bytes.length>1000,w+' native '+file);await writeFile(out+'/author-'+w+'.'+ext,bytes);}
 ck(errors.length===0,w+' no application exception: '+errors);await native.dispose();await ctx.close();
 }await writeFile(out+'/browser.json',JSON.stringify({checks},null,2));}finally{await b.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
