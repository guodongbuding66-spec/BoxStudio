import {specimenV82} from './personalSpecimensV82.js';
import {encodePaperLibrary} from './dielineBenchV82.js';

export const RESOURCE_SCHEMA_V84='boxstudio.personal-resources';
export const RESOURCE_LIMIT_V84=6_000_000;
export const RESOURCE_KEYS_V84=Object.freeze({
 specimens:'boxstudio-personal-specimens-v82',prefs:'boxstudio-specimen-preferences-v83',
 vectors:'boxstudio-v75-artwork-favorites',vectorRecent:'boxstudio-v75-artwork-recent',
 patterns:'boxstudio-v76-pattern-favorites',patternRecent:'boxstudio-v76-pattern-recent',
 boxModels:'boxstudio-v75-box-favorites',papers:'boxstudio-paper-presets-v77'
});
const groups=Object.keys(RESOURCE_KEYS_V84),listKeys=['vectors','vectorRecent','patterns','patternRecent','boxModels'];
const limits={vectors:6000,vectorRecent:80,patterns:6000,patternRecent:87,boxModels:6000};
const enc=new TextEncoder(),size=o=>enc.encode(JSON.stringify(o)).length;
const idPattern=/^[a-zA-Z0-9_.:-]{1,100}$/;
const fail=m=>{throw new Error(m);};
const own=(o,k)=>Object.hasOwn(o,k);
function object(o,keys){
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k))||keys.some(k=>!own(o,k)))fail('资料库格式不受支持或含无效字段。');
 return o;
}
function walk(data,depth=0,budget={n:240000}){
 if(--budget.n<0||depth>22)fail('资料库对象数量或层级超出限制。');
 if(!data||typeof data!=='object')return;
 for(const [k,v] of Object.entries(data)){if(['__proto__','prototype','constructor'].includes(k))fail('资料库含不安全的数据字段。');walk(v,depth+1,budget);}
}
function normalizeIds(rows,limit,label){
 if(!Array.isArray(rows)||rows.length>limit||rows.some(v=>typeof v!=='string'||!idPattern.test(v)))fail(label+' 收藏或近期列表无效。');
 return [...new Set(rows)];
}
function rasterHeader(src){
 const match=/^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/=]+)/.exec(src);if(!match)fail('图片不是内嵌 PNG、JPEG 或 WebP。');
 let bytes;try{if(match[2].length%4)fail('图片 Base64 数据长度无效。');bytes=atob(match[2]);}catch{fail('图片 Base64 数据无效。');}
 const valid=match[1]==='png'?bytes.startsWith('\x89PNG\r\n\x1a\n'):match[1]==='jpeg'?bytes.startsWith('\xff\xd8\xff'):bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP';
 if(!valid)fail('图片格式与真实文件头不一致。');
}
function normalizeSpecimen(row){
 object(row,['id','name','category','specimen']);
 if(typeof row.id!=='string'||!/^user-[\w-]{1,95}$/.test(row.id)||typeof row.name!=='string'||!row.name.trim()||row.name.length>55)fail('个人预设编号或名称无效。');
 const specimen=specimenV82(row.specimen),category=specimen.type==='text'?'我的文字':'我的素材';
 if(row.category!==category)fail('个人预设类型与分类不匹配。');
 if(specimen.type==='image'){
   rasterHeader(specimen.src);if(specimen.pdfSrc)rasterHeader(specimen.pdfSrc);
   for(const k of ['pixelWidth','pixelHeight'])if(specimen[k]!==undefined&&(!Number.isInteger(specimen[k])||specimen[k]<1||specimen[k]>100000))fail('图片原始像素尺寸无效。');
 }
 return{id:row.id,name:row.name,specimen,category};
}
function uniqueIds(rows,label){if(new Set(rows.map(r=>r.id)).size!==rows.length)fail(label+' 中存在重复编号。');return rows;}
function paperRows(rows){
 if(!Array.isArray(rows)||rows.length>40)fail('最多支持 40 个自定义纸材。');
 return uniqueIds(JSON.parse(encodePaperLibrary(rows)).presets,'纸材预设');
}
export function normalizeResourceDataV84(data){
 walk(data);object(data,['specimens','prefs',...listKeys,'papers']);
 if(!Array.isArray(data.specimens)||data.specimens.length>60)fail('最多支持 60 个个人预设。');
 const specimens=uniqueIds(data.specimens.map(normalizeSpecimen),'个人预设');
 if(JSON.stringify(specimens).length>3_000_000)fail('个人预设超过本机 3 MB 存储限制。');
 object(data.prefs,['favorites','recent']);
 const prefs={favorites:normalizeIds(data.prefs.favorites,120,'文字与插画'),recent:normalizeIds(data.prefs.recent,24,'文字与插画')};
 return {specimens,prefs,...Object.fromEntries(listKeys.map(k=>[k,normalizeIds(data[k],limits[k],k)])),papers:paperRows(data.papers)};
}
function snapshot(storage){
 return Object.fromEntries(groups.map(k=>[k,storage.getItem(RESOURCE_KEYS_V84[k])]));
}
function parseStorage(raw){
 const empty=k=>k==='prefs'?{favorites:[],recent:[]}:[];
 let data={};
 for(const k of groups){try{data[k]=raw[k]===null?empty(k):JSON.parse(raw[k]);}catch{fail('无法读取本机 '+k+' 资料，未更改任何内容。');}}
 return normalizeResourceDataV84(data);
}
export const readResourcesV84=storage=>parseStorage(snapshot(storage));
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));return value;}
const json=value=>JSON.stringify(stable(value)),same=(a,b)=>json(a)===json(b);
async function sha(data){const bytes=enc.encode(json(data));return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
function subset(data,ids){
 const set=new Set(ids);return {...data,specimens:data.specimens.filter(r=>set.has(r.id)),prefs:{favorites:data.prefs.favorites.filter(x=>set.has(x)),recent:data.prefs.recent.filter(x=>set.has(x))},vectors:[],vectorRecent:[],patterns:[],patternRecent:[],boxModels:[],papers:[]};
}
export function resourceCountsV84(data){return{specimens:data.specimens.length,text:data.specimens.filter(r=>r.specimen.type==='text').length,images:data.specimens.filter(r=>r.specimen.type==='image').length,papers:data.papers.length,favorites:data.prefs.favorites.length+data.vectors.length+data.patterns.length+data.boxModels.length,recent:data.prefs.recent.length+data.vectorRecent.length+data.patternRecent.length};}
export async function exportResourcesV84(storage,{selectedIds=null}={}){
 let data=readResourcesV84(storage);if(selectedIds!==null){if(!selectedIds.length||selectedIds.some(id=>!data.specimens.some(r=>r.id===id)))fail('选中的个人预设已发生变化，请重新选择。');data=subset(data,selectedIds);}
 const payload={createdAt:new Date().toISOString(),resources:data},file={schema:RESOURCE_SCHEMA_V84,version:1,sha256:await sha(payload),payload};
 const text=JSON.stringify(file);if(enc.encode(text).length>RESOURCE_LIMIT_V84)fail('资源备份超过 6 MB，请分批导出。');return{text,data,sha256:file.sha256};
}
export async function inspectResourcesV84(text){
 if(typeof text!=='string'||enc.encode(text).length>RESOURCE_LIMIT_V84)fail('资源备份超过 6 MB。');
 let file;try{file=JSON.parse(text);}catch{fail('不是有效的资源备份 JSON。');}
 walk(file);object(file,['schema','version','sha256','payload']);if(file.schema!==RESOURCE_SCHEMA_V84||file.version!==1||typeof file.sha256!=='string'||!(/^[a-f0-9]{64}$/.test(file.sha256)))fail('无法识别此资源备份格式或版本。');
 object(file.payload,['createdAt','resources']);if(typeof file.payload.createdAt!=='string'||file.payload.createdAt.length>40||!Number.isFinite(Date.parse(file.payload.createdAt)))fail('资源备份时间无效。');
 if(await sha(file.payload)!==file.sha256)fail('SHA-256 完整性校验失败，请重新导出资源备份。');
 const data=normalizeResourceDataV84(file.payload.resources);return{data,sha256:file.sha256,createdAt:file.payload.createdAt,counts:resourceCountsV84(data)};
}
function newId(prefix,used){let i=1;while(used.has(prefix+i))i++;return prefix+i;}
function copiedName(name,names){let i=1;for(;;i++){const tail=i===1?'（导入）':'（导入 '+i+'）',n=name.slice(0,55-tail.length)+tail;if(!names.has(n))return n;}}
function copiedFrom(name,original){const m=/^(.*)（导入(?: \d+)?）$/.exec(name);return Boolean(m&&m[1]&&original.startsWith(m[1]));}
function mergePersonal(existing,incoming){
 const rows=structuredClone(existing),idMap=new Map(),ids=new Set(rows.map(r=>r.id)),names=new Set(rows.map(r=>r.name));
 let added=0,duplicates=0,renumbered=0;
 for(const source of incoming){
  const exact=rows.find(r=>r.id===source.id&&same(r,source));
  if(exact){idMap.set(source.id,exact.id);duplicates++;continue;}
  const identical=rows.find(r=>same(r.specimen,source.specimen)&&(r.name===source.name||copiedFrom(r.name,source.name)));
  if(identical){idMap.set(source.id,identical.id);duplicates++;continue;}
  const row=structuredClone(source);if(ids.has(row.id)){row.id=newId('user-import-',ids);renumbered++;}
  if(names.has(row.name))row.name=copiedName(row.name,names);
  idMap.set(source.id,row.id);rows.push(row);ids.add(row.id);names.add(row.name);added++;
 }
 return{rows,idMap,added,duplicates,renumbered};
}
function mergePapers(existing,incoming){
 const rows=structuredClone(existing),ids=new Set(rows.map(r=>r.id)),names=new Set(rows.map(r=>r.name));let added=0,duplicates=0;
 const payload=p=>{const {id,name,...rest}=p;return rest;};
 for(const source of incoming){
  if(rows.some(r=>same(r,source)||same(payload(r),payload(source))&&(r.name===source.name||copiedFrom(r.name,source.name)))){duplicates++;continue;}
  const p=structuredClone(source);if(ids.has(p.id))p.id=newId('custom-import-',ids);
  if(names.has(p.name))p.name=copiedName(p.name,names);rows.push(p);ids.add(p.id);names.add(p.name);added++;
 }
 return{rows,added,duplicates};
}
const mergeList=(a,b)=>[...new Set([...a,...b])];
export function prepareResourceMergeV84(storage,verified){
 const incoming=normalizeResourceDataV84(verified.data),raw=snapshot(storage),before=parseStorage(raw),personal=mergePersonal(before.specimens,incoming.specimens),papers=mergePapers(before.papers,incoming.papers);
 const mapIds=ids=>ids.map(id=>personal.idMap.get(id)||id),favorites=mergeList(before.prefs.favorites,mapIds(incoming.prefs.favorites)),recent=mergeList(before.prefs.recent,mapIds(incoming.prefs.recent));
 let discardedRecent=Math.max(0,recent.length-24);
 const data={...before,specimens:personal.rows,papers:papers.rows,prefs:{favorites,recent:recent.slice(0,24)}};
 for(const k of listKeys){const merged=mergeList(before[k],incoming[k]);if(k.endsWith('Recent')){discardedRecent+=Math.max(0,merged.length-limits[k]);data[k]=merged.slice(0,limits[k]);}else data[k]=merged;}
 const validated=normalizeResourceDataV84(data),counts=resourceCountsV84(validated),previous=resourceCountsV84(before);
 if(size(validated)>RESOURCE_LIMIT_V84)fail('合并后的库超过 6 MB，请先清理或分批导入，未更改本机资料。');
 return {raw,data:validated,counts,summary:{added:personal.added,duplicates:personal.duplicates,renumbered:personal.renumbered,paperAdded:papers.added,paperDuplicates:papers.duplicates,favoritesAdded:counts.favorites-previous.favorites,discardedRecent}};
}
// LocalStorage has no cross-key transaction. Verify snapshot immediately before
// synchronous writes, and restore the previous raw values if any write fails.
export function commitResourcePlanV84(storage,plan){
 const next=normalizeResourceDataV84(plan.data),current=snapshot(storage);
 if(groups.some(k=>current[k]!==plan.raw[k]))fail('本机资源已发生变化，请重新检查文件后再合并。');
 const writes=groups.filter(k=>current[k]!==JSON.stringify(next[k])&&!(current[k]===null&&JSON.stringify(next[k])===JSON.stringify(k==='prefs'?{favorites:[],recent:[]} : [])));
 const touched=[];
 try{
   for(const k of writes){storage.setItem(RESOURCE_KEYS_V84[k],JSON.stringify(next[k]));touched.push(k);}
 }catch(err){
   try{for(const k of touched)storage.removeItem(RESOURCE_KEYS_V84[k]);for(const k of touched)if(current[k]!==null)storage.setItem(RESOURCE_KEYS_V84[k],current[k]);}
   catch{fail('浏览器拒绝回滚部分存储。请停止操作并使用本机备份恢复资源。');}
   fail('浏览器存储不足或写入被拒绝，已恢复原资料；请释放空间后重试。');
 }
 return resourceCountsV84(next);
}
export function editResourcePlanV84(storage,{rename=null,remove=[]}={}){
 const raw=snapshot(storage),data=parseStorage(raw),removeIds=new Set(remove);if(rename){const target=data.specimens.find(r=>r.id===rename.id),name=String(rename.name||'').trim();if(!target||!name||name.length>55)fail('名称必须为 1–55 个字符。');target.name=name;}
 if(removeIds.size){
  data.specimens=data.specimens.filter(r=>!removeIds.has(r.id));data.prefs.favorites=data.prefs.favorites.filter(id=>!removeIds.has(id));data.prefs.recent=data.prefs.recent.filter(id=>!removeIds.has(id));
 }
 return{raw,data:normalizeResourceDataV84(data)};
}
