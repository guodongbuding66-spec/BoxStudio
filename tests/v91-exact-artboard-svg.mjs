import assert from 'node:assert/strict';
import {parseSvgMark,materializeSvgMarkElement} from '../src/svgMark.js';
import {exactFillOnlyV91} from '../src/exactArtboardSvgV91.js';
import {continuousVectorV84} from '../src/boxEditingV84.js';
import {buildNativeSvgV20Layer} from '../src/nativeSvgV20.js';
import {materializeCrossPanelArtworkElement} from '../src/crossPanelArtwork.js';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {defaultWindowV89} from '../src/physicalWindowV89.js';
import {buildSingleArtworkSvgV86} from '../src/imposedArtworkV86.js';
import {defaultState} from '../src/model.js';
let checks=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++},ok=(a,m)=>{assert.ok(a,m);checks++},throws=(f,r)=>{assert.throws(f,r);checks++};
const structure=defaultsForTemplate('sleeve-carton');structure.windowV89=defaultWindowV89(generateGeometry(structure));const geo=generateGeometry(structure),p=geo.panelMap.front,back=geo.panelMap.back,S={...structuredClone(defaultState),structure,elements:[],hiddenGroups:{marks:false}};
const mk=(body,attrs='')=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+geo.width+'mm" height="'+geo.height+'mm" viewBox="0 0 '+geo.width+' '+geo.height+'" '+attrs+'>'+body+'</svg>';
const rect=(p,c)=>'<rect x="'+(p.x-8)+'" y="'+(p.y-8)+'" width="'+(p.w+16)+'" height="'+(p.h+16)+'" fill="'+c+'" stroke="none"/>';
const xml=mk(rect(p,'#257bd1')+rect(back,'#238c44')),s=continuousVectorV84(S,geo,xml,{name:'Authored bleed',makeId:()=> 'exact',exactArtboard:true}),el=s.elements[0],mark=el.svgMark;
eq([el.x,el.y,el.w,el.h],[0,0,geo.width,geo.height]);ok(exactFillOnlyV91(mark));eq(mark.exactArtboardV91.primitiveCount,2);eq(mark.appearance.primitives[0].points[0],[p.x-8,p.y-8]);eq(mark.appearance.primitives[1].points[2],[back.x+back.w+8,back.y+back.h+8]);
const native=buildNativeSvgV20Layer(s,geo);ok(native.body.includes('matrix(1 0 0 1 0 0)'));ok(!native.body.includes('<line '));eq(materializeSvgMarkElement({...el,type:'svg-symbol'}).length,0);
const frags=materializeCrossPanelArtworkElement(el,geo);ok(frags.length>0&&frags.every(e=>e.type==='production-polygon'));
const real=buildSingleArtworkSvgV86(s,{bleed:3});ok(real.svg.includes('matrix(1 0 0 1 0 0)'));ok(!real.svg.includes('<line '));ok(real.svg.includes('data-v91-window-outer-bleed'));
const old=continuousVectorV84(S,geo,xml,{name:'Prior fitted',makeId:()=> 'fit'});ok(!old.elements[0].svgMark.exactArtboardV91);ok(old.elements[0].x!==0||old.elements[0].w!==geo.width);ok(buildNativeSvgV20Layer(old,geo).body.includes('<line '),'prior generic crop and outline pipeline unchanged');
const poly=mk('<polygon points="20 20 55 30 35 45" fill="#ff0000" fill-opacity=".6"/>'),pv=parseSvgMark(poly,{preserveViewBox:{width:geo.width,height:geo.height}});ok(exactFillOnlyV91(pv));eq(pv.appearance.primitives[0].opacity,.6);eq(pv.appearance.primitives[0].points,[[20,20],[55,30],[35,45]]);
for(const bad of [xml.replace('width="'+geo.width+'mm"','width="'+geo.width+'"'),xml.replace('width="'+geo.width+'mm"','width="10mm"'),xml.replace('viewBox="0 0','viewBox="2 0'),xml.replace('stroke="none"','stroke="#111"'),
 mk('<rect width="10" height="10" fill="#123456" rx="2"/>'),mk('<rect width="10" height="10" fill="url(#a)"/>'),mk('<g transform="translate(1 2)"><rect width="10" height="10" fill="#123456"/></g>'),mk('<text x="5" y="5">not supported</text>'),
 mk('<rect x="-3" width="10" height="10" fill="#123456"/>'),mk('<polygon points="20 20 55 45 20 45 55 20" fill="#123456"/>'),mk('<rect width="10" height="10" fill="#123456" onload="oops"/>'),mk('<rect width="10" height="10" fill="#123456"/>','style="display:none"'),
 mk('<image href="https://example.invalid/a.png" width="10" height="10"/>'),mk('<rect width="10" height="10" fill="#123456" width="30"/>')])throws(()=>parseSvgMark(bad,{preserveViewBox:{width:geo.width,height:geo.height}}),/SVG|毫米原版/);
for(const change of [q=>q.width++,q=>q.exactArtboardV91.primitiveCount++,q=>q.appearance.primitives[0].fill={type:'gradient',id:'x'},q=>q.appearance.primitives[0].clipId='x',q=>q.appearance.primitives[0].stroke='#111',q=>q.appearance.primitives[0].points[0][0]++,q=>q.lines[0].x1++,q=>q.sourceViewBox[0]=1,q=>q.exactArtboardV91.viewBox[0]=1]){
 const forged=structuredClone(s);change(forged.elements[0].svgMark);ok(!exactFillOnlyV91(forged.elements[0].svgMark));ok(materializeSvgMarkElement(forged.elements[0]).length>0,'malformed marker never suppresses outline fallback');throws(()=>buildSingleArtworkSvgV86(forged,{bleed:3}),/毫米原版/);
}
eq(s.elements[0].svgMark,mark);
console.log('PASS V91 exact 1:1 full-artboard SVG:',checks,'checks; explicit millimetre registration, no inferred strokes, persisted marker geometry validation, unsafe/unsupported source blocked, default fit unchanged');
