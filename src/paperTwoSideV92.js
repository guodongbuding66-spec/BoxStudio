// Original illustrative optical profiles; never assert measured board or coating specifications.
import {PAPER_FINISHES_V75} from './studioConfigV75.js';
import {PAPER_TEXTURES_V79,paperTextureSettingsV79} from './paperTextureV79.js';
export const INSIDE_FINISHES_V92=['paper','matte','coated','gloss','satin','soft-touch'];
export const INSIDE_TEXTURES_V92=['smooth','fiber','kraft','linen','laid'];
const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function validateInsideV92(input){
 if(input===undefined)return undefined;
 if(!input||input.schema!=='boxstudio.paper-inside-v92'||!INSIDE_FINISHES_V92.includes(input.finish)||!hex(input.coreColor)||!INSIDE_TEXTURES_V92.includes(input.texture?.kind))throw Error('双面纸材：内侧效果、纹理或纸芯颜色无效。');
 const t=input.texture;
 if(!finite(t.scale,2,80)||!finite(t.strength,0,1)||!finite(t.angle,0,180)||!finite(input.roughness,.08,1)||!finite(input.specular,0,1))throw Error('双面纸材：粗糙度、高光、纸纹毫米尺度、方向或强度超出范围。');
 return{schema:'boxstudio.paper-inside-v92',finish:input.finish,coreColor:input.coreColor.toLowerCase(),roughness:input.roughness,specular:input.specular,texture:{kind:t.kind,scale:t.scale,strength:t.strength,angle:t.angle}};
}
export function insideResponseV92(paper){
 const inside=validateInsideV92(paper?.insideV92);if(!inside)return null;
 const finish=PAPER_FINISHES_V75[inside.finish];
 return {...inside,metalness:0,clearcoat:finish.clearcoat||0,clearcoatRoughness:finish.clearcoatRoughness??.2,bumpAmplitude:PAPER_TEXTURES_V79[inside.texture.kind].amplitude*inside.texture.strength/inside.texture.scale};
}
function preset(id,name,face,inner,thickness,finish,outerKind,insideFinish,insideKind,coreColor,scale=12,angle=0,flute='',fluteLayers=1,flutePitch=3.2){
 return {id,name,face,inner,thickness,finish,textureV79:paperTextureSettingsV79({kind:outerKind,scale,strength:.55,fluteLayers,flutePitch,grainAngleV85:angle}),...(flute?{flute}:{}),insideV92:validateInsideV92({schema:'boxstudio.paper-inside-v92',finish:insideFinish,coreColor,roughness:PAPER_FINISHES_V75[insideFinish].roughness,specular:.85,texture:{kind:insideKind,scale:12,strength:.5,angle:0}})};
}
export const PAPER_PRESETS_V92=Object.freeze([
 preset('c1s-duplex-v92','单面涂布灰芯卡','#f6f4ef','#a8a59c',.52,'coated','smooth','paper','fiber','#a19b8e'),
 preset('c2s-duplex-v92','双面涂布白芯卡','#fbfaf3','#f5f3ea',.48,'gloss','smooth','coated','smooth','#e2dfd1'),
 preset('kraft-white-duplex-v92','白面牛皮背卡','#f8f5ec','#b69a68',.58,'coated','smooth','paper','kraft','#bb9a69'),
 preset('black-kraft-duplex-v92','黑面牛皮背卡','#363735','#bb9666',.63,'soft-touch','smooth','paper','kraft','#bc9c77'),
 preset('linen-white-duplex-v92','米白布纹 · 光滑内面','#e5d7bc','#f8f2de',.62,'matte','linen','satin','smooth','#ddd0b4',16,90),
 preset('white-e-kraft-duplex-v92','白面 E 楞 · 牛皮内面','#f8f6ef','#b79868',1.6,'coated','corrugated','paper','kraft','#ba935a',12,0,'E',1,3.2)
]);
