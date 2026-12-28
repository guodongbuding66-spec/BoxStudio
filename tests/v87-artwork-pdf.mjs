import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import {defaultState} from '../src/model.js';
import {openNetProject} from '../src/dielineBenchV82.js';
import {generateGeometry} from '../src/geometry.js';
import {continuousColorV84} from '../src/boxEditingV84.js';
import {registerFontV74} from '../src/fontSystemV74.js';
import {textStyleV76} from '../src/textLayoutV76.js';
import {createArtworkPathV86,pathCornerV86} from '../src/artworkPathV86.js';
import {createArtworkV74} from '../src/artworkLibraryV74.js';
import {PATTERN_CATALOG_V76,createPatternV76} from '../src/patternLibraryV76.js';
import {buildArtworkSourceV86,buildSingleArtworkSvgV86,buildImposedArtworkV86} from '../src/imposedArtworkV86.js';
import {artworkPdfFromSvgV87,buildSingleArtworkPdfV87,buildImposedArtworkPdfV87} from '../src/artworkPdfV87.js';
import {parsePathV87,pathPdfV87,parseInkXmlV87} from '../src/artworkPdfGeometryV87.js';
import {decodePdfImageV87} from '../src/artworkPdfImagesV87.js';
import {zipCrcV74} from '../src/zipStoredV74.js';
const out='artifacts/v87-artwork-pdf';await mkdir(out,{recursive:true});
const png=(w,h)=>{const chunk=(name,data)=>{const head=Buffer.alloc(4),t=Buffer.from(name);head.writeUInt32BE(data.length);const tail=Buffer.alloc(4);tail.writeUInt32BE(zipCrcV74(Buffer.concat([t,data])));return Buffer.concat([head,t,data,tail]);},header=Buffer.alloc(13);header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=6;const raw=Buffer.alloc(h*(1+w*4));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*(1+w*4)+1+x*4;raw[i]=y<h/2?255:15;raw[i+1]=120;raw[i+2]=y<h/2?30:230;raw[i+3]=x<w/3?0:x<w*2/3?128:255;}return 'data:image/png;base64,'+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64');};
const font=await readFile('assets/fonts-v74/lato-400.ttf');registerFontV74('lato',400,font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength));
const state=openNetProject(defaultState,{width:30,height:30,faces:[{parent:'base',side:'right',depth:70},{parent:'base',side:'bottom',depth:70}]}),doc=state.dielineV38,geo=generateGeometry(state.structure);
const img=png(180,180),decoded=await decodePdfImageV87(img);assert.equal(decoded.mode,'png-exact-8bit');assert.equal(decoded.alpha[0],0);assert.equal(decoded.alpha[80],128);assert.equal(decoded.alpha[160],255);assert.deepEqual([...decoded.rgb.slice(0,3)],[255,120,30]);assert.deepEqual([...decoded.rgb.slice(-3)],[15,120,230]);
const art=createArtworkV74('brand-module',{...geo.panelMap['face-1'],h:40},{color:'#746523'});Object.assign(art,{id:'native-asset',x:48,y:3,w:17,h:17});
const pattern=createPatternV76(PATTERN_CATALOG_V76[0].id,geo.panelMap['face-2'],{tileSize:9,color:'#186fe2',background:'transparent'});Object.assign(pattern,{id:'native-pattern',x:3,y:40,w:24,h:21});
state.elements=[
 {id:'red-polygon',type:'production-polygon',group:'artwork',panelId:'base',points:[[-1,-1],[12,-1],[12,10],[-1,10]],fillColor:'#e32131',zIndex:0},
 {id:'legacy-blue',type:'shape',group:'artwork',panelId:'base',x:15,y:3,w:10,h:10,r:0,fill:'#152fbd',zIndex:1},
 {id:'rich-text',type:'text',group:'artwork',panelId:'base',x:3,y:15,w:23,h:10,r:0,fontSize:4,template:'BOX',fontIdV74:'lato',fontWeightV79:400,bold:false,textStyleV76:textStyleV76({color:'#112233'}),textRunsV77:[{start:1,end:2,fontId:'lato',fontWeightV79:400,fontSize:4,color:'#d72483',bold:false,italic:false,strike:false,underline:false}],zIndex:2},
 {id:'purple-under',type:'production-polygon',group:'artwork',panelId:'face-1',points:[[5,4],[29,4],[29,28],[5,28]],fillColor:'#8245a7',zIndex:0},
 {id:'png-alpha',type:'image',group:'artwork',panelId:'face-1',x:7,y:6,w:20,h:20,r:0,src:img,mime:'image/png',pixelWidth:180,pixelHeight:180,fit:'contain',opacity:1,zIndex:1},
 {id:'icon',type:'icon',group:'artwork',panelId:'face-1',x:31,y:5,w:15,h:15,r:0,icon:'fragile',zIndex:2},
 art,pattern,
 {id:'gradient-symbol',type:'svg-symbol',group:'artwork',panelId:'face-2',x:3,y:22,w:22,h:14,r:0,svgMark:{width:10,height:10,lines:[],appearance:{primitives:[{kind:'polygon',points:[[0,0],[10,0],[10,10],[0,10]],fill:{type:'gradient',id:'linear'},opacity:1}],gradients:{linear:{type:'linear',units:'objectBoundingBox',x1:'0%',y1:'0%',x2:'100%',y2:'0%',stops:[{offset:0,color:'#FF9014',opacity:0},{offset:1,color:'#3769C4',opacity:1}]}},clips:{},masks:{}}},zIndex:1}
];
const s=createArtworkPathV86(state,geo,'face-2',[pathCornerV86([4,4]),{kind:'smooth',p:[12,14],in:[8,12],out:[16,16]},pathCornerV86([25,4])],{id:'native-cubic',closed:true,style:{fill:'#30A867',stroke:'#145534',strokeWidth:.5}});
const snapshot=structuredClone(s),single=buildSingleArtworkSvgV86(s,{doc,bleed:0}),pdf=await artworkPdfFromSvgV87(single);
assert.equal(pdf.report.objects.length,s.elements.length);assert.equal(pdf.report.inkOnly,true);assert.equal(pdf.report.pdfX,false);assert.equal(pdf.report.resources.uniqueImages.length,1);assert.equal(pdf.report.resources.uniqueImages[0].softMask,true);assert.equal(pdf.report.resources.gradients,1);assert.ok(pdf.report.resources.cubicSegments>5);assert.equal(pdf.report.resources.formInstances,1);
assert.ok(new TextDecoder().decode(pdf.bytes).includes('/SMask'));await writeFile(out+'/single.pdf',pdf.bytes);await writeFile(out+'/single.svg',single.svg);await writeFile(out+'/single-report.json',JSON.stringify(pdf.report,null,2));
const settings={width:160,height:160,margin:5,gripper:3,bleed:1,gap:2,orientation:'rotate',quantity:1000,method:'contour'},imposed=buildImposedArtworkV86(s,doc,settings,{actualBleed:1}),res=await artworkPdfFromSvgV87(imposed);
assert.equal(res.report.resources.formInstances,imposed.plan.count);assert.ok(res.report.placements.every(p=>p.rotation===90));assert.deepEqual(res.report.placements.map(p=>p.matrix),imposed.plan.placements.map(p=>p.matrix));assert.equal(res.report.resources.uniqueImages.length,1);await writeFile(out+'/rotated.pdf',res.bytes);await writeFile(out+'/rotated.svg',imposed.svg);await writeFile(out+'/rotated-proof.svg',imposed.proof);await writeFile(out+'/rotated-report.json',JSON.stringify(res.report,null,2));
const direct=await buildSingleArtworkPdfV87(s,{doc,bleed:0});assert.equal(direct.report.objects.length,s.elements.length);
const directSheet=await buildImposedArtworkPdfV87(s,doc,settings,{actualBleed:1});assert.deepEqual(directSheet.report.placements,res.report.placements);
assert.deepEqual(s,snapshot);
const code=structuredClone(defaultState);code.elements=[{id:'combo',type:'barcode-qr-group',group:'marks',panelId:'front',x:15,y:15,w:250,h:80,r:0,barcodeValue:'ABC123',qrValue:'BOX123',barcodeType:'CODE39',lockAspect:true}];const codeGeo=generateGeometry(code.structure),codePanel=codeGeo.panelMap.front,codeSvg=buildSingleArtworkSvgV86(code),codePdf=await artworkPdfFromSvgV87(codeSvg);assert.ok(codePdf.report.resources.vectors>25);assert.ok(codeSvg.svg.includes('data-v86-code-label="lato-outlined"'));await writeFile(out+'/barcode.pdf',codePdf.bytes);await writeFile(out+'/barcode.svg',codeSvg.svg);await writeFile(out+'/barcode-region.json',JSON.stringify({x:codePanel.x+15,y:codePanel.y+15,w:250,h:80,expected:['ABC123','BOX123']}));
await assert.rejects(()=>buildImposedArtworkPdfV87(s,doc,settings,{actualBleed:1,separateFinishes:true}),/工艺分离/);
const jpg=await readFile('assets/packaging-v80/photos/photo-v80-11926930.jpg'),jpgSrc='data:image/jpeg;base64,'+jpg.toString('base64'),j=await decodePdfImageV87(jpgSrc);assert.equal(j.mode,'jpeg-original-dct');assert.deepEqual([...j.dct],[...jpg]);
let cross=continuousColorV84({...structuredClone(s),elements:[]},geo,'#dae1ef',{makeId:()=> 'cross-panel-fill'});cross.elements.push({id:'jpeg-photo',type:'image',group:'artwork',panelId:'face-1',x:10,y:7,w:24,h:15,r:18,src:jpgSrc,mime:'image/jpeg',pixelWidth:j.width,pixelHeight:j.height,fit:'cover',opacity:.78,zIndex:1},
{id:'radial-mask',type:'svg-symbol',group:'artwork',panelId:'face-2',x:4,y:12,w:22,h:21,r:0,svgMark:{width:10,height:10,lines:[],appearance:{primitives:[{kind:'polygon',points:[[0,0],[10,0],[10,10],[0,10]],fill:{type:'gradient',id:'radial'},maskId:'whiteWindow',opacity:1}],gradients:{radial:{type:'radial',units:'objectBoundingBox',cx:'50%',cy:'50%',r:'50%',fx:'40%',fy:'45%',stops:[{offset:0,color:'#ee7025',opacity:1},{offset:1,color:'#5250a8',opacity:1}]}},clips:{},masks:{whiteWindow:[[[1,1],[9,1],[9,9],[1,9]]]}}},zIndex:2});
const crossSvg=buildSingleArtworkSvgV86(cross,{doc}),crossPdf=await artworkPdfFromSvgV87(crossSvg);assert.equal(crossPdf.report.objects.length,3);assert.equal(crossPdf.report.resources.gradients,1);assert.equal(crossPdf.report.resources.uniqueImages[0].mode,'jpeg-original-dct');assert.ok(Buffer.from(crossPdf.bytes).includes(jpg),'exact original DCT JPEG bytes embedded, not re-encoded');await writeFile(out+'/cross-jpeg.svg',crossSvg.svg);await writeFile(out+'/cross-jpeg.pdf',crossPdf.bytes);await writeFile(out+'/cross-jpeg-report.json',JSON.stringify(crossPdf.report,null,2));


