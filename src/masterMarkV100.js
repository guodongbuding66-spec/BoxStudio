import {fontGlyphIssuesV74} from './fontSystemV74.js';
// Explicit, opt-in, dual-face master shipping marks. Legacy ordinary projects
// (including the existing V85 examples) are not silently converted.
import {CUSTOMER_PROFILES} from './customerProfiles.js';
import {PACKAGING_RULE_PROFILES,validatePackagingRuleState} from './rules.js';
import {barcodeChecksV70,barcodeSizeV70} from './barcodeGroupV70.js';
import {markSafeBoundsV99,markBoundsInsideV99} from './markTransformV99.js';
import {isPackageNoticeVisible,renderTemplate} from './variables.js';
export const MASTER_MARK_ID_V100='v85-us-side-seal-master-v100';
export const MASTER_MARK_SCHEMA_V100='boxstudio.master-mark-v100';
export const MASTER_MARK_MARKER_V100=Object.freeze({schema:MASTER_MARK_SCHEMA_V100,profile:'us-side-seal'});
const profile=CUSTOMER_PROFILES['us-export-master'],rule=PACKAGING_RULE_PROFILES['us-side-seal'];
export const MASTER_MARK_FIXED_V100=profile.defaultVariables;
export const MASTER_MARK_ROLE_TEXT_V100=Object.freeze({
 sku:'SKU: {{sku}}',carton:'CARTON {{packageIndex}} / {{packageCount}}',
 references:'CRN: {{crn}}\nCONTRACT: {{contractNo}}',
 countries:'MADE IN {{originCountry}}\nDESTINATION: {{destinationCountry}}',
 weight:'N.W.: {{nw}} {{weightUnit}}   G.W.: {{gw}} {{weightUnit}}',
 dimensions:'MEAS: {{length}} × {{width}} × {{height}} {{dimensionUnit}}',
 notice:'Please note the product has {{packageCount}} packages,\nand this is the package {{packageIndex}}',
});
const roles=Object.keys(MASTER_MARK_ROLE_TEXT_V100),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const normalizedTemplate=s=>String(s??'').replace(/{{\s*(\w+)\s*}}/g,'{{$1}}').replace(/\s+/g,' ').trim();
const valid=(s,re)=>typeof s==='string'&&re.test(s),asciiDecimal=/^(?:\d+)(?:\.\d+)?$/,digits=/^\d+$/;
export function masterMarkActiveV100(state){return state?.schema==='boxstudio-standalone-mark'&&(own(state,'masterMarkV100')||state.markTemplateId===MASTER_MARK_ID_V100);}
export function masterMarkFixedVariablesV100(state){return masterMarkActiveV100(state)?MASTER_MARK_FIXED_V100:null;}
export function validateMasterMarkMarkerV100(state){
 if(!masterMarkActiveV100(state))return true;
 const m=state.masterMarkV100;
 if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).length!==2||m.schema!==MASTER_MARK_SCHEMA_V100||m.profile!==rule.id||state.markTemplateId!==MASTER_MARK_ID_V100)throw new Error('美线主模板规则标记无效；请从主模板重新创建项目。');
 return true;
}
export function assertMasterMarkDataEditV100(state,patch,{syncDimensions=false}={}){
 const fixed=masterMarkFixedVariablesV100(state);if(!fixed)return true;
 validateMasterMarkMarkerV100(state);
 if(syncDimensions)throw new Error('美线主模板包装尺寸是业务数据，不是唛头画板尺寸；必须手动填写。');
 for(const [key,value]of Object.entries(fixed))if(own(patch||{},key)&&String(patch[key]).trim()!==value)throw new Error('美线主模板固定 '+key+' = '+value+'；不允许自动换单位或国家。');
 return true;
}
function actualFaces(state){
 const all=state.markFacesV74,active=state.activeMarkFaceV74;
 if(!all||!['front','side'].includes(active))return null;
 // The active live document is authoritative; sync snapshots may be stale
 // during a patch, export or direct preflight before commit.
 return Object.fromEntries(['front','side'].map(face=>[face,face===active?{elements:state.elements,artboard:state.artboard}:all[face]]));
}
function roleValid(e,role){return e?.type===(role==='notice'?'notice':'text')&&e.group==='marks'&&e.panelId==='label'&&e.hidden!==true&&normalizedTemplate(e.template)===normalizedTemplate(MASTER_MARK_ROLE_TEXT_V100[role])&&!!e.fontIdV74&&!!e.textStyleV76&&(!e.printFinishV79||e.printFinishV79.type==='none');}
function faceStructure(state,board){const width=board.width,height=board.height;return {...state.structure,template:'imported',length:width,width:height,height:1,thickness:1,safe:8,bleed:0,compensation:false,importedGeometry:{source:'Standalone master mark',width,height,panels:[{id:'label',label:'唛头画布',kind:'panel',role:'artboard',x:0,y:0,w:width,h:height}],cutLines:[],creaseLines:[],perfLines:[],glueLines:[]}};}
function visible(e,v,state){return e&&e.group==='marks'&&e.hidden!==true&&!state.hiddenGroups?.marks&&!(e.type==='notice'&&!isPackageNoticeVisible(v));}
const collision=(a,b)=>a.x<b.x+b.w-1e-6&&a.x+a.w>b.x+1e-6&&a.y<b.y+b.h-1e-6&&a.y+a.h>b.y+1e-6;
const labelRe=/^(?:sku\s*:|crn\s*:|contract(?:\s+no\.?)?\s*:|n\.w\.\s*:|g\.w\.\s*:|meas(?:ure(?:ment)?)?\s*:|made\s+in\b|destination\s*:|carton\s+\S)/i;
const bindings=Object.values(MASTER_MARK_ROLE_TEXT_V100).map(normalizedTemplate);
export function masterMarkChecksV100(state){
 if(!masterMarkActiveV100(state))return [];
 const issues=[],emit=(code,message,face,elementId)=>issues.push({severity:'error',code:'MASTER_'+code,message:(face?(face==='front'?'正唛：':'侧唛：'):'美线主模板：')+message,...(face?{face}:{}),...(elementId?{elementId}:{})});
 try{validateMasterMarkMarkerV100(state);}catch(e){emit('MARKER',e.message);return issues;}
 const v=state.variables||{},fixed=MASTER_MARK_FIXED_V100;
 if(state.customerProfileId!==profile.id||state.packagingRuleProfileId!==rule.id)emit('PROFILE','必须保留 US Export Master / 美线侧封箱规则。');
 if(!Array.isArray(state.lockedVariables)||Object.keys(fixed).some(k=>!state.lockedVariables.includes(k)))emit('LOCKS','固定国家和计量单位字段必须保留锁定。');
 for(const [key,value]of Object.entries(fixed))if(v[key]!==value)emit('FIXED_'+key,key+' 必须为 '+value+'（不能自动换算）。');
 for(const key of [...rule.requiredVariables,'qrValue','length','width','height','packageIndex','packageCount'])if(typeof v[key]!=='string'||!v[key].trim())emit('REQUIRED_'+key,'缺少 '+key+'。');
 for(const key of ['nw','gw','length','width','height'])if(!valid(v[key],asciiDecimal)||!Number.isFinite(Number(v[key]))||(['length','width','height'].includes(key)?Number(v[key])<=0:Number(v[key])<0))emit('NUMBER_'+key,key+' 请输入真实十进制数值，不接受指数、十六进制或单位拼接。');
 if(Number(v.gw)<Number(v.nw))emit('WEIGHT','毛重不能小于净重。');
 for(const key of ['packageIndex','packageCount'])if(!valid(v[key],digits)||!Number.isSafeInteger(Number(v[key]))||Number(v[key])<1)emit('INTEGER_'+key,key+' 必须为正整数。');
 if(Number(v.packageIndex)>Number(v.packageCount))emit('PACKAGE_INDEX','当前箱号不能大于总箱数。');
 // The native CODE39 combo's normalization must never disagree with the
 // printed bound SKU, including lower-case or stripped whitespace.
 if(!valid(v.sku,/^[0-9A-Z .$/+%\-]+$/)||v.sku!==v.sku.trim())emit('SKU_CODE39','SKU 必须与 Code39 实际载荷逐字一致（标准大写字母、数字及允许符号，不自动改大小写）。');
 for(const key of ['sku','crn','contractNo','qrValue'])if(typeof v[key]==='string'&&(/[\u0000-\u001f]/.test(v[key])||/{{|}}/.test(v[key])))emit('LITERAL_'+key,key+' 必须是实际业务文本而不是控制字符或二次占位符。');
 const faces=actualFaces(state);if(!faces){emit('FACES','必须有完整正唛与侧唛。');return issues;}
 const printed=[];
 for(const [face,record]of Object.entries(faces)){
  if(!record||!Array.isArray(record.elements)||!record.artboard){emit('FACE_MISSING','缺少印刷面。',face);continue;}
  const els=record.elements,needed=[],board=record.artboard;
  for(const role of roles){const id='v100-'+face+'-'+role,e=els.find(x=>x?.id===id);
   if(!roleValid(e,role)||state.hiddenGroups?.marks){emit('ROLE_'+role,'缺少可见原生绑定对象 / 内容被改写：'+id+'。请恢复主模板原始绑定。',face,id);continue;}
   try{const b=markSafeBoundsV99(e);if(!markBoundsInsideV99(b,board,{margin:8}))emit('SAFE_'+role,'关键字段及保留区域需在 8mm 安全边距内。',face,id);needed.push({e,b});}catch(error){emit('BOUNDS_'+role,error.message,face,id);}
  }
  for(const e of els.filter(x=>visible(x,v,state))){
   printed.push(e);
   if(['text','notice'].includes(e.type)&&!roles.some(role=>e.id==='v100-'+face+'-'+role)&&String(e.template??'').split('\n').some(t=>labelRe.test(t.trim()))&&!bindings.includes(normalizedTemplate(e.template)))emit('EXTRA_LITERAL','额外业务标签不是已验证的完整绑定，请用主模板变量而非手工副本。',face,e.id);
  }
  const groups=els.filter(e=>e?.type==='barcode-qr-group'&&visible(e,v,state));
  if(face==='front'){
   const e=groups.find(g=>g.id==='v100-front-code'),size=e&&barcodeSizeV70(e.w,e.h);
   if(!e||groups.length!==1||e.lockAspect!==true||!size||e.preset!==size.preset||e.r||e.barcodeType!=='CODE39'||normalizedTemplate(e.barcodeValue)!=='{{sku}}'||normalizedTemplate(e.qrValue)!=='{{qrValue}}')emit('CODE_BINDING','必须保留唯一可见、正向、比例锁定的标准/紧凑 Code39 + QR 整体，分别绑定 SKU 与 QR 数据。',face,'v100-front-code');
   if(e){try{const b=markSafeBoundsV99(e);if(!markBoundsInsideV99(b,board,{margin:8}))emit('SAFE_CODE','编码组合及留白需位于 8mm 安全区。',face,e.id);needed.push({e,b});}catch(error){emit('BOUNDS_CODE',error.message,face,e.id);}}
  }else if(groups.length)emit('EXTRA_CODE','侧唛主模板不新增第二套固定编码；如需，建立独立客户规则。',face,groups[0].id);
  for(let i=0;i<needed.length;i++)for(let j=i+1;j<needed.length;j++)if(collision(needed[i].b,needed[j].b))emit('ROLE_OVERLAP','关键对象 / 多包裹保留区域相互重叠：'+needed[i].e.id+'、'+needed[j].e.id,face,needed[i].e.id);
  // Non-role decorations are welcome outside reserved critical ink. Without
  // actual paint intersection proof, do not allow an overlapping picture,
  // extra label, solid or icon to obscure a business field.
  for(const e of els.filter(x=>visible(x,v,state)&&!needed.some(n=>n.e.id===x.id))){
   try{const b=markSafeBoundsV99(e);const hit=needed.find(n=>collision(n.b,b));if(hit)emit('EXTRA_OVERLAP','附加对象占用关键字段或多箱提示预留区域：'+e.id+'、'+hit.e.id,face,e.id);}catch(error){emit('EXTRA_BOUNDS',error.message,face,e.id);}
  }
  try{for(const c of barcodeChecksV70({...state,elements:els,artboard:board,structure:faceStructure(state,board)}))if(c.severity==='error')emit(c.code,c.message,face,c.elementId);}catch(error){emit('CODE_CHECK',error.message,face);}
 }
 // Reuse the built-in rule contract, but only feed actual printed elements.
 // Hidden or a manually typed literal cannot satisfy repeated CRN bindings.
 for(const c of validatePackagingRuleState({ ...state,elements:printed },rule.id))if(c.severity==='error'){
  const matches=c.code==='rule.crn.bindings'?/^(\d+) binding\(s\); minimum (\d+)$/.exec(c.detail):null;
  emit(c.code,matches?'实际可见 CRN 绑定 '+matches[1]+' 处；至少需要 '+matches[2]+' 处。':c.detail);
 }
 return issues;
}
export function assertMasterMarkProductionV100(state){
 const issues=masterMarkChecksV100(state);
 if(masterMarkActiveV100(state)&&!issues.length){
  for(const e of (state.elements||[]).filter(e=>visible(e,state.variables,state)&&roles.some(role=>e.id==='v100-'+state.activeMarkFaceV74+'-'+role))){
   try{for(const message of fontGlyphIssuesV74(e,renderTemplate(e.template,state.variables),state.variables))issues.push({severity:'error',code:'MASTER_NATIVE_FONT',face:state.activeMarkFaceV74,elementId:e.id,message:e.id+'：'+message});}catch(error){issues.push({severity:'error',code:'MASTER_NATIVE_FONT',face:state.activeMarkFaceV74,elementId:e.id,message:error.message});}
  }
 }
 if(issues.length)throw Object.assign(new Error(issues.map(c=>c.message).join('\n')),{code:'MASTER_MARK_PRODUCTION_BLOCKED_V100',issues});return true;
}
