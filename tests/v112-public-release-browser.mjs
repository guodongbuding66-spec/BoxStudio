import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const root=resolve(process.argv[3]||'dist'),chrome=process.argv[2];
if(!chrome)throw Error('Usage: node tests/v112-public-release-browser.mjs CHROME [dist]');
const expected=JSON.parse(await readFile(root+'/release.json','utf8'));
const out=resolve('artifacts/v112-public-release');await mkdir(out,{recursive:true});
const checks=[],errors=[];
const check=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m);};
const server=createPreviewServer(root);
await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r)});
const url='http://127.0.0.1:'+server.address().port;
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const rel=await fetch(url+'/release.json');check(rel.ok,'release.json returns HTTP 200');assert.deepEqual(await rel.json(),expected);
 for(const view of [{width:1440,height:960},{width:390,height:844,isMobile:true,hasTouch:true}]) {
  const context=await browser.createBrowserContext();
  for(const route of ['/box','/marks']){
   const page=await context.newPage();page.on('pageerror',err=>errors.push(err.message));await page.setViewport(view);
   await page.goto(url+route,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.BoxStudioV81&&document.querySelector('.v67-advanced-menu'));
   await page.waitForFunction(v=>document.title.includes('V'+v)&&document.querySelector('.v67-version')?.textContent.includes('V'+v),{},expected.version);
   check(true,route+' actual title and version badge '+expected.version+' '+view.width);
   const focus=await page.evaluate(()=>document.body.dataset.v67);
   check(focus==='true',route+' fully initialized workbench '+view.width);
   await page.locator(view.width<=760?'[data-v94-resources] summary':'.v67-advanced-menu summary').click();
   await page.waitForSelector('a[data-v112-release-link]',{visible:true});
   const link=await page.$eval('a[data-v112-release-link]',a=>({href:a.getAttribute('href'),target:a.target,height:a.getBoundingClientRect().height,rel:a.rel}));
   check(link.href==='/changelog.html'&&link.target==='_blank'&&link.rel.includes('noopener')&&link.height>=44,route+' update log link is accessible, separate tab and >=44px '+view.width);
   const state=await page.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()));
   const popupTarget=browser.waitForTarget(t=>t.opener()===page.target()&&t.url().includes('/changelog.html'),{timeout:30000});
   await page.locator('[data-v112-release-link]').click();const popup=await(await popupTarget).page();
   await popup.setViewport(view);popup.on('pageerror',err=>errors.push(err.message));await popup.waitForFunction(()=>!document.querySelector('#build-identity').textContent.includes('正在'));
   const flags=await popup.evaluate(()=>({label:document.querySelector('#build-label').textContent,identity:document.querySelector('#build-identity').textContent,width:document.documentElement.scrollWidth,inner:innerWidth,links:[...document.querySelectorAll('nav a')].map(x=>[x.getAttribute('href'),x.getBoundingClientRect().height]),h1:document.querySelector('h1').textContent}));
   check(flags.label.includes('V'+expected.version)&&flags.identity.includes(expected.candidateRound?'本地候选':expected.commit||'未记录'),route+' log reports actual build identity '+view.width);
   check(flags.width<=flags.inner+1&&flags.links.every(([href,h])=>['/box','/marks'].includes(href)&&h>=44),route+' no horizontal overflow and touch controls '+view.width);
   check(!page.isClosed()&&page.url().endsWith(route)&&await page.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()))===state,route+' original editor remains open '+view.width);
   await popup.screenshot({path:out+'/changelog-'+route.slice(1)+'-'+view.width+'.png',fullPage:true});await popup.close();await page.close();
  }
  await context.close();
 }
 check(errors.length===0,'No uncaught app or changelog errors: '+errors.join('; '));
 await writeFile(out+'/checks.json',JSON.stringify({expected,checks,errors},null,2));console.log('PASS public release',checks.length);
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
