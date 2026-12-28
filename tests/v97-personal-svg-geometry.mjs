import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {personalSvgGeometryV97 as G,personalSvgAffineV97 as AFF,PERSONAL_SVG_ARC_ERROR_V97 as TOL,PERSONAL_SVG_TAGS_V97,PERSONAL_SVG_GEOMETRY_ATTRS_V97} from '../src/personalSvgGeometryV97.js';
import {parsePathV87,pathBoundsV87,transformPointV87,parseTransformV87} from '../src/artworkPdfGeometryV87.js';
const out='artifacts/v97-svg-geometry';await mkdir(out,{recursive:true});let checks=0,samples=0,observed=0,reported=0,maxOperations=0;
const ok=(x,m)=>{assert.ok(x,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;},no=(fn,m)=>{assert.throws(fn,e=>e?.code==='PERSONAL_SVG_GEOMETRY_BLOCKED_V97',m);checks++;};
const close=(a,b,tol=1e-9,m='')=>ok(Math.abs(a-b)<=tol,m+': '+a+' != '+b);
const opt={normalizationScale:100},path=(d,o=opt)=>G('path',{d},o);
eq(PERSONAL_SVG_TAGS_V97,['path','rect','circle','ellipse','line','polyline','polygon']);
eq(PERSONAL_SVG_GEOMETRY_ATTRS_V97.rect,['x','y','width','height','rx','ry']);
for(const d of [
 'M 10 20 H 30 V 40 L 20 50 z','m10 20 h20 v30 l-10-5 z m30 10 8 7 6 -5 Z',
 'M2.5.5l.2-.4 2e1+3e0z','M10 20 C20 20 30 25 40 25 S50 35 55 40 Q60 45 62 52 T70 55 S80 60 85 70',
 'M10 20 h5 6 v10 5 c1 2 3 4 5 6 2 3 4 5 6 7 s 8 9 10 11 3 4 5 6 q 10 20 30 40 t5 6 7 8 z l5 4',
 'm10 20 4 6, 7 8 z M20-10 L40 30', 'M1 2 C3 4 5 6 7 8 S9 10 11 12 Q13 14 15 16 T17 18'
]){
 const r=path(d);eq(r.ops,parsePathV87(d),'mathematically exact existing non-arc path operations');eq(r.exact,true);eq(r.arcCount,0);eq(r.normalizedErrorBound,0);
}
const exact=path('M 10 20 h 5 v 6 s 1 2 3 4 q 3 6 6 9 t 6 9 z l 3 4');
eq(exact.ops[0],['M',10,20]);eq(exact.ops[1],['L',15,20]);eq(exact.ops[2],['L',15,26]);eq(exact.ops[3],['C',15,26,16,28,18,30]);eq(exact.ops.at(-1),['L',13,24]);
const compact=path('M10 20a10 15 0 0110-5 4 8 0 00-5 1z'),expanded=path('M10 20 A10 15 0 0 1 20 15 A4 8 0 0 0 15 16 Z');eq(compact.ops,expanded.ops);eq(compact.arcCount,2);
eq(path('M10 20 A0 5 0 0 1 20 40').ops,[['M',10,20],['L',20,40]]);eq(path('M10 20 A5 5 0 0 1 10 20 L20 30').ops,[['M',10,20],['L',20,30]]);
eq(path('M20 20A-10-15 0 0 1 40 25').ops,path('M20 20A10 15 0 0 1 40 25').ops,'SVG arc radii absolute');
eq(G('line',{x1:'-1px',y1:'2',x2:'30',y2:'50'},opt).ops,[['M',-1,2],['L',30,50]]);
eq(G('rect',{x:'5',y:'7',width:'25px',height:'16'},opt).ops,[['M',5,7],['L',30,7],['L',30,23],['L',5,23],['Z']]);
eq(G('rect',{width:'25',height:'16',rx:'0',ry:'5'},opt).ops,[['M',0,0],['L',25,0],['L',25,16],['L',0,16],['Z']]);
const rounded=G('rect',{x:'5',y:'7',width:'20',height:'80',rx:'30'},opt);eq(rounded.ops[0],['M',15,7]);eq(rounded.ops.at(-2).slice(-2),[15,7]);eq(rounded.arcCount,4);const rrBounds=pathBoundsV87(rounded.ops);close(rrBounds.minX,5);close(rrBounds.minY,7);close(rrBounds.maxX,25);close(rrBounds.maxY,87);
const circle=G('circle',{cx:'50',cy:'50',r:'20'},opt);eq(circle.ops[0],['M',70,50]);eq(circle.ops.at(-2).slice(-2),[70,50]);eq(circle.arcCount,4);
const ellipse=G('ellipse',{cx:'40',cy:'30',rx:'26',ry:'11'},opt),eb=pathBoundsV87(ellipse.ops);close(eb.minX,14);close(eb.maxX,66);close(eb.minY,19);close(eb.maxY,41);
eq(G('polygon',{points:'1,2 3-4 5.6,7.8'},opt).ops,[['M',1,2],['L',3,-4],['L',5.6,7.8],['Z']]);eq(G('polyline',{points:'1,2 3,4'},opt).ops,[['M',1,2],['L',3,4]]);
const affine=[1.2,.35,-.28,.74,18,-11],sim=[0,-2,-2,0,13,14];
eq(AFF(affine,{normalizationScale:100,stroked:false}).strokeScale,null);no(()=>AFF(affine,{stroked:true}));eq(AFF(sim,{stroked:true}).strokeScale,2);eq(AFF(sim).orientationSign,-1);ok(AFF([2,0,0,3,1,2],{stroked:false}).similarity===false);no(()=>AFF([1,0,0,0,0,0]));no(()=>AFF([1,0,1,1e-12,0,0]));no(()=>AFF([1,0,0,1,Infinity,0]));no(()=>AFF([1e7,0,0,1e7,0,0]));
for(const d of ['M10','M10,20 L3','M10,20,','M,10,20L2,3','M10,,20L20,30','M10 20 X 2 3','L20 25','Z','M10 20','M10 20 A10 20 0 2 1 20 30','M10 20 A10 20 0 +1 1 20 30','M10 20 A10 20 0 1.0 1 20 30','M10 20 A10 20 0 0 1 20','M10 20 LInfinity 2','M10 20L1e99 30','M10000000 0 l1 1','M1 1 Z 2 3','M10 20 A1e-320 1e-320 0 0 1 20 30','M10 20L 30 40;;'])no(()=>path(d),d);
for(const [tag,a]of [['rect',{width:'0',height:'8'}],['rect',{width:'20',height:'8',rx:'-2'}],['rect',{width:'20%',height:'8'}],['rect',{width:'20',height:'auto'}],['circle',{r:'0'}],['circle',{r:'-1'}],['ellipse',{rx:'5',ry:'0'}],['ellipse',{rx:'5'}],['polyline',{points:'1'}],['polygon',{points:'1 2 3 4'}],['polygon',{points:'1 2 3 4 5 6,'}],['svg',{}],['image',{}]])no(()=>G(tag,a,opt),tag);
no(()=>G('circle',{r:'20'},{normalizationScale:100,maxOps:3}));no(()=>path('M1 1L2 2L3 3',{normalizationScale:100,maxOps:2}));no(()=>path('M10000000 9999999L9999999 9999999',{matrix:[1,0,0,1,-9999999,-9999999],normalizationScale:.0001}),'extreme cancellation rejected');
function ellipsePoint(cx,cy,rx,ry,phi,t){return[cx+rx*Math.cos(phi)*Math.cos(t)-ry*Math.sin(phi)*Math.sin(t),cy+rx*Math.sin(phi)*Math.cos(t)+ry*Math.cos(phi)*Math.sin(t)];}
function cubicPoint(a,o,t){const u=1-t;return[0,1].map(i=>a[i]*u*u*u+3*u*u*t*o[1+i]+3*u*t*t*o[3+i]+t*t*t*o[5+i]);}
function actualArc({cx,cy,rx,ry,phi,start,delta,matrix,normalizationScale=150,corrected=false}){
 const first=ellipsePoint(cx,cy,rx,ry,phi,start),last=ellipsePoint(cx,cy,rx,ry,phi,start+delta),
  d=corrected?'M0 0A2 3 0 0 1 40 0':`M${first[0]} ${first[1]} A${rx} ${ry} ${phi*180/Math.PI} ${Math.abs(delta)>Math.PI?1:0} ${delta>0?1:0} ${last[0]} ${last[1]}`,
  r=path(d,{matrix,normalizationScale});
 eq(r.exact,false);eq(r.arcCount,1);ok(r.normalizedErrorBound<=TOL);ok(r.normalizedNumericGuard<=1e-7);eq(r.ops.length,r.arcSegments+1);
 const n=r.arcSegments;maxOperations=Math.max(maxOperations,r.ops.length);reported=Math.max(reported,r.normalizedErrorBound);let current=r.ops[0].slice(1);
 for(let i=0;i<n;i++){const c=r.ops[i+1];for(let j=0;j<=16;j++){const t=j/16,P=cubicPoint(current,c,t),Q=ellipsePoint(cx,cy,rx,ry,phi,start+delta*(i+t)/n),a=transformPointV87(matrix,...P),b=transformPointV87(matrix,...Q),error=Math.hypot(a[0]-b[0],a[1]-b[1])/normalizationScale;observed=Math.max(observed,error);samples++;ok(error<=r.normalizedErrorBound+1e-10,'independent analytic arc point error '+error+' > '+r.normalizedErrorBound);}current=c.slice(-2);}
 close(current[0],last[0],1e-9);close(current[1],last[1],1e-9);
}
const mm=[[1,0,0,1,0,0],[1.4,.25,-.14,.66,4,8],[-.8,.3,.2,1.3,17,-9],sim];
for(const [rx,ry]of [[12,12],[30,9],[7,31],[34,16]])for(const phi of [0,.37,-1.2])for(const start of [-1.1,2.3])for(const delta of [.13,.8,1.9,Math.PI-.001,Math.PI+.001,4.6,5.9,-.13,-1.7,-Math.PI-.001,-5.8]){
 const matrix=mm[samples%mm.length];actualArc({cx:50,cy:55,rx,ry,phi,start,delta,matrix,normalizationScale:180});
}
actualArc({cx:20,cy:0,rx:20,ry:30,phi:0,start:Math.PI,delta:Math.PI,matrix:affine,normalizationScale:160,corrected:true});

// Synthetic, user-independent artwork resembling common rich SVG shapes,
// transforms and relative/shorthand paths. Two independent render inputs:
// one uses the original SVG shape/path grammar, the other our native curves.
const fixture=[
 {tag:'path',attrs:{d:'M15 15h50v38h-50z m12 10h26v18h-26z'},paint:'fill="black" fill-rule="evenodd"'},
 {tag:'path',attrs:{d:'M12 75c12-17 24-17 36 0s25 17 37 0q7-10 17-12t17 12'},paint:'fill="none" stroke="black" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'},
 {tag:'rect',attrs:{x:'80',y:'8',width:'48',height:'45',rx:'17',ry:'11'},paint:'fill="black"'},
 {tag:'ellipse',attrs:{cx:'103',cy:'28',rx:'10',ry:'7'},paint:'fill="white"',transform:'matrix(1.27 .2 .25 .75 -34 1)'},
 {tag:'circle',attrs:{cx:'151',cy:'31',r:'16'},paint:'fill="black"',transform:'matrix(1.08 -.08 .32 .78 -7 8)'},
 {tag:'polygon',attrs:{points:'155,16 171,20 164,43 148,35'},paint:'fill="white"',transform:'matrix(1.08 -.08 .32 .78 -7 8)'},
 {tag:'path',attrs:{d:'M23 112 a15 11 28 0 1 24-8 a11 15 -36 1 0 18 15 z'},paint:'fill="black"',transform:'matrix(1.13 .1 -.14 .89 12 8)'},
 {tag:'path',attrs:{d:'M78 110a15 10 22 0118 9a13 15 19 10-16 18'},paint:'fill="none" stroke="black" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"',transform:'translate(4 -4) rotate(-8 90 125) scale(1.05)'},
 {tag:'line',attrs:{x1:'129',y1:'98',x2:'129',y2:'138'},paint:'fill="none" stroke="black" stroke-width="3" stroke-linecap="round"'},
 {tag:'polyline',attrs:{points:'141 101, 157 128, 174 104, 187 136'},paint:'fill="none" stroke="black" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'},
 {tag:'rect',attrs:{x:'148',y:'59',width:'39',height:'28',rx:'4'},paint:'fill="white" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"',transform:'rotate(12 167.5 73)'}
];
const source=fixture.map(f=>`<${f.tag} ${Object.entries(f.attrs).map(([k,v])=>`${k}="${v}"`).join(' ')} ${f.paint}${f.transform?' transform="'+f.transform+'"':''}/>`).join('');
const native=fixture.map(f=>{const m=parseTransformV87(f.transform??''),r=G(f.tag,f.attrs,{matrix:m,normalizationScale:200});const a=AFF(m,{stroked:/stroke="black"/.test(f.paint),normalizationScale:200});let paint=f.paint;if(a.strokeScale)paint=paint.replace(/stroke-width="([^"]+)"/,(_,v)=>'stroke-width="'+(Number(v)*a.strokeScale)+'"');const d=r.ops.map(([op,...v])=>op+v.flatMap((n,i)=>i%2?[]:transformPointV87(m,n,v[i+1])).map(n=>Number(n.toFixed(10))).join(' ')).join(' ');return `<path d="${d}" ${paint}/>`;}).join('');
const wrap=s=>`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 200 200"><g transform="translate(0 25)">${s}</g></svg>`;
await writeFile(out+'/synthetic-original.svg',wrap(source));await writeFile(out+'/synthetic-native.svg',wrap(native));await writeFile(out+'/model-results.json',JSON.stringify({status:'PASS',checks,samples,maxObservedNormalizedArcError:observed,maxReportedNormalizedArcError:reported,maxOperations,arcTolerance:TOL},null,2));
console.log('PASS V97 geometry:',checks,'checks;',samples,'independent analytic comparisons, maximum observed',observed,'reported upper bound',reported);
