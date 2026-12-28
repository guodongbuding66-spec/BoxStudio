// User-measured same-material dimension calibration for the two legacy net engines.
// Stored legacy length/width/height keep their original meanings. The display mode
// and sample calibration are additive; no default carton compensation is invented.
export const LEGACY_TEMPLATES_V88=new Set(['side-seal-rsc','mailer-150010']);
export const CALIBRATION_SCHEMA_V88='boxstudio.legacy-measurement-v88';
export const SAMPLE_RANGE_V88=.20;
const AXES=['L','W','H'],KEYS=['length','width','height'],MIN=[80,60,25],EPS=1e-6;
const round=n=>Math.round(n*1000)/1000,ceil=n=>Math.ceil(n*1000-EPS)/1000,floor=n=>Math.floor(n*1000+EPS)/1000;
const num=(v,label)=>{if(v===''||v==null||!Number.isFinite(Number(v)))throw Error(label+'必须是有效毫米数值。');return Number(v);};
const triplet=(values,label)=>Object.fromEntries(AXES.map(k=>{const v=num(values?.[k],label+' '+k);if(v<.1||v>6000)throw Error(label+' '+k+'须在 0.1–6000 mm。');return[k,round(v)];}));
const rawTriplet=s=>Object.fromEntries(AXES.map((k,i)=>[k,round(Number(s[KEYS[i]]))]));
const string=(x,max=80)=>String(x??'').slice(0,max);
export function legacyCreaseBasisV88(geo){
 if(geo?.template==='side-seal-rsc'){const p=geo.panelMap;return{L:round(p.front.w),W:round(p.left.w),H:round(p.front.h)};}
 if(geo?.template==='mailer-150010'){const p=geo.panelMap;return{L:round(p.base.w),W:round(p.base.h),H:round(p.front.h)};}
 return null;
}
export function legacyProcessV88(s){
 const paper=s.paperV77||{},texture=paper.textureV79||{};
 return{template:s.template,thickness:round(Number(s.thickness||0)),materialId:string(s.materialId),paperId:string(paper.id),flute:string(s.flute),layers:Number(s.layers||1),compensation:Boolean(s.compensation),glue:s.template==='side-seal-rsc'?round(Number(s.glue||0)):null,wing:s.template==='mailer-150010'?round(Number(s.wing||0)):null,wingRegime:s.template==='mailer-150010'?(Number(s.height)>Number(s.wing)?'height-dominated':'fixed-wing'):null,fluteLayers:Number(texture.fluteLayers||0),flutePitch:Number(texture.flutePitch||0),...(s.windowV89!=null?{windowV89:JSON.stringify(s.windowV89)}:{}),...(paper.insideV92!==undefined?{insideV92:JSON.stringify(paper.insideV92)}:{})};
}
function validateMeasurements(measured){
 const inside=triplet(measured?.inside,'实测内尺寸'),basis=triplet(measured?.basis,'实测折线基准'),external=triplet(measured?.external,'实测外尺寸');
 for(const k of AXES){if(external[k]<inside[k]-EPS)throw Error('样本外尺寸 '+k+' 不能小于内尺寸。');const cap=Math.min(100,inside[k]*.35);if(Math.abs(basis[k]-inside[k])>cap+EPS||external[k]-inside[k]>cap+EPS)throw Error('样本 '+k+' 口径差值异常大，请核对真实测量（≤ 100 mm 且 ≤ 内尺寸35%）。');}
 return{inside,basis,external};
}
function profileData(p,s){
 if(!p||p.schema!==CALIBRATION_SCHEMA_V88||p.template!==s.template)throw Error('校准样本盒型或版本不匹配。');
 if(typeof p.label!=='string'||!p.label.trim()||p.label.length>80)throw Error('实测样本标识无效。');
 const measured=validateMeasurements(p.measured),current=legacyProcessV88(s);
 if(!p.process||[...new Set([...Object.keys(current),...Object.keys(p.process)])].some(k=>p.process[k]!==current[k]))throw Error('纸厚、纸材、楞型、层数或结构工艺已不同于实测样本；请重新校准。');
 return{measured,current};
}
export function legacyMeasurementV88(s,basis){
 if(!LEGACY_TEMPLATES_V88.has(s.template)||!basis)return null;const raw=rawTriplet(s),profile=s.legacyCalibrationV88;
 let calibration={active:false,stale:false,reason:'尚无同纸材实测样本；外尺寸不可可靠计算。'},inside=raw,external=null,supportedModes=['internal','manufacturing'];
 if(profile){try{
  const {measured}=profileData(profile,s),range=Object.fromEntries(AXES.map(k=>[k,{min:ceil(measured.basis[k]*(1-SAMPLE_RANGE_V88)),max:floor(measured.basis[k]*(1+SAMPLE_RANGE_V88))}]));
  if(AXES.some(k=>basis[k]<range[k].min-EPS||basis[k]>range[k].max+EPS))throw Error('当前实际折线基准超出实测样本 ±20% 范围；请重新校准，不外推。');
  const basisAllowance=Object.fromEntries(AXES.map(k=>[k,round(measured.basis[k]-measured.inside[k])])),outerAllowance=Object.fromEntries(AXES.map(k=>[k,round(measured.external[k]-measured.inside[k])]));
  inside=Object.fromEntries(AXES.map(k=>[k,round(basis[k]-basisAllowance[k])]));external=Object.fromEntries(AXES.map(k=>[k,round(inside[k]+outerAllowance[k])]));
  if(AXES.some(k=>inside[k]<.1||external[k]<inside[k]-EPS))throw Error('样本差值导致无效成品尺寸，请重新校准。');
  calibration={active:true,stale:false,label:profile.label,measured,range,basisAllowance,outerAllowance,reason:'采用同工艺实测样本差值，±20% 范围内线性估算；仍需成品打样。'};supportedModes=['internal','manufacturing','external'];
 }catch(e){calibration={active:false,stale:true,label:typeof profile.label==='string'?profile.label:'',reason:e.message+' 仍使用原有刀版几何，外尺寸已停用。'};inside=raw;external=null;}}
 const requested=s.legacyInputModeV88||'internal',mode=supportedModes.includes(requested)?requested:'manufacturing';
 return{schema:CALIBRATION_SCHEMA_V88,calibration,raw,basis,inside,external,mode,supportedModes,display:mode==='manufacturing'?basis:mode==='external'?external:inside};
}
export function createLegacyCalibrationV88(structure,normalized,basis,measured,label){
 if(!LEGACY_TEMPLATES_V88.has(normalized.template))throw Error('此盒型不使用旧引擎样本校准。');
 label=String(label||'').trim();if(!label||label.length>80)throw Error('请填写 1–80 字的实测样本标识。');
 const next=structuredClone(structure);next.legacyCalibrationV88={schema:CALIBRATION_SCHEMA_V88,template:normalized.template,label,process:legacyProcessV88(normalized),measured:validateMeasurements(measured)};
 next.legacyInputModeV88='manufacturing';next.sizeType='internal';
 const check=legacyMeasurementV88({...normalized,...next},basis);if(!check.calibration.active)throw Error(check.calibration.reason);return next;
}
export function clearLegacyCalibrationV88(structure){const next=structuredClone(structure);delete next.legacyCalibrationV88;if(next.legacyInputModeV88==='external')next.legacyInputModeV88='manufacturing';next.sizeType='internal';return next;}
export function legacyRangesV88(s,info){
 return KEYS.map((key,i)=>{const k=AXES[i],raw=Number(s[key]),basisOffset=info.basis[k]-raw,displayOffset=info.display[k]-raw;
  let rawMin=MIN[i],rawMax=Math.max(3000,raw);
  if(info.calibration.active){const ref=info.calibration.range[k];rawMin=Math.max(rawMin,ref.min-basisOffset);rawMax=Math.min(rawMax,ref.max-basisOffset);}
  return{key,min:ceil(rawMin+displayOffset),max:floor(rawMax+displayOffset),step:.001,label:['长 L','宽 W','高 H'][i]};
 });
}
export function setLegacyModeV88(structure,info,mode){if(!info.supportedModes.includes(mode))throw Error('此盒型未提供可靠外尺寸；先使用同纸厚、同工艺的实测样本校准。');const next=structuredClone(structure);next.legacyInputModeV88=mode;next.sizeType='internal';return next;}
export function setLegacySizeV88(structure,info,key,raw){
 const range=legacyRangesV88(structure,info).find(r=>r.key===key);if(!range)throw Error('未知旧盒型尺寸轴。');const value=num(raw,range.label);
 if(value<range.min-EPS||value>range.max+EPS)throw Error(range.label+'须在 '+range.min+'–'+range.max+' mm'+(info.calibration.active?'（实测样本有效范围；超出需新样本）':'')+'。');
 const i=KEYS.indexOf(key),next=structuredClone(structure);next[key]=round(Number(next[key])+value-info.display[AXES[i]]);return next;
}
export function calibrationRecordV88(structure,info){return{schema:CALIBRATION_SCHEMA_V88,template:structure.template,units:'mm',sample:structuredClone(structure.legacyCalibrationV88||null),current:{legacyInput:info.raw,actualCreaseBasis:info.basis,estimatedInside:info.calibration.active?info.inside:null,estimatedOutside:info.external,modelActive:info.calibration.active,stale:info.calibration.stale,mode:info.mode,reason:info.calibration.reason,applicableBasisRange:info.calibration.range||null,basisMinusInside:info.calibration.basisAllowance||null,outerMinusInside:info.calibration.outerAllowance||null},limitations:['当前折线基准来自实际参数化面板，不是成品外接尺度。','用户实测同纸厚、同工艺样本差值，仅在每个折线基准轴 ±20% 范围内线性估算。','未自动求解折弯、槽口、压线回弹或厂家材料补偿；正式生产前须实物打样。']};}
