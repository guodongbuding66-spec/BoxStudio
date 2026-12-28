import {parseXlsxStylesV30,restoreCellNumericTextV30} from './batchImportV30.js';
import {columnIndexV29} from './batchImportV29.js';
import {MARK_PROOF_LIMIT_V85,encodeProofCsvV85,parseProofTableV85} from './markProofV85.js';
const MAX_XML=2*1024*1024;
function parseXml(text,name){if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('工作簿 XML 包含不支持的实体声明。');const xml=new DOMParser().parseFromString(text,'application/xml');if(xml.getElementsByTagName('parsererror').length)throw Error(name+' XML 格式不正确。');return xml;}
function tags(node,name){return Array.from(node.getElementsByTagNameNS('*',name));}
function cellText(cell,shared,styles){
 const type=cell.getAttribute('t')||'',raw=tags(cell,'v')[0]?.textContent??'',address=cell.getAttribute('r');
 if(tags(cell,'f').length)throw Error(address+' 包含公式，请先在 Excel 中粘贴为值后导入，避免过期计算结果。');
 const result=(value,kind,sourceRaw=value,formatCode=null)=>({address,value,kind,raw:sourceRaw,formatCode});
 if(type==='inlineStr')return result(tags(cell,'t').map(n=>n.textContent||'').join(''),'excel-text');
 if(type==='s'){if(!/^\d+$/.test(raw)||!Number.isSafeInteger(+raw)||!Object.hasOwn(shared,+raw))throw Error('共享文本索引无效。');return result(shared[+raw],'excel-text');}
 if(type==='e')throw Error('工作表存在 Excel 错误单元格 '+address+'，请修复后导入。');
 if(type==='b')return result(raw==='1'?'TRUE':'FALSE','excel-boolean',raw);
 if(type==='str')return result(raw,'excel-text');
 if(type==='d')return result(raw,'excel-date');
 if(!raw)return result('','blank');
 if(type!==''&&type!=='n')throw Error('不支持的单元格类型 '+address);
 const styleIndex=cell.getAttribute('s');if(styleIndex!==null&&(!/^\d+$/.test(styleIndex)||!styles.xfs?.[Number(styleIndex)]))throw Error('无效单元格格式 '+address);
 const restored=restoreCellNumericTextV30(raw,{styleIndex,styles}),format=restored.formatCode||(styleIndex===null&&!styles.xfs?.length?'General':'');
 return result(restored.value,/^0{2,}$/.test(format)?'excel-numeric-zero-mask':format==='General'||format==='0'?'excel-numeric-plain':'excel-numeric-other',raw,format);
}
export async function readMarkWorkbookV85(file){
 if(!file||file.size>4*1024*1024)throw Error('Excel 文件最多 4 MB，请拆分清单。');
 if(!globalThis.JSZip)throw Error('Excel 读取组件未加载。');
 const zip=await globalThis.JSZip.loadAsync(await file.arrayBuffer()),files=Object.values(zip.files).filter(x=>!x.dir);
 if(files.length>200||files.some(x=>x.unsafeOriginalName&&x.unsafeOriginalName!==x.name))throw Error('工作簿包含过多文件或不安全文件路径。');
 let total=0;for(const f of files){const n=f._data?.uncompressedSize;if(!Number.isSafeInteger(n)||n<0||n>MAX_XML)throw Error('工作簿包含超过安全上限的内部文件。');total+=n;if(total>12*1024*1024)throw Error('工作簿解压内容超过安全上限。');}
 const read=async(name,required=true)=>{const f=zip.file(name);if(!f){if(required)throw Error('工作簿缺少 '+name);return '';}const text=await f.async('string');if(text.length>MAX_XML)throw Error('工作表过大。');return text;};
 const wb=parseXml(await read('xl/workbook.xml'),'工作簿'),rels=parseXml(await read('xl/_rels/workbook.xml.rels'),'关系文件'),map=new Map();
 for(const rel of tags(rels,'Relationship')){if(rel.getAttribute('TargetMode')==='External')continue;map.set(rel.getAttribute('Id'),rel.getAttribute('Target'));}
 const sheets=tags(wb,'sheet').map(sh=>{const id=sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sh.getAttribute('r:id'),target=map.get(id);if(!target||!/^\/?(?:xl\/)?worksheets\/[A-Za-z0-9_.-]+\.xml$/.test(target))throw Error('工作表关系无效或不支持。');return {name:sh.getAttribute('name')||'Sheet',path:'xl/'+target.replace(/^\//,'').replace(/^xl\//,'')};});
 if(!sheets.length||sheets.length>40)throw Error('Excel 需要 1–40 个普通工作表。');
 const rawShared=await read('xl/sharedStrings.xml',false),shared=rawShared?tags(parseXml(rawShared,'共享文本'),'si').map(si=>tags(si,'t').map(n=>n.textContent||'').join('')):[],styles=parseXlsxStylesV30(await read('xl/styles.xml',false));
 if(shared.length>12000)throw Error('共享文本过多，请拆分工作簿。');
 async function selectDetailed(index,fields){
  if(!Number.isInteger(index)||!sheets[index])throw Error('请选择有效的工作表。');
  const xml=parseXml(await read(sheets[index].path),'工作表');
  if(tags(xml,'mergeCell').length)throw Error('不支持合并单元格；请取消合并并明确填写每行数据。');
  const rows=[],seenRows=new Set();for(const row of tags(xml,'row')){
   const rowNumber=Number(row.getAttribute('r'));if(!Number.isSafeInteger(rowNumber)||rowNumber<1||rowNumber>1048576||seenRows.has(rowNumber))throw Error('工作簿包含无效/重复行地址。');seenRows.add(rowNumber);
   const values=[],cellMeta=[],seen=new Set();for(const cell of tags(row,'c')){
    const ref=cell.getAttribute('r');if(!/^[A-Z]{1,3}[1-9][0-9]*$/.test(ref||'')||Number(ref.replace(/^[A-Z]+/,''))!==rowNumber)throw Error('工作簿包含无效单元格地址。');
    const i=columnIndexV29(ref),meta=cellText(cell,shared,styles),v=meta.value;
    if(i>=60&&v.trim()!=='')throw Error('工作表最多 60 列。');if(i>=60)continue;
    if(seen.has(i))throw Error('工作表包含重复单元格。');seen.add(i);values[i]=v;cellMeta[i]=meta;
   }
   if(values.some(v=>String(v??'').trim()!=='')){rows.push({rowNumber,values:Array.from({length:values.length},(_,i)=>values[i]??''),cellMeta});if(rows.length>MARK_PROOF_LIMIT_V85+1)throw Error('一次最多 '+MARK_PROOF_LIMIT_V85+' 行数据，请拆分。');}
  }
  if(rows.length<2)throw Error('工作表必须包含标题及至少一行数据。');
  // Excel often omits physically blank trailing cells. Keep explicit header width and blank values.
  const width=rows[0].values.length;for(const row of rows.slice(1))if(row.values.slice(width).some(v=>v!==''))throw Error('有数据超出标题列。');
  const header=rows.shift(),headers=header.values,body=rows.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row.values[i]??''])));
  if(new Set(headers).size!==headers.length||headers.some(h=>!h.trim()))throw Error('标题不能为空或重复。');
  const text=encodeProofCsvV85(headers,body),parsed=parseProofTableV85(text,fields),identifierKeys=new Set(['sku','qrValue','crn','contractNo','orderNo']);
  const colName=i=>{let n=i+1,s='';while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26);}return s;};
  const lineage=rows.map((row,i)=>{
   const invalidFields=[],mapped=Object.fromEntries(parsed.headers.map((key,j)=>{
    const meta=row.cellMeta[j]||{address:colName(j)+row.rowNumber,value:'',kind:'blank',raw:'',formatCode:null};
    if(identifierKeys.has(key)&&!['excel-text','blank'].includes(meta.kind)){
     // Preserve literal text or an exact simple displayed zero mask. General
     // numeric 123 stays 123; already-lost leading digits cannot be guessed.
     const supported=['excel-numeric-plain','excel-numeric-zero-mask'].includes(meta.kind)&&/^\d{1,15}$/.test(meta.raw)&&meta.value.length<=2048;
     if(!supported)invalidFields.push({key,address:meta.address,message:'工作表 '+sheets[index].name+'!'+meta.address+' ('+key+') 的数字格式无法可靠还原标识；请改用明确文本或简单零掩码。'});
    }
    return [key,{...meta,value:parsed.rows[i][key],header:headers[j],column:j+1}];
   }));return {kind:'XLSX',sheet:sheets[index].name,headerRow:header.rowNumber,row:row.rowNumber,fields:mapped,invalidFields};
  });
  return {text,lineage};
 }
 const select=async(index,fields)=>(await selectDetailed(index,fields)).text;
 return {sheets:sheets.map(s=>s.name),select,selectDetailed};
}
