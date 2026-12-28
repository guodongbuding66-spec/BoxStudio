import assert from 'node:assert/strict';
import {SHOTS,captureShot,useShot,encodeShots,decodeShots,addShots} from '../src/studioRecipesV107.js';
import {sceneSettingsV71} from '../src/scene3dV71.js';
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;},bad=fn=>{assert.throws(fn);checks++;};
const source={...sceneSettingsV71({preset:'warm',yaw:1.43,zoom:1.12,finish:'pearl',roughness:.37,outputLongEdge:4096}),objectsV79:[{private:true}],qr:'private-qr',extra:'non-portable'};
const before=structuredClone(source),shot=captureShot(source);eq(SHOTS.length,6);eq(new Set(SHOTS.map(s=>JSON.stringify(s.shot))).size,6);
for(const s of SHOTS){
 const next=useShot(source,s.shot);eq(captureShot(next),s.shot);eq(next.objectsV79,source.objectsV79);eq(next.outputLongEdge,4096);eq(next.finish,'pearl');eq(next.roughness,.37);eq(next.qr,'private-qr');eq(useShot(next,shot),before);
}
eq(source,before);eq(captureShot({...source,yaw:10*Math.PI+.5}).yaw,.5);
bad(()=>captureShot({...source,backgroundImage:'private photo'}));bad(()=>useShot({...source,backgroundImage:'private photo'},shot));
const rows=[{name:'目录 <本机>',shot}],encoded=encodeShots(rows);
eq(encoded.includes('private'),false);eq(encoded.includes('roughness'),false);eq(encoded.includes('outputLongEdge'),false);eq(decodeShots(encoded),rows);
for(const v of [Infinity,NaN,'1',null,[],{},-1,3.1])bad(()=>useShot(source,{...shot,zoom:v}));
for(const v of ['#ddd','bad',false,null,123])bad(()=>useShot(source,{...shot,background:v}));
for(const v of [null,'wide','ORTHO',{}])bad(()=>useShot(source,{...shot,projection:v}));
bad(()=>useShot(source,{...shot,objectsV79:[]}));bad(()=>useShot(source,{...shot,shadow:1}));bad(()=>useShot(source,{...shot,preset:'transparent'}));
bad(()=>useShot(source,{...shot,temperature:7501}));bad(()=>useShot(source,{...shot,environmentRig:'__proto__'}));bad(()=>useShot(source,[]));bad(()=>useShot(source,null));
for(const s of ['{}','[1]','null',encoded.replace('"version": 1','"version": 2'),encoded.replace('"yaw"','"image"'),' '.repeat(65537),'{"__proto__":{"pwn":true}}'])bad(()=>decodeShots(s));
for(const name of ['',' ','\nX', '📦'.repeat(33),1])bad(()=>encodeShots([{name,shot}]));
bad(()=>addShots(rows,rows));eq(addShots(rows,[{name:'Second',shot}]).length,2);
const max=Array.from({length:24},(_,i)=>({name:'📦'.repeat(30)+i,shot}));eq(decodeShots(encodeShots(max)),max);bad(()=>addShots(max,[{name:'25',shot}]));
eq(decodeShots(encodeShots([{name:'  e\u0301  ',shot}]))[0].name,'é');
console.log('V107 studio recipe model '+checks+' passed');
