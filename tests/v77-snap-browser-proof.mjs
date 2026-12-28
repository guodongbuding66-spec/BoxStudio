// Real CSS-pixel gestures against one isolated object-edge target per axis.
// No dependency on the production placement/snap solver or its tolerance.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

const near=(a,b,t=.002)=>Math.abs(a-b)<=t;
const board=()=>{const d=window.BoxStudioV67.getMarkState(),s=document.querySelector('[data-mark-board] svg'),r=s.getBoundingClientRect();return {viewport:[innerWidth,innerHeight],left:r.left,top:r.top,width:r.width,height:r.height,sx:r.width/d.artboard.width,sy:r.height/d.artboard.height,label:document.querySelector('[data-mark-zoom-label]').textContent,rich:d.elements.find(e=>e.id==='rich'),shape:d.elements.find(e=>e.id==='snap-target')};};

export async function proveV77AdjacentEdges(page,click,check){
 const observations=[],start=await page.evaluate(board),carton=await page.evaluate(()=>JSON.stringify([window.BoxStudioEditor.getState(),window.BoxStudioEditor.getHistory()]));
 check(near(start.rich.x,20+25.4/96)&&start.rich.textRunsV77.length===1,'Adjacent edge target includes actual 1-design-pixel nudge and mixed text');
 check(near(start.shape.x,190-12*25.4/96),'Moving shape includes explicit twelve-design-pixel move');
 check(start.rich.y+start.rich.h===64&&start.shape.h===10,'Isolated fixture excludes neighboring artboard anchors');
 // Real toolbar presses, not document scaling or mocking the browser geometry.
 const zoomUntil=async(predicate,sign)=>{for(let i=0;i<25;i++){const b=await page.evaluate(board);if(predicate(b.sx))return b;await click('[data-mark-zoom="'+sign+'"]');}throw Error('Cannot establish independent measured zoom');};
 const low=await zoomUntil(s=>s>=1.9&&s<=2.4,-1);
 const EPS=.002;
 const model=()=>page.evaluate(()=>window.BoxStudioV67.getMarkState().elements.find(e=>e.id==='snap-target'));
 async function drag(label,gapMm,expectSnap,{alt=false,restore=true}={}){
  await page.evaluate(()=>{window.BoxStudioV69.selectMarks(['snap-target']);document.querySelector('[data-mark-object="snap-target"]').scrollIntoView({block:'center',inline:'center',behavior:'instant'});});
  const b=await page.evaluate(board),{rich,shape,sx,sy}=b,tx=rich.x+rich.w,ty=rich.y+rich.h;
  const gap=typeof gapMm==='number'?{x:gapMm,y:gapMm}:gapMm(b);
  const at=(x,y)=>({x:b.left+x*sx,y:b.top+y*sy}),down=at(shape.x+shape.w/2,shape.y+shape.h/2),move=at(tx+gap.x+shape.w/2,ty+gap.y+shape.h/2);
  // Check the mouse will really hit the moving shape, and observe the trusted
  // pointer coordinates actually dispatched by Chrome (possible quantization).
  const hit=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-mark-object]')?.dataset.markObject,down);assert.equal(hit,'snap-target',label+' real hit target');
  await page.evaluate(()=>{
   window.v77ProofPointer={};
   document.__v77ProofDown??=(e=>{window.v77ProofPointer.down={x:e.clientX,y:e.clientY,trusted:e.isTrusted};});
   document.__v77ProofMove??=(e=>{if(e.buttons===1)window.v77ProofPointer.move={x:e.clientX,y:e.clientY,trusted:e.isTrusted,alt:e.altKey};});
   document.removeEventListener('pointerdown',document.__v77ProofDown,true);document.removeEventListener('pointermove',document.__v77ProofMove,true);
   document.addEventListener('pointerdown',document.__v77ProofDown,true);document.addEventListener('pointermove',document.__v77ProofMove,true);
  });
  await page.mouse.move(down.x,down.y);if(alt)await page.keyboard.down('Alt');await page.mouse.down();
  try{
   await page.mouse.move(move.x,move.y,{steps:8});
   const evidence=await page.evaluate(()=>({pointer:window.v77ProofPointer,wrapper:!!document.querySelector('.v77-smart-guides'),lines:[...document.querySelectorAll('.v77-smart-guides line[data-align-guide]')].map(e=>({axis:e.dataset.alignGuide,x:Number(e.getAttribute('x1')),y:Number(e.getAttribute('y1'))})),pathCount:document.querySelectorAll('.v77-smart-guides path').length,transform:document.querySelector('[data-mark-object="snap-target"]').getAttribute('transform')}));
   const {pointer,lines}=evidence;
   assert.ok(pointer.down?.trusted&&pointer.move?.trusted&&pointer.move.alt===alt,label+' trusted pointer gesture');
   const raw={x:shape.x+(pointer.move.x-pointer.down.x)/sx,y:shape.y+(pointer.move.y-pointer.down.y)/sy};
   const gaps={x:Math.abs(raw.x-tx)*sx,y:Math.abs(raw.y-ty)*sy};
   assert.ok(Math.abs(gaps.x-gap.x*sx)<.25&&Math.abs(gaps.y-gap.y*sy)<.25,label+' observed pointer distance matches requested CSS-pixel fixture');
   assert.ok(gaps.x>1&&gaps.y>1,label+' nonzero gaps'); // no disguised exact alignment
   if(expectSnap||alt)assert.ok(gaps.x<5.5&&gaps.y<5.5,label+' both gaps strictly inside six CSS px '+JSON.stringify(gaps));
   else assert.ok(gaps.x>6.5&&gaps.y>6.5,label+' both gaps strictly outside six CSS px '+JSON.stringify(gaps));
   if(expectSnap)check(lines.length===2&&lines.some(l=>l.axis==='x'&&near(l.x,tx))&&lines.some(l=>l.axis==='y'&&near(l.y,ty)),label+' shows actual x/y lines at object edges');
   else check(!lines.length&&!evidence.pathCount,label+' has no false guide lines (wrapper alone is not evidence)');
   const wanted=expectSnap?{x:tx,y:ty}:raw,trans=evidence.transform.match(/^translate\(([-.\d]+) ([-.\d]+)\)$/);
   check(trans&&near(Number(trans[1]),wanted.x,EPS)&&near(Number(trans[2]),wanted.y,EPS),label+' transient transform at correct physical mm');
   await page.mouse.up();
   const after=await model();
   check(near(after.x,wanted.x,EPS)&&near(after.y,wanted.y,EPS)&&after.w===shape.w&&after.h===shape.h,label+' committed physical mm and dimensions');
   check(await page.$('.v77-smart-guides')===null,label+' guides clear on release');
   observations.push({label,viewport:b.viewport,svg:[b.width,b.height],scale:[sx,sy],zoom:b.label,origin:{x:shape.x,y:shape.y},target:{x:tx,y:ty},requestedMm:gap,actualScreenGaps:gaps,unsnappedMm:raw,actual:{x:after.x,y:after.y},...evidence});
   await writeFile('artifacts/v77/snap-progress.json',JSON.stringify(observations,null,2));
   if(restore){await click('[data-mark-undo]');const undone=await model();check(undone.x===shape.x&&undone.y===shape.y,label+' one undo restores pre-gesture mm');}
   return after;
  }finally{await page.mouse.up().catch(()=>{});if(alt)await page.keyboard.up('Alt');}
 }
 const screenGap=px=>b=>({x:px/b.sx,y:px/b.sy});
 await drag('Low zoom +3 CSS px',screenGap(3),true);
 await drag('Low zoom +9 CSS px',screenGap(9),false);
 await drag('Low zoom Alt +3 CSS px',screenGap(3),false,{alt:true});
 // Same nonzero physical gap at two actual browser scales; CSS px tolerance,
 // not accidental static mm threshold. The exact same design positions stay.
 const sharedMm=4/low.sx;
 await drag('Low zoom same physical gap',sharedMm,true);
 const high=await zoomUntil(s=>s>=Math.max(3.75,low.sx*1.85),1);
 check(high.sx/low.sx>1.7&&sharedMm*high.sx>7,'Measured zoom crosses tolerance for identical physical gap');
 await drag('High zoom same physical gap',sharedMm,false);
 await drag('High zoom +9 CSS px',screenGap(9),false);
 const final=await drag('High zoom +3 CSS px',screenGap(3),true,{restore:false});
 check(await page.evaluate(()=>JSON.stringify([window.BoxStudioEditor.getState(),window.BoxStudioEditor.getHistory()]))===carton,'Mark moves, zoom and undo preserve independent carton state/history');
 await page.reload({waitUntil:'domcontentloaded',timeout:120000});await page.waitForSelector('[data-mark-board]');const reloaded=await model();
 check(reloaded.x===final.x&&reloaded.y===final.y&&reloaded.w===final.w&&reloaded.h===final.h,'Committed mm survive real document reload for export');
 const now=await page.evaluate(board);check(now.rich.x===start.rich.x&&JSON.stringify(now.rich.textRunsV77)===JSON.stringify(start.rich.textRunsV77),'Reference nudge and mixed rich-text runs preserved');
 const proof={low:{scale:[low.sx,low.sy],label:low.label},high:{scale:[high.sx,high.sy],label:high.label},sharedMm,observations,expected:{x:reloaded.x,y:reloaded.y,w:reloaded.w,h:reloaded.h,artboard:{width:240,height:180}}};
 await writeFile('artifacts/v77/snap-proof.json',JSON.stringify(proof,null,2));console.log('V77 screen/mm evidence',JSON.stringify(proof));return proof;
}
