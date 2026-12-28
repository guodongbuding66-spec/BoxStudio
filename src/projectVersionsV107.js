// Immutable, local named checkpoints. Metadata and complete package bytes share
// one IndexedDB transaction; listing metadata never materializes stored ZIPs.
import {buildProjectPackageV81,inspectProjectPackageV81,packageShaV81,packageReferencesV81} from './projectPackageV81.js';
import {syncMarkFacesV74} from './markFacesV74.js';

export const VERSION_DB_V107='boxstudio-local-project-versions-v107';
export const VERSION_LIMITS_V107=Object.freeze({countPerKind:32,totalBytes:256*1024*1024});
const ensureKind=k=>{if(!['box','marks'].includes(k))throw Error('项目类型无效。');return k;};
export function versionNameV107(name){
 if(typeof name!=='string'||!name.trim()||Array.from(name.trim()).length>64||/[\u0000-\u001f\u007f]/u.test(name))throw Error('版本名称需要 1–64 个字符，且不能包含控制符。');
 return name.trim();
}
export function versionCapacityV107(rows,kind,bytes,limits=VERSION_LIMITS_V107){
 ensureKind(kind);
 if(!Number.isSafeInteger(bytes)||bytes<1||rows.some(r=>!Number.isSafeInteger(r.bytes)||r.bytes<1))throw Error('版本存储尺寸无效。');
 if(rows.filter(r=>r.kind===kind).length>=limits.countPerKind||rows.reduce((a,b)=>a+b.bytes,bytes)>limits.totalBytes)throw Error('版本簿空间或数量已满；请先下载并删除不再需要的版本。');
}
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>[k,stable(v[k])])):v;
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
function faces(kind,state){
 if(kind==='box')return {box:{elements:state.elements||[]}};
 return syncMarkFacesV74(state).markFacesV74;
}
export function versionSummaryV107(kind,state){
 ensureKind(kind);const boards=faces(kind,state),refs=packageReferencesV81(state);
 const fmt=vals=>vals.every(n=>typeof n==='number'&&Number.isFinite(n))?vals.join(' × ')+' mm':'未指定';
 return{project:String(state.projectName||''),dimensions:kind==='box'?fmt(['length','width','height'].map(k=>state.structure?.[k])):'正 '+fmt([boards.front.artboard.width,boards.front.artboard.height])+' / 侧 '+fmt([boards.side.artboard.width,boards.side.artboard.height]),objects:Object.values(boards).reduce((n,f)=>n+f.elements.length,0),assets:refs.length};
}
// Direction is current -> selected. Stable across property-order differences,
// but ordering of objects (z-order) and array-valued properties is significant.
export function versionDiffV107(kind,current,target){
 ensureKind(kind);const a=faces(kind,current),b=faces(kind,target),stats={added:0,removed:0,modified:0,order:false},fields=[];
 for(const face of Object.keys(a)){
  const before=new Map(a[face].elements.map(e=>[e.id,e])),after=new Map(b[face].elements.map(e=>[e.id,e]));
  for(const [id,e] of after){if(!before.has(id))stats.added++;else if(!same(e,before.get(id)))stats.modified++;}
  for(const id of before.keys())if(!after.has(id))stats.removed++;
  if(!same([...before.keys()].filter(k=>after.has(k)),[...after.keys()].filter(k=>before.has(k))))stats.order=true;
 }
 const tests=[['项目名称',current.projectName,target.projectName],['字段值',current.variables,target.variables],['文档色板',kind==='box'?current.boxSwatchesV105:current.markSwatchesV104,kind==='box'?target.boxSwatchesV105:target.markSwatchesV104],['附件',packageReferencesV81(current),packageReferencesV81(target)]];
 if(kind==='box')tests.push(['盒型 / 材质',current.structure,target.structure],['刀版草稿',current.dielineV38,target.dielineV38],['场景',current.sceneV71,target.sceneV71]);
 else tests.push(['正唛尺寸',a.front.artboard,b.front.artboard],['侧唛尺寸',a.side.artboard,b.side.artboard]);
 for(const [label,x,y] of tests)if(!same(x,y))fields.push(label);
 return{...stats,fields};
}
export async function makeVersionV107(kind,state,name,readAsset,{auto=false}={}){
 const title=versionNameV107(name),pack=await buildProjectPackageV81(kind,state,readAsset);
 const {state:verified}=await inspectProjectPackageV81(pack.bytes);
 const meta={id:crypto.randomUUID(),kind,name:title,createdAt:pack.manifest.createdAt,bytes:pack.bytes.byteLength,sha256:await packageShaV81(pack.bytes),auto,summary:versionSummaryV107(kind,verified)};
 return{meta,data:pack.bytes};
}
export async function inspectVersionV107(record,kind){
 if(!record?.meta||!record?.data||record.meta.kind!==ensureKind(kind))throw Error('找不到此工作区的版本。请刷新版本簿。');
 const bytes=record.data;if(record.meta.bytes!==bytes.byteLength||await packageShaV81(bytes)!==record.meta.sha256)throw Error('版本文件或索引完整性校验失败，未更改工作稿。');
 const bundle=await inspectProjectPackageV81(bytes);if(bundle.manifest.kind!==kind)throw Error('版本类型与文件不一致。');
 return bundle;
}
function db(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(VERSION_DB_V107,1);
  req.onupgradeneeded=()=>{const d=req.result;d.createObjectStore('entries',{keyPath:'id'});d.createObjectStore('packages');};
  req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result);};
  req.onerror=()=>reject(Error('无法打开本机版本簿：'+(req.error?.message||'存储不可用')));
 });
}
async function transaction(mode,work){
 const d=await db();try{return await new Promise((resolve,reject)=>{
  const tx=d.transaction(['entries','packages'],mode),meta=tx.objectStore('entries'),packs=tx.objectStore('packages');let result,fail;
  const abort=err=>{fail=err;tx.abort();};
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(fail||Error('版本存储未完成：'+(tx.error?.name||'存储事务中止')+'。请检查浏览器存储空间。'));
  try{work(meta,packs,v=>{result=v;},abort);}catch(e){abort(e);}
 });}finally{d.close();}
}
export const versionStoreV107={
 async list(kind){ensureKind(kind);return transaction('readonly',(m,p,set)=>{const q=m.getAll();q.onsuccess=()=>set(q.result.filter(x=>x.kind===kind).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id)));});},
 async read(id){return transaction('readonly',(m,p,set)=>{const a=m.get(id),b=p.get(id);b.onsuccess=()=>set(a.result&&b.result?{meta:a.result,data:b.result}:null);});},
 async put(record){return transaction('readwrite',(m,p,set,abort)=>{const q=m.getAll();q.onsuccess=()=>{try{versionCapacityV107(q.result,record.meta.kind,record.data.byteLength);m.add(record.meta);p.add(record.data,record.meta.id);set(record.meta);}catch(e){abort(e);}};});},
 async remove(id,sha,kind){return transaction('readwrite',(m,p,set,abort)=>{const q=m.get(id);q.onsuccess=()=>{if(q.result?.sha256!==sha||q.result?.kind!==kind)return abort(Error('版本已变动或不存在，请刷新。'));m.delete(id);p.delete(id);set(true);};});}
};
