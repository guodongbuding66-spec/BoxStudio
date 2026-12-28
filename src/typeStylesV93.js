// Content-free, portable character and paragraph snapshots. No persistent style
// links in authored objects: selected attributes are materialized, editable and
// exported via existing native type layout. Never copy source strings/offsets.
import {FONT_IDS_V79,fontFaceKeyV79,fontWeightV79} from './fontCatalogV79.js';
import {textStyleV76,layoutTextV76} from './textLayoutV76.js';
import {validateRichRunsV77} from './richTextLayoutV77.js';
import {selectionV82,richStylesAtV83,patchRichSelectionV83} from './textEditsV82.js';
import {validateAdvancedRunV92} from './typographyV92.js';
import {prepareFontsV74,fontGlyphIssuesV74,getFontV74,fontTextSvgV74} from './fontSystemV74.js';
import {resolveTextElementV79} from './textResolveV79.js';
import {renderTemplate} from './variables.js';
export const TYPE_STYLES_KEY_V93='boxstudio-type-styles-v93',TYPE_STYLES_SCHEMA_V93='boxstudio.type-styles.v93';
const group=(label,keys)=>Object.freeze({label,keys:Object.freeze(keys)});
export const TYPE_STYLE_GROUPS_V93=Object.freeze({
 character:Object.freeze({typeface:group('字体 / 真实字重 / 斜体',['fontId','fontWeightV79','bold','italic']),size:group('字号 · mm',['fontSize']),color:group('文字颜色',['color']),decoration:group('下划线 / 删除线',['underline','strike']),position:group('字距 / 基线 / 上下标',['trackingV92','baselineV92','scriptV92'])}),
 paragraph:Object.freeze({alignment:group('对齐 / 框内位置',['align','verticalAlign']),direction:group('横排 / 竖排',['direction']),rhythm:group('行距 / 全局字距 / 段间距',['lineHeight','letterSpacing','paragraphSpacingV92']),wrap:group('自动折行',['wrap'])})
});
const own=(obj,k)=>Object.hasOwn(obj,k),pick=(obj,keys)=>Object.fromEntries(keys.map(k=>[k,obj[k]])),keysFor=(kind,groups)=>groups.flatMap(g=>TYPE_STYLE_GROUPS_V93[kind][g].keys),charGroups=Object.keys(TYPE_STYLE_GROUPS_V93.character),paraGroups=Object.keys(TYPE_STYLE_GROUPS_V93.paragraph),validHex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max,boolean=v=>typeof v==='boolean';
export function isTypeFrameV93(el){return ['text','notice'].includes(el?.type)&&typeof el.template==='string'&&el.template.trim().length>0&&FONT_IDS_V79.has(el.fontIdV74)&&finite(el.fontSize,1,80)&&finite(el.w,4,1500)&&finite(el.h,4,1500);}
function requireFrame(el,{locked=false}={}){if(!isTypeFrameV93(el)||(!locked&&(el.locked||el.hidden)))throw Error('请选择可编辑的原生字体文字对象。');validateRichRunsV77(el.textRunsV77||[],el.template);return el;}
export function baseTypeStyleV93(el){requireFrame(el,{locked:true});const s=textStyleV76(el.textStyleV76),weight=fontWeightV79(el);return{fontId:el.fontIdV74,fontWeightV79:weight,bold:weight>=700,fontSize:el.fontSize,italic:s.italic,underline:s.underline,strike:s.strike,color:s.color,trackingV92:null,baselineV92:null,scriptV92:'normal'};}
function explicitPosition(s){return{...s,trackingV92:s.trackingV92??null,baselineV92:s.baselineV92??null,scriptV92:s.scriptV92||'normal'};}
function strictKeys(o,expected){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===[...expected].sort().join('|');}
function validatedAttributes(kind,groups,attrs){
 const spec=TYPE_STYLE_GROUPS_V93[kind];if(!spec||!Array.isArray(groups)||!groups.length||groups.some(g=>!own(spec,g))||new Set(groups).size!==groups.length||!strictKeys(attrs,keysFor(kind,groups)))throw Error('文字样式属性组无效。');
 if(kind==='character'){
  if(groups.includes('typeface')){if(!FONT_IDS_V79.has(attrs.fontId)||!Number.isInteger(attrs.fontWeightV79)||!boolean(attrs.bold)||attrs.bold!==(attrs.fontWeightV79>=700)||!boolean(attrs.italic))throw Error('字体样式无效。');fontFaceKeyV79(attrs.fontId,attrs.fontWeightV79,attrs);}
  if(groups.includes('size')&&!finite(attrs.fontSize,1,80))throw Error('字号必须为 1–80 mm。');
  if(groups.includes('color')&&!validHex(attrs.color))throw Error('文字色值无效。');
  if(groups.includes('decoration')&&(!boolean(attrs.underline)||!boolean(attrs.strike)))throw Error('文字装饰无效。');
  if(groups.includes('position')){if(!(attrs.trackingV92===null||Number.isInteger(attrs.trackingV92))||!(attrs.baselineV92===null||Number.isInteger(attrs.baselineV92))||!['normal','super','sub'].includes(attrs.scriptV92))throw Error('字符位置样式无效。');validateAdvancedRunV92({...attrs,...(attrs.trackingV92===null?{trackingV92:undefined}:{}),...(attrs.baselineV92===null?{baselineV92:undefined}:{})});}
 }else textStyleV76(attrs);
 return pick(attrs,keysFor(kind,groups));
}
export function validateTypeStyleV93(row){
 if(!strictKeys(row,['id','name','kind','groups','attributes'])||typeof row.id!=='string'||!/^type-style-[\w-]{1,90}$/.test(row.id)||typeof row.name!=='string'||row.name!==row.name.trim()||!row.name||row.name.length>60)throw Error('文字样式名称或记录无效。');
 const attributes=validatedAttributes(row.kind,row.groups,row.attributes);return {id:row.id,name:row.name,kind:row.kind,groups:[...row.groups],attributes};
}
// Character snapshot only includes groups uniform in the explicitly selected
// range. A mixed group is omitted, never sampled silently from its first letter.
export function sampleTypeStyleV93(el,kind,{range=null}={}){
 requireFrame(el,{locked:true});
 if(kind==='character'){
  let value=baseTypeStyleV93(el),groups=[...charGroups],mixed=[];
  if(range){const q=selectionV82(el.template,range.start,range.end);if(q.end<=q.start)throw Error('请选择一个或多个完整字符。');const r=richStylesAtV83(el.textRunsV77||[],q,value);value=explicitPosition(r.first);mixed=groups.filter(g=>TYPE_STYLE_GROUPS_V93.character[g].keys.some(k=>r.mixed.includes(k)));groups=groups.filter(g=>!mixed.includes(g));}
  else groups=groups.filter(g=>g!=='position');
  if(!groups.length)throw Error('所选字符的所有属性均混合，无法生成统一样式。请选择单一样式片段。');
  return{kind,groups,attributes:pick(value,keysFor(kind,groups)),mixed};
 }
 if(kind!=='paragraph')throw Error('文字样式类别无效。');
 const s=textStyleV76(el.textStyleV76);s.paragraphSpacingV92??=0;
 return{kind,groups:[...paraGroups],attributes:pick(s,keysFor(kind,paraGroups)),mixed:[]};
}
export function makeTypeStyleV93(name,sample,groups=sample.groups,id='type-style-'+crypto.randomUUID()){
 if(!Array.isArray(groups)||groups.some(g=>!sample.groups.includes(g)))throw Error('请选择已统一的属性组。');
 return validateTypeStyleV93({id,name:String(name||'').trim(),kind:sample.kind,groups,attributes:pick(sample.attributes,keysFor(sample.kind,groups))});
}
function subset(row,groups){row=validateTypeStyleV93(row);if(!groups?.length||groups.some(g=>!row.groups.includes(g))||new Set(groups).size!==groups.length)throw Error('请选择要应用的属性组。');return pick(row.attributes,keysFor(row.kind,groups));}
export function applyCharacterRangeV93(el,row,range,groups=row.groups){
 requireFrame(el);if(row.kind!=='character')throw Error('字符样式只能应用于字符选区。');const q=selectionV82(el.template,range?.start,range?.end);
 if(!Number.isInteger(q.start)||!Number.isInteger(q.end)||q.end<=q.start)throw Error('请选择目标文字。');
 const patch=subset(row,groups),next=structuredClone(el),base=baseTypeStyleV93(el);if(el.textStyleV76?.colorLinkV104)base.colorLinkV104={...el.textStyleV76.colorLinkV104};next.textRunsV77=patchRichSelectionV83(el.textRunsV77||[],q,base,patch);validateRichRunsV77(next.textRunsV77,next.template);return next;
}
export function applyTypeStyleFrameV93(el,row,groups=row.groups,{mode='base'}={}){
 requireFrame(el);const patch=subset(row,groups),next=structuredClone(el),s=textStyleV76(next.textStyleV76);
 if(row.kind==='paragraph'){next.textStyleV76=textStyleV76({...s,...patch});return next;}
 if(!['base','all'].includes(mode))throw Error('应用范围无效。');
 // Position fields are never applied to all characters accidentally. They
 // need an explicit selected character range because they encode semantics.
 if(groups.includes('position'))throw Error('字距 / 基线 / 上下标请仅应用到明确选择的字符范围。');
 if(own(patch,'fontId')){next.fontIdV74=patch.fontId;next.fontWeightV79=patch.fontWeightV79;next.bold=patch.bold;}
 if(own(patch,'fontSize'))next.fontSize=patch.fontSize;
 for(const k of ['italic','color','underline','strike'])if(own(patch,k))s[k]=patch[k];
 if(own(patch,'color')&&s.colorLinkV104&&String(el.textStyleV76.color).toLowerCase()!==patch.color.toLowerCase())s.colorLinkV104={...s.colorLinkV104,override:true};
 next.textStyleV76=textStyleV76(s);
 if(mode==='all'&&el.textRunsV77?.length){
  // Change only explicitly chosen properties on every existing rich segment,
  // preserving its offsets, variable association, and other local overrides.
  next.textRunsV77=el.textRunsV77.map(r=>({...r,...patch,...(own(patch,'color')&&r.colorLinkV104&&r.color.toLowerCase()!==patch.color.toLowerCase()?{colorLinkV104:{...r.colorLinkV104,override:true}}:{})}));
 }
 validateRichRunsV77(next.textRunsV77||[],next.template);fontFaceKeyV79(next.fontIdV74,fontWeightV79(next),next.textStyleV76);return next;
}
export function prepareFrameStyleBatchV93(state,row,ids,groups,{mode='base'}={}){
 if(!Array.isArray(ids)||!ids.length||ids.length>40||new Set(ids).size!==ids.length)throw Error('请选择 1–40 个不同文字对象。');
 const lookup=new Map(state.elements.map(e=>[e.id,e]));const frames=ids.map(id=>{const before=lookup.get(id);if(!before)throw Error('目标文字已删除。');const after=applyTypeStyleFrameV93(before,row,groups,{mode});return{id,before:structuredClone(before),after};});
 return{frames,projectId:state.projectId,face:state.activeMarkFaceV74,variables:structuredClone(state.variables||{})};
}
export async function proofTypeFrameV93(el,variables={}){
 await prepareFontsV74({elements:[el]});const text=renderTemplate(el.template,variables),resolved=resolveTextElementV79(el,variables);
 const issue=fontGlyphIssuesV74(el,text,variables)[0];if(issue)throw Error(issue);
 const layout=layoutTextV76(getFontV74(el.fontIdV74,fontWeightV79(el),el.textStyleV76),text,resolved);
 if(layout.overflow)throw Error('文字超出原文字框，不会自动改尺寸。');
 const paths=fontTextSvgV74(el,text,3,0,variables);if(!paths||!layout.commands.length)throw Error('当前文字无可印刷字形。');
 return {paths,lines:layout.lines,bounds:layout.bounds};
}
export async function proofFrameStyleBatchV93(plan){
 return Promise.all(plan.frames.map(async f=>{try{const after=await proofTypeFrameV93(f.after,plan.variables);let before=null;try{before=await proofTypeFrameV93(f.before,plan.variables);}catch{}return{id:f.id,ok:true,before,after};}catch(e){return{id:f.id,ok:false,error:e.message};}}));
}
export function commitStyleBatchV93(state,plan,proofs){
 if(state.projectId!==plan.projectId||state.activeMarkFaceV74!==plan.face||JSON.stringify(state.variables||{})!==JSON.stringify(plan.variables))throw Error('项目、编辑面或运输变量已改变，请先重新预览。');
 if(!Array.isArray(proofs)||proofs.length!==plan.frames.length||plan.frames.some(f=>!proofs.some(p=>p.id===f.id&&p.ok)))throw Error('所有目标都须通过真实字形预检。');
 const next=structuredClone(state),map=new Map(plan.frames.map(f=>[f.id,f]));next.elements=next.elements.map(el=>{const frame=map.get(el.id);if(!frame)return el;if(el.locked||JSON.stringify(el)!==JSON.stringify(frame.before))throw Error('目标对象已修改或锁定，请先重新预览。');map.delete(el.id);return structuredClone(frame.after);});
 if(map.size)throw Error('目标对象已删除，请先重新预览。');return next;
}
function validateRows(rows){if(!Array.isArray(rows)||rows.length>60)throw Error('最多保存 60 个文字样式。');const clean=rows.map(validateTypeStyleV93);if(new Set(clean.map(r=>r.id)).size!==clean.length||new Set(clean.map(r=>r.name.toLocaleLowerCase())).size!==clean.length)throw Error('样式 ID 或名称重复；请先删除重复项或改名称。');return clean;}
export function readTypeStylesV93(storage){const raw=storage.getItem(TYPE_STYLES_KEY_V93);if(!raw)return[];if(raw.length>180000)throw Error('本机文字样式库过大。');return validateRows(JSON.parse(raw));}
function write(storage,rows){const clean=validateRows(rows);storage.setItem(TYPE_STYLES_KEY_V93,JSON.stringify(clean));return clean;}
export function saveTypeStyleV93(storage,row){return write(storage,[...readTypeStylesV93(storage),row]);}
export function deleteTypeStyleV93(storage,id){return write(storage,readTypeStylesV93(storage).filter(r=>r.id!==id));}
export function exportTypeStylesV93(storage){return JSON.stringify({schema:TYPE_STYLES_SCHEMA_V93,styles:readTypeStylesV93(storage)},null,2);}
export function importTypeStylesV93(storage,json){if(typeof json!=='string'||json.length>200000)throw Error('文字样式备份超出容量。');const doc=JSON.parse(json);if(!strictKeys(doc,['schema','styles'])||doc.schema!==TYPE_STYLES_SCHEMA_V93)throw Error('文字样式备份格式不正确。');
 const incoming=validateRows(doc.styles),current=readTypeStylesV93(storage),existing=new Map(current.map(r=>[r.id,r])),added=[];for(const r of incoming){const old=existing.get(r.id);if(old){if(JSON.stringify(old)!==JSON.stringify(r))throw Error('同一 ID 样式内容不一致，未覆盖已有库。');}else added.push(r);}return write(storage,[...current,...added]);
}
