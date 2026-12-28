// Local shot specifications only. Never put artwork, boards, files, objects or display names into the recipe fields.
import { lightingSettingsV74, LIGHT_RIGS_V74 } from './studioLightingV74.js';
import { SCENES_V71 } from './scene3dV71.js';
import { REFLECTION_ENVIRONMENTS_V85 } from './reflectionEnvironmentV85.js';

export const LIBRARY_KEY = 'boxstudio.studio-shot-library.v1';
const KIND = 'boxstudio.studio-shots', MAX = 24, LIMIT = 65536;
const ranges = {yaw:[-2*Math.PI,2*Math.PI],pitch:[-1.5,1.5],zoom:[.3,3],fov:[20,80],shadowOpacity:[0,.8],environmentIntensity:[0,2],environmentAngle:[-180,180],key:[0,8],fill:[0,5],rim:[0,5],ambient:[0,2],azimuth:[-180,180],elevation:[10,85],temperature:[2700,7500],exposure:[.3,2]};
const choices = {outputRatio:['1:1','16:9','9:16','4:3','3:4'], projection:['perspective','orthographic'],preset:Object.keys(SCENES_V71), lightRig:Object.keys(LIGHT_RIGS_V74),environmentRig:Object.keys(REFLECTION_ENVIRONMENTS_V85),pedestal:['none','block','round']};
const fields = [...Object.keys(ranges), ...Object.keys(choices), 'background','pedestalColor','shadow'];
const plain = o => o!==null && typeof o==='object' && !Array.isArray(o) && [null,Object.prototype].includes(Object.getPrototypeOf(o));
const exact = (o,keys)=>plain(o)&&keys.length===Object.keys(o).length&&keys.every(k=>Object.hasOwn(o,k));
const color = x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const fail = s=>{throw new Error(s);};
function validated(shot){
 if(!exact(shot,fields))fail('配方字段不完整，或含有非摄影数据。');
 for(const [k,[min,max]] of Object.entries(ranges))if(!Number.isFinite(shot[k])||shot[k]<min||shot[k]>max)fail('摄影参数超出范围：'+k);
 for(const [k,values] of Object.entries(choices))if(!values.includes(shot[k]))fail('未知摄影选项：'+k);
 if((shot.preset==='transparent'?shot.background!==null:!color(shot.background))||!color(shot.pedestalColor)||typeof shot.shadow!=='boolean')fail('背景、展台颜色或阴影设置无效。');
 return Object.fromEntries(fields.map(k=>[k,shot[k]]));
}
export function captureShot(scene){
 if(scene.backgroundImage)fail('当前使用自定义背景图片；配方不会复制或删除私图。请先移除图片背景。');
 const shot=Object.fromEntries(fields.map(k=>[k,scene[k]]));
 if(Number.isFinite(shot.yaw)&&Math.abs(shot.yaw)>2*Math.PI)shot.yaw%=2*Math.PI;
 return validated(shot);
}
export function useShot(scene,shot){if(scene.backgroundImage)fail('请先移除自定义背景图片，套用配方不会替您删除私图。');return {...scene,...validated(shot)};}
const make=(id,name,note,opts)=>Object.freeze({id,name,note,shot:Object.freeze(captureShot({...lightingSettingsV74({lightRig:opts.lightRig}),yaw:.66,pitch:.36,zoom:1,projection:'perspective',fov:34,shadow:true,shadowOpacity:.22,outputRatio:'4:3',pedestal:'none',pedestalColor:'#dedbd4',...opts}))});
export const SHOTS=Object.freeze([
 make('catalog','目录正照','正交 · 方幅',{lightRig:'flat',environmentRig:'softbox',environmentIntensity:.65,preset:'paper',background:'#eff1ef',yaw:0,pitch:.065,projection:'orthographic',zoom:1.13,shadowOpacity:.12,outputRatio:'1:1'}),
 make('daylight','纸样侧光','侧窗 · 横幅',{lightRig:'window',environmentRig:'window',environmentAngle:-30,preset:'warm',background:'#e6ded3',yaw:-.68,pitch:.37,zoom:.98}),
 make('blue-hour','暮蓝展台','轮廓光 · 宽幅',{lightRig:'lowkey',environmentRig:'strip',environmentIntensity:.9,preset:'dark',background:'#263747',yaw:.9,pitch:.31,zoom:.75,outputRatio:'16:9',pedestal:'block',pedestalColor:'#536675'}),
 make('botanical','草木纸廊','柔光 · 竖幅',{lightRig:'soft',environmentRig:'window',environmentAngle:45,preset:'sage',background:'#d9e2d1',pitch:.51,zoom:.76,outputRatio:'3:4',pedestal:'round',pedestalColor:'#bac6ae'}),
 make('top','俯拍样册','高机位 · 横幅',{lightRig:'daylight',environmentRig:'softbox',preset:'blue',background:'#dae3e7',pitch:1.32,yaw:-.18,projection:'orthographic',zoom:1.08,shadowOpacity:.16}),
 make('cutout','透明产品图','无影 · 方幅',{lightRig:'beauty',environmentRig:'ring',preset:'transparent',background:null,outputRatio:'1:1',shadow:false,exposure:1,yaw:.62,pitch:.28})
]);
function validName(name){if(typeof name!=='string'||/[\u0000-\u001f\u007f]/u.test(name)||!name.trim()||[...name.trim()].length>32)fail('名称须为 1–32 个可见字符。');return name.trim().normalize('NFC');}
function validRows(rows){
 if(!Array.isArray(rows)||rows.length>MAX)fail('本机最多保存 24 个个人镜头。');
 const names=new Set();return rows.map(r=>{if(!exact(r,['name','shot']))fail('配方条目格式不正确。');const name=validName(r.name);if(names.has(name))fail('文件内镜头名称重复。');names.add(name);return {name,shot:validated(r.shot)};});
}
export function encodeShots(rows){return JSON.stringify({format:KIND,version:1,shots:validRows(rows)},null,2);}
export function decodeShots(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>LIMIT)fail('配方文件最大为 64 KiB。');
 let doc;try{doc=JSON.parse(text);}catch{fail('不是有效的镜头 JSON。');}
 if(!exact(doc,['format','version','shots'])||doc.format!==KIND||doc.version!==1)fail('不是支持的 BoxStudio 镜头配方文件。');
 return validRows(doc.shots);
}
export function addShots(rows,incoming){return validRows([...validRows(rows),...validRows(incoming)]);}
