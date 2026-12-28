import assert from 'node:assert/strict';
import {createMarkDocumentV67,setMarkArtboardV67,insertStandaloneMarkV67} from '../src/standaloneMarksV67.js';
import {captureMarkBlockV89,placeMarkBlockV89} from '../src/markBlocksV89.js';
import {syncMarkFacesV74} from '../src/markFacesV74.js';
const shape=(id,x,y,w,h,r=0,extra={})=>({id,type:'shape',group:'marks',panelId:'label',x,y,w,h,r,...extra});
const doc=()=>syncMarkFacesV74(setMarkArtboardV67(createMarkDocumentV67('blank'),180,180));
let index=0;const makeId=()=>String(++index);
let template=doc();template.elements=[shape('source',20,20,9,9)];
const block=captureMarkBlockV89(template,['source'],'Synthetic unrotated block',{makeId});
let checks=0;function check(test,message){assert.ok(test,message);checks++;}
// A 60 × 12 frame turned 90° occupies x≈84..96, y≈36..96;
// the exact placement at x84,y39 would have been falsely accepted by
// the old unrotated x60..120,y60..72 obstacle.
const old=doc();old.elements=[shape('obstacle',60,60,60,12)];const original=structuredClone(old);
check(placeMarkBlockV89(old,block,{mode:'exact',x:84,y:39,makeId}).inserts.front.origin.y===39,'legacy legal placement remains legal');
assert.deepEqual(old,original);checks++;
for(const r of [90,-90,37,-37,133,-133]){
 const s=doc();s.elements=[shape('obstacle',60,60,60,12,r,{hidden:r===-90,locked:r===90})];const before=structuredClone(s),a=r*Math.PI/180;
 // Independently compute frame/stroke enclosure from all four corners.
 const corners=[[-30.3,-6.3],[-30.3,6.3],[30.3,-6.3],[30.3,6.3]].map(([x,y])=>[90+x*Math.cos(a)-y*Math.sin(a),66+x*Math.sin(a)+y*Math.cos(a)]);
 const left=Math.min(...corners.map(v=>v[0])),right=Math.max(...corners.map(v=>v[0])),top=Math.min(...corners.map(v=>v[1])),bottom=Math.max(...corners.map(v=>v[1]));
 assert.throws(()=>placeMarkBlockV89(s,block,{mode:'exact',x:90-4.5,y:top+.1,makeId}),/整个放置取消/);checks++;
 const auto=placeMarkBlockV89(s,block,{mode:'auto',makeId}),p=auto.inserts.front.origin;
 check(p.x+9+3<=left+1e-6||p.x>=right+3-1e-6||p.y+9+3<=top+1e-6||p.y>=bottom+3-1e-6,'automatic placement reserves transformed physical footprint and gap');
 assert.deepEqual(s,before);checks++;
 assert.throws(()=>captureMarkBlockV89(s,['obstacle'],'Rotated block',{makeId}),/旋转|可见对象/);checks++;
}
const dual=doc();dual.markFacesV74.side={artboard:{width:180,height:180},elements:[shape('side-rotated',60,60,60,12,90)],selectedId:''};
const saved=structuredClone(dual);
assert.throws(()=>placeMarkBlockV89(dual,block,{faces:['front','side'],mode:'exact',x:84,y:39,makeId}),/整个放置取消/);checks++;
assert.deepEqual(dual,saved);checks++;
// A standalone gallery insert uses a separate old safe-slot finder.
// R18 must reserve the true rotated outline (including the .3 mm local stroke).
for(const angle of [90,-90,35,-35]) {
 const s=syncMarkFacesV74(setMarkArtboardV67(createMarkDocumentV67('blank'),200,160));
 s.elements=[shape('existing-frame',25,26,48,34,angle)];
 const copied=structuredClone(s),result=insertStandaloneMarkV67(s,'up'),item=result.elements.at(-1);
 const rad=angle*Math.PI/180,c=Math.cos(rad),sin=Math.sin(rad),extentX=24.3*Math.abs(c)+17.3*Math.abs(sin),extentY=24.3*Math.abs(sin)+17.3*Math.abs(c),cx=49,cy=43;
 check(item.x+item.w+3<=cx-extentX+1e-6||item.x>=cx+extentX+3-1e-6||item.y+item.h+3<=cy-extentY+1e-6||item.y>=cy+extentY+3-1e-6,'Automatic gallery placement reserves rotated stroked frame');
 assert.deepEqual(s,copied);checks++;
}
console.log('PASS R18 rotated obstacles and dual-face atomic safety',checks);
