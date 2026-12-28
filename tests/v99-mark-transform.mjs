import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {normalizeMarkAngleV99,validateMarkRotationV99,markRotationEligibleV99,markCenterV99,markRotatedCornersV99,markRotatedBoundsV99,markSafeBoundsV99,markLocalToBoardV99,markBoardToLocalV99,markBoundsInsideV99,markUnionBoundsV99,markAngleFromPointerV99,rotateMarkElementV99,resizeRotatedMarkV99} from '../src/markTransformV99.js';
import {HANDLING_SYMBOLS_V72,handlingPrimitivesV73} from '../src/handlingSymbolsV72.js';
import {importPersonalHandlingSvgV96,PERSONAL_HANDLING_TYPE_V96} from '../src/personalHandlingIconsV96.js';
import {markBoundsV68,boundedMarkMoveV68,moveMarkSelectionV68,alignMarkSelectionV68,distributeMarkSelectionV68,duplicateMarkSelectionV68} from '../src/standaloneLayoutV68.js';
import {resizeStandaloneMarkV69} from '../src/standaloneTransformV69.js';
import {captureMarkClipboardV83,pasteMarkClipboardV83} from '../src/markEditingV83.js';
import {alignToKeyV82,visualRectV82,solvePlacementV82} from '../src/snapPlacementV82.js';
import {spacingContextV91,spacingPlanV91} from '../src/precisionSpacingV91.js';
import {repeatContextV93,repeatPlanV93} from '../src/repeatGridV93.js';
import {createMarkDocumentV67,setMarkArtboardV67,validateMarkDocumentV67,buildMarkSvgV67,buildMarkPdfV67} from '../src/standaloneMarksV67.js';
import {syncMarkFacesV74,switchMarkFaceV74} from '../src/markFacesV74.js';
const out='artifacts/v99-mark-transform';mkdirSync(out,{recursive:true});
let checks=0,maxError=0,inkSamples=0;const lines=[];
const near=(a,b,e=1e-8)=>{maxError=Math.max(maxError,Math.abs(a-b));assert.ok(Math.abs(a-b)<=e,`${a} <> ${b}, tolerance ${e}`);checks++;};
const equal=(a,b)=>{assert.deepEqual(a,b);checks++;};
const ok=(v,m)=>{assert.ok(v,m);checks++;};
const reject=(fn,re)=>{assert.throws(fn,re);checks++;};
const report=s=>{lines.push(s);console.log('CHECK',s);};
const shape=(id,x=100,y=100,w=60,h=24,r=0,extra={})=>({id,type:'shape',panelId:'label',group:'marks',x,y,w,h,r,...extra});
const icon=(id,icon,x=100,y=100,w=36,h=24,r=0,extra={})=>({...shape(id,x,y,w,h,r),type:'icon',icon,...extra});
const board={width:320,height:260};
const doc=els=>{const s=setMarkArtboardV67(createMarkDocumentV67('blank'),board.width,board.height);s.elements=structuredClone(els);s.selectedId=els[0]?.id||'';return s;};
const pointsIndependent=(e,pad=0)=>[[-pad,-pad],[e.w+pad,-pad],[e.w+pad,e.h+pad],[-pad,e.h+pad]].map(([x,y])=>{const a=e.r*Math.PI/180;return{x:e.x+e.w/2+Math.cos(a)*(x-e.w/2)-Math.sin(a)*(y-e.h/2),y:e.y+e.h/2+Math.sin(a)*(x-e.w/2)+Math.cos(a)*(y-e.h/2)};});
const nativeBBox=pts=>({x:Math.min(...pts.map(q=>q.x)),y:Math.min(...pts.map(q=>q.y)),right:Math.max(...pts.map(q=>q.x)),bottom:Math.max(...pts.map(q=>q.y))});
const countNative=(a,b)=>{for(const k of ['x','y','right','bottom'])near(a[k],b[k]);};
const checkInside=(e,b=board)=>ok(markBoundsInsideV99(markSafeBoundsV99(e),b),'safe physical frame');
for(const [a,r] of [[0,0],[360,0],[-720,0],[180,-180],[-180,-180],[270,-90],[-270,90],[720.125,0.125],[53.123456789,53.123457]])equal(normalizeMarkAngleV99(a),r);
equal(normalizeMarkAngleV99(37,{snap:15}),30);equal(normalizeMarkAngleV99(-38,{snap:15}),-45);
for(const bad of [Infinity,NaN,'90',null,1e8])reject(()=>normalizeMarkAngleV99(bad),/角度/);
for(const bad of [180,360,0.1234567,'90',Infinity])reject(()=>validateMarkRotationV99(shape('bad',100,100,60,24,bad)),/角度/);
for(const e of [shape('a'),icon('b','up'),{...shape('c'),type:'text',fontIdV74:'lato',textStyleV76:{}}])ok(markRotationEligibleV99(e));
for(const extra of [{type:'image'},{type:'barcode-qr-group'},{type:'generated-code'},{type:'text'},{fill:'#f44'},{assetIdV74:'bad'},{patternIdV76:'bad'},{printFinishV79:{type:'foil'}}]){
 const e=shape('blocked',100,100,60,24,12,extra);
 equal(markRotationEligibleV99(e),false);reject(()=>validateMarkRotationV99(e),/未经|没有经过/);reject(()=>rotateMarkElementV99({...e,r:0},12,board),/尚无/);
}
const legacy=shape('legacy',10.1234567,20.98765,23.12345,14.3);
equal(markRotatedBoundsV99(legacy),{x:legacy.x,y:legacy.y,w:legacy.w,h:legacy.h,right:legacy.x+legacy.w,bottom:legacy.y+legacy.h});
equal(markSafeBoundsV99(legacy),markRotatedBoundsV99(legacy));
for(let i=0;i<180;i++){
 const r=normalizeMarkAngleV99(i*37.123457-92),e=shape('sample',71+i*.013,62+i*.007,10+(i%15)*3.7,5+(i%13)*2.9,r);
 const b=markRotatedBoundsV99(e),cs=Object.values(markRotatedCornersV99(e)),expected=pointsIndependent(e);countNative(b,nativeBBox(expected));
 for(let n=0;n<4;n++){near(cs[n].x,expected[n].x);near(cs[n].y,expected[n].y);}
 const q={x:e.w*.137,y:e.h*.821},p=markLocalToBoardV99(e,q),back=markBoardToLocalV99(e,p);near(back.x,q.x);near(back.y,q.y);
 const center=markCenterV99(e);near(center.x,e.x+e.w/2);near(center.y,e.y+e.h/2);
 if(r)countNative(markSafeBoundsV99(e),nativeBBox(pointsIndependent(e,.3)));
 checkInside(e);
}
const e=shape('center',80,70,60,24);const c=markCenterV99(e),right={x:c.x+20,y:c.y},down={x:c.x,y:c.y+20};equal(markAngleFromPointerV99(e,right,down),90);
equal(markAngleFromPointerV99(e,down,right),-90);equal(markAngleFromPointerV99({...e,r:30},right,down,{snap:15}),120);reject(()=>markAngleFromPointerV99(e,c,down),/中心/);
for(const angle of [30,90,-90,137,-180]){const f=rotateMarkElementV99(e,angle,board);equal([f.x,f.y,f.w,f.h],[e.x,e.y,e.w,e.h]);equal(markCenterV99(f),c);equal(f.r,angle);}
const nearEdge=shape('edge',0,0,80,14);const immutable=structuredClone(nearEdge);reject(()=>rotateMarkElementV99(nearEdge,45,board),/超出/);equal(nearEdge,immutable);reject(()=>rotateMarkElementV99({...e,locked:true},45,board),/解锁/);
report('Canonical signed angles, pointer direction, exact fixed centre, old zero-angle coordinates; 180 independent corner/enclosure/inverse samples and fail-closed types');
const privateRecord=importPersonalHandlingSvgV96('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="15" y="20" width="70" height="60" fill="#345678" stroke="#000" stroke-width="3"/><path d="M25 60 C35 10 70 90 75 35" fill="none" stroke="#ef673a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',{name:'Synthetic native geometry',makeId:()=> 'test'});
const rows=HANDLING_SYMBOLS_V72.map(v=>icon(v.id,v.id,115,100,49,37,47));rows.push(icon('private',PERSONAL_HANDLING_TYPE_V96,115,100,49,37,-123,{personalHandlingV96:privateRecord}));
const strokePoints=(part,e,b)=>{
 let current,start;const size=Math.min(e.w,e.h),ox=(e.w-size)/2,oy=(e.h-size)/2,rad=part.stroke/2*size;
 const check=(x,y)=>{const p=markLocalToBoardV99(e,{x:ox+x*size,y:oy+y*size});
 // Entire centered radius-disk of each actual sampled point must fit.
 ok(p.x-rad>=b.x-1e-7&&p.x+rad<=b.right+1e-7&&p.y-rad>=b.y-1e-7&&p.y+rad<=b.bottom+1e-7,'sampled actual native ink + stroke radius enclosed');inkSamples++;
 };
 for(const [op,...a] of part.ops){
  if(op==='M'){current=start=a;check(...a);continue;}
  let end=op==='Z'?start:op==='C'?a.slice(4):a;
  if(op==='C'){for(let i=1;i<=40;i++){const t=i/40,u=1-t;check(...[0,1].map(k=>u*u*u*current[k]+3*u*u*t*a[k]+3*u*t*t*a[k+2]+t*t*t*end[k]));}}
  else for(let i=1;i<=5;i++)check(...[0,1].map(k=>current[k]+(end[k]-current[k])*i/5));
  current=end;
 }
};
for(const row of rows){for(const r of [47,-123,90]){const e={...row,r},b=markSafeBoundsV99(e);checkInside(e);for(const part of handlingPrimitivesV73(e))strokePoints(part,e,b);}}
const start=performance.now();for(let i=0;i<100;i++)for(const e of rows.slice(0,-1))markSafeBoundsV99(e);const cacheMilliseconds=performance.now()-start;
const pBefore=markSafeBoundsV99(rows.at(-1));const pChanged=structuredClone(rows.at(-1));pChanged.personalHandlingV96.primitives[0].ops[0][1]=9;reject(()=>markSafeBoundsV99(pChanged),/图标/);equal(markSafeBoundsV99(rows.at(-1)),pBefore);
report(`Conservative envelope for 75 built-in + one synthetic local native icon, ${inkSamples} path/stroke samples across 3 rotations; 7500 cached bounds in ${cacheMilliseconds.toFixed(1)}ms (local, not universal device guarantee)`);
const opposite={nw:'se',ne:'sw',sw:'ne',se:'nw'};
for(const r of [15,90,-45,135,-180])for(const corner of Object.keys(opposite))for(const kind of ['outline','icon']){
 const source=kind==='icon'?icon('edit','fragile',115,100,50,30,r):shape('edit',115,100,50,30,r),old=structuredClone(source);
 const fixed=markRotatedCornersV99(source)[opposite[corner]];
 const next=resizeRotatedMarkV99(source,corner,22,-14,board),anchor=markRotatedCornersV99(next)[opposite[corner]];
 near(anchor.x,fixed.x);near(anchor.y,fixed.y);equal(next.r,r);equal(source,old);checkInside(next);
 if(kind==='icon')near(next.w/next.h,source.w/source.h);
 const huge=resizeRotatedMarkV99(source,corner,corner.includes('w')?-800:800,corner.includes('n')?-900:900,board,{preserveAspect:true});
 const bigAnchor=markRotatedCornersV99(huge)[opposite[corner]];near(bigAnchor.x,fixed.x);near(bigAnchor.y,fixed.y);checkInside(huge);near(huge.w/huge.h,source.w/source.h);ok(huge.w>=4&&huge.h>=4);
}
const resizeDoc=doc([shape('r',100,100,60,24,35)]),sized=resizeStandaloneMarkV69(resizeDoc,'r','se',26,16);
const anchorBefore=markRotatedCornersV99(resizeDoc.elements[0]).nw,anchorAfter=markRotatedCornersV99(sized.elements[0]).nw;near(anchorBefore.x,anchorAfter.x);near(anchorBefore.y,anchorAfter.y);ok(validateMarkDocumentV67(sized));reject(()=>resizeRotatedMarkV99({...e,r:45,locked:true},'se',10,10,board),/无效/);
report('80 local-axis anchored resize results across all corners/cardinal and oblique angles, aspect ratio and huge boundary-clamped gestures, actual V69 model patch validation');
const group=doc([shape('a',40,60,60,24,35),shape('b',132,72,32,18,0),shape('c',225,84,42,24,-52)]);
const original=structuredClone(group),ids=group.elements.map(e=>e.id),u=markUnionBoundsV99(group.elements,{safe:true});
equal(markBoundsV68(group.elements),markUnionBoundsV99(group.elements));const delta=boundedMarkMoveV68(group,ids,-999,-999);near(delta.dx,-u.x,.001);near(delta.dy,-u.y,.001);
const moved=moveMarkSelectionV68(group,ids,-999,-999);for(let i=0;i<ids.length;i++){checkInside(moved.elements[i]);near(moved.elements[i].x-group.elements[i].x,delta.dx);near(moved.elements[i].y-group.elements[i].y,delta.dy);}
equal(group,original);
const visual=markBoundsV68(group.elements),snapMove=boundedMarkMoveV68(group,ids,5,5,{snap:10});near((visual.x+snapMove.dx)/10,Math.round((visual.x+snapMove.dx)/10),.00011);
const aligns=alignMarkSelectionV68(group,ids,'top');
const top=markRotatedBoundsV99(aligns.elements[0]).y;for(const e of aligns.elements)near(markRotatedBoundsV99(e).y,top);
const safely=alignMarkSelectionV68(group,['a'],'left',{target:'safe',margin:8});near(markSafeBoundsV99(safely.elements[0]).x,8);
const keyed=alignToKeyV82(group,ids,'middle','b'),mid=e=>markRotatedBoundsV99(e).y+markRotatedBoundsV99(e).h/2;
equal(keyed.elements[1],group.elements[1]);for(const e of keyed.elements)near(mid(e),mid(keyed.elements[1]));
const distributed=distributeMarkSelectionV68(group,ids,'x').elements.map(markRotatedBoundsV99);near(distributed[1].x-distributed[0].right,distributed[2].x-distributed[1].right);
const {state:dupe,ids:copies}=duplicateMarkSelectionV68(group,ids);equal(copies.length,3);equal(dupe.elements.slice(3).map(e=>e.r),group.elements.map(e=>e.r));
const clip=captureMarkClipboardV83(group,ids),dest=doc([]);let serial=0;
const pasted=pasteMarkClipboardV83(dest,clip,{offset:-999,makeId:()=>String(++serial)}).state;ok(validateMarkDocumentV67(pasted));for(const e of pasted.elements)checkInside(e);equal(pasted.elements.map(e=>e.r),group.elements.map(e=>e.r));
reject(()=>pasteMarkClipboardV83(setMarkArtboardV67(dest,40,40),clip,{makeId:()=> 'impossible'}),/大于目标/);
const target=visualRectV82(group.elements[0]),snap=solvePlacementV82({x:target.x+1,y:100,w:15,h:20},[target],0,0,{tolerance:2});ok(snap.guides.some(g=>g.axis==='x'));near(snap.dx,-1,.0001);
const spaced=spacingPlanV91(spacingContextV91(group,ids),{axis:'x',mode:'fixed',range:'selection',anchor:'key',keyId:'b',amount:14});
equal(spaced.state.elements[1],group.elements[1]);for(const gap of spaced.gaps)near(gap.after,14);
const filled=spacingPlanV91(spacingContextV91(group,ids),{axis:'x',mode:'auto',range:'safe'});
near(markSafeBoundsV99(filled.state.elements[0]).x,8);near(markSafeBoundsV99(filled.state.elements[2]).right,312);
near(filled.gaps[0].after,filled.gaps[1].after);equal(group,original);
const arrayDoc=syncMarkFacesV74(doc([shape('rotate-shape',42,35,46,18,45)]));arrayDoc.markFacesV74.side={artboard:board,elements:[],selectedId:''};const arrayOrig=structuredClone(arrayDoc);
const rc=repeatContextV93(arrayDoc,['rotate-shape']),grid=repeatPlanV93(rc,{mode:'copy',target:'side',position:'center',rows:2,cols:3,gapX:6,gapY:7,makeId:()=>String(++serial)});
equal(grid.newIds.length,6);equal(grid.state.markFacesV74.side.elements.map(e=>e.r),Array(6).fill(45));equal(grid.state.elements,arrayOrig.elements);equal(arrayDoc,arrayOrig);
for(const e of grid.state.markFacesV74.side.elements)checkInside(e);near(grid.stepX,rc.bounds.w+6);near(grid.stepY,rc.bounds.h+7);
const reserved=structuredClone(arrayDoc);reserved.markFacesV74.side.elements=[shape('hidden-obstacle',60,60,60,12,90,{hidden:true,locked:true})];const blocked=repeatContextV93(reserved,['rotate-shape']);reject(()=>repeatPlanV93(blocked,{mode:'copy',target:'side',position:'exact',rows:1,cols:1,x:82,y:36,makeId:()=>String(++serial)}),/相交/);
report('Actual V68 move/snap/align/distribute/duplicate, V82 key and guide, V83 cross-document paste, V91 fixed and auto safe spacing, V93 cross-face repeated rotations and hidden rotated collision all validated');
const proof=doc([shape('native-outline',35,35,70,22,37),icon('native-up','up',130,28,40,38,-90),icon('native-private',PERSONAL_HANDLING_TYPE_V96,210,38,45,33,133,{personalHandlingV96:privateRecord}),...grid.state.markFacesV74.side.elements.map(e=>({...e,y:e.y+62,x:e.x+15})).filter(e=>markBoundsInsideV99(markSafeBoundsV99(e),board))]);
ok(validateMarkDocumentV67(proof));
writeFileSync(out+'/native.svg',buildMarkSvgV67(proof));writeFileSync(out+'/native.pdf',buildMarkPdfV67(proof));writeFileSync(out+'/synthetic-project.json',JSON.stringify(proof,null,2));
const side=switchMarkFaceV74(grid.state,'side',setMarkArtboardV67);ok(buildMarkSvgV67(side).includes('rotate(45'));ok(Buffer.from(buildMarkPdfV67(side)).subarray(0,4).toString()==='%PDF');
report('Actual standalone SVG/PDF native proof plus independent side-face grid export on synthetic vectors only');
writeFileSync(out+'/report.json',JSON.stringify({checks,inkSamples,maxNumericalComparisonsErrorIncludingGridRounding:maxError,cacheMilliseconds,cacheQueries:7500,cases:lines,syntheticOnly:true},null,2));
console.log('PASS R18 mark transform geometry + real spatial operations',checks,'checks');
