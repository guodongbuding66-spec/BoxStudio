import assert from 'node:assert/strict';
import {sheetPlanV110} from '../src/studioSheetV110.js';
let cameraCases=0,guards=0;
for(const [ratio,[w,h]] of Object.entries({'1:1':[1024,1024],'4:3':[1024,768],'3:4':[768,1024],'16:9':[1024,576],'9:16':[576,1024]})){
 for(let step=-80;step<=80;step++){
  const yaw=step*Math.PI/40,s=Object.freeze({yaw,pitch:.39,outputRatio:ratio,roughness:.91,objectsV79:[]}),a=sheetPlanV110(s);
  assert.deepEqual([a.w,a.h],[w,h]);assert.equal(a.frames.length,4);assert.equal(a.frames[0].yaw,yaw);
  assert.ok(a.width<=2124&&a.height<=2296);const pixels=[];
  for(const [i,f]of a.frames.entries()){
   assert.equal(f.number,String(i+1).padStart(2,'0'));assert.ok(Math.abs(f.yaw)<=2*Math.PI);
   // Independent check: quarter turn swaps camera X/Z and flips one sign, not an Euler-roundtrip test.
   const [x,z]=[Math.sin(yaw),Math.cos(yaw)],expect=[[x,z],[z,-x],[-x,-z],[-z,x]][i];
   assert.ok(Math.abs(Math.sin(f.yaw)-expect[0])<1e-13&&Math.abs(Math.cos(f.yaw)-expect[1])<1e-13);
   assert.ok(f.x>=0&&f.y>=0&&f.x+w<=a.width&&f.y+h<=a.height);
   assert.ok(!pixels.some(([x,y])=>x<f.x+w&&f.x<x+w&&y<f.y+h&&f.y<y+h));pixels.push([f.x,f.y]);cameraCases++;
  }
 }
}
for(const bad of [null,{}, {yaw:NaN,pitch:0,outputRatio:'1:1'}, {yaw:0,pitch:2,outputRatio:'1:1'}, {yaw:2*Math.PI+.1,pitch:0,outputRatio:'1:1'}, {yaw:0,pitch:0,outputRatio:'8:5'}]){assert.throws(()=>sheetPlanV110(bad));guards++;}
console.log(JSON.stringify({passed:true,cameraCases,rejected:guards}));
