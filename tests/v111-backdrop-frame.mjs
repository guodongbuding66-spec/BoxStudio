import assert from 'node:assert/strict';
import {cropRect,moveCrop,DEFAULT_FRAME as def,readFrame,setFrame} from '../src/backdropFrameV111.js';
import {sceneSettingsV71} from '../src/scene3dV71.js';
import {normalizePackageStateV81} from '../src/projectPackageV81.js';
import {defaultState} from '../src/model.js';
const image='data:image/jpeg;base64,AAAA',scene={backgroundImage:image,preset:'paper'},out=(x,y,z)=>({v:1,x,y,zoom:z});let checks=0;
function near(a,b){assert(Math.abs(a-b)<1e-7);}
for(const [iw,ih] of [[1,1],[3,2048],[1536,9],[1200,640],[520,801]])for(const [ow,oh] of [[4096,2304],[576,1024],[3072,3072],[768,1024],[1600,1200]])for(const [x,y] of [[0,0],[13,81],[48,27],[100,100]])for(const z of [100,101,133,200,300]){
 const f=out(x,y,z),r=cropRect(iw,ih,ow,oh,f);
 // Independent destination-space cover: shift the enlarged source, invert it.
 const sh=Math.max(oh,ow*ih/iw)*z/100,sw=sh*iw/ih;near(r.x,(sw-ow)*x/100/ (sw/iw));near(r.y,(sh-oh)*y/100/(sh/ih));near(r.w*oh,r.h*ow);assert(r.x>=0&&r.y>=0&&r.x+r.w<=iw+1e-9&&r.y+r.h<=ih+1e-9);
 const end=moveCrop(iw,ih,ow,oh,f,iw*5,-ih*5);assert.equal(end.x,iw-r.w>1e-8?100:x);assert.equal(end.y,ih-r.h>1e-8?0:y);checks+=6;
}
for(const bad of [null,{},out(-1,35,122),out(51,101,133),out(66,33,99),out(66,33,301),out(66,.3,115),out('33',15,130),{...def,v:2},{...def,garbage:0}]){
 const sceneV71={...scene,backdropFrameV111:bad};assert.throws(()=>sceneSettingsV71(sceneV71));assert.throws(()=>normalizePackageStateV81('box',{...defaultState,sceneV71}));checks+=2;
}
for(const [sc,valid] of [[scene,true],[{backgroundImage:image,preset:'transparent'},false],[{},false],[{backgroundImage:'https://local/image.jpg'},false]]){
 if(valid)assert.deepEqual(readFrame(setFrame(sc,out(25,30,125))),out(25,30,125));else assert.throws(()=>readFrame({...sc,backdropFrameV111:out(25,30,125)}));checks++;
}
assert.deepEqual(setFrame(setFrame(scene,out(70,20,140)),def),scene);assert(!('backdropFrameV111' in sceneSettingsV71(scene)));checks+=2;
console.log('PASS backdrop frame model and bounds:',checks);
