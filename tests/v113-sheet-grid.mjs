import {netDocument} from '../src/dielineBenchV82.js';import {measureDielineV84,planImpositionV84,exportImpositionV84} from '../src/impositionV84.js';
import assert from 'node:assert/strict';import{mkdir,writeFile}from'node:fs/promises';
import {sheetGridV112,sheetGridRectanglesV112,gridEstimateInputsV112,sheetGridDiagramV112} from '../src/sheetGridEstimateV112.js';
import {compareCandidatesV111,COMPARE_DEFAULTS_V111} from '../src/structureCompareV111.js';
import {modelGalleryRowsV107} from '../src/modelGalleryV107.js';
let checks=0;const yes=(v,m)=>{assert.ok(v,m);checks++};const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
const EPS=1e-8;function brute(u,w,g){let n=0;while((n+1)*w+n*g<=u+EPS)n++;return n}
for(const w of [8.2,25.5,97.2,378,479.5])for(const h of [12.875,42,297.75,399.25])for(const sw of [80,300.5,670,820.5])for(const sh of [100,500,820])for(const m of [0,3.25,10])for(const g of [0,.1,5])for(const rotate of [false,true]){
 const stock={sheetW:sw,sheetH:sh,margin:m,rotate},p=sheetGridV112(w,h,stock,{gap:g,quantity:1001});
 const U=sw-2*m,V=sh-2*m,ad=brute(U,w,g)*brute(V,h,g),ar=rotate?brute(U,h,g)*brute(V,w,g):null;
 eq(p.count,Math.max(ad,ar??0),'independent brute grid count');eq(p.angle,ar!==null&&ar>ad?90:0,'tie keeps native direction');
 eq(p.sheets,p.count?Math.ceil(1001/p.count):null);yes(p.occupancy>=0&&p.occupancy<=1+EPS,'not exceeding sheet area');
 if(p.count){yes(p.occupiedW<=U+EPS&&p.occupiedH<=V+EPS,'fits retained paper edge');yes(p.extra>=0&&p.extra<p.count,'valid last sheet');}
 const rs=sheetGridRectanglesV112(p);
 if(p.count<=400){eq(rs.length,p.count);for(const t of rs){yes(t.x>=-sw/2+m-EPS&&t.y>=-sh/2+m-EPS&&t.x+t.w<=sw/2-m+EPS&&t.y+t.h<=sh/2-m+EPS,'all cells inside live area')}}
 else eq(rs.length,0,'bounded SVG when too many');
}
const stock={...COMPARE_DEFAULTS_V111,length:240.5,width:160.25,height:50.75,sheetW:670,sheetH:820,margin:10,rotate:true};
const rows=compareCandidatesV111(['glued-tray','double-wall-tray','auto-lock-bottom'],stock);yes(!rows[2].ok,'old blocked structure remains blocked');
const p=sheetGridV112(rows[0].w,rows[0].h,stock,{gap:5,quantity:1001}),q=sheetGridV112(rows[1].w,rows[1].h,stock,{gap:5,quantity:1001});
eq([p.count,p.cols,p.rows,p.angle,p.sheets,p.extra],[4,2,2,90,251,3]);eq([q.count,q.cols,q.rows,q.angle,q.sheets,q.extra],[1,1,1,0,1001,0]);eq(rows[0].fit.angle,0,'single fixture orientation unchanged');
for(const bad of [{gap:'',quantity:1},{gap:-1,quantity:1},{gap:101,quantity:1},{gap:0,quantity:0},{gap:0,quantity:1.1},{gap:0,quantity:1000001},{gap:true,quantity:1},{gap:NaN,quantity:1}]){assert.throws(()=>gridEstimateInputsV112(bad));checks++}
for(const r of modelGalleryRowsV107()){
 const candidates=compareCandidatesV111([r.id,r.id==='glued-tray'?'double-wall-tray':'glued-tray'],stock);const row=candidates[0];
 if(!row.ok)continue;const raw=JSON.stringify(row);
 const grid=sheetGridV112(row.w,row.h,stock,{gap:5,quantity:1001});yes(grid.count>=0,'gallery row calculated');eq(JSON.stringify(row),raw,'no mutation');
}
const ref={sheetW:320,sheetH:240,margin:10,rotate:false},data={gap:5,quantity:1000};
const locked=sheetGridV112(105,65,ref,data),unlocked=sheetGridV112(105,65,{...ref,rotate:true},data),bleedPage=sheetGridV112(111,71,{...ref,rotate:true},data);
eq([locked.count,locked.sheets,locked.angle],[6,167,0]);eq([unlocked.count,unlocked.sheets,unlocked.angle],[8,125,90]);eq([bleedPage.count,bleedPage.sheets,bleedPage.alternatives.turned],[4,250,4]);
// Detailed existing production planner deliberately uses guarded CUT envelope,
 // gripper, bleed and mixed-stripe placements; compare but do not conflate it.
const cut=netDocument({width:105,height:65,faces:[]}),m=measureDielineV84(cut),production={width:320,height:240,margin:10,gripper:0,bleed:0,gap:5,quantity:1000,method:'rectangular',orientation:'original'};
eq([m.cut.width,m.cut.height],[105,65]);const plans=['original','rotate','mixed'].map(orientation=>planImpositionV84(m,{...production,orientation}));eq(plans.map(x=>x.count),[6,8,8]);
const withBleed=['original','rotate','mixed'].map(orientation=>planImpositionV84(m,{...production,bleed:3,orientation}));eq(withBleed.map(x=>x.count),[4,4,6]);eq(withBleed[2].stockSheets,167);
for(const a of withBleed[2].placements){yes(a.x>=10&&a.y>=10&&a.x+a.w<=310+EPS&&a.y+a.h<=230+EPS,'guarded envelopes inside stock');}
await mkdir('artifacts/v113-sheet-grid',{recursive:true});for(const ext of ['svg','pdf','dxf'])await writeFile('artifacts/v113-sheet-grid/detailed-mixed.'+ext,exportImpositionV84(cut,{...production,bleed:3,orientation:'mixed'},ext));
const many=sheetGridV112(2,2,{sheetW:5000,sheetH:5000,margin:0,rotate:false},{gap:0,quantity:10000});eq(many.count,6250000);yes(sheetGridDiagramV112(many).length<1000,'large diagram bounded');
await mkdir('artifacts/v113-sheet-grid',{recursive:true});await writeFile('artifacts/v113-sheet-grid/model.json',JSON.stringify({checks,fixture:{p,q},limits:'uniform rectangular page grid; not nesting or press estimate'},null,2));console.log('PASS R32 sheet grid',checks,'assertions');
