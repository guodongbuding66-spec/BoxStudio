import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {resolve,extname,sep} from 'node:path';
import puppeteer from 'puppeteer-core';
const root=resolve('.'),server=createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname,path=resolve(root,'.'+(p==='/'||p==='/marks'?'/index.html':p));if(!path.startsWith(root+sep))return res.writeHead(403).end();
 res.setHeader('Content-Type',({'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.wasm':'application/wasm'})[extname(path)]||'application/octet-stream');
 const f=createReadStream(path);f.on('error',()=>res.writeHead(404).end());f.pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await puppeteer.launch({headless:true,executablePath:process.argv[2]||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--enable-unsafe-swiftshader']});
 await mkdir('artifacts/v82-specimens',{recursive:true});
 const context=await browser.createBrowserContext(),page=await context.newPage(),errs=[],native=await nativeDownloadsV74(browser,context,resolve('artifacts/v82-specimens'));page.on('pageerror',e=>errs.push(e.message));
 await page.setViewport({width:1366,height:900});await page.goto('http://127.0.0.1:'+server.address().port+'/marks',{waitUntil:'load'});await page.waitForFunction(()=>window.BoxStudioV77Text&&window.BoxStudioV67);
 await page.evaluate(async()=>{const m=await import('/src/standaloneMarksV67.js');window.BoxStudioV67.commitMarkState(m.setMarkArtboardV67(m.createMarkDocumentV67('blank'),180,105));window.BoxStudioV67.openMarkStudio();});
 const open=async()=>{await page.waitForSelector('[data-v77-text-presets]',{visible:true});await page.click('[data-v77-text-presets]');await page.waitForSelector('[data-v82-query]');};
 const search=async q=>page.$eval('[data-v82-query]',(n,q)=>{n.value=q;n.dispatchEvent(new Event('input',{bubbles:true}));},q);
 await open();await page.waitForFunction(()=>document.querySelector('[data-v82-count]')?.textContent.includes('48'));await search('茶与风土');await page.waitForFunction(()=>document.querySelectorAll('[data-text-preset]').length===1);await page.waitForSelector('[data-preview="tea-note"] svg path');await page.screenshot({path:'artifacts/v82-specimens/marks-search.png'});await page.click('[data-text-preset="tea-note"]');
 await page.waitForFunction(()=>window.BoxStudioV67.getMarkState().elements.some(n=>n.name==='茶与风土'));
 const getSel=()=>page.evaluate(()=>{const s=window.BoxStudioV67.getMarkState();return s.elements.find(e=>e.id===s.selectedId);});
 const orig=await getSel();assert.equal(orig.textRunsV77.length,2);await page.evaluate(id=>window.BoxStudioV69.selectMarks([id]),orig.id);
 await page.click('[data-v76-typeset]');await page.waitForFunction(()=>document.querySelector('[data-v76-apply-text]')?.disabled===false);
 const input='[data-v76-text-form] textarea[name="template"]';await page.focus(input);await page.keyboard.down('Control');await page.keyboard.press('Home');await page.keyboard.up('Control');await page.keyboard.type('A');await page.waitForFunction(()=>document.querySelector('[data-v76-apply-text]')?.disabled===false);await page.click('[data-v76-apply-text]');
 const edited=await getSel();assert.equal(edited.template,'A'+orig.template);assert.deepEqual(edited.textRunsV77,orig.textRunsV77.map(r=>({...r,start:r.start+1,end:r.end+1})));
 await open();await page.type('[data-v82-name]','品牌混合字样');await page.click('[data-v82-save]');await page.waitForFunction(()=>document.querySelector('.v77-preset-status').textContent.includes('已保存'));await page.click('[data-v76-close]');await page.reload({waitUntil:'load'});await open();await page.select('[data-v82-category]','我的文字');await page.waitForSelector('[data-text-preset^="user-"]');await page.click('[data-text-preset^="user-"]');await page.waitForFunction(()=>window.BoxStudioV67.getMarkState().elements.filter(e=>e.type==='text').length===2);
 const saved=await getSel();assert.notEqual(saved.id,edited.id);assert.deepEqual(saved.textRunsV77,edited.textRunsV77);assert.equal(saved.template,edited.template);
 await page.evaluate(()=>window.BoxStudioV67.openMarkExport());
 // Export a non-overlapping proof so preflight does not confuse template reuse with overprinting.
 await page.click('[data-v67-export] [data-close]');await page.evaluate(id=>{const s=window.BoxStudioV67.getMarkState();s.elements=s.elements.filter(e=>e.id===id);window.BoxStudioV67.commitMarkState(s);window.BoxStudioV67.openMarkExport();},saved.id);
 const svg=await native.capture('boxstudio-mark.svg',()=>page.click('[data-export="svg"]'));assert.ok(svg.toString().includes('data-font-v74="serif-sc"'));assert.ok(svg.toString().includes('#916743'));
 const pdf=await native.capture('boxstudio-mark-1to1.pdf',()=>page.click('[data-export="pdf"]'));assert.equal(pdf.subarray(0,4).toString(),'%PDF');await page.click('[data-v67-export] [data-close]');
 await page.setViewport({width:390,height:844});await page.evaluate(()=>window.BoxStudioV77Text.openPresets('我的文字'));assert.ok(await page.$eval('dialog[open]',d=>d.scrollWidth<=d.clientWidth+2),'Mobile dialog fits');await page.click('[aria-label="移除预设 品牌混合字样"]');await page.waitForFunction(()=>document.querySelectorAll('[data-text-preset]').length===0);
 await page.click('[data-v76-close]');
 await page.setViewport({width:1366,height:900});
 await page.evaluate(id=>window.BoxStudioV69.selectMarks([id]),saved.id);await open();await page.type('[data-v82-name]','跨工作台字样');await page.click('[data-v82-save]');await page.waitForFunction(()=>document.querySelector('.v77-preset-status').textContent.includes('已保存'));await page.click('[data-v76-close]');
 const imageId=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=64;c.height=32;const x=c.getContext('2d');x.fillStyle='#17765a';x.fillRect(8,8,48,16);const e={id:'image-shelf-check',type:'image',panelId:'label',name:'Logo',group:'marks',x:15,y:15,w:24,h:12,r:0,fit:'contain',opacity:1,pixelWidth:64,pixelHeight:32,mime:'image/png',src:c.toDataURL('image/png'),pdfSrc:c.toDataURL('image/jpeg'),pdfMatte:'#ffffff',pdfTransparencyFlattened:true};const state=window.BoxStudioV67.getMarkState();state.elements.push(e);state.selectedId=e.id;window.BoxStudioV67.commitMarkState(state);window.BoxStudioV69.selectMarks([e.id]);return e.id;});
 await open();await page.type('[data-v82-name]','自己的包装标志');await page.click('[data-v82-save]');await page.waitForFunction(()=>document.querySelector('.v77-preset-status').textContent.includes('已保存'));await page.click('[data-v76-close]');
 await page.evaluate(async()=>{const {createArtworkProjectV71}=await import('/src/designTemplatesV71.js');window.BoxStudioEditor.commitState(createArtworkProjectV71(window.BoxStudioEditor.getState(),'coffee-roast',{templateId:'hinged-roll-end-box'}));window.BoxStudioEditor.navigate('editor','Structure');});
 await open();await page.select('[data-v82-category]','我的素材');await page.waitForSelector('[data-text-preset^="user-"] img');await page.click('[data-text-preset^="user-"]');await page.waitForFunction(()=>window.BoxStudioEditor.getState().elements.some(e=>e.name==='自己的包装标志'&&e.type==='image'&&e.src.startsWith('data:image/png;base64,')));
 const boxImage=await page.evaluate(()=>{const s=window.BoxStudioEditor.getState();return s.elements.find(e=>e.id===s.selectedId);});assert.notEqual(boxImage.id,imageId);assert.notEqual(boxImage.panelId,'label');assert.equal(boxImage.pixelWidth,64);
 await open();await page.select('[data-v82-category]','我的文字');await page.click('[data-text-preset^="user-"]');await page.waitForFunction(()=>window.BoxStudioEditor.getState().elements.some(e=>e.name==='跨工作台字样'));const bytes=await page.evaluate(async()=>{const {buildProductionPdfV23}=await import('/src/productionPdfV23.js'),{prepareFontsV74}=await import('/src/fontSystemV74.js');const s=window.BoxStudioEditor.getState(),e=s.elements.find(e=>e.id===s.selectedId);if(e.group!=='artwork'||e.textRunsV77?.length!==2)throw Error('纸盒混合图文对象无效');await prepareFontsV74(s);return Array.from(buildProductionPdfV23(s));});const actual=Buffer.from(bytes);assert.equal(actual.subarray(0,4).toString(),'%PDF');await writeFile('artifacts/v82-specimens/carton-artwork.pdf',actual);
 assert.deepEqual(errs,[]);console.log('PASS /marks: actual preset search, insertion, live range retention, persistence/reuse after reload, mobile removal, independent embedded logo reused on carton.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
