// Coordinates describe fractions of *available travel*, not fractions of the
// photograph. All output ratios remain covered, including extreme portrait.
export const DEFAULT_FRAME=Object.freeze({v:1,x:50,y:50,zoom:100});
const between=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
export function validFrame(f){
 if(!f||Object.keys(f).sort().join(',')!=='v,x,y,zoom'||f.v!==1||!between(f.x,0,100)||!between(f.y,0,100)||!between(f.zoom,100,300))throw Error('背景取景参数无效。');
 return {v:1,x:f.x,y:f.y,zoom:f.zoom};
}
export function readFrame(scene){
 if(scene?.backdropFrameV111===undefined)return null;
 if(scene.preset==='transparent'||typeof scene.backgroundImage!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(scene.backgroundImage)||scene.backgroundImage.length>1800000)throw Error('背景取景需要已载入的项目图片。');
 return validFrame(scene.backdropFrameV111);
}
export function setFrame(scene,frame){
 const out={...scene};delete out.backdropFrameV111;
 const f=validFrame(frame);if(f.x!==50||f.y!==50||f.zoom!==100){out.backdropFrameV111=f;readFrame(out);}
 return out;
}
export function cropRect(iw,ih,ow,oh,frame=DEFAULT_FRAME){
 if(![iw,ih,ow,oh].every(v=>Number.isFinite(v)&&v>0))throw Error('背景或画幅尺寸无效。');
 const {x,y,zoom}=validFrame(frame),scale=Math.max(ow/iw,oh/ih)*zoom/100;
 const w=Math.min(iw,ow/scale),h=Math.min(ih,oh/scale);
 return {x:(iw-w)*x/100,y:(ih-h)*y/100,w,h};
}
export function moveCrop(iw,ih,ow,oh,frame,dx,dy){
 const {w,h}=cropRect(iw,ih,ow,oh,frame),pos=(pct,d,range)=>range>1e-8?Math.min(100,Math.max(0,Math.round(pct+100*d/range))):pct;
 return {...frame,x:pos(frame.x,dx,iw-w),y:pos(frame.y,dy,ih-h)};
}
