import assert from 'node:assert/strict';import {normalizeTuckCutLinesV86} from '../src/tuckCutTopologyV86.js';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {generateReverseTuckEndV32} from '../src/parametricTemplatesV32.js';import {generateStraightTuckEndV48} from '../src/parametricTemplatesV48.js';
import {dielineDocumentFromGeometryV38,validateDielineDocumentV38} from '../src/dielineCadV38.js';import {buildDielineSvgV38,buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';import {buildFoldGraph} from '../src/foldgraph.js';
const line=(x1,y1,x2,y2)=>({x1,y1,x2,y2,type:'CUT'}),length=ls=>ls.reduce((s,l)=>s+Math.hypot(l.x2-l.x1,l.y2-l.y1),0);
const doc=lines=>dielineDocumentFromGeometryV38({width:100,height:100,panels:[],cutLines:lines});
const overlap=[line(20,10,20,50),line(20,30,20,50),line(10,30,20,30)];
const fixed=normalizeTuckCutLinesV86(overlap);assert.equal(length(fixed),50);assert.equal(fixed.length,3);assert.equal(validateDielineDocumentV38(doc(fixed)).errors.length,0);
const proper=[line(20,10,20,50),line(10,25,30,25)];assert.ok(validateDielineDocumentV38(doc(normalizeTuckCutLinesV86(proper))).errors.some(x=>x.code==='CUT_INTERSECTION'),'proper interior crossing remains blocked');
const covered=(p,l)=>Math.abs((p[0]-l.x1)*(l.y2-l.y1)-(p[1]-l.y1)*(l.x2-l.x1))<1e-4&&p[0]>=Math.min(l.x1,l.x2)-1e-6&&p[0]<=Math.max(l.x1,l.x2)+1e-6&&p[1]>=Math.min(l.y1,l.y2)-1e-6&&p[1]<=Math.max(l.y1,l.y2)+1e-6;
function sampleUnion(one,two){for(const l of one)for(let i=0;i<=40;i++){const t=i/40,p=[l.x1*(1-t)+l.x2*t,l.y1*(1-t)+l.y2*t];assert.ok(two.some(a=>covered(p,a)),JSON.stringify(p)+' lost or added from actual cut coverage');}}
let fixtures=0;
for(const [id,source] of [['straight-tuck-end',generateStraightTuckEndV48],['reverse-tuck-end',generateReverseTuckEndV32]]){
 const sizes=[[95,id==='straight-tuck-end'?62:55,id==='straight-tuck-end'?165:140],...Array.from({length:32},(_,i)=>[85+(i*17)%180,30+(i*11)%130,95+(i*13)%260])];
 for(const [lengthMm,width,height] of sizes){
  const s={...defaultsForTemplate(id),length:lengthMm,width,height},raw=source(s),g=generateGeometry(s),d=dielineDocumentFromGeometryV38(g),v=validateDielineDocumentV38(d);
  assert.equal(v.errors.length,0,id+' '+lengthMm+'×'+width+'×'+height+': '+JSON.stringify(v.errors));
  assert.equal(g.width,raw.width);assert.equal(g.height,raw.height);assert.deepEqual(g.panels.map(p=>[p.id,p.x,p.y,p.w,p.h]),raw.panels.map(p=>[p.id,p.x,p.y,p.w,p.h]));assert.equal(buildFoldGraph(g).nodes.length,buildFoldGraph(raw).nodes.length);
  sampleUnion(raw.cutLines,g.cutLines);sampleUnion(g.cutLines,raw.cutLines);assert.ok(length(g.cutLines)<=length(raw.cutLines)+1e-6);
  if(fixtures<2){assert.equal((buildDielineSvgV38({...d,zones:{bleed:[],safe:[],glue:[]}}, {includeZones:false}).match(/<path /g)||[]).length,d.edges.length);assert.ok(new TextDecoder().decode(buildDielinePdfV38(d)).startsWith('%PDF-1.7'));assert.ok(buildDxfV38(d).includes('$INSUNITS\n70\n4\n'));}
  fixtures++;
 }
}
console.log('PASS V86 tuck knife topology: '+fixtures+' actual sizes; same cut-union both directions, exact panels and fold nodes, proper crossings still rejected, native vectors');
