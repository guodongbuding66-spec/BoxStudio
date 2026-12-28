// Original BoxStudio packing-workstation pictograms. Self-contained path snapshots;
// no third-party art, imported private icons or implied conformity marks.
import {validatePersonalHandlingIconV96,personalHandlingElementV96,PERSONAL_HANDLING_SCHEMA_V96} from './personalHandlingIconsV96.js';
import {handlingSymbolV72,handlingParamsV72} from './handlingSymbolsV72.js';
import {markBoundsInsideV99,markSafeBoundsV99,validateMarkRotationV99} from './markTransformV99.js';
import {masterMarkActiveV100} from './masterMarkV100.js';
const fail=m=>{throw Error(m);};
const L=(...v)=>v.map(([x,y],i)=>[i?'L':'M',x,y]);
const path=(role,ops,style='line')=>({role,ops,style});
const s=(...pts)=>path('ink',L(...pts)),a=(...pts)=>path('accent',L(...pts)),panel=(x,y,w,h)=>s([x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]);
const shape=(role,pts)=>path(role,[...L(...pts),['Z']],'fill');
const curve=(role,ops)=>path(role,ops);
const sheet=(x=18,y=14)=>[s([x,y],[x+34,y],[x+46,y+12],[x+46,y+56],[x,y+56],[x,y]),s([x+34,y],[x+34,y+12],[x+46,y+12])];
const specs=[
 ['count-pieces','清点件数','收货','Count pieces','逐件点收，核对实收数量。',['清点','数量','inventory','tally'],[
  panel(12,47,27,25),panel(39,47,27,25),panel(26,22,27,25),s([35,23],[35,30],[43,30],[43,23]),s([21,48],[21,56],[29,56],[29,48]),a([66,34],[72,40],[87,22]),a([13,84],[65,84])]],
 ['photo-record','拍照留档','收货','Photo record','拍下到货状态，保留收货记录。',['验收','照相','photo','camera'],[
  s([12,39],[28,39],[35,28],[58,28],[66,39],[85,39],[85,76],[12,76],[12,39]),curve('ink',[['M',63,56],['C',63,75,35,75,35,56],['C',35,37,63,37,63,56],['Z']]),a([69,48],[77,48]),a([11,26],[11,13],[27,13]),a([73,87],[88,87],[88,74])]],
 ['match-list','核对装箱单','收货','Match packing list','逐行核对随箱单据与实物。',['清单','订单','list','invoice'],[
  ...sheet(15,15),s([24,37],[44,37]),s([24,49],[48,49]),s([24,61],[40,61]),a([49,74],[61,85],[86,55])]],
 ['divider-fit','插入分隔板','装箱','Fit dividers','装箱前先放正交叉分隔。',['格挡','内衬','divider','partition'],[
  s([11,48],[49,31],[88,48],[50,67],[11,48]),s([11,48],[11,66],[50,85],[88,66],[88,48]),s([50,67],[50,85]),a([28,39],[68,57]),a([31,57],[69,40]),a([50,12],[50,31]),a([42,23],[50,31],[58,23])]],
 ['pouch-spares','附件入袋','装箱','Bag accessories','把小配件收进独立附件袋。',['螺丝','配件','袋装','spare','pouch'],[
  s([17,24],[72,24],[67,41],[72,76],[66,84],[22,84],[17,76],[22,41],[17,24]),s([22,36],[66,36]),shape('accent',[[37,49],[45,45],[53,49],[53,58],[45,63],[37,58]]),a([51,69],[61,60]),a([63,11],[79,11],[79,28]),a([73,22],[79,28],[85,22])]],
 ['seal-seam','封合中缝','装箱','Seal center seam','沿箱盖中缝封合，两端压实。',['封箱','胶带','tape','seam'],[
  s([11,40],[55,22],[89,41],[47,61],[11,40]),s([11,40],[11,65],[47,85],[89,64],[89,41]),s([47,61],[47,85]),shape('accent',[[27,31],[35,28],[70,48],[62,52]]),shape('accent',[[62,52],[70,48],[70,61],[62,65]]),s([19,61],[29,67])]],
 ['keep-inserts','保留内托','退件','Keep insert tray','退回时一并装回原内托。',['退货','内衬','tray','returns'],[
  s([12,54],[52,39],[87,52],[49,69],[12,54]),s([12,54],[12,67],[49,84],[87,66],[87,52]),s([25,54],[51,45],[73,53],[49,62],[25,54]),curve('accent',[['M',77,36],['C',68,16,43,14,29,33]]),a([29,20],[28,35],[43,33])]],
 ['pocket-label','附退件标签','退件','Enclose return label','将退件联系标签放入随附资料袋。',['标签','退件单','label','return'],[
  s([12,49],[47,58],[84,49],[84,81],[12,81],[12,49]),s([12,81],[35,60]),s([84,81],[61,60]),s([25,48],[25,18],[61,18],[73,30],[73,49]),s([61,18],[61,30],[73,30]),a([35,35],[54,35]),a([35,44],[60,44])]]
];
const byKey=new Map(specs.map(x=>[x[0],x]));
export const stampsV110=Object.freeze(specs.map(([key,name,category,en,detail,keywords])=>Object.freeze({key,name,category,en,detail,keywords:Object.freeze(keywords)})));
export const stampSearchV110=(query='',category='全部')=>{const parts=String(query).toLocaleLowerCase().trim().split(/\s+/);return stampsV110.filter(row=>(category==='全部'||category===row.category)&&parts.every(t=>[row.name,row.en,row.key,row.category,...row.keywords].join(' ').toLowerCase().includes(t)));};
const note='BoxStudio 原创作业图章 / 非认证标志。';
export function stampRecordV110(key,ink='#111827',accent='#111827'){
 const v=byKey.get(key);if(!v)fail('请选择有效作业图章。');
 if(![ink,accent].every(c=>typeof c==='string'&&/^#[\da-f]{6}$/i.test(c)))fail('请选择六位不透明 RGB 墨色。');
 return validatePersonalHandlingIconV96({schema:PERSONAL_HANDLING_SCHEMA_V96,id:'local-v96-ops110-'+key,name:v[1],category:v[2],keywords:v[5],sourceFile:'',sourceNote:note,primitives:v[6].map(({role,style,ops})=>{const fill=style==='fill',c=role==='ink'?ink:accent;return {ops:ops.map(([op,...nums])=>[op,...nums.map(n=>n/100)]),fill,stroke:fill?0:.042,fillColor:fill?c:null,strokeColor:fill?null:c,rule:'nonzero',cap:'round',join:'round',miter:4};})});
}
export function originalStampKeyV110(e){
 const v=e?.personalHandlingV96;if(e?.icon!=='personal-v96'||!v||v.sourceNote!==note)return '';const key=v.id?.replace(/^local-v96-ops110-/,'');if(!byKey.has(key)||e.operationStampV110!==key)return '';
 // Metadata alone is not provenance. Don't quietly replace a user's edited paths.
 const ignorePaint=({strokeColor,fillColor,...p})=>p;
 return JSON.stringify(stampRecordV110(key).primitives.map(ignorePaint))===JSON.stringify(v.primitives.map(ignorePaint))?key:'';
}
const special=new Set(['stackHeight','stackLimit','stackWeight','temperature']),geometryKeys=['id','type','icon','personalHandlingV96','operationStampV110','name','group','panelId','x','y','w','h','r','locked','hidden'];
function canReplace(e){
 if(!e||e.locked||e.hidden||e.type!=='icon'||Object.keys(e).some(k=>!geometryKeys.includes(k)))return false;
 return !!originalStampKeyV110(e)||(!!handlingSymbolV72(e.icon)&&!special.has(e.icon)&&!e.personalHandlingV96&&Object.keys(handlingParamsV72(e)).length===0);
}
const idsValid=ids=>Array.isArray(ids)&&ids.length>=1&&ids.length<=100&&ids.every(id=>typeof id==='string'&&id.length)&&new Set(ids).size===ids.length;
const num=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max&&Math.abs(n*1000-Math.round(n*1000))<.000001;
const overlap=(a,b)=>a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom;
export function prepareStampsV110(state,selection,options,{newId=()=>crypto.randomUUID()}={}){
 if(!state?.artboard||state.schema!=='boxstudio-standalone-mark'||state.hiddenGroups?.marks||masterMarkActiveV100(state))fail('仅支持未隐藏的普通独立唛头，不能改写生产主模板。');
 const {key,mode,ink,accent,x,y,size}=options,art={...personalHandlingElementV96(stampRecordV110(key,ink,accent)),operationStampV110:key},next=structuredClone(state);
 let changed=[];
 if(mode==='insert'){
  if(!num(x,0,1500)||!num(y,0,1500)||!num(size,4,300))fail('请输入有效毫米值：边长 4–300 mm，坐标非负，最多三位小数。');
  const id=newId();if(typeof id!=='string'||!id||next.elements.some(e=>e.id===id))fail('新对象编号冲突。');
  const e={id,group:'marks',panelId:'label',x,y,w:size,h:size,r:0,locked:false,hidden:false,...art};changed=[e];next.elements.push(e);
 }else if(mode==='replace'){
  if(!idsValid(selection))fail('请选择 1–100 个可替换图标。');
  const wanted=new Set(selection);changed=next.elements.filter(e=>wanted.has(e.id));
  if(changed.length!==selection.length||changed.some(e=>!canReplace(e)))fail('仅可替换未锁定的普通公共图标或原创作业图章；私有、历史、带数值、隐藏或特殊样式对象保持不变。');
  if(changed.every(e=>JSON.stringify(e.personalHandlingV96)===JSON.stringify(art.personalHandlingV96)))fail('所选图章和墨色均无变化。');
  for(const e of changed)Object.assign(e,structuredClone(art));
 }else fail('未知操作。');
 for(const e of changed){validateMarkRotationV99(e);const b=markSafeBoundsV99(e);if(!markBoundsInsideV99(b,next.artboard))fail('图章的完整旋转范围超出画板。');
  for(const c of next.elements)if(!c.hidden&&['barcode-qr-group','generated-code','text','notice'].includes(c.type)&&overlap(b,markSafeBoundsV99(c)))fail(['text','notice'].includes(c.type)?'图章与文字或提示的排版框重叠，请调整位置。':'图章与编码占位或静区重叠，请调整位置。');
 }
 const ids=changed.map(e=>e.id);next.selectedId=mode==='replace'&&ids.includes(state.selectedId)?state.selectedId:ids[0];
 return {state:next,ids};
}
