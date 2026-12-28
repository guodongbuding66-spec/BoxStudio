import assert from 'node:assert/strict';
import http from 'node:http';
import {createReadStream} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import puppeteer from 'puppeteer-core';
import {markRotatedBoundsV99,markLocalToBoardV99,markCenterV99,markSafeBoundsV99,markBoundsInsideV99} from '../src/markTransformV99.js';
const tailOnly=process.env.BOXSTUDIO_V99_ROTATION_UI_TAIL==='1';
const root=resolve(process.argv[3]||'.'),out=resolve(process.env.BOXSTUDIO_V99_ROTATION_UI_OUTPUT||'artifacts/v99-mark-rotation-ui');await mkdir(out,{recursive:true});
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><title>合成非对称标识</title><desc>BoxStudio 独立原创合成示意</desc><path d="M4 5 L36 5 L34 14 L15 14 L15 35 L4 35 Z" fill="#de5936"/><path d="M20 20 L35 23 L29 34 Z" fill="#315cda"/></svg>',file=resolve(out,'synthetic-asymmetric.svg');await writeFile(file,svg);
const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2','.webp':'image/webp'};
const server=http.createServer((req,res)=>{const path=new URL(req.url,'http://local').pathname,f=resolve(root,'.'+(['/','/box','/marks'].includes(path)?'/index.html':path));if(!f.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',types[extname(f)]||'application/octet-stream');createReadStream(f).on('error',()=>res.writeHead(404).end()).pipe(res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
let browser,p;const checks=[],errors=[],g='.v95-symbol-gallery[open]',v=g+' [data-v96-personal-library]',props='[data-mark-properties]',handle='[data-v99-mark-rotate]',stage='[data-mark-stage]';
const pause=ms=>new Promise(r=>setTimeout(r,ms)),check=(x,label)=>{assert.ok(x,label);checks.push(label);console.log('CHECK',label);};
const near=(a,b,t=.03)=>Math.abs(a-b)<=t;
async function click(s,touch=false){await p.waitForSelector(s,{visible:true});if(touch)await p.tap(s);else await p.click(s);await pause(90);}
async function type(s,value){await p.waitForSelector(s,{visible:true});await p.click(s);await p.keyboard.down('Control');await p.keyboard.press('a');await p.keyboard.up('Control');await p.keyboard.press('Backspace');await p.type(s,String(value));}
async function apply(values){for(const [k,n]of Object.entries(values))await type(props+' input[name='+k+']',n);await click(props+' button[type=submit]');}
const state=()=>p.evaluate(()=>({s:window.BoxStudioV69.getMarkState(),h:window.BoxStudioV69.getMarkHistory(),sel:window.BoxStudioV69.getMarkSelection()}));
const el=(o,id)=>o.s.elements.find(e=>e.id===(id||o.s.selectedId)),shot=n=>p.screenshot({path:resolve(out,n+'.png')});
const openPersonal=async(touch=false)=>{await click('[data-v95-mark-symbol-gallery]',touch);await click(g+' [data-v96-gallery-scope=personal]',touch);};
const screen=async(x,y)=>p.$eval('[data-mark-board] svg',(svg,point)=>{let q=svg.createSVGPoint();q.x=point.x;q.y=point.y;let a=q.matrixTransform(svg.getScreenCTM());return{x:a.x,y:a.y};},{x,y});
async function actualSelect(id,touch=false){const o=await state(),e=el(o,id),c=markCenterV99(e),s=await screen(c.x,c.y);if(touch)await p.touchscreen.tap(s.x,s.y);else await p.mouse.click(s.x,s.y);await p.waitForFunction(id=>window.BoxStudioV69.getMarkState().selectedId===id,{},id);}
async function rotateDrag(id,degrees,{shift=false,touch=false,cancel=false}={}){
 const o=await state(),e=el(o,id),center=markCenterV99(e),c=await screen(center.x,center.y);
 const start=await p.$eval(handle,el=>{const p=el.ownerSVGElement.createSVGPoint(),v=p.matrixTransform(el.getScreenCTM());return{x:v.x,y:v.y};});
 const dx=start.x-c.x,dy=start.y-c.y,d=degrees*Math.PI/180;
 if(shift)await p.keyboard.down('Shift');
 if(touch){await p.touchscreen.touchStart(start.x,start.y);}else{await p.mouse.move(start.x,start.y);await p.mouse.down();}
 for(let i=1;i<=8;i++){const a=d*i/8,x=c.x+dx*Math.cos(a)-dy*Math.sin(a),y=c.y+dx*Math.sin(a)+dy*Math.cos(a);if(touch)await p.touchscreen.touchMove(x,y);else await p.mouse.move(x,y);}
 await pause(150);
 const preview=await p.$eval('[data-mark-object="'+id+'"]',e=>e.getAttribute('transform'));
 if(cancel)await p.keyboard.press('Escape');
 if(touch)await p.touchscreen.touchEnd();else await p.mouse.up();if(shift)await p.keyboard.up('Shift');await pause(120);
 return preview;
}
async function mouseDrag(from,to,{alt=false,inspect}={}){const a=await screen(from.x,from.y),b=await screen(to.x,to.y);if(alt)await p.keyboard.down('Alt');await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:8});await pause(120);let result=inspect?await inspect():null;await p.mouse.up();if(alt)await p.keyboard.up('Alt');await pause(100);return result;}
try{
 browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});p=await browser.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:1440,height:960});
 await p.goto(base+'/marks',{waitUntil:'domcontentloaded'});await p.waitForSelector('[data-v95-mark-symbol-gallery]',{visible:true});await p.evaluate(async()=>{const m=await import('/src/standaloneMarksV67.js');window.BoxStudioV69.commitMarkState(m.createMarkDocumentV67('blank'));});
 let sideId;
 if(!tailOnly){
 await openPersonal();await click(v+' [data-v96-import-panel]>summary');await click(v+' [data-v96-rights]');await(await p.$(v+' [data-v96-file-input]')).uploadFile(file);await p.waitForFunction(s=>document.querySelector(s).textContent.includes('1 个有效新增'),{},v+' [data-v96-import-status]');await click(v+' [data-v96-save-import]');await click(v+' [data-v96-private-icon]');await p.waitForFunction(s=>!document.querySelector(s),{},g);
 const inserted=await state(),id=inserted.s.selectedId;check(el(inserted).icon==='personal-v96'&&await p.$(handle)&&await p.$(props+' [data-v99-angle-input]'),'actual native private icon insert exposes inspector and real canvas rotation handle');
 await apply({x:95.25,y:75.5,w:60,h:40,r:37.25});const numeric=await state(),e=el(numeric,id),b=markSafeBoundsV99(e);
 check(e.x===95.25&&e.y===75.5&&e.w===60&&e.h===40&&e.r===37.25&&numeric.h.index===inserted.h.index+1,'exact numeric X/Y/W/H/degree single transaction');
 check((await p.$eval('[data-mark-object="'+id+'"]',e=>e.getAttribute('transform'))).includes('rotate(37.25 30 20)')&&await p.$eval(handle,e=>e.closest('[data-v99-rotation-owner]').getAttribute('transform').includes('rotate(37.25 30 20)')),'actual artwork and topmost UI handle use identical rotation matrix');
 check(near(Number(await p.$eval('[data-v99-bbox-w]',e=>e.textContent)),b.w)&&near(Number(await p.$eval('[data-v99-bbox-h]',e=>e.textContent)),b.h),'actual readonly rotated occupied width/height in millimeters');await shot('01-precise-rotation');
 await click('[data-v99-angle-button="90"]');let s=await state();check(el(s,id).r===127.25&&s.h.index===numeric.h.index+1&&el(s,id).x===e.x&&el(s,id).y===e.y,'true quick 90 degree rotation fixed center one undo');
 await click('[data-v99-angle-button=reset]');check(el(await state(),id).r===0,'actual reset returns unrotated original');
 await click('[data-mark-undo]');check(el(await state(),id).r===127.25,'actual rotation undo');await click('[data-mark-redo]');check(el(await state(),id).r===0,'actual rotation redo');
 await p.$eval(handle,e=>{e.focus();});await p.keyboard.press('ArrowRight');check(el(await state(),id).r===1,'keyboard focused SVG handle nudges actual angle one degree');await p.keyboard.down('Shift');await p.keyboard.press('ArrowRight');await p.keyboard.up('Shift');check(el(await state(),id).r===16,'keyboard Shift direction rotates 15°');await click('[data-v99-angle-button=reset]');
 const preDrag=await state(),live=await rotateDrag(id,43,{shift:true}),postDrag=await state();
 check(live.includes('rotate(45 ')&&el(postDrag,id).r===45&&postDrag.h.index===preDrag.h.index+1&&['x','y','w','h'].every(k=>el(preDrag,id)[k]===el(postDrag,id)[k]),'real pointer rotation live preview and Shift 15° snapped single commit');
 const canceled=await state();await rotateDrag(id,31,{cancel:true});check(el(await state(),id).r===45&&(await state()).h.index===canceled.h.index,'Escape cancels real rotation drag with no history');
 // Real second plain outline rectangle insertion and exact placement for snapping.
 await click('[data-mark-custom=shape]');const rectId=(await state()).s.selectedId;await apply({x:205,y:72,w:50,h:30,r:0});await actualSelect(id);
 const beforeMove=await state(),ib=markRotatedBoundsV99(el(beforeMove,id)),target=el(beforeMove,rectId),ic=markCenterV99(el(beforeMove,id));
 const d=target.x-ib.right-0.7;
 const moving=await mouseDrag(ic,{x:ic.x+d,y:ic.y},{inspect:()=>p.evaluate(id=>({transform:document.querySelector('[data-mark-object="'+id+'"]').getAttribute('transform'),guides:[...document.querySelectorAll('[data-align-guide="x"]')].map(e=>Number(e.getAttribute('x1')))}),id)});
 const afterMove=await state(),mb=markRotatedBoundsV99(el(afterMove,id));check(moving.transform.includes('rotate(45 ')&&moving.guides.some(x=>near(x,target.x))&&near(mb.right,target.x)&&el(afterMove,id).r===45&&afterMove.h.index===beforeMove.h.index+1,'real rotated AABB smart guide aligns right edge and drag preview preserves angle');await shot('02-rotated-movement-snap');
 // Real rotated local corner resize via actual SVG handle; opposite physical point fixed.
 const priorResize=await state(),re=el(priorResize,id),opp=markLocalToBoardV99(re,{x:0,y:0}),se=markLocalToBoardV99(re,{x:re.w,y:re.h}),localDelta={x:8,y:5};
 const a=re.r*Math.PI/180,boardDelta={x:localDelta.x*Math.cos(a)-localDelta.y*Math.sin(a),y:localDelta.x*Math.sin(a)+localDelta.y*Math.cos(a)};
 await mouseDrag(se,{x:se.x+boardDelta.x,y:se.y+boardDelta.y});const resize=await state(),rz=el(resize,id),opp2=markLocalToBoardV99(rz,{x:0,y:0});
 check(rz.w>re.w&&rz.h>re.h&&near(rz.w/rz.h,re.w/re.h,.001)&&near(opp.x,opp2.x)&&near(opp.y,opp2.y)&&rz.r===45&&resize.h.index===priorResize.h.index+1,'actual rotated icon corner resize preserves opposite world point and aspect');
 // Numeric and real pointer rejection near top edge on native outline shape.
 await actualSelect(rectId);await apply({x:20,y:2,w:100,h:20,r:0});const edge=await state();await apply({r:45});check(el(await state(),rectId).r===0&&(await state()).h.index===edge.h.index&&await p.$eval('[data-property-error]',e=>e.textContent.includes('超出')),'actual invalid numeric angle fails closed without moving center');
 await rotateDrag(rectId,45);check(el(await state(),rectId).r===0&&(await state()).h.index===edge.h.index,'actual invalid rotation pointer restores original without history');
 await apply({x:30,y:55,w:100,h:20,r:90});const turned=await state(),te=el(turned,rectId);check(te.r===90&&markBoundsInsideV99(markSafeBoundsV99(te),turned.s.artboard),'actual eligible plain outline rotated inside canvas');
 const blank=await screen(8,10);await p.mouse.click(blank.x,blank.y);await mouseDrag({x:te.x-1,y:te.y-1},{x:te.x+te.w+1,y:te.y+te.h+1});
 check(!(await state()).sel.includes(rectId),'marquee containing obsolete unrotated frame cannot select true rotated shape');
 const rb=markRotatedBoundsV99(te);await mouseDrag({x:rb.x-1,y:rb.y-1},{x:rb.right+1,y:rb.bottom+1});
 check((await state()).sel.length===1&&(await state()).sel[0]===rectId,'actual marquee embraces rotated visual frame selects shape');

 // Locked and unsupported objects must have no active rotation handle.
 await click('[data-object=lock]');check(el(await state(),rectId).locked&&!await p.$(handle)&&await p.$eval(props+' [data-v99-angle-input]',e=>e.matches(':disabled')),'locked rotation controls disabled and overlay absent');await click('[data-object=lock]');
 // Switch to independent side, actual unsupported code insertion.
 await click('[data-mark-face=side]');await p.evaluate(()=>{const s=window.BoxStudioV69.getMarkState();s.elements=[];s.selectedId='';window.BoxStudioV69.commitMarkState(s);});
 await click('[data-mark-insert=variable]');check(!await p.$(props+' [data-v99-angle-input]')&&!await p.$(handle),'default variable text without validated outline style has no fake rotation controls');
 await click('[data-v95-mark-symbol-gallery]');await click(g+' [data-symbol=up]');await p.waitForFunction(s=>!document.querySelector(s),{},g);sideId=(await state()).s.selectedId;
 await apply({x:75,y:48,w:65,h:45,r:-30});const side=await state();check(el(side,sideId).r===-30&&side.s.markFacesV74.front.elements.find(e=>e.id===id).r===45,'actual separate side rotation leaves front untouched');
 }else{
  // Independent mobile/locked regression setup through real side controls.
  await click('[data-mark-face=side]');await p.evaluate(()=>{const s=window.BoxStudioV69.getMarkState();s.elements=[];s.selectedId='';window.BoxStudioV69.commitMarkState(s);});
  await click('[data-v95-mark-symbol-gallery]');await click(g+' [data-symbol=up]');await p.waitForFunction(s=>!document.querySelector(s),{},g);sideId=(await state()).s.selectedId;
  await apply({x:75,y:48,w:65,h:45,r:-30});check(el(await state(),sideId).r===-30,'mobile fixture actual side icon rotated via inspector');
 }
 await click('[data-object=lock]');const frozen=await state();await p.$eval(stage,e=>e.focus());await p.keyboard.press('BracketRight');check(el(await state(),sideId).locked&&el(await state(),sideId).r===el(frozen,sideId).r&&(await state()).h.index===frozen.h.index&&!await p.$(handle)&&await p.$eval(props+' [data-v99-angle-input]',e=>e.matches(':disabled')),'locked selected native icon ignores keyboard rotation and no active handle');await click('[data-object=lock]');
 // Reopen project, touch gesture in 390px viewport plus numeric inspector.
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('[data-v95-mark-symbol-gallery]',{visible:true});check(el(await state(),sideId).r===-30,'actual rotated side project survives reload');
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.waitForSelector('[data-v95-mark-symbol-gallery]',{visible:true});await actualSelect(sideId,true);
 const touchBefore=await state(),touchPreview=await rotateDrag(sideId,25,{touch:true}),touchAfter=await state();
 check(near(el(touchAfter,sideId).r,-5,1.5)&&touchAfter.h.index===touchBefore.h.index+1&&touchPreview.includes('rotate('),'390 actual touch pointer rotation commits precisely once');
 check(await p.$eval(handle,e=>{const r=e.getBoundingClientRect();return r.width>=43&&r.height>=43&&r.left>=0&&r.right<=innerWidth+1;})&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'390 actual handle hit area and canvas fit');await shot('03-mobile-touch-rotation');
 // Mobile inspector is intentionally below the canvas. Scroll it into view and
 // apply an actual precision value rather than requiring both regions onscreen.
 await p.$eval('[data-v99-angle-input]',e=>e.scrollIntoView({block:'center',inline:'nearest'}));await pause(150);
 const metrics=await p.$eval('[data-v99-angle-input]',e=>{const r=e.getBoundingClientRect(),button=document.querySelector('[data-v99-angle-button="90"]').getBoundingClientRect();return {height:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom,buttonHeight:button.height,viewport:innerWidth,viewportHeight:innerHeight,scrollWidth:document.documentElement.scrollWidth};});
 console.log('MOBILE ROTATION METRICS',JSON.stringify(metrics));
 check(metrics.height>=43&&metrics.buttonHeight>=43&&metrics.left>=0&&metrics.right<=metrics.viewport+1&&metrics.top>=0&&metrics.bottom<=metrics.viewportHeight+1&&metrics.scrollWidth<=metrics.viewport+1,'390 scrolled actual numeric control and quick button >=44px, no horizontal overflow');await shot('04-mobile-angle-inspector');
 await click('[data-v99-angle-input]',true);await type(props+' input[name=r]',-12.5);await click(props+' button[type=submit]',true);const touchNumeric=await state();check(el(touchNumeric,sideId).r===-12.5&&touchNumeric.h.index===touchAfter.h.index+1,'390 actual scrolled numeric angle apply single history');
 check(errors.length===0,'zero uncaught page errors '+errors.join(';'));await writeFile(resolve(out,'results.json'),JSON.stringify({status:'PASS',phase:tailOnly?'mobile-lock':'all',checks,errors},null,2));console.log('PASS V99 native mark rotation UI',checks.length);
}catch(e){console.error(e);await p?.screenshot({path:resolve(out,'failure.png')}).catch(()=>{});await writeFile(resolve(out,'results.json'),JSON.stringify({status:'FAIL',checks,errors,error:String(e)},null,2));throw e;}finally{await browser?.close();server.close();}
