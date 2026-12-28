import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {harmonyFixture,A,B,C} from './harmony-fixture-v106.mjs';
import {shiftRgbV106 as shift,prepareHarmonyV106 as ctx,applyHarmonyV106 as apply} from '../src/colorHarmonyV106.js';
import {generateGeometry} from '../src/geometry.js';
import {buildProjectPackageV81,inspectProjectPackageV81} from '../src/projectPackageV81.js';
const checks=[],check=(label,fn)=>{fn();checks.push(label);},request=(h=60,s=0,l=0,ids=[A,B])=>({h,s,l,ids});
for(const [color,h,s,l,target] of [['#ff0000',60,0,0,'#ffff00'],['#0000ff',60,0,0,'#ff00ff'],['#ff0000',-60,0,0,'#ff00ff'],['#40bf40',120,0,0,'#4040bf'],['#abcdef',0,0,0,'#abcdef'],['#808080',82,95,0,'#808080'],['#000000',0,100,50,'#808080'],['#ffffff',0,0,-100,'#000000'],['#ff0000',0,-100,0,'#808080'],['#ff0000',0,0,25,'#ff8080'],['#ff0000',180,0,0,'#00ffff']])check('sRGB HSL '+[color,h,s,l,target],()=>assert.equal(shift(color,{h,s,l}),target));
for(const a of [request(181),request(0,-101),request(0,0,101),request(0.5),request(NaN),request(60,Infinity),request('60')])check('invalid input '+JSON.stringify(a),()=>assert.throws(()=>shift('#ff0000',a)));
for(const mark of [false,true]){
 const d=harmonyFixture(mark),g=mark?null:generateGeometry(d.structure),id=mark?'marks':'box',src=mark?'markSwatchesV104':'boxSwatchesV105',initial=structuredClone(d),c=ctx(d,g);
 for(const r of [request(0),request(1,0,0,[A]),request(1,0,0,[A,A]),request(1,0,0,[A,'nonexistent'])])check(id+' rejects no change / invalid sources '+JSON.stringify(r),()=>assert.throws(()=>c.propose(r)));
 const p=c.propose(request()),n=apply(d,g,p),out=p.entries.map(e=>e.to);
 check(id+' selected, distinct RGB outputs and omission of neutral',()=>assert.deepEqual(out,['#ffff00','#ff00ff']));
 check(id+' opaque local override counted; precisely 3/5 linked positions',()=>assert.equal(p.changes,mark?3:5));check(id+' actual preserved override',()=>assert.equal(p.overrides,1));check(id+' unmodified input and snapshot',()=>assert.deepEqual(d,initial));check(id+' unselected source unchanged',()=>assert.deepEqual(n[src][2],d[src][2]));
 const prior=structuredClone(d);prior.elements.find(e=>e.id===(mark?'text':'title')).locked=true;check(id+' any linked locked object blocks entire group and never mutates earlier sources',()=>{const initial=structuredClone(prior);assert.throws(()=>ctx(prior,g).propose(request()),/整组未写入/);assert.deepEqual(prior,initial);});
 const vd=structuredClone(d);vd.elements.find(e=>e.id===(mark?'text':'title')).template='KEY {{sku}}';check(id+' linked variable blocks all source edits',()=>assert.throws(()=>ctx(vd,g).propose(request()),/整组未写入/));
 const stale=structuredClone(d);stale[src][0].name='new name';check(id+' stale selected name invalidates preview',()=>assert.throws(()=>apply(stale,g,p),/过期/));const bad=structuredClone(p);bad.changes++;check(id+' forged forecast rejected',()=>assert.throws(()=>apply(d,g,bad)));
 const pkg=await buildProjectPackageV81(id,n),restored=(await inspectProjectPackageV81(pkg.bytes)).state;check(id+' source palette survives editable project ZIP restore',()=>assert.deepEqual(restored[src],n[src]));check(id+' actual channel links, variables and geometry survive ZIP',()=>assert.deepEqual(restored.elements,n.elements));const nc=ctx(restored,g).propose(request(-60)),back=apply(restored,g,nc);check(id+' inverse hue in independently restored project no shared mutation',()=>{assert.deepEqual(back[src],d[src]);assert.deepEqual(back.elements,d.elements);assert.deepEqual(n[src].map(x=>x.color),['#ffff00','#ff00ff','#888888']);});
}
mkdirSync('artifacts/v106-color-harmony',{recursive:true});writeFileSync('artifacts/v106-color-harmony/model.json',JSON.stringify({checks},null,2));console.log('PASS',checks.length,'color harmony model, project roundtrip');
