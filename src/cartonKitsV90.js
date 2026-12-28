import {MOTIF_PART_IDS_V92} from './motifDataV92.js';
// Reusable coordinated face artwork. Store native members, not a project,
// flattened image, structure or variable values. Every target is validated
// before returning one transaction.
import {scopePanelsV84,scopeLabelV84,validateClipboardObjectV84} from './boxEditingV84.js';
import {visualRectV82,unionV82} from './snapPlacementV82.js';
import {orderedElements} from './objectOrder.js';
import {pointInPolygonV85,segmentInsidePolygonV85} from './contourNestingV85.js';
import {groupMembersV85} from './boxGroupsV85.js';
import {isPackageNoticeVisible} from './variables.js';
import {PATH_TYPE_V86,packArtworkPathV86,pathCornerV86,pathInsidePanelV86} from './artworkPathV86.js';
import {COMPOUND_TYPE_V87,createCompoundV87,ellipseNodesV87,rectangleNodesV87,compoundInsidePanelV87} from './compoundPathV87.js';
import {textStyleV76} from './textLayoutV76.js';
import {barcodeSizeV70,barcodeChecksV70} from './barcodeGroupV70.js';
import {BARCODE_TYPES} from './barcode.js';
import {ARTWORK_CATALOG_ALL_V80} from './artworkLibraryV74.js';
import {BRAND_ARTWORK_CATALOG_V86} from './brandArtworkV86.js';
import {PATTERN_CATALOG_V76} from './patternLibraryV76.js';
import {printFinishV79,finishEligibleV79} from './printFinishesV79.js';
export const CARTON_KIT_KEY_V90='boxstudio-carton-brand-kits-v90',CARTON_KIT_SCHEMA_V90='boxstudio-carton-brand-kit-library-v90';
const TYPES=new Set(['text','notice','shape','line','icon','image','barcode-qr-group',PATH_TYPE_V86,COMPOUND_TYPE_V87]);
const assets=new Set([...MOTIF_PART_IDS_V92,...[...ARTWORK_CATALOG_ALL_V80,...BRAND_ARTWORK_CATALOG_V86].map(a=>a.id)]),patterns=new Set(PATTERN_CATALOG_V76.map(a=>a.id));
const MAX_KITS=30,MAX_SLOTS=6,MAX_OBJECTS=60,MAX_BYTES=4*1024*1024,GAP=3,EPS=1e-6,clone=structuredClone;
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),up=v=>Math.ceil((v-EPS)*1000)/1000;
const bytes=v=>new TextEncoder().encode(JSON.stringify(v)).length;
const fail=m=>{throw Error(m);};
const finite=n=>Number.isFinite(n)&&Math.abs(n)<=100000,hex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const base=(type,x,y,w,h)=>({type,x,y,w,h,r:0,group:'artwork',panelId:'kit',locked:false,hidden:false});
const text=(template,x,y,w,h,fs,style={})=>({...base('text',x,y,w,h),template,fontSize:fs,bold:!!style.bold,fontIdV74:style.font||'lato',fontWeightV79:style.bold?700:400,textStyleV76:textStyleV76({color:style.color||'#172c35',align:style.align||'left',verticalAlign:'center',letterSpacing:style.tracking||0}),...(style.runs?{textRunsV77:style.runs}:{})});
const native=(nodes,color)=>packArtworkPathV86({type:PATH_TYPE_V86,id:'tmp',group:'artwork',panelId:'kit',label:'原创印刷图形'},nodes,{closed:true,style:{fill:color,stroke:'none',strokeWidth:.05}});
const rect=(x,y,w,h,c)=>native(rectangleNodesV87(x,y,w,h),c);
const ellipse=(x,y,rx,ry,c)=>native(ellipseNodesV87(x,y,rx,ry),c);
const poly=(pts,c)=>native(pts.map(pathCornerV86),c);
function ring(cx,cy,r,hole,ink){
 const outer={...ellipse(cx,cy,r,r,ink),id:'outer'},inner={...ellipse(cx,cy,hole,hole,ink),id:'inner'},g={panelMap:{kit:{id:'kit',kind:'panel',x:-200,y:-200,w:600,h:600}}},s={elements:[outer,inner],hiddenGroups:{},lockedGroups:{}};
 // The existing live Boolean engine retains both exact native cubic contours.
 const q=createCompoundV87(s,g,['outer','inner'],{operation:'subtract',baseId:'outer',makeId:()=> 'kit-ring'}).elements[0];
 return {...q,label:'原创可编辑双轮廓环',group:'artwork',panelId:'kit'};
}
// Four original design compositions, not recolored copies of a single preset.
// Small side modules are designed for real narrow carton walls.
const dark='#29483d',moss='#648f69',light='#cedbb2',navy='#153f58',ocean='#3b859c',pale='#b4d6d6',ember='#783c31',clay='#bc7450',gold='#e1ad73',graphite='#203647',lime='#abd064',steel='#5d8089';
function info(title,ink,accent){
 return [rect(0,0,80,1.3,accent),text(title,0,4,80,11,4.7,{bold:true,color:ink,tracking:.21}),text('SKU / {{sku}}',0,18,80,13,4.7,{color:ink}),text('MADE IN {{originCountry}}',0,34,80,10,4.1,{color:ink})];
}
const leaf=(x,y,w,h,c)=>native([{kind:'corner',p:[x,y+h],in:[x,y+h],out:[x+w*.08,y+h*.32]},{kind:'corner',p:[x+w,y],in:[x+w*.47,y+h*.05],out:[x+w*.96,y+h*.55]},{kind:'smooth',p:[x+w*.42,y+h*.83],in:[x+w*.72,y+h*.7],out:[x+w*.22,y+h*.96]}],c);
const wave=(x,y,w,h,c)=>native([{kind:'corner',p:[x,y+h*.46],in:[x,y+h*.46],out:[x+w*.24,y-h*.05]},{kind:'smooth',p:[x+w*.51,y+h*.33],in:[x+w*.30,y+h*.10],out:[x+w*.72,y+h*.57]},{kind:'corner',p:[x+w,y],in:[x+w*.89,y+h*.42],out:[x+w,y]},{kind:'corner',p:[x+w,y+h*.6],in:[x+w,y+h*.6],out:[x+w*.69,y+h*1.02]},{kind:'smooth',p:[x+w*.48,y+h*.71],in:[x+w*.63,y+h*.58],out:[x+w*.31,y+h*.48]},{kind:'corner',p:[x,y+h],in:[x+w*.12,y+h*.86],out:[x,y+h]}],c);
const recipes=[
 {id:'builtin-moss',name:'苔序 · MOSS FIELD',category:'自然与食品',description:'植物曲线主标、侧面叶形签名、独立背面识别信息。',face:[
  [rect(0,0,82,3,dark),leaf(24,8,37,31,moss),leaf(20,16,20,22,light),text('MOSS FIELD',0,43,82,17,10,{bold:true,color:dark,align:'center'}),text('BOTANICAL EDITION',0,62,82,11,4.7,{color:moss,align:'center',tracking:.24}),rect(14,76,54,1.1,moss)],
  info('FIELD RECORD',dark,moss),[leaf(3,1,20,19,moss),text('MOSS',0,25,25,11,4.3,{bold:true,color:dark,align:'center'}),rect(4,40,17,1.5,moss),leaf(8,46,9,13,light)]]},
 {id:'builtin-tide',name:'汐纸 · TIDE PAPER',category:'清洁与纸品',description:'双层原生波带与现代细字，正背侧协调。',face:[
  [text('TIDE PAPER',0,0,84,16,9.2,{bold:true,color:navy,tracking:.16}),text('PAPER / STUDIO',0,19,84,10,4.7,{color:ocean,tracking:.40}),wave(0,34,84,31,pale),wave(0,42,84,29,ocean),rect(0,78,84,1.3,navy)],
  info('TIDE / INDEX',navy,ocean),[wave(0,1,26,20,ocean),text('TIDE',0,26,26,13,5,{bold:true,color:navy,align:'center'}),rect(3,43,20,1.2,ocean),rect(3,48,20,3,pale)]]},
 {id:'builtin-ember',name:'暖陶 · EMBER',category:'手作与礼赠',description:'真实实时双轮廓镂空环、温暖陶土色及独立系列字。',face:[
  [ring(42,26,20,12,clay),ellipse(42,26,4,4,gold),text('EMBER',0,49,84,20,13,{bold:true,color:ember,align:'center'}),text('STUDIO OBJECTS',0,70,84,12,4.7,{color:clay,align:'center',tracking:.22})],
  info('OBJECT RECORD',ember,clay),[ring(13,13,11,6,clay),text('EMBER',0,30,26,12,4.1,{bold:true,color:ember,align:'center'}),rect(3,47,20,2,gold)]]},
 {id:'builtin-grid',name:'矩序 · GRID LAB',category:'工业与科技',description:'原生几何模组、数据导向文字，清晰窄版签名。',face:[
  [poly([[0,0],[40,0],[40,35],[0,35]],graphite),poly([[45,0],[82,0],[82,35],[60,35],[45,20]],steel),poly([[0,40],[23,40],[23,47],[0,47]],lime),text('GRID LAB',0,50,82,18,10,{bold:true,color:graphite,tracking:.12}),text('SYSTEMS / MODULES',0,69,82,11,4.8,{color:steel,tracking:.12})],
  info('MODULE / DATA',graphite,lime),[rect(0,0,26,13,graphite),rect(0,16,18,7,lime),text('GRID',0,28,26,12,5,{bold:true,color:graphite,align:'center'}),rect(0,44,26,2,steel)]]}
];
// Include outward stroke allowance for legacy outline/line primitives; native
// path and compound boxes already include their physical stroke.
function visual(e){const r=visualRectV82(e);if(!r)fail('图文缺少有效的毫米外接框。');const pad=(e.type==='line'||e.type==='shape'&&!e.assetIdV74&&!e.patternIdV76)?1:0;return{x:r.x-pad,y:r.y-pad,w:r.w+pad*2,h:r.h+pad*2};}
export const cartonKitBoundsV90=slot=>unionV82(slot.objects.map(visual));
function normalizeRawSlot(objects){const b=cartonKitBoundsV90({objects});return objects.map((e,i)=>({...clone(e),id:'member-'+(i+1),x:e.x-b.x,y:e.y-b.y}));}
const slotNames=[['front','主视觉'],['back','背面信息'],['right','侧面签名']];
export const CARTON_KITS_V90=Object.freeze(recipes.map(r=>Object.freeze({id:r.id,name:r.name,category:r.category,description:r.description,source:'builtin',slots:r.face.map((objects,i)=>({id:'slot-'+(i+1),preferred:slotNames[i][0],name:slotNames[i][1],objects:normalizeRawSlot(objects.map(e=>({...e,boxGroupV85:'grp-local-1'})))}))})));
const fields=new Set('type name label x y w h r template fontSize bold fontIdV74 fontWeightV79 textStyleV76 textRunsV77 fill fillColor icon personalHandlingV96 stackLimit stackHeight stackWeight temperatureMin temperatureMax barcodeValue qrValue barcodeType preset lockAspect assetIdV74 patternIdV76 tileSizeV76 backgroundV76 preserveColorsV79 paletteV79 attributionV76 attributionV79 printFinishV79 src mime pixelWidth pixelHeight originalPixelWidth originalPixelHeight originalBytes assetBytes pdfSrc pdfBytes pdfMatte pdfTransparencyFlattened fit opacity pathClosedV86 pathPaintV86 pathNodesV86 compoundModeV87 compoundPaintV87 compoundOperationV87 compoundBaseV87 compoundOperandsV87 compoundContoursV87 compoundFlatStatsV87'.split(' '));
const bools=['bold','lockAspect','preserveColorsV79','pdfTransparencyFlattened','pathClosedV86'];
const nums=['fontSize','fontWeightV79','stackLimit','stackHeight','stackWeight','temperatureMin','temperatureMax','tileSizeV76','pixelWidth','pixelHeight','originalPixelWidth','originalPixelHeight','originalBytes','assetBytes','pdfBytes','opacity','compoundBaseV87'];
const strings=['name','label','template','fontIdV74','fill','fillColor','icon','barcodeValue','qrValue','barcodeType','preset','assetIdV74','patternIdV76','backgroundV76','mime','pdfMatte','fit','attributionV79','compoundModeV87','compoundOperationV87'];
function safeKeys(v,depth=0){if(depth>15)fail('套件数据嵌套过深。');if(!v||typeof v!=='object')return;if(!Array.isArray(v)&&!plain(v))fail('套件必须采用普通 JSON。');for(const k of Object.keys(v)){if(['__proto__','prototype','constructor'].includes(k))fail('套件包含不安全的属性名。');safeKeys(v[k],depth+1);}}
function checkTyped(e){
 if(e.personalHandlingV96!==undefined&&(e.type!=='icon'||e.icon!=='personal-v96'))fail('本机图标快照与原生对象类型不一致。');
 for(const k of bools)if(Object.hasOwn(e,k)&&typeof e[k]!=='boolean')fail('布尔字段无效：'+k);
 for(const k of nums)if(Object.hasOwn(e,k)&&!Number.isFinite(e[k]))fail('数字字段无效：'+k);
 for(const k of strings)if(Object.hasOwn(e,k)&&(typeof e[k]!=='string'||e[k].length>(k==='template'?10000:2048)))fail('文字字段无效：'+k);
 for(const k of ['textStyleV76','paletteV79','attributionV76','printFinishV79','pathPaintV86','compoundPaintV87','compoundFlatStatsV87'])if(Object.hasOwn(e,k)&&!plain(e[k]))fail('结构字段无效：'+k);
 if(e.textStyleV76&&Object.keys(e.textStyleV76).some(k=>!['align','verticalAlign','direction','wrap','letterSpacing','lineHeight','italic','underline','strike','color','paragraphSpacingV92'].includes(k)))fail('文字样式含未知字段。');
 if(e.textRunsV77!==undefined&&(!Array.isArray(e.textRunsV77)||e.textRunsV77.some(r=>!plain(r)||Object.keys(r).some(k=>!['start','end','fontId','fontWeightV79','fontSize','bold','italic','underline','strike','color','trackingV92','baselineV92','scriptV92'].includes(k))||r.fontWeightV79!==undefined&&!Number.isFinite(r.fontWeightV79))))fail('富文字字段无效。');
 if(e.assetIdV74!==undefined&&!assets.has(e.assetIdV74)||e.patternIdV76!==undefined&&!patterns.has(e.patternIdV76))fail('素材或图案编号无效。');
 for(const k of ['fill','fillColor','backgroundV76'])if(e[k]!==undefined&&!hex(e[k])&&!['none','transparent'].includes(e[k]))fail('套件颜色须为 6 位 RGB 色值、无或透明。');
 if(e.paletteV79&&Object.entries(e.paletteV79).some(([a,b])=>!hex(a)||!hex(b)))fail('素材调色字段无效。');
 if(e.attributionV76&&Object.values(e.attributionV76).some(x=>typeof x!=='string'||x.length>2048))fail('素材署名无效。');
 if(e.type==='image'){
  const img=v=>typeof v==='string'&&v.length<=4e6&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(v);
  if(!img(e.src)||e.pdfSrc!==undefined&&e.pdfSrc!==''&&(!img(e.pdfSrc)||!/^data:image\/jpeg;base64,/i.test(e.pdfSrc)))fail('图片必须完整嵌入本地，不允许外链。');
  if(e.mime!==undefined&&!['image/png','image/jpeg','image/webp'].includes(e.mime))fail('图片格式无效。');
  if(e.fit!==undefined&&!['contain','cover','stretch'].includes(e.fit)||e.opacity!==undefined&&(e.opacity<0||e.opacity>1))fail('图片适配/透明度无效。');
  for(const k of ['pixelWidth','pixelHeight','originalPixelWidth','originalPixelHeight'])if(e[k]!==undefined&&(!Number.isInteger(e[k])||e[k]<1||e[k]>100000))fail('图片像素尺寸无效。');
 }
 if(e.type==='barcode-qr-group'&&(!barcodeSizeV70(e.w,e.h)||e.r||e.lockAspect===false||typeof e.barcodeValue!=='string'||!e.barcodeValue.trim()||typeof e.qrValue!=='string'||!e.qrValue.trim()||e.barcodeType!==undefined&&!BARCODE_TYPES.some(b=>b.value===e.barcodeType)))fail('组合条码必须保留固定物理规格、正向与编码表达式。');
 if(e.printFinishV79){if(e.printFinishV79.depth!==undefined&&!Number.isFinite(e.printFinishV79.depth))fail('工艺深度无效。');const style=printFinishV79(e.printFinishV79);if(style.type!=='none'&&!finishEligibleV79(e))fail('该对象不支持局部工艺。');}
}
const cleanPaint=p=>({fill:p?.fill,stroke:p?.stroke,strokeWidth:p?.strokeWidth});
const cleanNodes=nodes=>{if(!Array.isArray(nodes))fail('节点数组无效。');return nodes.map(n=>({kind:n.kind,p:clone(n.p),in:clone(n.in),out:clone(n.out)}));};
function canonicalObject(raw,i,dx,dy,groups){
 safeKeys(raw);if(!plain(raw)||!TYPES.has(raw.type)||raw.v61PanelFill||![raw.x,raw.y,raw.w,raw.h,raw.r??0].every(finite)||raw.w<=0||raw.h<0||raw.type!=='line'&&raw.h<=0)fail('套件仅支持有效面内原生对象；背景填充、跨面整版、未节点化SVG及尚未同源预览的独立生成码请单独使用。');
 const e={};for(const k of fields)if(Object.hasOwn(raw,k))e[k]=clone(raw[k]);Object.assign(e,{id:'member-'+(i+1),panelId:'kit',group:'artwork',x:raw.x-dx,y:raw.y-dy,r:raw.r??0,locked:false,hidden:false});
 if(raw.boxGroupV85){if(typeof raw.boxGroupV85!=='string'||!/^grp-[a-zA-Z0-9_-]{1,145}$/.test(raw.boxGroupV85)||e.type==='barcode-qr-group')fail('套件编组格式无效或含固定编码组合。');if(!groups.has(raw.boxGroupV85))groups.set(raw.boxGroupV85,'grp-local-'+(groups.size+1));e.boxGroupV85=groups.get(raw.boxGroupV85);}
 checkTyped(e);
 if(e.type===PATH_TYPE_V86){e.pathPaintV86=cleanPaint(e.pathPaintV86);e.pathNodesV86=cleanNodes(e.pathNodesV86);}
 if(e.type===COMPOUND_TYPE_V87){
  e.compoundPaintV87=cleanPaint(e.compoundPaintV87);
  if(e.compoundModeV87==='live'){
   if(!Array.isArray(e.compoundOperandsV87))fail('布尔操作数无效。');
   e.compoundOperandsV87=e.compoundOperandsV87.map((o,n)=>({sourceId:'operand-'+(n+1),sourceType:o.sourceType,label:typeof o.label==='string'?o.label.slice(0,160):'原生操作数',paint:cleanPaint(o.paint),contours:o.contours.map(cleanNodes),...(o.flatStats?{flatStats:clone(o.flatStats)}:{})}));
  }else if(e.compoundModeV87==='flat')e.compoundContoursV87=e.compoundContoursV87.map(cleanNodes);
 }
 validateClipboardObjectV84(e,{variables:{}});return e;
}
export function validateCartonKitV90(raw,{builtin=false}={}){
 safeKeys(raw);if(!plain(raw)||typeof raw.id!=='string'||!(/^(builtin|user)-[a-zA-Z0-9_-]{1,120}$/.test(raw.id))||raw.id.startsWith('builtin-')&&!builtin||typeof raw.name!=='string'||!raw.name.trim()||raw.name.trim().length>80||!Array.isArray(raw.slots)||!raw.slots.length||raw.slots.length>MAX_SLOTS)fail('品牌套件名称、编号或面模块数量无效。');
 let count=0;const ids=new Set(),slots=raw.slots.map(slot=>{
  if(!plain(slot)||typeof slot.id!=='string'||!/^slot-[0-9]{1,2}$/.test(slot.id)||ids.has(slot.id)||typeof slot.name!=='string'||!slot.name.trim()||slot.name.length>100||typeof slot.preferred!=='string'||slot.preferred.length>160||!Array.isArray(slot.objects)||!slot.objects.length)fail('套件面模块格式无效。');
  ids.add(slot.id);count+=slot.objects.length;if(count>MAX_OBJECTS)fail('每个套件最多 60 个原生图文。');
  const b=cartonKitBoundsV90(slot);if(!b||!finite(b.w)||!finite(b.h)||b.w<=0||b.h<=0||Math.abs(b.x)>.001||Math.abs(b.y)>.001)fail('面模块须采用归一化外接框毫米坐标。');
  const groups=new Map(),objects=slot.objects.map((e,i)=>canonicalObject(e,i,b.x,b.y,groups));const frequency=new Map();for(const e of objects)if(e.boxGroupV85)frequency.set(e.boxGroupV85,(frequency.get(e.boxGroupV85)||0)+1);
  if([...frequency.values()].some(n=>n<2))fail('套件含不完整编组，请选择整个组。');
  return{id:slot.id,preferred:slot.preferred,name:slot.name,objects};
 });
 const out={id:raw.id,name:raw.name.trim(),category:builtin?String(raw.category||'原创品牌').slice(0,80):'我的套件',description:builtin?String(raw.description||'').slice(0,200):'原生多面组合 · 可独立映射',source:builtin?'builtin':'user',slots};
 if(bytes(out)>MAX_BYTES)fail('套件超过 4 MB；请减少图片。');return out;
}
export function captureCartonKitV90(s,g,ids,name,{makeId=uid}={}){
 const set=new Set(ids||[]),original=orderedElements(s.elements).filter(e=>set.has(e.id)),allowed=new Set(scopePanelsV84(g).map(p=>p.id));
 if(!original.length||original.length!==set.size||original.length>MAX_OBJECTS)fail('请选择 1–60 个可见面内原生图文。');
 for(const e of original){if(!TYPES.has(e.type)||!allowed.has(e.panelId)||e.hidden||s.hiddenGroups?.marks||s.hiddenGroups?.[e.group]||e.type==='notice'&&!isPackageNoticeVisible(s.variables)||e.v61PanelFill)fail('套件不接受隐藏/失效、粘口、结构或当前不支持的图文。');
  if(e.boxGroupV85&&groupMembersV85(s,e.id).some(m=>!set.has(m.id)||m.panelId!==e.panelId))fail('存在未完整选择的组；请先选中整个同面编组。');}
 // A portable kit is a resolved snapshot, not a live reference to another document.
 const snapshot=e=>{const n=clone(e);delete n.paintLinksV105;if(n.textStyleV76)delete n.textStyleV76.colorLinkV104;for(const run of n.textRunsV77||[])delete run.colorLinkV104;return n;};
 const slots=[];for(const panelId of new Set(original.map(e=>e.panelId))){const p=g.panelMap[panelId],objects=normalizeRawSlot(original.filter(e=>e.panelId===panelId).map(snapshot));slots.push({id:'slot-'+(slots.length+1),name:scopeLabelV84(p).slice(0,100),preferred:panelId,objects});}
 return validateCartonKitV90({id:'user-'+makeId(),name,slots});
}
export function cartonKitFieldsV90(kit){const fields=new Set();for(const slot of kit.slots)for(const e of slot.objects)for(const k of ['template','barcodeValue','qrValue'])if(typeof e[k]==='string')for(const m of e[k].matchAll(/{{\s*(\w+)\s*}}/g))fields.add(m[1]);return[...fields].sort();}
function validRows(rows){if(!Array.isArray(rows)||rows.length>MAX_KITS)fail('个人套件最多 30 款。');const seen=new Set(),out=rows.map(r=>{const v=validateCartonKitV90(r);if(seen.has(v.id))fail('备份含重复编号。');seen.add(v.id);return v;});if(bytes(out)>MAX_BYTES)fail('本地套件库超过 4 MB。');return out;}
export function readCartonKitsV90(storage){const raw=storage.getItem(CARTON_KIT_KEY_V90);if(!raw)return[];if(new TextEncoder().encode(raw).length>MAX_BYTES)fail('本地套件库超出大小限制。');let rows;try{rows=JSON.parse(raw);}catch{fail('本地套件库损坏，未覆盖原数据。');}return validRows(rows);}
function writeRows(storage,rows){const out=validRows(rows);storage.setItem(CARTON_KIT_KEY_V90,JSON.stringify(out));return out;}
export function saveCartonKitV90(storage,kit){const rows=readCartonKitsV90(storage),v=validateCartonKitV90(kit);if(rows.some(r=>r.id===v.id))fail('套件编号已存在。');return writeRows(storage,[...rows,v]);}
export function deleteCartonKitV90(storage,id){return writeRows(storage,readCartonKitsV90(storage).filter(r=>r.id!==id));}
export function exportCartonKitsV90(storage){return JSON.stringify({schema:CARTON_KIT_SCHEMA_V90,version:1,kits:readCartonKitsV90(storage)},null,2);}
export function importCartonKitsV90(storage,value,{makeId=uid}={}){
 if(typeof value!=='string'||new TextEncoder().encode(value).length>MAX_BYTES*2)fail('套件备份无效或过大。');let obj;try{obj=JSON.parse(value);}catch{fail('备份不是有效 JSON。');}
 safeKeys(obj);if(!plain(obj)||obj.schema!==CARTON_KIT_SCHEMA_V90||obj.version!==1||Object.keys(obj).some(k=>!['schema','version','kits'].includes(k)))fail('不是受支持的纸盒套件备份。');
 const incoming=validRows(obj.kits),rows=readCartonKitsV90(storage),seen=new Set(rows.map(k=>k.id));let added=0,duplicate=0,renumbered=0;
 for(const kit of incoming){if(rows.some(k=>k.name===kit.name&&JSON.stringify(k.slots)===JSON.stringify(kit.slots))){duplicate++;continue;}let id=kit.id;if(seen.has(id)){for(let i=0;i<10&&seen.has(id);i++)id='user-'+makeId();if(seen.has(id))fail('无法生成独立套件编号。');renumbered++;}seen.add(id);rows.push({...kit,id});added++;}
 return{rows:writeRows(storage,rows),added,duplicate,renumbered};
}
export function defaultCartonKitMappingV90(kit,g){const allowed=new Set(scopePanelsV84(g).map(p=>p.id)),used=new Set();return Object.fromEntries(kit.slots.map(slot=>{const id=allowed.has(slot.preferred)&&!used.has(slot.preferred)?slot.preferred:'';if(id)used.add(id);return[slot.id,{panelId:id,mode:'auto',x:Math.max(4,Number(g.structure?.safe)||0),y:Math.max(4,Number(g.structure?.safe)||0)}];}));}
const overlap=(a,b,gap=GAP)=>a.x<b.x+b.w+gap-EPS&&a.x+a.w+gap>b.x+EPS&&a.y<b.y+b.h+gap-EPS&&a.y+a.h+gap>b.y+EPS;
function polygonRect(x,y,w,h){return[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];}
const enclosed=(rect,poly)=>rect.every(p=>pointInPolygonV85(p,poly))&&rect.every((p,i)=>segmentInsidePolygonV85(p,rect[(i+1)%rect.length],poly));
function validPosition(g,p,b,x,y,occupied,margin){
 if(![x,y].every(finite)||x<margin-EPS||y<margin-EPS||x+b.w>p.w-margin+EPS||y+b.h>p.h-margin+EPS||occupied.some(o=>overlap({x,y,w:b.w,h:b.h},o)))return false;
 if(p.points?.length>=3){
  const points=p.points.map(q=>({x:q[0],y:q[1]})),expanded=polygonRect(p.x+x-margin,p.y+y-margin,b.w+2*margin,b.h+2*margin);
  if(!enclosed(expanded,points))return false;
  const safe=g.safePolygons?.find(q=>q.panelId===p.id)?.points;if(safe?.length>=3&&!enclosed(polygonRect(p.x+x,p.y+y,b.w,b.h),safe.map(q=>({x:q[0],y:q[1]}))))return false;
 }
 return true;
}
function occupiedOnFace(s,p){
 const out=[];for(const e of s.elements){
  if(e.v61PanelFill)continue;// Existing explicit full-panel background is below new ink.
  if(e.type==='cross-panel-artwork'){
    // Conservative reservation includes even a hidden cross-face object's entire visual bounds.
    const v=visualRectV82(e);if(!v)fail('现有跨面图稿尺寸无效，请先修正。');
    if(overlap(v,{x:p.x,y:p.y,w:p.w,h:p.h},0))out.push({...v,x:v.x-p.x,y:v.y-p.y});continue;
  }
  if(e.panelId!==p.id)continue;
  // Include hidden, conditional and locked native objects.
  const v=visualRectV82(e);if(!v)fail('目标面现有对象毫米尺寸无效，请先修正。');out.push(visual(e));
 }
 return out;
}
function autoPosition(g,p,b,occ,margin){
 const maxX=p.w-margin-b.w,maxY=p.h-margin-b.h;if(maxX<margin-EPS||maxY<margin-EPS)return null;
 const sorted=[...occ].sort((a,b)=>a.x-b.x),ys=[...new Set([margin,...occ.map(o=>up(o.y+o.h+GAP)).filter(y=>y>=margin&&y<=maxY)])].sort((a,b)=>a-b);
 function candidateX(y){let x=margin;for(const o of sorted){if(y>=o.y+o.h+GAP-EPS||y+b.h+GAP<=o.y+EPS)continue;if(x+b.w+GAP<=o.x+EPS)break;if(x<o.x+o.w+GAP-EPS)x=up(o.x+o.w+GAP);if(x>maxX+EPS)return null;}return x;}
 for(const y of ys){const x=candidateX(y);if(x!==null&&validPosition(g,p,b,x,y,occ,margin))return{x,y};}
 // For imported or polygonal faces, use a bounded set of additional candidate
 // locations; all accepted candidates receive exact edge containment validation.
 if(p.points?.length>=3){
  const xs=[margin,maxX,...occ.map(o=>up(o.x+o.w+GAP))],moreY=[...ys,maxY];
  for(let i=0;i<=12;i++){xs.push(margin+(maxX-margin)*i/12);moreY.push(margin+(maxY-margin)*i/12);}
  for(const [x,y] of p.points){xs.push(up(x-p.x+margin),up(x-p.x-margin-b.w));moreY.push(up(y-p.y+margin),up(y-p.y-margin-b.h));}
  const xset=[...new Set(xs.filter(x=>x>=margin-EPS&&x<=maxX+EPS))].sort((a,b)=>a-b),yset=[...new Set(moreY.filter(y=>y>=margin-EPS&&y<=maxY+EPS))].sort((a,b)=>a-b);let tried=0;
  for(const y of yset)for(const x of xset){if(++tried>12000)return null;if(validPosition(g,p,b,x,y,occ,margin))return{x,y};}
 }
 return null;
}
export function placeCartonKitV90(s,g,raw,mapping,{makeId=uid}={}){
 const kit=validateCartonKitV90(raw,{builtin:raw?.source==='builtin'});
 if(s.structure?.windowV89!=null||g.physicalWindowV89)fail('当前结构含真实开窗；套件不自动剪裁孔洞。请使用现有结构/图文工具单独核对。');
 if(s.hiddenGroups?.marks||s.hiddenGroups?.artwork||s.lockedGroups?.artwork)fail('当前图文图层已隐藏或锁定，请先恢复。');
 const missing=cartonKitFieldsV90(kit).filter(k=>!String(s.variables?.[k]??'').trim());if(missing.length)fail('目标项目未填写绑定字段：'+missing.join('、')+'。不复制源变量表。');
 const allowed=new Set(scopePanelsV84(g).map(p=>p.id)),targetIds=new Set(),total=kit.slots.reduce((a,b)=>a+b.objects.length,0);
 if(s.elements.length+total>500)fail('项目最多 500 个图文对象，整笔套件取消。');
 const used=new Set(s.elements.flatMap(e=>[e.id,e.boxGroupV85,...(e.compoundOperandsV87||[]).map(o=>o.sourceId)]).filter(Boolean));
 function fresh(prefix){for(let i=0;i<10;i++){const id=prefix+makeId();if(/^[a-zA-Z0-9_-]{1,150}$/.test(id)&&!used.has(id)){used.add(id);return id;}}fail('无法产生不重复的独立对象、组或操作数编号。');}
 const inserts={},newObjects=[],margin=Math.max(4,Number(g.structure?.safe)||0),z=Math.max(-1,...s.elements.map((e,i)=>Number.isFinite(Number(e.zIndex))?Number(e.zIndex):i));
 for(const slot of kit.slots){
  const m=mapping?.[slot.id],pid=m?.panelId;if(!m||!allowed.has(pid)||targetIds.has(pid)||!['auto','exact'].includes(m.mode))fail('请为每个模块选择不同的实际目标印刷面。');
  targetIds.add(pid);const p=g.panelMap[pid],b=cartonKitBoundsV90(slot),occ=occupiedOnFace(s,p);
  if(p.w-margin*2<b.w-EPS||p.h-margin*2<b.h-EPS)fail(scopeLabelV84(p)+'无法容纳 '+b.w.toFixed(2)+' × '+b.h.toFixed(2)+' mm 模块和安全边；不会缩放，整笔取消。');
  const pos=m.mode==='auto'?autoPosition(g,p,b,occ,margin):{x:Number(m.x),y:Number(m.y)};
  if(!pos||!validPosition(g,p,b,pos.x,pos.y,occ,margin))fail(scopeLabelV84(p)+'没有满足安全区、真实异形面边界和 3 mm 间距的位置。整笔取消；不会自动缩放或裁切。');
  const groups=new Map(),ids=[];
  for(const rawEl of slot.objects){const e={...clone(rawEl),id:fresh('kit-art-'),panelId:pid,x:rawEl.x+pos.x,y:rawEl.y+pos.y,zIndex:z+newObjects.length+1};
   if(e.boxGroupV85){if(!groups.has(e.boxGroupV85))groups.set(e.boxGroupV85,fresh('grp-'));e.boxGroupV85=groups.get(e.boxGroupV85);}
   if(e.compoundOperandsV87)e.compoundOperandsV87=e.compoundOperandsV87.map(o=>({...o,sourceId:fresh('kit-operand-')}));
   validateClipboardObjectV84(e,s);
   if(e.type===PATH_TYPE_V86&&!pathInsidePanelV86(e,g)||e.type===COMPOUND_TYPE_V87&&!compoundInsidePanelV87(e,g))fail('实际矢量节点或描边越出目标印刷面，整笔取消。');
   newObjects.push(e);ids.push(e.id);
  }
  inserts[slot.id]={panelId:pid,slotName:slot.name,origin:pos,size:{w:b.w,h:b.h},ids};
 }
 const next=clone(s);next.elements.push(...newObjects);next.selectedId=newObjects[0].id;next.crossPanelEdit={...(next.crossPanelEdit||{}),selection:[]};
 const newIds=new Set(newObjects.map(e=>e.id)),errors=barcodeChecksV70(next).filter(c=>c.severity==='error'&&newIds.has(c.elementId));if(errors.length)fail('新固定条码组合未通过实际检查：'+errors.map(c=>c.message).join('；')+'。整笔取消。');
 return{state:next,inserts,newIds:[...newIds],margin};
}
