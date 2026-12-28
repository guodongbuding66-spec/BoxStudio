import {MATERIAL_SOURCES_V80} from './materialSourcesV80.js';
export const PAPER_TEXTURES_V79=Object.freeze({smooth:{label:'细腻涂布',amplitude:.025},fiber:{label:'天然纸纤维',amplitude:.1},kraft:{label:'牛皮纸纤维',amplitude:.16},linen:{label:'布纹压纹纸',amplitude:.22},laid:{label:'帘纹特种纸',amplitude:.18},corrugated:{label:'瓦楞纸面与切边',amplitude:.12}});
export function paperTextureSettingsV79(input={}){
 const kind=input.kind??'fiber',scale=Number(input.scale??12),strength=Number(input.strength??.55),flutePitch=Number(input.flutePitch??3.2);
 if(!Object.hasOwn(PAPER_TEXTURES_V79,kind)||!Number.isFinite(scale)||scale<2||scale>80||!Number.isFinite(strength)||strength<0||strength>1||!Number.isFinite(flutePitch)||flutePitch<1||flutePitch>15)throw new Error('纹理类型、毫米尺度、强度或瓦楞节距无效。');
 const fluteLayers=Number(input.fluteLayers??1);if(!Number.isInteger(fluteLayers)||fluteLayers<1||fluteLayers>3)throw new Error('瓦楞芯层数需为 1–3。');
 if(input.assetIdV80&&!MATERIAL_SOURCES_V80.some(s=>s.id===input.assetIdV80))throw new Error('扫描纹理来源不存在。');
 const angle=Number(input.grainAngleV85??0),roughness=input.surfaceRoughnessV85===undefined?undefined:Number(input.surfaceRoughnessV85),specular=Number(input.specularIntensityV85??1);
 if(!Number.isFinite(angle)||angle<0||angle>180||roughness!==undefined&&(!Number.isFinite(roughness)||roughness<.08||roughness>1)||!Number.isFinite(specular)||specular<0||specular>1)throw new Error('纸纹角度需为 0–180°、粗糙度 0.08–1、介质高光 0–1。');
 if(input.surfaceRoughnessV85===null)throw Error('自定义粗糙度需为有效数值或使用材质默认值。');
 // Omit default values for backwards-compatible saved presets and stable caches.
 return{kind,scale,strength,flutePitch,...(input.assetIdV80?{assetIdV80:input.assetIdV80}:{}),...(fluteLayers>1?{fluteLayers}:{}),...(angle!==0?{grainAngleV85:angle}:{}),...(roughness!==undefined?{surfaceRoughnessV85:roughness}:{}),...(specular!==1?{specularIntensityV85:specular}:{})};
}
// Direction is in the physical panel-local XY plane. Integer spatial frequencies
// keep the bump tile continuous across repeats. Fibres wrap across tile edges.
export function paperHeightPixelsV79(kind,size=256,grainAngle=0){
 if(!PAPER_TEXTURES_V79[kind])throw new Error('纸张纹理不存在。');if(!Number.isInteger(size)||size<16||size>1024||!Number.isFinite(grainAngle)||grainAngle<0||grainAngle>180)throw Error('纸面像素规格或纤维角度无效。');
 const angle=grainAngle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),fiberAngle=angle+Math.atan(.2),fc=Math.cos(fiberAngle),fs=Math.sin(fiberAngle),wave=(x,y,k,theta)=>Math.sin(2*Math.PI*(Math.round(k*Math.cos(theta))*x+Math.round(k*Math.sin(theta))*y)/size);
 let seed=87179;const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296,out=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=random(),grain=kind==='smooth'?n*.08:kind==='linen'?.5+.2*wave(x,y,32,angle)+.2*wave(x,y,32,angle+Math.PI/2):kind==='laid'?.5+.32*wave(x,y,13,angle+Math.PI/2)+n*.08:.4+n*.2;
  const value=Math.round(255*Math.max(0,Math.min(1,grain)));out.set([value,value,value,255],(y*size+x)*4);
 }
 if(['fiber','kraft','corrugated'].includes(kind))for(let i=0;i<size*6;i++){
  const x=Math.floor(random()*size),y=Math.floor(random()*size),length=3+Math.floor(random()*14),v=70+Math.floor(random()*140);
  for(let j=0;j<length;j++){const xx=(x+Math.round(j*fc)+size)%size,yy=(y+Math.round(j*fs)+size)%size;out.set([v,v,v,255],(yy*size+xx)*4);}
 }
 return out;
}
export function corrugatedSectionPixelsV79(size=256,coreColor){const tint=typeof coreColor==='string'&&/^#[0-9a-f]{6}$/i.test(coreColor)?[1,3,5].map(i=>parseInt(coreColor.slice(i,i+2),16)):null;const out=new Uint8ClampedArray(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const n=y/size,wave=.5+.31*Math.sin(x/size*Math.PI*2),liner=n<.14||n>.86,flute=Math.abs(n-wave)<.025,base=tint?tint.map(c=>Math.round(c*(liner?1:flute?.85:.57))):liner?[177,144,96]:flute?[151,117,76]:[99,77,50];out.set([...base,255],(y*size+x)*4);}return out;}
