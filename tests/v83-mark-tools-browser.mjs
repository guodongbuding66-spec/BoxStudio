import assert from 'node:assert/strict';
import http from 'node:http';
import {createReadStream} from 'node:fs';
import {resolve,extname} from 'node:path';
import puppeteer from 'puppeteer-core';
const root=resolve('.'),types={'.mjs':'text/javascript','.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,path=resolve(root,'.'+(['/','/marks'].includes(p)?'/index.html':p));if(!path.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('content-type',types[extname(path)]||'application/octet-stream');createReadStream(path).on('error',()=>res.writeHead(404).end()).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
let browser,check=0;
try{
 browser=await puppeteer.launch({executablePath:process.argv[2]||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await browser.newPage(),errors=[];p.setDefaultNavigationTimeout(90000);p.setDefaultTimeout(60000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});await p.setViewport({width:1440,height:960});await p.goto(base+'/marks',{waitUntil:'domcontentloaded'});await p.waitForSelector('[data-mark-board] svg');
 await p.evaluate(async()=>{
  const M=(await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67,{createMarkDocumentV67:d,setMarkArtboardV67:size}=await import('/src/standaloneMarksV67.js');const s=size(d('blank'),200,150);s.elements=[{type:'shape',group:'marks',id:'resize',panelId:'label',x:20,y:30,w:20,h:20,r:0,fill:'#dbeafe'},{type:'text',group:'marks',id:'bound',panelId:'label',x:105,y:70,w:42,h:24,r:0,fontSize:5,template:'SKU: {{sku}}'},{type:'shape',group:'marks',id:'ref',panelId:'label',x:152,y:95,w:24,h:20,r:0,fill:'#eee'}];s.variables.sku='ORIGINAL-BOUND';s.selectedId='resize';const {syncMarkFacesV74}=await import('/src/markFacesV74.js');const n=syncMarkFacesV74(s);n.markFacesV74.side={artboard:{width:200,height:150},elements:[],selectedId:''};M.commit(n);M.select(['resize']);M.setSmartGuides(true);M.fit();
 });
 const get=()=>p.evaluate(async()=>{const m=(await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67;return {doc:m.getState(),selection:m.getSelection(),ix:m.getHistory().index}});
 const select=ids=>p.evaluate(async ids=>(await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67.select(ids),ids);
 const pos=async(x,y)=>p.$eval('[data-mark-board] svg',(svg,[x,y])=>{const pt=new DOMPoint(x,y).matrixTransform(svg.getScreenCTM());return{x:pt.x,y:pt.y}},[x,y]);
 const expect=(ok,msg)=>{assert.ok(ok,msg);check++;console.log('CHECK',msg)};
 const focus=()=>p.focus('[data-mark-stage]'),mouseDrag=async(a,b)=>{await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:6});await p.mouse.up();};
 let before=await get();
 await focus();await p.keyboard.press('H');expect(await p.$eval('[data-mark-stage]',e=>e.dataset.viewTool)==='pan','H activates hand tool');
 await p.keyboard.press('V');await p.keyboard.down('Space');expect(await p.$eval('[data-mark-stage]',e=>e.dataset.viewTool)==='pan','Space temporarily activates hand tool');await p.keyboard.up('Space');expect(await p.$eval('[data-mark-stage]',e=>e.dataset.viewTool)==='select','Release Space returns to selection');
 for(let i=0;i<18;i++)await p.keyboard.press('+');await p.waitForFunction(()=>document.querySelector('[data-mark-stage]').scrollWidth>document.querySelector('[data-mark-stage]').clientWidth+100);
 await p.$eval('[data-mark-stage]',e=>{e.scrollLeft=100;e.scrollTop=100});await focus();await p.keyboard.press('H');const stage=await p.$eval('[data-mark-stage]',e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,l:e.scrollLeft,t:e.scrollTop}});
 await mouseDrag({x:stage.x,y:stage.y},{x:stage.x-75,y:stage.y-55});expect(await p.$eval('[data-mark-stage]',e=>e.scrollLeft)>stage.l+50,'Real hand drag pans viewport');
 const zoomBefore=await p.$eval('[data-mark-zoom-label]',e=>parseInt(e.textContent));await p.keyboard.down('Control');await p.mouse.move(stage.x,stage.y);await p.mouse.wheel({deltaY:120});await p.keyboard.up('Control');await p.waitForFunction(n=>parseInt(document.querySelector('[data-mark-zoom-label]').textContent)<n,{},zoomBefore);expect((await get()).ix===before.ix,'Pan and zoom never add project history');
 await focus();await p.keyboard.press('0');await p.keyboard.press('V');await p.click('[data-mark-shortcuts]');expect(await p.$eval('dialog[open]',e=>e.textContent.includes('Ctrl / Cmd + C / V')),'Visible shortcut dialog includes copy/paste');await p.keyboard.press('Escape');expect(await p.$('dialog[open]')===null,'Escape closes shortcut dialog');
 await p.click('[data-mark-rulers-toggle]');expect(await p.$$eval('[data-mark-ruler] text',e=>e.length)>2,'Real adaptive millimeter ticks are visible');
 const start=await p.$eval('[data-mark-ruler="y"]',e=>{const r=e.getBoundingClientRect();return{x:r.left+10,y:r.top+r.height/2}}),end=await pos(66,80);
 const oldGuideIx=(await get()).ix;await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(end.x,end.y,{steps:7});expect((await get()).ix===oldGuideIx,'Ruler drag previews guide without history');await p.mouse.up();
 let g=await get(),guides=g.doc.markGuidesV83.front;expect(guides.length===1&&guides[0].axis==='x'&&Math.abs(guides[0].value-66)<.5&&g.ix===oldGuideIx+1,'Drag vertical ruler creates an editable guide');
 await p.click('[data-mark-guides]');await p.waitForSelector('[data-guide-id]');await p.$eval('[data-guide-id] input',e=>e.value='66');await p.click('[data-guide-id] [type="submit"]');await p.click('dialog[open] [data-close]');
 expect((await get()).doc.markGuidesV83.front[0].value===66,'Numeric guide editor commits exact millimeters');
 await select(['resize']);const corner=await p.$eval('[data-mark-resize="se"]',el=>{const r=el.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}}),resTo=await pos(65.5,61);
 const resizeIx=(await get()).ix;await p.mouse.move(corner.x,corner.y);await p.mouse.down();await p.mouse.move(resTo.x,resTo.y,{steps:6});await p.waitForSelector('.v77-smart-guides [data-align-guide="x"]');await p.mouse.up();
 const resized=await get();expect(Math.abs(resized.doc.elements[0].w-46)<.01&&resized.ix===resizeIx+1,'Resize snaps moving corner to guide, anchored corner remains fixed');
 expect(resized.doc.elements[0].x===20&&resized.doc.elements[0].y===30,'Resize anchor remains stable');
 await p.keyboard.down('Shift');await mouseDrag(await pos(30,38),await pos(45,42));await p.keyboard.up('Shift');expect((await get()).doc.elements[0].y===30,'Shift drag constrains dominant axis');
 if(process.env.BOXSTUDIO_V83_SCREENSHOT)await p.screenshot({path:process.env.BOXSTUDIO_V83_SCREENSHOT});
 await select(['resize','bound']);const keyIx=(await get()).ix;await p.select('[data-mark-align-target]','key');await p.select('[data-mark-key-object]','bound');expect(await p.$eval('[data-mark-key-frame]',e=>e.closest('[data-mark-object]').dataset.markObject)==='bound'&&(await get()).ix===keyIx,'Explicit key-object selection is highlighted without changing design history');await p.select('[data-mark-align-target]','selection');
 // Copy using real key event and paste with the UI clipboard across front/side.
 await select(['bound']);await focus();before=await get();await p.keyboard.down('Control');await p.keyboard.press('c');await p.keyboard.up('Control');expect((await get()).ix===before.ix,'Ctrl+C leaves history unchanged');
 await p.click('[data-mark-face="side"]');await p.waitForFunction(()=>document.querySelector('[data-mark-face="side"]').getAttribute('aria-pressed')==='true');expect(await p.$('[data-mark-guide-id]')===null,'Reference lines are independent per face');
 await focus();await p.keyboard.down('Control');await p.keyboard.press('v');await p.keyboard.up('Control');let pasted=await get();expect(pasted.doc.elements.length===1&&pasted.doc.elements[0].template==='SKU: {{sku}}'&&pasted.doc.elements[0].id!=='bound','Copy/paste to another face creates new editable ID and keeps bindings');
 const firstId=pasted.doc.elements[0].id;
 await p.click('[data-mark-clipboard-paste]');pasted=await get();expect(pasted.doc.elements.length===2&&pasted.doc.elements[1].id!==firstId,'Repeated paste creates unique IDs');
 await focus();await p.keyboard.down('Control');await p.keyboard.press('[');await p.keyboard.up('Control');expect((await get()).doc.elements[1].id===firstId,'Layer down shortcut changes z order');
 await p.click('[data-mark-layer-up]');expect((await get()).doc.elements[0].id===firstId,'Visible layer up command changes z order');
 await p.click('[data-mark-undo]');expect((await get()).doc.elements[1].id===firstId,'One undo reverses layer order');
 await p.click('[data-mark-face="front"]');await p.reload({waitUntil:'domcontentloaded',timeout:90000});await p.waitForSelector('[data-mark-reference-lines]');expect((await get()).doc.markGuidesV83.front[0].value===66,'Nonprinting guide persists across reload');
 const has=await p.evaluate(async()=>{const m=(await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67,{buildMarkSvgV67}=await import('/src/standaloneMarksV67.js');return buildMarkSvgV67(m.getState()).includes('v83-reference')});expect(!has,'References do not appear in production SVG');
 for(const width of [1024,820,390]){await p.setViewport({width,height:880});await p.waitForFunction(()=>document.querySelector('[data-mark-stage]').clientHeight>=160);expect(await p.$eval('body',b=>b.scrollWidth<=innerWidth+2),'Workspace fits '+width+' px');}
 assert.deepEqual(errors,[]);console.log('PASS V83 browser '+check+' checks');
}finally{if(browser)await browser.close();server.close();}
