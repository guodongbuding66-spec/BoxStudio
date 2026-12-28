// Shared RGB source rules. Materialized colors, not a print-time substitution.
const fail=m=>{throw Error(m);}, own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),idRE=/^sw-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():fail('请输入六位 RGB 色值，例如 #1559B7。');
const id=v=>typeof v==='string'&&idRE.test(v)?v:fail('文档色样编号无效。');
const name=v=>typeof v==='string'&&v.trim()&&v.trim().length<=48&&!/[\p{Cc}\p{Cf}]/u.test(v)?v.trim().normalize('NFC'):fail('色样名称须为 1–48 个字符且不能含控制字符。');
const keyName=s=>s.normalize('NFKC').toLowerCase();
export function styleLink(style){if(!style||!own(style,'colorLinkV104'))return null;const v=style.colorLinkV104;if(!v||typeof v!=='object'||Array.isArray(v)||(Object.keys(v).length!==2&&!(Object.keys(v).length===3&&v.override===true))||v.id!==id(v.id)||v.last!==hex(v.last))fail('文字色样链接损坏。');return v;}
export {hex};
export function validateColorSources(a){
 if(a!==undefined){
  if(!Array.isArray(a)||a.length>40)fail('一个文档最多支持 40 个色样。');const ids=new Set(),names=new Set();
  for(const v of a){if(!v||Object.keys(v).length!==3||v.id!==id(v.id)||v.name!==name(v.name)||v.color!==hex(v.color)||ids.has(v.id)||names.has(keyName(v.name)))fail('文档色样重复或格式无效。');ids.add(v.id);names.add(keyName(v.name));}
 }
}
export function colorSourcePlan({project,active,swatches,rows},cmd){
 const {op}=cmd;if(!['create','edit','bind','detach','override','delete'].includes(op))fail('未知色样操作。');
 const sid=id(cmd.id),src=swatches.find(x=>x.id===sid),used=rows.filter(x=>x.source===sid);
 if(op==='create'?src:!src)fail('色样已存在或未选择有效色样。');
 const draft={op,id:sid},changes=[];let keep=0;
 if(op==='create'||op==='edit'){
  draft.name=name(cmd.name);draft.color=hex(cmd.color);
  if(swatches.some(v=>v.id!==sid&&keyName(v.name)===keyName(draft.name)))fail('文档内已有同名色样。');
  if(op==='create'&&swatches.length>=40)fail('一个文档最多支持 40 个色样。');
  if(op==='edit'){
   if(src.name===draft.name&&src.color===draft.color)fail('名称和颜色均未更改。');
   if(src.color!==draft.color){for(const r of used){if(r.status!=='linked'){keep++;continue;}if(r.guard)fail('不能修改源颜色：'+(r.faceLabel||r.face)+' / '+r.id+'（'+r.guard+'）。先解除保护或先分离链接。');changes.push(r);}}
  }
 }else if(op==='delete'){if(used.length)fail('该色样仍有 '+used.length+' 处引用；请先分离，再移除色样。');}
 else{
  if(!Array.isArray(cmd.keys)||!cmd.keys.length||new Set(cmd.keys).size!==cmd.keys.length)fail('请勾选要操作的颜色位置。');
  if(op==='override'){draft.color=hex(cmd.color);if(draft.color===src.color)fail('与源色相同；请使用链接到色样恢复跟随。');}
  const by=new Map(rows.map(r=>[r.key,r]));for(const k of cmd.keys){const r=by.get(k);if(!r||r.guard||(op==='bind'?r.status==='linked'&&r.source===sid:r.source!==sid||op==='override'&&r.color===draft.color))fail('有颜色位置已改变、受保护或不可操作。');changes.push(r);}draft.keys=[...cmd.keys];
 }
 return {project,active,draft,old:src||null,changes,keep};
}
