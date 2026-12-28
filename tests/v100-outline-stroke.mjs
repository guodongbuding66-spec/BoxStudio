import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {makeMarkOutlineStrokeV100,markOutlineStrokeV100,markOutlineEligibleV100,markHasPhysicalBoundsV100} from '../src/markOutlineV100.js';
import {markSafeBoundsV99,markRotatedBoundsV99,markRotatedCornersV99,markBoundsInsideV99} from '../src/markTransformV99.js';
import {createMarkDocumentV67,setMarkArtboardV67,validateMarkDocumentV67,parseMarkDocumentV67,patchStandaloneElementV67,duplicateStandaloneElementV67,buildMarkSvgV67,buildMarkPdfV67,markPreflightV67,insertStandaloneMarkV67} from '../src/standaloneMarksV67.js';
import {boundedMarkMoveV68,moveMarkSelectionV68,alignMarkSelectionV68,distributeMarkSelectionV68,duplicateMarkSelectionV68} from '../src/standaloneLayoutV68.js';
import {resizeStandaloneMarkV69} from '../src/standaloneTransformV69.js';
import {captureMarkClipboardV83,pasteMarkClipboardV83} from '../src/markEditingV83.js';
import {alignToKeyV82} from '../src/snapPlacementV82.js';
import {spacingContextV91,spacingPlanV91} from '../src/precisionSpacingV91.js';
import {repeatContextV93,repeatPlanV93,repeatBoundsV93} from '../src/repeatGridV93.js';
import {syncMarkFacesV74,switchMarkFaceV74} from '../src/markFacesV74.js';
import {generatedCodeChecksV72,insertGeneratedCodeV72} from '../src/codeGeneratorV72.js';
import {barcodeChecksV70} from '../src/barcodeGroupV70.js';
const out='artifacts/v100-outline-stroke';mkdirSync(out,{recursive:true});
let checks=0;const cases=[],metrics=[],eq=(a,b)=>{assert.deepEqual(a,b);checks++},ok=(v,m)=>{assert.ok(v,m);checks++},near=(a,b,t=1e-8)=>{assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);checks++},bad=(f,re)=>{assert.throws(f,re);checks++},note=s=>{cases.push(s);console.log('CHECK',s);};
const shape=(id,x=40,y=42,w=40,h=16,r=0,width=null,extra={})=>({id,type:'shape',group:'marks',panelId:'label',x,y,w,h,r,...(width===null?{}:{outlineStrokeV100:makeMarkOutlineStrokeV100(width)}),...extra});
const doc=(els,w=120,h=100)=>{let d=setMarkArtboardV67(createMarkDocumentV67('blank'),w,h);d.projectName='Synthetic outline R19 compatibility';d.projectId='r19-synthetic-outline';d.selectedId=els[0]?.id||'';d.elements=structuredClone(els);return d;};
const legacy=doc([shape('outline')]);
const hashes={
 '0-svg':'69caec98aa5b919ab6acd25dc77b7489438f5126c4deb90df808021095b427fd','0-pdf':'6890dbd2ac31b1602bcb5788a6e2c34cab923256bdf6f12df69056921a47bb01',
 '0.1-svg':'509181acf0dfa365e0589685c2fb0c04f4e3baf539c7d75c2873e36d2029b5be','0.1-pdf':'7f3ee47670b920f3d56b4e540f418365a1aa7ec037598230dbb67a7026256986',
 '37-svg':'76058fef27262e1b61d09148402087ac2ddedc534872d41a7543f8ca4fa5fd6f','37-pdf':'888ea131eea5af310407c1caf91e639598cf58a279022db475256484cd00cdad',
 '360-svg':'69caec98aa5b919ab6acd25dc77b7489438f5126c4deb90df808021095b427fd','360-pdf':'6890dbd2ac31b1602bcb5788a6e2c34cab923256bdf6f12df69056921a47bb01',
 '-90-svg':'725dbaa337c564f9da85dfda94975e5167fbc2f9255a3d4333c4ef36f026657d','-90-pdf':'54f8ad49eef0efe5383629e9372ee737ffcdb3e3b5068d2ad4b90c822c92b284'
};
const hash=v=>createHash('sha256').update(v).digest('hex');
const draw=(d)=>({svg:buildMarkSvgV67(d),pdf:Buffer.from(buildMarkPdfV67(d))});
const pdfW=pdf=>Number(pdf.toString('latin1').match(/([\d.]+) w(?: |\n)/g)?.at(-1)?.split(' ')[0]);
for(const angle of [0,.1,37,360,-90]){
 const d=patchStandaloneElementV67(legacy,'outline',{r:angle}),raw=JSON.stringify(d),proof=draw(d);
 for(const [type,v] of Object.entries(proof)){eq(hash(v),hashes[angle+'-'+type]);}
 ok(!Object.hasOwn(d.elements[0],'outlineStrokeV100'));eq(JSON.stringify(d),raw);
 eq(pdfW(proof.pdf),angle===0||angle===360?.6:1.70079);
 if(angle===0||angle===.1){writeFileSync(out+'/legacy-'+angle+'.svg',proof.svg);writeFileSync(out+'/legacy-'+angle+'.pdf',proof.pdf);}
 for(const widthMm of [.1,.6,1.23,3]){
  const normalized=patchStandaloneElementV67(d,'outline',{outlineStrokeV100:makeMarkOutlineStrokeV100(widthMm)}),s=normalized.elements[0],p=draw(normalized);
  eq(s.r,angle===360?0:angle);eq(markOutlineStrokeV100(s).widthMm,widthMm);ok(markHasPhysicalBoundsV100(s));ok(markOutlineEligibleV100(s));eq(s.w,40);eq(s.h,16);
  near(pdfW(p.pdf),widthMm*72/25.4,1e-5);eq(Number(p.svg.match(/stroke-width="([^"]+)"/)[1]),widthMm);
  eq(JSON.stringify(d),raw);eq(parseMarkDocumentV67(JSON.stringify(normalized)).elements[0],s);
  const b=markSafeBoundsV99(s),r=s.r*Math.PI/180,halfX=(s.w+widthMm)/2*Math.abs(Math.cos(r))+(s.h+widthMm)/2*Math.abs(Math.sin(r)),halfY=(s.w+widthMm)/2*Math.abs(Math.sin(r))+(s.h+widthMm)/2*Math.abs(Math.cos(r));
  near(b.x,s.x+s.w/2-halfX);near(b.y,s.y+s.h/2-halfY);near(b.w,2*halfX);near(b.h,2*halfY);ok(markBoundsInsideV99(b,normalized.artboard));
  if(widthMm===1.23||widthMm===.6&&angle===37||widthMm===3&&angle===37){
   const key='physical-'+widthMm+'-'+angle;writeFileSync(out+'/'+key+'.svg',p.svg);writeFileSync(out+'/'+key+'.pdf',p.pdf);metrics.push({key,angle:s.r,widthMm,element:s,svgSha256:hash(p.svg),pdfSha256:hash(p.pdf),pdfLineWidthPt:pdfW(p.pdf),bounds:b});
  }
 }
}
eq(metrics.find(m=>m.key==='physical-1.23-0').svgSha256,metrics.find(m=>m.key==='physical-1.23-360').svgSha256);
eq(metrics.find(m=>m.key==='physical-1.23-0').pdfSha256,metrics.find(m=>m.key==='physical-1.23-360').pdfSha256);
note('Actual pre-edit R18 frozen SHA-256 SVG/PDF at 0/.1/37/360/-90 unchanged; opted-in .1/.6/1.23/3 mm same native stroke at every angle, actual 360 canonical byte-exact with 0; old mismatch consciously preserved');
eq(markOutlineStrokeV100(legacy.elements[0]),null);eq(markHasPhysicalBoundsV100(legacy.elements[0]),false);
for(const v of [0,.09,3.01,1.234,Infinity,NaN,'0.6',null])bad(()=>makeMarkOutlineStrokeV100(v),/描边/);
const canonical=makeMarkOutlineStrokeV100(.6);
for(const raw of [null,undefined,{},[],{schema:'other',widthMm:.6},{...canonical,widthMm:'0.6'},{...canonical,widthMm:.123},{...canonical,override:true}]){
 const d=doc([shape('spoof',40,42,40,16,0,null,{outlineStrokeV100:raw})]);bad(()=>validateMarkDocumentV67(d),/描边/);bad(()=>buildMarkSvgV67(d),/描边/);
}
for(const extra of [{type:'icon',icon:'up'},{type:'image',src:'data:image/png;base64,a'},{type:'text',template:'A',fontSize:4},{fill:'#ff0000'},{assetIdV74:'unverified'},{patternIdV76:'unverified'},{fillColor:'#abcdef'},{v61PanelFill:true},{opacity:.5},{strokeWidth:2},{panelId:'front'},{group:'artwork'},{w:2},{printFinishV79:{type:'foil'}}]){
 const e=shape('spoof',40,42,40,16,0,.6,extra);ok(!markOutlineEligibleV100(e));bad(()=>markOutlineStrokeV100(e),/描边/);bad(()=>validateMarkDocumentV67(doc([e])),/描边/);
}
const explicit=patchStandaloneElementV67(legacy,'outline',{outlineStrokeV100:canonical});bad(()=>patchStandaloneElementV67(explicit,'outline',{outlineStrokeV100:null}),/描边/);
bad(()=>patchStandaloneElementV67(explicit,'outline',{fillColor:'#aabbcc'}),/描边/);
const onEdge=doc([shape('edge',0,42,40,16,0)]);
ok(validateMarkDocumentV67(onEdge));bad(()=>patchStandaloneElementV67(onEdge,'edge',{outlineStrokeV100:canonical}),/超出/);
const hiddenInvalid=shape('hidden',0,42,40,16,0,3,{hidden:true,locked:true});bad(()=>validateMarkDocumentV67(doc([hiddenInvalid])),/超出/);
const edgeSide=syncMarkFacesV74(explicit);edgeSide.markFacesV74.side={artboard:{width:120,height:100},elements:[hiddenInvalid],selectedId:''};bad(()=>validateMarkDocumentV67(edgeSide),/超出/);
note('Marker invalid/null, spoofed unsupported type/property, out-of-board paint, hidden and inactive-face invalid records, implicit reversion all fail closed');
const wide=doc([shape('a',20,30,40,16,0,3),shape('b',100,40,32,20,0,1.2),shape('c',190,50,30,21,0,.8)],280,200),before=structuredClone(wide),ids=['a','b','c'];
const safeA=markSafeBoundsV99(wide.elements[0]);near(safeA.x,18.5);near(safeA.w,43);near(markRotatedBoundsV99(wide.elements[0]).x,20);
let moved=moveMarkSelectionV68(wide,ids,-999,-999);near(markSafeBoundsV99(moved.elements[0]).x,0);near(markSafeBoundsV99(moved.elements[0]).y,0);ok(validateMarkDocumentV67(moved));
let align=alignMarkSelectionV68(wide,['a'],'left',{target:'safe',margin:8});near(markSafeBoundsV99(align.elements[0]).x,8);
let key=alignToKeyV82(wide,ids,'middle','b');eq(key.elements[1],wide.elements[1]);near(key.elements[0].y+key.elements[0].h/2,key.elements[1].y+key.elements[1].h/2);
let dist=distributeMarkSelectionV68(wide,ids,'x');near(dist.elements[1].x-dist.elements[0].x-dist.elements[0].w,dist.elements[2].x-dist.elements[1].x-dist.elements[1].w);
let resized=resizeStandaloneMarkV69(wide,'a','nw',-999,-999);const oldCorner=markRotatedCornersV99(wide.elements[0]).se,newCorner=markRotatedCornersV99(resized.elements[0]).se;near(oldCorner.x,newCorner.x);near(oldCorner.y,newCorner.y);ok(markBoundsInsideV99(markSafeBoundsV99(resized.elements[0]),wide.artboard));eq(resized.elements[0].outlineStrokeV100.widthMm,3);
bad(()=>setMarkArtboardV67(wide,220,100),/超出/); // last stroke extends beyond 220
let dupe=duplicateMarkSelectionV68(wide,ids).state;eq(dupe.elements.slice(3).map(e=>e.outlineStrokeV100.widthMm),[3,1.2,.8]);
dupe=duplicateStandaloneElementV67(wide,'a');eq(dupe.elements.at(-1).outlineStrokeV100.widthMm,3);
let n=0;const clipboard=captureMarkClipboardV83(wide,ids),pasted=pasteMarkClipboardV83(doc([],280,200),clipboard,{offset:-999,makeId:()=>String(++n)}).state;
near(markSafeBoundsV99(pasted.elements[0]).x,0);eq(pasted.elements.map(e=>e.outlineStrokeV100.widthMm),[3,1.2,.8]);ok(validateMarkDocumentV67(pasted));
const filled=spacingPlanV91(spacingContextV91(wide,ids),{axis:'x',mode:'auto',range:'safe'});near(markSafeBoundsV99(filled.state.elements[0]).x,8);near(markSafeBoundsV99(filled.state.elements[2]).right,272);near(filled.gaps[0].after,filled.gaps[1].after);eq(wide,before);
let gridDoc=syncMarkFacesV74(doc([shape('a',20,25,24,14,0,3)],220,160));gridDoc.markFacesV74.side={artboard:{width:220,height:160},elements:[],selectedId:''};
let context=repeatContextV93(gridDoc,['a']);near(context.bounds.w,27);near(context.bounds.h,17);const grid=repeatPlanV93(context,{mode:'copy',target:'side',position:'center',rows:2,cols:3,gapX:6,gapY:7,makeId:()=>String(++n)});eq(grid.state.markFacesV74.side.elements.length,6);eq(grid.state.markFacesV74.side.elements.map(e=>e.outlineStrokeV100.widthMm),Array(6).fill(3));eq(grid.stepX,33);eq(grid.stepY,24);ok(buildMarkSvgV67(switchMarkFaceV74(grid.state,'side',setMarkArtboardV67)).includes('stroke-width="3"'));
const reserved=structuredClone(gridDoc);reserved.markFacesV74.side.elements=[shape('occupied',60,60,30,20,0,3,{hidden:true,locked:true})];bad(()=>repeatPlanV93(repeatContextV93(reserved,['a']),{mode:'copy',target:'side',position:'exact',rows:1,cols:1,x:91,y:70,makeId:()=>String(++n)}),/相交/);
note('Zero-angle explicit stroke preserved by actual V68/69/82/83/91/93 move, fixed-anchor resize, align, paste, duplicate, safe auto spacing, other-face array and hidden obstacle collision');
const code={...shape('qr',51,41,22,22),type:'generated-code',codeType:'qrcode',codeValue:'SYNTHETIC-R19',codeShowText:false};
const oldCodeDoc=doc([shape('edge',30,40,20,20),code]);eq(generatedCodeChecksV72(oldCodeDoc).filter(c=>c.code==='CODE_OVERLAP').length,0);
const newCodeDoc=patchStandaloneElementV67(oldCodeDoc,'edge',{outlineStrokeV100:makeMarkOutlineStrokeV100(3)});ok(generatedCodeChecksV72(newCodeDoc).some(c=>c.code==='CODE_OVERLAP'));ok(!markPreflightV67(newCodeDoc,{pdf:true}).ok);bad(()=>buildMarkPdfV67(newCodeDoc),/重叠/);
const fixed={...shape('fixed',81,40,200,64),type:'barcode-qr-group',barcodeType:'CODE39',barcodeValue:'ITEM-001',qrValue:'QR',lockAspect:true,preset:'200x64'};
const fOld=doc([shape('edge',60,45,20,20),fixed],320,200),fNew=patchStandaloneElementV67(fOld,'edge',{outlineStrokeV100:makeMarkOutlineStrokeV100(3)});
ok(barcodeChecksV70(fOld).some(c=>c.code==='BARCODE_OVERLAP'&&c.severity==='pass'));ok(barcodeChecksV70(fNew).some(c=>c.code==='BARCODE_OVERLAP'&&c.severity==='error'&&/重叠/.test(c.message)));
const spoofCode=structuredClone(oldCodeDoc);spoofCode.elements[0].outlineStrokeV100=null;
ok(generatedCodeChecksV72(spoofCode).some(c=>c.code==='CODE_OBSTACLE_INVALID_V100'));ok(!markPreflightV67(spoofCode,{pdf:true}).ok);
bad(()=>insertGeneratedCodeV72(spoofCode,{codeType:'qrcode',codeValue:'R19',w:25,h:25}),/描边/);
const spoofFixed=structuredClone(fOld);spoofFixed.elements[0].outlineStrokeV100=null;
ok(barcodeChecksV70(spoofFixed).some(c=>c.code==='BARCODE_OBSTACLE_INVALID_V100'&&c.severity==='error'));
ok(!markPreflightV67(spoofFixed,{pdf:true}).ok);
const obstacle=doc([shape('wide-obstacle',24,26,48,34,0,3)],200,160),original=structuredClone(obstacle),insert=insertStandaloneMarkV67(obstacle,'up').elements.at(-1),ob=markSafeBoundsV99(obstacle.elements[0]);
ok(insert.x+insert.w+3<=ob.x+1e-7||insert.x>=ob.right+3-1e-7||insert.y+insert.h+3<=ob.y+1e-7||insert.y>=ob.bottom+3-1e-7);eq(obstacle,original);
const placedCode=insertGeneratedCodeV72(obstacle,{codeType:'qrcode',codeValue:'R19-SYNTHETIC',w:25,h:25,codeShowText:false}).elements.at(-1);ok(placedCode.x+placedCode.w+2<=ob.x+1e-7||placedCode.x>=ob.right+2-1e-7||placedCode.y+placedCode.h+2<=ob.y+1e-7||placedCode.y>=ob.bottom+2-1e-7);
note('Fixed barcode and generated QR native keepout detect actual zero-angle 3mm stroke that old frame misses; automatic catalog and QR placement reserve true new paint boundary');
writeFileSync(out+'/report.json',JSON.stringify({checks,cases,metrics,frozenLegacyHashes:hashes,syntheticOnly:true},null,2));
console.log('PASS V100 EXPLICIT PHYSICAL OUTLINE STROKE',checks,'checks');
