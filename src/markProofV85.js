import {masterMarkActiveV100} from './masterMarkV100.js';
import {checkBarcodePdfV70} from './barcodePdfCheckV70.js';
import {MARK_FIELDS_V66} from './shippingMarkLayoutV66.js';
import {switchMarkFaceV74,syncMarkFacesV74} from './markFacesV74.js';
import {setMarkArtboardV67,validateMarkDocumentV67,markPreflightV67,buildMarkSvgV67,buildMarkPdfV67,visibleMarkElementsV67} from './standaloneMarksV67.js';
import {prepareFontsV74} from './fontSystemV74.js';
import {canonicalHeaderKeyV29} from './batchImportV29.js';
import {zipStoredV74} from './zipStoredV74.js';
import {renderTemplate} from './variables.js';

const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
export const MARK_PROOF_LIMIT_V85=30;
export const MARK_PROOF_FIELDS_V85=Object.freeze([...MARK_FIELDS_V66,
 ['customer','客户名称'],['orderNo','订单编号'],['batch','生产批次'],['color','颜色'],['size','尺码'],['quantity','产品数量'],['storage','储存信息'],['warehouse','库位'],['port','目的港'],['series','产品系列']
]);
const labels=new Map(MARK_PROOF_FIELDS_V85);
const validKey=k=>/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(k)&&!['constructor','prototype','__proto__'].includes(k);
export function proofFieldsV85(state){
 const used=new Set();
 const s=syncMarkFacesV74(state);
 for(const face of Object.values(s.markFacesV74))for(const el of face.elements.filter(e=>!e.hidden)){
  for(const value of [el.template,el.barcodeValue,el.qrValue,el.value,el.codeValue,el.codeValueV72])for(const m of String(value??'').matchAll(/{{\s*(\w+)\s*}}/g))if(validKey(m[1]))used.add(m[1]);
 }
 return [...new Set([...MARK_FIELDS_V66.map(x=>x[0]),...used])].map(key=>({key,label:labels.get(key)||key,used:used.has(key)}));
}
const norm=k=>String(k).trim().toLowerCase().replace(/[\s_\-：:]+/g,'');
function fieldAliases(fields){
 const m=new Map();for(const f of fields){m.set(norm(f.key),f.key);m.set(norm(f.label),f.key)}
 return m;
}
export function parseProofTableV85(input,fields){
 let text=String(input??'').replace(/^\uFEFF/,'');
 if(text.length>250000)throw Error('清单超过 250,000 字符，请拆分。');
 if(!text.trim())throw Error('请提供标题行及至少一行数据。');
 // Determine delimiter from the header outside quotation. Commas in quoted cells remain literal.
 let comma=0,tab=0,quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){i++;continue}quoted=!quoted;}else if(!quoted){if(c==='\n'||c==='\r')break;if(c===',')comma++;if(c==='\t')tab++;}}
 if(quoted)throw Error('标题引号未闭合。');
 const sep=tab>0?'\t':',',raw=[],sourceLines=[];let cells=[],cell='',state='start',line=1,startLine=1;
 function pushCell(){if(cell.length>2048)throw Error('单元格最长 2048 字符。');cells.push(cell);cell='';state='start';}
 function pushRow(){pushCell();if(cells.some(v=>v.trim()!=='')){raw.push(cells);sourceLines.push({line:startLine,lineEnd:line});}cells=[];if(raw.length>MARK_PROOF_LIMIT_V85+1)throw Error('一次最多 '+MARK_PROOF_LIMIT_V85+' 行，请拆分清单。');}
 for(let i=0;i<text.length;i++){const c=text[i];if(state==='quote'){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else state='after';}else{cell+=c;if(c==='\n'||c==='\r'&&text[i+1]!=='\n')line++;}continue}
  if(c===sep){pushCell();continue}if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;pushRow();line++;startLine=line;continue}
  if(state==='after'){if(c===' ')continue;throw Error('引号结束后应为分隔符或换行。')}
  if(c==='"'){if(state!=='start')throw Error('未转义的引号。');state='quote';continue}
  cell+=c;state='plain';
 }
 if(state==='quote')throw Error('CSV/TSV 引号未闭合。');if(cell||cells.length||state==='after')pushRow();
 if(raw.length<2)throw Error('清单至少需要标题及一行数据。');
 const headers=raw.shift().map(s=>s.trim()),headerLine=sourceLines.shift().line,aliases=fieldAliases(fields),allowed=new Set(fields.map(f=>f.key));
 if(headers.length<1||headers.length>60||headers.some(h=>!h))throw Error('标题必须为 1–60 个非空变量名。');
 const keys=headers.map(h=>aliases.get(norm(h))||canonicalHeaderKeyV29(h));
 if(keys.some(k=>!k||!allowed.has(k)))throw Error('未知或未使用的标题：'+headers.filter((_,i)=>!keys[i]||!allowed.has(keys[i])).join('、')+'。请先核对列名。');
 if(new Set(keys).size!==keys.length)throw Error('同一个变量不能重复出现。');
 const delimiter=sep==='\t'?'TSV':'CSV';
 const rows=raw.map((r,i)=>{if(r.length!==keys.length)throw Error('第 '+sourceLines[i].line+' 行列数与标题不符。');return Object.fromEntries(keys.map((k,j)=>[k,r[j].trim()]));});
 return {headers:keys,delimiter,rows,lineage:sourceLines.map((r,i)=>({kind:delimiter,headerLine,...r,fields:Object.fromEntries(keys.map((k,j)=>[k,{column:j+1,header:headers[j],kind:'literal-text',raw:raw[i][j],value:rows[i][k]}]))}))};
}
export function encodeProofCsvV85(fields,rows){
 const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
 return [fields.map(cell).join(','),...rows.map(r=>fields.map(k=>cell(r[k])).join(','))].join('\r\n');
}
export function markProofStateV85(base,patch={}, {qrFollowSku=false}={}){
 const state=syncMarkFacesV74(base);
 const fields=new Set(proofFieldsV85(state).map(f=>f.key));
 for(const [k,v] of Object.entries(patch)){if(!fields.has(k)||!validKey(k))throw Error('模板不支持变量 '+k);if(typeof v!=='string'||v.length>2048)throw Error('变量值必须是 2048 字符以内的文本。');state.variables[k]=v;}
 if(qrFollowSku&&own(patch,'sku')&&!own(patch,'qrValue'))state.variables.qrValue=state.variables.sku;
 validateMarkDocumentV67(state);return state;
}
export async function prepareMarkProofV85(state){
 for(const id of ['front','side'])await prepareFontsV74(switchMarkFaceV74(state,id,setMarkArtboardV67));
}
export function verifyMarkProofV85(state){
 const faces=['front','side'].map(id=>{
  const face=switchMarkFaceV74(state,id,setMarkArtboardV67);
  const preflight=markPreflightV67(face,{pdf:true});
  // System fallback text has no exact outline fit guarantee; never market it as vector-verified.
  const fallback=visibleMarkElementsV67(face).filter(e=>['text','notice'].includes(e.type)&&!e.fontIdV74);
  const warnings=[...preflight.warnings,...fallback.map(e=>({severity:'warning',message:e.id+' 使用系统字体；请核对实际文字边界及字体兼容性。'}))];
  const errors=[...preflight.errors];let digitalDecode=null;
  if(masterMarkActiveV100(state)&&!errors.length&&face.elements.some(e=>e.type==='barcode-qr-group'&&!e.hidden)){
   try{digitalDecode=checkBarcodePdfV70(face,buildMarkPdfV67(face));if(!digitalDecode.length||digitalDecode.some(x=>!x.ok))throw Error('最终 PDF 条码与二维码数字解码未通过。');}catch(error){errors.push({severity:'error',message:error.message,code:'MASTER_PDF_DECODE',face:id});}
  }
  return {id,state:face,errors,warnings,ok:!errors.length,size:{...face.artboard},objects:visibleMarkElementsV67(face).length,...(digitalDecode?{digitalDecode}:{})};
 });
 return {state,faces,ok:faces.every(f=>f.ok),errors:faces.reduce((n,f)=>n+f.errors.length,0),warnings:faces.reduce((n,f)=>n+f.warnings.length,0)};
}
export function auditMarkProofRowsV85(base,rows,{qrFollowSku=false,lineage=[]}={}){
 if(!Array.isArray(rows)||!rows.length||rows.length>MARK_PROOF_LIMIT_V85)throw Error('每批可校样 1–'+MARK_PROOF_LIMIT_V85+' 行。');
 return rows.map((r,i)=>{
  const source=lineage[i]||null;let proof;
  try{proof=verifyMarkProofV85(markProofStateV85(base,r,{qrFollowSku}));}
  catch(error){
   // One unsupported row never discards other rows or emits base-template
   // artwork as if it belonged to the failed source row.
   const state=syncMarkFacesV74(base);for(const [k,v]of Object.entries(r||{}))if(validKey(k)&&typeof v==='string'&&v.length<=2048)state.variables[k]=v;
   proof={state,faces:['front','side'].map(id=>({id,state:null,errors:[{severity:'error',code:'ROW_IMPORT',message:error.message}],warnings:[],ok:false,size:{...state.markFacesV74[id].artboard},objects:0})),ok:false,errors:2,warnings:0};
  }
  if(source?.invalidFields?.length){for(const f of proof.faces){for(const item of source.invalidFields)f.errors.push({severity:'error',code:'ROW_CELL_FORMAT',message:item.message});f.ok=false;proof.errors+=source.invalidFields.length;}proof.ok=false;}
  if(proof.state.variables.sku!==base.variables.sku&&proof.state.variables.qrValue===base.variables.qrValue){
   for(const f of proof.faces)if(f.state&&visibleMarkElementsV67(f.state).some(e=>[e.qrValue,e.codeValue].some(v=>/{{\s*qrValue\s*}}/.test(String(v??''))))){
    f.warnings.push({severity:'warning',message:'SKU 已改变，但二维码仍使用原模板值；请确认是否应同步修改。'});proof.warnings++;
   }
  }
  return {index:i+1,input:{...r},lineage:source,...proof};
 });
}
const safeName=(v,i)=>String(v||'ROW-'+i).replace(/[^a-z0-9._-]+/gi,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,64)||'ROW-'+i;
export function markProofSummaryV85(audited,{exportedRows=null}={}){
 const exported=exportedRows===null?null:new Set(exportedRows);
 return {schema:'boxstudio.mark-proof-v85',revisionV100:1,count:audited.length,pass:audited.filter(r=>r.ok).length,blocked:audited.filter(r=>!r.ok).length,...(exported?{exported:exported.size,omitted:audited.length-exported.size}:{}),
  rows:audited.map(r=>({index:r.index,sku:r.state.variables.sku,variables:{...r.state.variables},sourceInput:r.input||{},sourceLineage:r.lineage||null,status:r.ok?'pass':'blocked',...(exported?{exported:exported.has(r.index)}:{}),...(masterMarkActiveV100(r.state)?{masterMarkV100:r.state.masterMarkV100}:{}),faces:r.faces.map(f=>({face:f.id,width:f.size.width,height:f.size.height,objects:f.objects,errors:f.errors.map(e=>e.message),warnings:f.warnings.map(e=>e.message),...(f.digitalDecode?{digitalDecode:f.digitalDecode}:{})}))})),
  limits:['真实软件校样，不替代实物印刷打样、扫码仪器或承运方验收。','字样及箱号基于当前模板和用户输入，不代表客户/承运方规范。','PDF/SVG 为各印刷面真实毫米尺寸；系统字体仍需核对。']
 };
}
export function markProofFilesV85(audited,{allowWarnings=false,format='both',passedOnly=false}={}){
 if(!Array.isArray(audited)||!audited.length||audited.length>MARK_PROOF_LIMIT_V85||!['both','svg','pdf'].includes(format)||typeof passedOnly!=='boolean')throw Error('请选择有效的校样批次与文件格式。');
 if(audited.some(r=>!r.ok)&&!passedOnly)throw Error('存在未通过的箱号或印刷面，禁止生成生产包；请先修正所有数据。');
 const approved=audited.filter(r=>r.ok);if(!approved.length)throw Error('没有通过双面核验的记录，禁止输出生产文件。');
 if(!allowWarnings&&approved.some(r=>r.warnings))throw Error('存在印前提醒，请先核对并明确确认。');
 // Do not trust a cached pass if editable state or row lineage has changed.
 const fresh=new Map();
 for(const r of approved){
  const proof=verifyMarkProofV85(r.state);
  if(r.lineage?.invalidFields?.length||!proof.ok||proof.faces.some((f,i)=>JSON.stringify(f.state)!==JSON.stringify(r.faces[i]?.state)))throw Error('第 '+r.index+' 行状态已改变，必须重新核验；禁止导出旧校样。');
  fresh.set(r.index,proof);
 }
 const files=[];let bytes=0;
 const add=(name,data)=>{bytes+=typeof data==='string'?new TextEncoder().encode(data).length:data.byteLength;if(bytes>96*1024*1024)throw Error('此批文件超过 96 MB，请拆分清单。');files.push({name,bytes:data})};
 for(const r of approved){
  const path=String(r.index).padStart(3,'0')+'-'+safeName(r.state.variables.sku,r.index);
  for(const f of fresh.get(r.index).faces){
   if(format!=='pdf')add(path+'/'+f.id+'.svg',buildMarkSvgV67(f.state));
   if(format!=='svg')add(path+'/'+f.id+'.pdf',buildMarkPdfV67(f.state));
  }
 }
 add('proof-report.json',JSON.stringify(markProofSummaryV85(audited,{exportedRows:approved.map(r=>r.index)}),null,2));
 if(approved.some(r=>r.faces.some(f=>f.state?.elements.some(e=>e.patternIdV76))))add('pattern-attribution.txt','Hero Patterns by Steve Schoger · CC BY 4.0 · https://heropatterns.com/ · https://creativecommons.org/licenses/by/4.0/');
 return files;
}
export function markProofZipV85(audited,opts){return zipStoredV74(markProofFilesV85(audited,opts));}
export function markProofSvgV85(face){return buildMarkSvgV67(face.state);}
