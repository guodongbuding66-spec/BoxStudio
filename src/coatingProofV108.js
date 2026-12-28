// Display-only model. Values are authored optical appearance targets, not measured BRDFs.
// The additive clear layer never changes ink colour, UVs or structural paper caliper.
export const COATINGS_V108=Object.freeze({
 silk:Object.freeze({name:'丝光薄涂',coat:.72,coatR:.36,rough:.53,grain:.72}),
 gloss:Object.freeze({name:'镜亮覆膜',coat:1,coatR:.085,rough:.2,grain:.16}),
 velvet:Object.freeze({name:'柔雾哑膜',coat:.26,coatR:.91,rough:.96,grain:.38})
});
const ok=(c)=>c&&Object.hasOwn(COATINGS_V108,c.type)&&Number.isInteger(c.amount)&&c.amount>=0&&c.amount<=100;
export function normalizeCoatingV108(c){return ok(c)&&c.amount>0?{type:c.type,amount:c.amount}:null;}
export function coatingDescriptorV108(c){c=normalizeCoatingV108(c);return c?COATINGS_V108[c.type].name+' · '+c.amount+'%':'无附加涂层';}
export function coatingResponseV108(base,c){
 c=normalizeCoatingV108(c);if(!c)return {roughness:base.roughness,clearcoat:base.clearcoat,clearcoatRoughness:base.clearcoatRoughness,grain:1};
 const t=COATINGS_V108[c.type],a=c.amount/100,mix=(x,y)=>x+(y-x)*a;
 return {roughness:mix(base.roughness,t.rough),clearcoat:mix(base.clearcoat,t.coat),clearcoatRoughness:mix(base.clearcoatRoughness,t.coatR),grain:mix(1,t.grain)};
}
export function withCoatingV108(scene,c){const next={...scene};delete next.coatingV108;c=normalizeCoatingV108(c);if(c)next.coatingV108=c;return next;}
export function applyCoatingV108(mesh,c){
 const m=mesh.material;if(!mesh._baseGrainV108)mesh._baseGrainV108={bump:m.bumpScale,normal:[m.normalScale.x,m.normalScale.y],amplitude:m.userData.bumpAmplitudeV80};
 const base=mesh._baseGrainV108,r=coatingResponseV108(m,c),was=!!mesh._coatV108,now=!!normalizeCoatingV108(c);
 if(!was&&!now)return;
 m.roughness=r.roughness;m.clearcoat=r.clearcoat;m.clearcoatRoughness=r.clearcoatRoughness;
 m.bumpScale=base.bump*r.grain;m.normalScale.set(base.normal[0]*r.grain,base.normal[1]*r.grain);
 if(Number.isFinite(base.amplitude))m.userData.bumpAmplitudeV80=base.amplitude*r.grain;
 if(was!==now)m.needsUpdate=true;mesh._coatV108=now;
}
export function proofDimsV108(ratio,long){const [w,h]=['1:1','16:9','9:16','4:3','3:4'].includes(ratio)?ratio.split(':').map(Number):[4,3];return w>=h?[long,Math.round(long*h/w)]:[Math.round(long*w/h),long];}
