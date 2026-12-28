import assert from 'node:assert/strict';
import {preGluePoseV112 as pose} from '../src/preGlueStudyV112.js';
import {defaultsForTemplate} from '../src/geometry.js';
import {dielineDocumentFromStateV38 as makeDoc,validateDielineDocumentV38 as validate} from '../src/dielineCadV38.js';
import {preGlueFigureV112 as fig,preGlueFootprintV113 as footprint} from '../src/preGlueStudyUiV112.js';
let n=0;const ok=(v,m)=>{assert.ok(v,m);n++},near=(a,b,m)=>ok(Math.abs(a-b)<1e-7,m+': '+a+' vs '+b),len=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const area=(a,b,c)=>{const A=b.map((v,i)=>v-a[i]),B=c.map((v,i)=>v-a[i]);return Math.hypot(A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0])/2;};
const inside=(p,P)=>{let yes=false;for(let i=0,j=P.length-1;i<P.length;j=i++){let a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
for(const [L,W,H] of [[160.25,92.5,125.75],[85,110.5,130.5],[111,60,30]]){
 const s={length:L,width:W,height:H},d=W/2;
 const ref=pose({...s,opening:90});let prev=-1;
 for(let degree=0;degree<=90;degree++){
  const m=pose({...s,opening:degree});ok(m.foldAngle>prev,'strict opening');prev=m.foldAngle;
  for(const [i,p]of m.pairs.entries()){
   const r=ref.pairs[i];for(const key of ['main','wing','minor'])for(let a=0;a<p[key].length;a++)for(let b=a+1;b<p[key].length;b++)near(len(p[key][a],p[key][b]),len(r[key][a],r[key][b]),'rigid sheet');
   for(let k=0;k<3;k++)near(len(p.wing[k],p.minor[k]),0,'glue triangle separately rotated');near(area(...p.wing),d*d/2,'positive glue area');near(len(p.main[0],p.wing[0]),0,'first diagonal point attached');near(len(p.main[3],p.wing[1]),0,'second diagonal point attached');
   const wallCorner=m.corners[i?2:0],side=m.corners[i?1:3];near(len(p.minor[0],wallCorner),0,'short wall root');near(len(p.minor[2],wallCorner),d,'second point on short wall');near(len(p.minor[2],side),W-d,'second point on short wall segment');
  }
  if(degree){const v=m.corners,AB=v[1],AD=v[3],dot=AB.reduce((s,k,i)=>s+k*AD[i],0);near(Math.acos(Math.max(-1,Math.min(1,dot/L/W)))*180/Math.PI,degree,'opening angle from rendered wall points');}
  near(m.seamGap,Math.abs(m.pairs[0].main[2][1]-m.pairs[1].main[2][1]),'actual free edge spacing');
  if(degree>0&&degree<90)ok(m.seamGap>0,'no early seam closure');
  if(degree===0){ok(m.corners.every(p=>p[1]===0),'flat-fold tube');ok(m.pairs[0].main[2][2]===d,'flaps fold upward');}
  if(degree===90){
   for(const p of m.pairs)for(const k of ['main','wing','minor'])ok(p[k].every(q=>q[2]===0),'sheets horizontal');near(m.seamGap,0,'free edges meet');
   const faces=m.pairs.flatMap(p=>[p.main,p.wing]);const surfaceArea=faces.reduce((n,p)=>n+p.slice(1,-1).reduce((a,q,i)=>a+area(p[0],q,p[i+2]),0),0);near(surfaceArea,L*W,'floor area');
   for(let i=0;i<23;i++)for(let j=0;j<25;j++){let hit=faces.filter(f=>inside([L*(i+.137)/23,W*(j+.32)/25],f)).length;ok(hit===1,'coverage exactly once');}
   ok(!/NaN|Infinity/.test(fig(m,'plan')),'valid closed SVG');}
 }
}
for(const s of [{length:45,width:90,height:150},{length:130,width:91,height:45},{length:'120',width:60,height:90},{length:120,width:60,height:NaN},{length:120,width:60,height:100,opening:91},{length:120,width:60,height:100,opening:-1},{length:120,width:60,height:100,opening:Infinity}]){assert.throws(()=>pose({opening:45,...s}));n++;}
// Validate the plotted reference independently: its four projected vertices
// do not move as the tube angle changes, and toggling it leaves the exact
// base SVG unchanged except the accessible caption and the added polygon.
for(const [L,W,H] of [[160.25,92.5,125.75],[85,110.5,130.5],[111,60,30],[1999,1491,800]])for(const view of ['plan','oblique']){
 const getGhost=svg=>svg.match(/<polygon class="v113-reference" data-study-reference-outline="" points="([^"]+)"\/>/)?.[1];
 const reference=getGhost(fig(pose({length:L,width:W,height:H,opening:90}),view,{reference:true}));
 ok(reference?.split(' ').length===4,'reference rectangle');
 for(let degree=0;degree<=90;degree++){
  const model=pose({length:L,width:W,height:H,opening:degree}),f=footprint(model),a=fig(model,view),b=fig(model,view,{reference:true});
  ok(getGhost(b)===reference,'constant projection at different opening angles');
  ok(b.replace(/，含同尺度矩形参照/,'').replace(/<polygon class="v113-reference" data-study-reference-outline="" points="[^"]+"\/>/,'')===a,'no actual panel path changes on reference toggle');
  near(f.reference,L*W,'rectangular area');near(f.area,L*W*Math.sin(degree*Math.PI/180),'actual parallelogram area');near(f.percent,100*Math.sin(degree*Math.PI/180),'projected opening ratio');
  if(view==='plan'&&degree===90){const xy=reference.split(' ').map(p=>p.split(',').map(Number));near(xy[0][1],xy[1][1],'ghost top horizontal');near(xy[2][1],xy[3][1],'ghost bottom horizontal');near(xy[0][0],xy[3][0],'ghost left vertical');near(xy[1][0],xy[2][0],'ghost right vertical');}
 }
}
const report=validate(makeDoc({structure:defaultsForTemplate('auto-lock-bottom')}));ok(!report.ok&&report.errors.some(e=>e.code==='AUTOLOCK_MECHANISM_UNVERIFIED'),'unchanged native die rejection');
console.log('PASS '+n+' two-corner geometric, reference projection and negative assertions; default still blocked.');
