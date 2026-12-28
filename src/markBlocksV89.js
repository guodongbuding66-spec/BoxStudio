import {validateMarkSwatchesV104} from './markSwatchesV104.js';
import {markSafeBoundsV99} from './markTransformV99.js';
import {markOutlineStrokeV100} from './markOutlineV100.js';
import {MOTIF_PART_IDS_V92} from './motifDataV92.js';
// Native reusable shipping-mark compositions. No customer variable table is stored.
// Every placement is computed on clones; physical sizes and internal positions never resize.
import {MARK_FACES_V74,syncMarkFacesV74,switchMarkFaceV74} from './markFacesV74.js';
import {createMarkDocumentV67,setMarkArtboardV67,validateMarkDocumentV67,visibleMarkElementsV67} from './standaloneMarksV67.js';
import {textStyleV76} from './textLayoutV76.js';
import {codeTypeV72,generatedCodeChecksV72} from './codeGeneratorV72.js';
import {barcodeSizeV70,barcodeChecksV70} from './barcodeGroupV70.js';
import {BARCODE_TYPES} from './barcode.js';
import {ARTWORK_CATALOG_ALL_V80} from './artworkLibraryV74.js';
import {BRAND_ARTWORK_CATALOG_V86} from './brandArtworkV86.js';
import {PATTERN_CATALOG_V76} from './patternLibraryV76.js';
export const MARK_BLOCK_KEY_V89='boxstudio-mark-block-shelf-v89';
export const MARK_BLOCK_SCHEMA_V89='boxstudio-mark-block-library-v89';
const LIMIT=40,MAX_MEMBERS=50,MAX_BYTES=4*1024*1024,SAFE=8,GAP=3,EPS=1e-7;
const clone=v=>structuredClone(v),faceName=id=>MARK_FACES_V74.find(f=>f.id===id)?.label||id;
function fail(s){throw new Error(s);}
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const size=v=>new TextEncoder().encode(JSON.stringify(v)).length;
const up=v=>Math.ceil((v-EPS)*1000)/1000;
function bounds(elements){
 if(!elements.length)fail('请选择至少一个可见对象。');
 // Physical stroke intent makes the painted, conservative footprint the local
 // component origin; untouched legacy blocks retain declared-frame semantics.
 const rows=elements.map(e=>Object.hasOwn(e,'outlineStrokeV100')?(markOutlineStrokeV100(e),markSafeBoundsV99(e)):e);
 const x=Math.min(...rows.map(e=>e.x)),y=Math.min(...rows.map(e=>e.y)),right=Math.max(...rows.map(e=>e.x+e.w)),bottom=Math.max(...rows.map(e=>e.y+e.h));
 return{x,y,w:right-x,h:bottom-y};
}
const base=(type,x,y,w,h)=>({type,x,y,w,h,r:0,panelId:'label',group:'marks',locked:false,hidden:false});
function text(template,x,y,w,h,fontSize=5,{bold=false,align='left',font='lato',color='#182332',runs}={}){
 return {...base('text',x,y,w,h),template,fontSize,bold,fontIdV74:font,fontWeightV79:bold?700:400,textStyleV76:textStyleV76({verticalAlign:'center',align,color}),...(runs?{textRunsV77:runs}:{})};
}
const icon=(name,x,y,w=22)=>({...base('icon',x,y,w,w),icon:name});
const frame=(x,y,w,h)=>base('shape',x,y,w,h);
const groupCode=(x,y)=>({...base('barcode-qr-group',x,y,200,64),barcodeValue:'{{sku}}',qrValue:'{{qrValue}}',barcodeType:'CODE39',preset:'200x64',lockAspect:true});
const qr=(x,y,w=38)=>({...base('generated-code',x,y,w,w),codeType:'qrcode',codeValue:'{{qrValue}}',codeShowText:false});
const recipes=[
 ['sku-carton','SKU 与箱号','识别信息','同一 SKU 和箱序，原生标题及小字组合',[
  text('SKU: {{sku}}',0,0,124,16,6.5,{bold:true,runs:[{start:0,end:4,fontId:'lato',fontSize:5.5,bold:true,italic:false,underline:false,strike:false,color:'#526575'}]}),
  text('CARTON: {{packageIndex}} / {{packageCount}}',0,19,124,13,4.6)]],
 ['carton-counter','带框大箱序','识别信息','独立编号与标题，清楚识别多件套',[
  frame(0,0,90,45),text('CARTON / TOTAL',5,4,80,10,4.7,{bold:true,align:'center'}),text('{{packageIndex}} / {{packageCount}}',5,17,80,23,13,{bold:true,align:'center'})]],
 ['contract-crn','合同号与 CRN','运输数据','两行独立运输字段，保留实际变量绑定',[
  text('CONTRACT: {{contractNo}}',0,0,142,14,5.2,{bold:true}),text('CRN: {{crn}}',0,17,142,13,5)]],
 ['weight-grid','净重 / 毛重双列','运输数据','两个相邻的毫米文字框独立编辑',[
  text('WEIGHT / {{weightUnit}}',0,0,128,11,4.6,{bold:true}),text('N.W. {{nw}}',0,15,60,15,6.2,{bold:true}),text('G.W. {{gw}}',68,15,60,15,6.2,{bold:true})]],
 ['dimensions','长宽高资料','运输数据','尺寸单位与三项包装尺寸同步',[
  text('PACKAGE DIMENSIONS',0,0,146,11,4.6,{bold:true}),text('{{length}} × {{width}} × {{height}} {{dimensionUnit}}',0,15,146,16,6.2,{bold:true})]],
 ['origin-route','原产地 / 目的地','运输数据','两条运输路由数据，字形独立',[
  text('MADE IN {{originCountry}}',0,0,136,15,5.8,{bold:true}),text('DESTINATION: {{destinationCountry}}',0,19,136,13,4.8)]],
 ['handling-row','搬运三标识 · 横排','搬运与保护','向上、易碎、防潮图标与可编辑标题',[
  text('HANDLE WITH CARE',0,0,92,10,4.5,{bold:true}),icon('up',2,14,24),icon('fragile',34,14,24),icon('dry',66,14,24)]],
 ['handling-stack','搬运三标识 · 竖排','搬运与保护','狭长面使用三种原生搬运符号',[
  icon('up',0,0,26),icon('fragile',0,31,26),icon('dry',0,62,26)]],
 ['route-card','目的国识别卡','识别信息','带框路由卡：目的国、编号、箱序',[
  frame(0,0,130,60),text('DESTINATION',5,3,120,9,4.2,{bold:true,align:'center'}),text('{{destinationCountry}}',5,15,120,17,10,{bold:true,align:'center'}),text('SKU: {{sku}}',5,34,120,11,4.7),text('CARTON {{packageIndex}} / {{packageCount}}',5,47,120,10,4.4)]],
 ['scan-combo','200 mm 条码 + QR','扫码与编码','固定 200 × 64 mm 组合，不拆分、不缩放',[
  text('IDENTIFICATION / SCAN',0,0,200,12,5.1,{bold:true}),groupCode(0,16)]],
 ['scan-qr','扫码与 SKU · 双列','扫码与编码','绑定实际 QR 值的 38 mm 编码与原生编号',[
  qr(0,3),text('SCAN / SKU',44,0,84,13,5,{bold:true}),text('{{sku}}',44,17,84,25,5.7,{bold:true})]],
 ['bilingual-carton','中英双语箱序','识别信息','实际中英文字形与同步箱号',[
  text('箱号 / CARTON NUMBER',0,0,140,14,6,{font:'noto-sc-full',bold:true}),text('{{packageIndex}} / {{packageCount}}',0,18,140,24,13,{bold:true,align:'center'})]]
];
export const MARK_BLOCKS_V89=Object.freeze(recipes.map(([id,name,category,description,elements])=>Object.freeze({id:'builtin-'+id,name,category,description,source:'builtin',elements:elements.map((e,i)=>({...e,id:'member-'+(i+1)}))})));
// A capture is intentionally NOT a project snapshot. Only native artwork-bearing
// fields are retained, never document variables, storage records, source IDs or URLs.
const fields=new Set('type name x y w h r template fontSize bold fontIdV74 fontWeightV79 textStyleV76 textRunsV77 fill fillColor icon personalHandlingV96 stackLimit stackHeight stackWeight temperatureMin temperatureMax barcodeValue qrValue barcodeType preset lockAspect codeType codeValue codeShowText assetIdV74 patternIdV76 tileSizeV76 backgroundV76 preserveColorsV79 paletteV79 attributionV76 attributionV79 printFinishV79 src mime pixelWidth pixelHeight originalPixelWidth originalPixelHeight originalBytes assetBytes pdfSrc pdfBytes pdfMatte pdfTransparencyFlattened fit opacity outlineStrokeV100'.split(' '));
const blockTypes=new Set(['text','notice','icon','barcode-qr-group','image','shape','generated-code']);
const assetIds=new Set([...MOTIF_PART_IDS_V92,...[...ARTWORK_CATALOG_ALL_V80,...BRAND_ARTWORK_CATALOG_V86].map(a=>a.id)]),patternIds=new Set(PATTERN_CATALOG_V76.map(a=>a.id));
const boolFields=['bold','lockAspect','codeShowText','preserveColorsV79','pdfTransparencyFlattened'];
const numericFields=['fontSize','fontWeightV79','stackLimit','stackHeight','stackWeight','temperatureMin','temperatureMax','tileSizeV76','pixelWidth','pixelHeight','originalPixelWidth','originalPixelHeight','originalBytes','assetBytes','pdfBytes','opacity'];
const stringFields=['name','template','fontIdV74','fill','fillColor','icon','barcodeValue','qrValue','barcodeType','preset','codeType','codeValue','assetIdV74','patternIdV76','backgroundV76','mime','pdfMatte','fit'];
const nestedFields=['textStyleV76','paletteV79','attributionV76','printFinishV79'];
function plain(o){return o&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));}
function safeKeys(v,depth=0){if(depth>8)fail('组件数据嵌套过深。');if(!v||typeof v!=='object')return;if(!Array.isArray(v)&&!plain(v))fail('组件数据必须为普通 JSON 对象。');for(const k of Object.keys(v)){if(['__proto__','constructor','prototype'].includes(k))fail('组件数据包含不安全的属性名。');safeKeys(v[k],depth+1);}}
function checkTyped(e){
 if(e.personalHandlingV96!==undefined&&(e.type!=='icon'||e.icon!=='personal-v96'))fail('本机图标快照与原生对象类型不一致。');
 for(const k of boolFields)if(Object.hasOwn(e,k)&&typeof e[k]!=='boolean')fail('组件布尔字段无效：'+k);
 for(const k of numericFields)if(Object.hasOwn(e,k)&&!Number.isFinite(e[k]))fail('组件数字字段无效：'+k);
 for(const k of stringFields)if(Object.hasOwn(e,k)&&(typeof e[k]!=='string'||e[k].length>(k==='template'?10000:2048)))fail('组件文字字段无效：'+k);
 for(const k of nestedFields)if(Object.hasOwn(e,k)&&!plain(e[k]))fail('组件结构字段无效：'+k);
 if(Object.hasOwn(e,'attributionV79')&&typeof e.attributionV79!=='string')fail('素材署名无效。');
 if(Object.hasOwn(e,'textRunsV77')&&!Array.isArray(e.textRunsV77))fail('富文本片段无效。');
 if(e.textStyleV76&&Object.keys(e.textStyleV76).some(k=>!['align','verticalAlign','direction','wrap','letterSpacing','lineHeight','italic','underline','strike','color','paragraphSpacingV92'].includes(k)))fail('文字样式含未知字段。');
 if(e.textRunsV77?.some(r=>!plain(r)||Object.keys(r).some(k=>!['start','end','fontId','fontWeightV79','fontSize','bold','italic','underline','strike','color','trackingV92','baselineV92','scriptV92'].includes(k))||r.fontWeightV79!==undefined&&!Number.isFinite(r.fontWeightV79)))fail('富文本片段字段无效。');
 if(e.printFinishV79&&(Object.keys(e.printFinishV79).some(k=>!['type','depth'].includes(k))||typeof e.printFinishV79.type!=='string'||e.printFinishV79.depth!==undefined&&!Number.isFinite(e.printFinishV79.depth)))fail('印刷工艺字段无效。');
 if(e.attributionV76&&(Object.keys(e.attributionV76).some(k=>!['author','license','source'].includes(k))||Object.values(e.attributionV76).some(x=>typeof x!=='string'||x.length>2048)))fail('图案署名字段无效。');
 if(e.paletteV79&&Object.entries(e.paletteV79).some(([a,b])=>!/^#[0-9a-f]{6}$/i.test(a)||typeof b!=='string'||!/^#[0-9a-f]{6}$/i.test(b)))fail('素材调色字段无效。');

 if(e.assetIdV74!==undefined&&!assetIds.has(e.assetIdV74))fail('素材编号无效。');
 if(e.patternIdV76!==undefined&&!patternIds.has(e.patternIdV76))fail('图案编号无效。');
 if(e.fillColor!==undefined&&!/^#[0-9a-f]{6}$/i.test(e.fillColor))fail('素材颜色无效。');
 if(e.fill!==undefined&&e.fill!=='none'&&!/^#[0-9a-f]{6}$/i.test(e.fill))fail('填充颜色无效。');
 if(e.backgroundV76!==undefined&&e.backgroundV76!=='transparent'&&!/^#[0-9a-f]{6}$/i.test(e.backgroundV76))fail('图案背景无效。');
 if(e.barcodeType!==undefined&&!BARCODE_TYPES.some(t=>t.value===e.barcodeType))fail('条码类型无效。');
 if(e.preset!==undefined&&!['200x64','250x80'].includes(e.preset))fail('条码规格无效。');
 if(e.fit!==undefined&&!['contain','cover','stretch'].includes(e.fit))fail('图片适配方式无效。');
 if(e.opacity!==undefined&&(e.opacity<0||e.opacity>1))fail('图片透明度无效。');
 for(const k of ['pixelWidth','pixelHeight','originalPixelWidth','originalPixelHeight'])if(e[k]!==undefined&&(!Number.isInteger(e[k])||e[k]<1||e[k]>100000))fail('图片像素尺寸无效。');
 if(e.mime!==undefined&&!['image/png','image/jpeg','image/webp'].includes(e.mime))fail('图片格式无效。');
 if(e.pdfMatte!==undefined&&!/^#[0-9a-f]{6}$/i.test(e.pdfMatte))fail('图片 PDF 背景色无效。');
 if(e.type==='barcode-qr-group'&&(typeof e.barcodeValue!=='string'||!e.barcodeValue.trim()||typeof e.qrValue!=='string'||!e.qrValue.trim()))fail('组合条码必须保留有效编码表达式。');
}

function canonicalMember(raw,i,dx=0,dy=0){
 safeKeys(raw);
 if(!plain(raw)||!blockTypes.has(raw.type)||![raw.x,raw.y,raw.w,raw.h].every(Number.isFinite)||raw.w<=0||raw.h<=0||raw.w>1500||raw.h>1500||raw.r!==undefined&&raw.r!==0)fail('组件块包含不支持的对象、旋转或无效毫米尺寸。');
 const e={};for(const k of fields)if(Object.hasOwn(raw,k))e[k]=clone(raw[k]);checkTyped(e);
 Object.assign(e,{id:'member-'+(i+1),panelId:'label',group:'marks',x:e.x-dx,y:e.y-dy,r:0,locked:false,hidden:false});
 if(Object.hasOwn(e,'outlineStrokeV100'))markOutlineStrokeV100(e);
 if(typeof e.name!=='undefined'&&(typeof e.name!=='string'||e.name.length>200))fail('对象名称无效。');
 if(e.type==='image'){
  const safe=(s,max)=>typeof s==='string'&&s.length<=max&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
  if(!safe(e.src,4e6)||e.pdfSrc!==undefined&&e.pdfSrc!==''&&(!safe(e.pdfSrc,4e6)||!e.pdfSrc.startsWith('data:image/jpeg;base64,')))fail('组件图片须为本地嵌入的有效图片，不允许外链。');
 }
 if(e.type==='barcode-qr-group'&&(!barcodeSizeV70(e.w,e.h)||e.lockAspect===false))fail('组合条码须保留 200 × 64 或 250 × 80 mm 固定尺寸。');
 if(e.type==='generated-code'&&(!codeTypeV72(e.codeType)||typeof e.codeValue!=='string'||!e.codeValue.trim()||e.codeValue.length>2048))fail('独立编码内容或类型无效。');
 return e;
}
function verifyMembers(elements){
 const fresh=createMarkDocumentV67('blank'),probe=elements.some(e=>Object.hasOwn(e,'outlineStrokeV100'))?setMarkArtboardV67(fresh,1500,1500):fresh;probe.elements=elements.map(e=>{
  // Bound codes are checked against real destination data at placement. To
  // validate imported structural/type constraints without storing source data,
  // use the existing public neutral example only in this temporary probe.
  if(e.type==='generated-code'&&/{{\s*\w+\s*}}/.test(e.codeValue))return{...e,codeValue:['code128','code39','code93','qrcode','datamatrix','pdf417','azteccode'].includes(e.codeType)?'A':codeTypeV72(e.codeType).example};
  return clone(e);
 });probe.selectedId='';validateMarkDocumentV67(probe);
}
export function markBlockBoundsV89(block){return bounds(block.elements);}
export function validateMarkBlockV89(raw,{builtin=false}={}){
 safeKeys(raw);if(!plain(raw)||typeof raw.id!=='string'||!(/^(?:user|builtin)-[a-zA-Z0-9_-]{1,120}$/.test(raw.id))||raw.id.startsWith('builtin-')&&!builtin||typeof raw.name!=='string'||!raw.name.trim()||raw.name.trim().length>70||!Array.isArray(raw.elements)||!raw.elements.length||raw.elements.length>MAX_MEMBERS)fail('组件块格式、名称或对象数量无效。');
 const b=bounds(raw.elements);
 if(![b.x,b.y,b.w,b.h].every(Number.isFinite)||Math.abs(b.x)>EPS||Math.abs(b.y)>EPS||b.w>1500+EPS||b.h>1500+EPS)fail('组件块必须采用有效的归一化毫米坐标且宽高不超过 1500 mm。');
 const elements=raw.elements.map((e,i)=>canonicalMember(e,i,b.x,b.y));
 verifyMembers(elements);
 const out={id:raw.id,name:raw.name.trim(),category:builtin?String(raw.category||'内置预设').slice(0,70):'我的组件',description:builtin?String(raw.description||'').slice(0,160):'所选对象的可编辑毫米组合',source:builtin?'builtin':'user',elements};
 if(size(out)>MAX_BYTES)fail('组件块超出本地存储大小上限。');return out;
}
export function captureMarkBlockV89(doc,ids,name,{makeId=uid}={}){
 const visible=visibleMarkElementsV67(doc),wanted=new Set(ids||[]),chosen=visible.filter(e=>wanted.has(e.id));
 if(!chosen.length||chosen.length>MAX_MEMBERS||chosen.length!==wanted.size)fail('请选择 1–50 个可见对象；不可保存隐藏对象。');
 // The reusable shelf is intentionally a cross-document snapshot, not a source
 // style library. Preserve the materialized actual color, including overrides,
 // but never export a foreign document's link id. Keep import validation strict.
 validateMarkSwatchesV104(doc);
 const snapshot=e=>{
  if(!['text','notice'].includes(e.type))return e;
  const el=clone(e);if(el.textStyleV76)delete el.textStyleV76.colorLinkV104;
  if(Array.isArray(el.textRunsV77))for(const run of el.textRunsV77)delete run.colorLinkV104;
  return el;
 };
 const b=bounds(chosen),raw={id:'user-'+makeId(),name,elements:chosen.map((e,i)=>canonicalMember(snapshot(e),i,b.x,b.y))};return validateMarkBlockV89(raw);
}
export function markBlockDependenciesV89(block){
 const keys=new Set();for(const e of block.elements)for(const field of ['template','barcodeValue','qrValue','codeValue'])if(typeof e[field]==='string')for(const m of e[field].matchAll(/{{\s*(\w+)\s*}}/g))keys.add(m[1]);return [...keys].sort();
}
function validateRows(rows){
 if(!Array.isArray(rows)||rows.length>LIMIT)fail('组件库最多保存 40 个个人块。');
 const ids=new Set(),result=rows.map(row=>{const b=validateMarkBlockV89(row);if(ids.has(b.id))fail('组件库包含重复编号。');ids.add(b.id);return b;});
 if(size(result)>MAX_BYTES)fail('组件库超过 4 MB；请减少图片或删除不需要的副本。');return result;
}
export function readMarkBlocksV89(storage){
 const value=storage.getItem(MARK_BLOCK_KEY_V89);if(!value)return[];
 if(new TextEncoder().encode(value).length>MAX_BYTES)fail('本机组件库超过安全大小上限。');
 let rows;try{rows=JSON.parse(value);}catch{fail('本机组件库损坏，未覆盖原数据。');}return validateRows(rows);
}
function writeRows(storage,rows){const canonical=validateRows(rows);storage.setItem(MARK_BLOCK_KEY_V89,JSON.stringify(canonical));return canonical;}
export function saveMarkBlockV89(storage,block){const rows=readMarkBlocksV89(storage),next=validateMarkBlockV89(block);if(rows.some(r=>r.id===next.id))fail('组件编号已存在。');return writeRows(storage,[...rows,next]);}
export function deleteMarkBlockV89(storage,id){return writeRows(storage,readMarkBlocksV89(storage).filter(b=>b.id!==id));}
export function exportMarkBlocksV89(storage){const blocks=readMarkBlocksV89(storage),version=blocks.some(b=>b.elements.some(e=>Object.hasOwn(e,'outlineStrokeV100')))?2:1;return JSON.stringify({schema:MARK_BLOCK_SCHEMA_V89,version,blocks},null,2);}
export function importMarkBlocksV89(storage,value,{makeId=uid}={}){
 if(typeof value!=='string'||new TextEncoder().encode(value).length>MAX_BYTES*2)fail('备份格式无效或过大。');
 let file;try{file=JSON.parse(value);}catch{fail('备份不是有效 JSON。');}
 safeKeys(file);if(!plain(file)||file.schema!==MARK_BLOCK_SCHEMA_V89||![1,2].includes(file.version)||!Array.isArray(file.blocks)||Object.keys(file).some(k=>!['schema','version','blocks'].includes(k)))fail('不是受支持的唛头组件块备份。');
 const incoming=validateRows(file.blocks);if(file.version===1&&incoming.some(b=>b.elements.some(e=>Object.hasOwn(e,'outlineStrokeV100'))))fail('实体毫米描边组件须使用新版备份，旧版会丢失物理笔宽。');const rows=readMarkBlocksV89(storage),copy=[...rows];let added=0,duplicates=0,renumbered=0;
 const ids=new Set(rows.map(b=>b.id)),same=(a,b)=>a.name===b.name&&JSON.stringify(a.elements)===JSON.stringify(b.elements);
 for(const b of incoming){if(copy.some(x=>same(x,b))){duplicates++;continue;}let id=b.id;if(ids.has(id)){for(let i=0;i<10&&ids.has(id);i++)id='user-'+makeId();if(ids.has(id))fail('无法生成不重复的组件编号。');renumbered++;}ids.add(id);copy.push({...b,id});added++;}
 const result=writeRows(storage,copy);return{rows:result,added,duplicates,renumbered};
}
const rectOverlap=(a,b,gap=GAP)=>a.x < b.x+b.w+gap-EPS&&a.x+a.w+gap > b.x+EPS&&a.y < b.y+b.h+gap-EPS&&a.y+a.h+gap > b.y+EPS;
function allowed(x,y,b,board,occupied){
 return Number.isFinite(x)&&Number.isFinite(y)&&x>=SAFE-EPS&&y>=SAFE-EPS&&x+b.w<=board.width-SAFE+EPS&&y+b.h<=board.height-SAFE+EPS&&!occupied.some(o=>rectOverlap({x,y,w:b.w,h:b.h},o));
}
// Search y events at the safe edge / bottom of obstacles, then scan sorted
// horizontal obstacles. O(n² log n), rather than a pixel grid or n³ sweep.
function autoPosition(b,board,occupied){
 const ys=[...new Set([SAFE,...occupied.map(o=>up(o.y+o.h+GAP)).filter(y=>y>=SAFE)])].sort((a,b)=>a-b);
 const sorted=[...occupied].sort((a,b)=>a.x-b.x||a.y-b.y);
 for(const y of ys){
  if(y+b.h>board.height-SAFE+EPS)break;let x=SAFE;
  for(const o of sorted){
   if(y>=o.y+o.h+GAP-EPS||y+b.h+GAP<=o.y+EPS)continue;
   if(x+b.w+GAP<=o.x+EPS)break;
   if(x<o.x+o.w+GAP-EPS&&x+b.w+GAP>o.x+EPS)x=up(o.x+o.w+GAP);
   if(x+b.w>board.width-SAFE+EPS)break;
  }
  if(allowed(x,y,b,board,occupied))return{x,y};
 }
 return null;
}
export function placeMarkBlockV89(doc,raw,{faces=[doc.activeMarkFaceV74||'front'],mode='auto',x=8,y=8,makeId=uid}={}){
 const block=validateMarkBlockV89(raw,{builtin:raw?.source==='builtin'}),b=bounds(block.elements),state=syncMarkFacesV74(doc),active=state.activeMarkFaceV74;
 if(!Array.isArray(faces)||!faces.length||new Set(faces).size!==faces.length||faces.some(id=>!MARK_FACES_V74.some(f=>f.id===id))||!['auto','exact'].includes(mode))fail('请选择正确的放置面和定位方式。');
 const missing=markBlockDependenciesV89(block).filter(k=>!String(state.variables[k]??'').trim());if(missing.length)fail('当前项目缺少已绑定字段：'+missing.join('、')+'。请先填写当前项目唛头数据。');
 const inserts={},allIds=new Set(Object.values(state.markFacesV74).flatMap(f=>f.elements.map(e=>e.id)));
 for(const face of faces){
  const board=state.markFacesV74[face],occupied=board.elements.map(e=>markSafeBoundsV99(e)); // hidden/conditional and rotated objects reserve their conservative physical envelopes too.
  if(board.elements.length+block.elements.length>500)fail(faceName(face)+'超出 500 个对象上限；整个放置取消。');
  if(b.w>board.artboard.width-SAFE*2+EPS||b.h>board.artboard.height-SAFE*2+EPS)fail(faceName(face)+'安全区放不下 '+b.w.toFixed(1)+' × '+b.h.toFixed(1)+' mm 组件；不会自动缩放。整个放置取消。');
  const pos=mode==='auto'?autoPosition(b,board.artboard,occupied):{x:Number(x),y:Number(y)};
  if(!pos||!allowed(pos.x,pos.y,b,board.artboard,occupied))fail(faceName(face)+'没有符合安全区与 3 mm 间距的放置位置（含隐藏或条件对象）；整个放置取消。');
  const elements=block.elements.map(e=>{let id='';for(let i=0;i<10;i++){const candidate='block-'+makeId();if(!allIds.has(candidate)){id=candidate;allIds.add(id);break;}}if(!id)fail('无法生成独立对象编号。');return{...clone(e),id,x:e.x+pos.x,y:e.y+pos.y};});
  inserts[face]={face,origin:pos,ids:elements.map(e=>e.id),size:{w:b.w,h:b.h}};
  board.elements.push(...elements);board.selectedId=elements.at(-1).id;
 }
 // Reconstruct active state without letting sync overwrite the just-edited board.
 const a=state.markFacesV74[active];let result=setMarkArtboardV67({...state,elements:clone(a.elements),selectedId:a.selectedId},a.artboard.width,a.artboard.height);
 result=syncMarkFacesV74(result);validateMarkDocumentV67(result);
 for(const face of faces){
  const page=switchMarkFaceV74(result,face,setMarkArtboardV67),ids=new Set(inserts[face].ids);
  const errors=[...barcodeChecksV70(page),...generatedCodeChecksV72(page)].filter(c=>c.severity==='error'&&ids.has(c.elementId));
  if(errors.length)fail(faceName(face)+'新编码未通过软件检查：'+errors.map(e=>e.message||e.detail).join('；')+'。整个放置取消。');
 }
 return{state:result,inserts};
}
export function markBlockPreviewStateV89(doc,block){
 const b=bounds(block.elements),w=Math.min(1500,Math.max(40,b.w+8)),h=Math.min(1500,Math.max(30,b.h+8)),state=setMarkArtboardV67(createMarkDocumentV67('blank'),w,h),prefix='preview-'+uid();
 state.variables=clone(doc.variables);state.elements=block.elements.map((e,i)=>({...clone(e),id:prefix+'-'+i,x:e.x+(w-b.w)/2,y:e.y+(h-b.h)/2}));state.selectedId='';return state;
}
