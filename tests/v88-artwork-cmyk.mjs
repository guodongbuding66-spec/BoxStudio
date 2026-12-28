// Real LittleCMS WASM and actual registered native PDF, not formula simulation.
// System Ghostscript profile is optionally used locally; never distributed.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import {defaultState} from '../src/model.js';
import {openNetProject} from '../src/dielineBenchV82.js';
import {generateGeometry} from '../src/geometry.js';
import {registerFontV74} from '../src/fontSystemV74.js';
import {textStyleV76} from '../src/textLayoutV76.js';
import {createArtworkPathV86,pathCornerV86} from '../src/artworkPathV86.js';
import {buildSingleArtworkSvgV86,buildImposedArtworkV86} from '../src/imposedArtworkV86.js';
import {artworkPdfFromSvgV87} from '../src/artworkPdfV87.js';
import {artworkPdfFromSvgV88,buildSingleArtworkPdfV88,buildImposedArtworkPdfV88} from '../src/artworkPdfV88.js';
import {createCmykTransformV88,validateCmykProfileV88} from '../src/iccCmykV88.js';
import {zipCrcV74} from '../src/zipStoredV74.js';
const out='artifacts/v88-artwork-cmyk';await mkdir(out,{recursive:true});
const profile=await readFile('tests/fixtures/cmyk-v88-synthetic-test.icc'),opts={profileBytes:profile,profileName:'Synthetic test-only fixture',renderingIntent:'relative',blackPointCompensation:false},checkProfile=await validateCmykProfileV88(profile,opts.profileName,opts.renderingIntent);
assert.equal(checkProfile.profileSha256,'526b2cb67b6650a1b05770c32963ae06bdcf019f6d867f08c1ea29e2d01bcbe0');
const intents={};for(const [intent,bpc] of [['perceptual',false],['relative',false],['relative',true],['saturation',false],['absolute',false]]){const t=await createCmykTransformV88({...opts,renderingIntent:intent,blackPointCompensation:bpc});intents[intent+(bpc?'-bpc':'')]=t.report;assert.ok(t.color([.12,.55,.93]).every(v=>v>=0&&v<=1));t.dispose();}
assert.notDeepEqual(intents.perceptual.validationSamples,intents.relative.validationSamples);assert.notDeepEqual(intents.saturation.validationSamples,intents.relative.validationSamples);
await assert.rejects(()=>createCmykTransformV88({...opts,renderingIntent:'absolute',blackPointCompensation:true}),/黑点补偿/);
const truncated=profile.subarray(0,120),broken=new Uint8Array(profile);broken[36]=0;
await assert.rejects(()=>validateCmykProfileV88(truncated),/大小/);await assert.rejects(()=>validateCmykProfileV88(broken),/签名/);
const wrong=new Uint8Array(profile);wrong.set(new TextEncoder().encode('RGB '),16);await assert.rejects(()=>validateCmykProfileV88(wrong),/CMYK/);
const withoutSaturation=new Uint8Array(profile),v=new DataView(withoutSaturation.buffer);for(let i=0;i<v.getUint32(128);i++){const at=132+i*12;if(new TextDecoder().decode(withoutSaturation.subarray(at,at+4))==='B2A2')withoutSaturation.set(new TextEncoder().encode('xZZZ'),at);}await assert.rejects(()=>validateCmykProfileV88(withoutSaturation,'bad.icc','saturation'),/B2A2/);
const png=(w,h,alpha=false)=>{const chunk=(key,data)=>{const t=Buffer.from(key),a=Buffer.alloc(4),b=Buffer.alloc(4);a.writeUInt32BE(data.length);b.writeUInt32BE(zipCrcV74(Buffer.concat([t,data])));return Buffer.concat([a,t,data,b]);},header=Buffer.alloc(13);header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=6;const raw=Buffer.alloc(h*(1+w*4)),colors=[[255,148,22],[23,140,90],[24,55,230],[245,245,245]];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=y*(1+w*4)+1+x*4,i=(y<h/2?0:2)+(x<w/2?0:1);raw.set([...colors[i],alpha&&i===1?128:255],k);}return 'data:image/png;base64,'+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64');};
const font=await readFile('assets/fonts-v74/lato-400.ttf');registerFontV74('lato',400,font.buffer.slice(font.byteOffset,font.byteOffset+font.byteLength));
let s=openNetProject(defaultState,{width:80,height:60,faces:[{parent:'base',side:'right',depth:40},{parent:'base',side:'bottom',depth:30}]}),doc=s.dielineV38,g=generateGeometry(s.structure),base=g.panelMap.base,face1=g.panelMap['face-1'],face2=g.panelMap['face-2'];
const gradient=(id,panelId,x,y,w,h,type,stops)=>({id,type:'svg-symbol',group:'artwork',panelId,x,y,w,h,r:0,svgMark:{width:10,height:10,lines:[],appearance:{primitives:[{kind:'polygon',points:[[0,0],[10,0],[10,10],[0,10]],fill:{type:'gradient',id:'grad'},opacity:1}],gradients:{grad:{type,units:'objectBoundingBox',...(type==='linear'?{x1:'0%',y1:'0%',x2:'100%',y2:'0%'}:{cx:'50%',cy:'50%',r:'50%',fx:'50%',fy:'50%'}),stops:stops.map(([offset,color,opacity=1])=>({offset,color,opacity}))}},clips:{},masks:{}}}});
const linearStops=[[0,'#e92525'],[.45,'#3155be'],[1,'#21a765']],radialStops=[[0,'#ffe17a'],[1,'#7735b4']];
s.elements=[
 {id:'red-polygon',type:'production-polygon',group:'artwork',panelId:'base',points:[[5,5],[26,5],[26,20],[5,20]],fillColor:'#dd2030',zIndex:0},
 {id:'blue-rect',type:'shape',group:'artwork',panelId:'base',x:33,y:5,w:20,h:15,r:0,fill:'#204ddb',zIndex:1},
 {id:'ink-text',type:'text',group:'artwork',panelId:'base',x:4,y:26,w:36,h:12,r:0,fontSize:5,template:'CMYK',fontIdV74:'lato',fontWeightV79:400,bold:false,textStyleV76:textStyleV76({color:'#15283d'}),zIndex:2},
 {id:'opaque-png',type:'image',group:'artwork',panelId:'face-1',x:5,y:10,w:30,h:30,r:0,src:png(240,240),mime:'image/png',pixelWidth:240,pixelHeight:240,fit:'contain',opacity:1,zIndex:1},
 gradient('linear-gradient','base',5,44,65,11,'linear',linearStops),gradient('radial-gradient','face-2',8,5,30,20,'radial',radialStops)
];
s=createArtworkPathV86(s,g,'base',[pathCornerV86([60,5]),pathCornerV86([75,5]),{kind:'smooth',p:[68,19],in:[75,19],out:[61,19]}],{closed:true,id:'native-green',style:{fill:'#239e55',stroke:'#175f3a',strokeWidth:.4}});
const before=structuredClone(s),single=buildSingleArtworkSvgV86(s,{doc}),pdf=await artworkPdfFromSvgV88(single,opts);
assert.equal(pdf.report.colorSpace,'CMYK');assert.equal(pdf.report.colorMode,'cmyk');assert.equal(pdf.report.profileSha256,checkProfile.profileSha256);assert.equal(pdf.report.iccBased,true);assert.equal(pdf.report.pdfX,false);assert.equal(pdf.report.outputIntent,false);
assert.equal(pdf.report.objects.length,s.elements.length);assert.equal(pdf.report.colorConversionStats.gradientFunctions,3);assert.ok(pdf.report.colorConversionStats.maxGradientInterpolationErrorInkPct<=.25);assert.equal(pdf.report.colorConversionStats.convertedImagePixels,240*240);assert.equal(pdf.report.resources.uniqueImages[0].colorSpace,'ICCBased CMYK');assert.equal(pdf.report.resources.uniqueImages[0].convertedBytes,240*240*4);assert.equal(pdf.report.resources.uniqueImages[0].softMask,false);
await writeFile(out+'/single-cmyk.pdf',pdf.bytes);await writeFile(out+'/single-rgb.svg',single.svg);await writeFile(out+'/single-report.json',JSON.stringify(pdf.report,null,2));
const rgb=await artworkPdfFromSvgV87(single);await writeFile(out+'/single-rgb.pdf',rgb.bytes);
const settings={width:190,height:300,margin:5,gripper:3,bleed:1,gap:2,orientation:'rotate',quantity:500,method:'rectangular'},sheet=buildImposedArtworkV86(s,doc,settings,{actualBleed:0});
const imposed=await artworkPdfFromSvgV88(sheet,opts);assert.ok(sheet.plan.count>=2&&sheet.plan.placements.every(p=>p.rotation===90));assert.deepEqual(imposed.report.placements.map(p=>p.matrix),sheet.plan.placements.map(p=>p.matrix));assert.equal(imposed.report.resources.formInstances,sheet.plan.count);assert.equal(imposed.report.colorConversionStats.convertedImagePixels,240*240);
await writeFile(out+'/rotated-cmyk.pdf',imposed.bytes);await writeFile(out+'/rotated-rgb.svg',sheet.svg);await writeFile(out+'/rotated-proof.svg',sheet.proof);await writeFile(out+'/rotated-report.json',JSON.stringify(imposed.report,null,2));
const direct=await buildSingleArtworkPdfV88(s,{doc,...opts});assert.equal(direct.report.profileSha256,pdf.report.profileSha256);
const directImposed=await buildImposedArtworkPdfV88(s,doc,settings,opts);assert.deepEqual(directImposed.report.placements,imposed.report.placements);assert.deepEqual(s,before);
for(const [label,change] of [
 ['alpha PNG',x=>x.elements.find(e=>e.id==='opaque-png').src=png(240,240,true)],
 ['image opacity',x=>x.elements.find(e=>e.id==='opaque-png').opacity=.75],
 ['gradient alpha',x=>x.elements.find(e=>e.id==='linear-gradient').svgMark.appearance.gradients.grad.stops[0].opacity=.5]
]){const x=structuredClone(s);change(x);const src=buildSingleArtworkSvgV86(x,{doc});await assert.rejects(()=>artworkPdfFromSvgV88(src,opts),e=>e.code==='ARTWORK_CMYK_BLOCKED'&&e.message.includes('透明'),label);assert.ok((await artworkPdfFromSvgV87(src)).bytes.length>1000,label+' RGB unaffected');}
const samples=[
 {id:'red',x:base.x+14,y:base.y+12,rgb:[221,32,48]},
 {id:'blue',x:base.x+43,y:base.y+12,rgb:[32,77,219]},
 {id:'green',x:base.x+68,y:base.y+10,rgb:[35,158,85]},
 {id:'image orange',x:face1.x+10,y:face1.y+17,rgb:[255,148,22]},
 {id:'image green',x:face1.x+25,y:face1.y+17,rgb:[23,140,90]},
 {id:'image blue',x:face1.x+10,y:face1.y+32,rgb:[24,55,230]},
 {id:'image white',x:face1.x+25,y:face1.y+32,rgb:[245,245,245]},
 {id:'blank',x:1,y:1,blank:true}
];
const fixture={profileSha256:checkProfile.profileSha256,intents,samples,gradientStops:{linear:linearStops,radial:radialStops},imageColors:[[255,148,22],[23,140,90],[24,55,230],[245,245,245]],placements:imposed.report.placements};
await writeFile(out+'/fixture-report.json',JSON.stringify(fixture,null,2));
// The OS profile is a real print ICC, used for local verification only.
// No output containing third-party profile bytes is saved in artifacts.
const systemPath='/usr/share/color/icc/ghostscript/default_cmyk.icc';let systemReport=null;
try{await stat(systemPath);const real=await readFile(systemPath),sys=await artworkPdfFromSvgV88(single,{profileBytes:real,profileName:'OS Ghostscript default CMYK (local verification only)',renderingIntent:'relative',blackPointCompensation:true});systemReport={...sys.report,localSystemProfile:true,evidenceFileNotForDistribution:true};await writeFile('/tmp/boxstudio-v88-system-cmyk-proof.pdf',sys.bytes);await writeFile(out+'/system-icc-report.json',JSON.stringify(systemReport,null,2));}catch(e){if(e.code!=='ENOENT')throw e;console.log('Optional real OS CMYK profile absent; synthetic fixture remains tested.');}
console.log('PASS actual ICCBased CMYK PDF, 4 intents, BPC, native paths, four-channel PNG, LCMS sampled gradients, verified rigid sheet, alpha rejection with RGB available',pdf.report.colorConversionStats,systemReport?.profileSha256);