await assert.rejects(()=>artworkPdfFromSvgV87({...single,svg:single.svg.replace('data-boxstudio-layer="print-artwork-only"','data-boxstudio-layer="proof"')}),e=>e.code==='ARTWORK_PDF_BLOCKED');
await assert.rejects(()=>artworkPdfFromSvgV87({...single,svg:single.svg.replace('</svg>','<rect width="10" height="10" fill="#fff"/></svg>')}),/单张图文/);
await assert.rejects(()=>artworkPdfFromSvgV87({...single,svg:single.svg.replace('v86-source-artwork"','v86-source-artwork" opacity=".5"')}),/整体透明度/);
await assert.rejects(()=>artworkPdfFromSvgV87({...imposed,svg:imposed.svg.replace('data-rotation="90"','data-rotation="0"')}),/矩阵/);
await assert.rejects(()=>artworkPdfFromSvgV87({...imposed,plan:{...imposed.plan,placements:imposed.plan.placements.map(p=>({...p,matrix:[1,0,0,1,0,0]}))}}),/矩阵/);
assert.throws(()=>parseInkXmlV87('<svg><script /></svg><svg/>'),/根元素/);
assert.ok(pathPdfV87(parsePathV87('M0 0h10v10h-10z M2 2Q3 5 5 2Z')).includes(' c'));
await writeFile(out+'/results.json',JSON.stringify({status:'PASS',single:pdf.report.resources,rotated:res.report.resources,placements:res.report.placements,geo:geo.panels.map(p=>({id:p.id,x:p.x,y:p.y,w:p.w,h:p.h}))},null,2));
console.log('PASS V87 registered native PDF: actual vector/text/pattern/asset/gradient/image softmask; exact 90° form reuse, fail closed and source not mutated');
