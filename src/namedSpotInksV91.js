// Explicit export-local, genuine named process-extra spot inks. Never infer a
// spot from a display RGB color, technical code, image, structural tool or finish.
const BLOCK=m=>{throw Object.assign(new Error('命名专色已阻止：'+m),{code:'ARTWORK_CMYK_BLOCKED'});};
const TAGS=Object.freeze({'production-polygon':'polygon',shape:'rect',line:'line','artwork-path-v86':'path','artwork-compound-v87':'path'}),TYPES=new Set(Object.keys(TAGS));
const RESERVED=new Set(['all','none','c','m','y','k','cyan','magenta','yellow','black','devicecmyk','devicergb','devicegray','cut','cutcontour','cutline','knife','dieline','crease','creaseline','score','perf','perforation','glue','bleed','safe','registration','register','varnish','whiteink','white','foil','emboss','deboss','spotuv']);
const normName=n=>n.toLowerCase().replace(/[ _-]/g,'');
export const spotEligibleObjectV91=o=>Boolean(o&&typeof o.id==='string'&&TYPES.has(o.type)&&!o.separateFinish&&!o.critical);
const numeric=(v,min=0,max=1)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const exact=v=>Math.round(v*1e6)/1e6;
export function normalizeNamedSpotAssignmentsV91(input=[],objects=undefined,{structuralSpotNames={}}={}){
 if(!Array.isArray(input)||input.length>100)BLOCK('专色对象配置必须是数组，最多 100 个对象。');
 if(objects!==undefined&&!Array.isArray(objects))BLOCK('缺少已配准的实际图文对象。');
 const structuralNames=new Set(Object.values(structuralSpotNames||{}).filter(n=>typeof n==='string').map(normName)),objectRows=objects===undefined?null:new Map(objects.map(o=>[o.id,o])),seen=new Set(),inks=new Map(),out=[];
 for(const a of input){
  if(!a||typeof a!=='object'||Array.isArray(a)||typeof a.objectId!=='string'||!a.objectId.trim()||a.objectId.length>512||seen.has(a.objectId))BLOCK('必须选择唯一的已配准对象；对象重复或 ID 无效。');
  seen.add(a.objectId);
  if(objectRows&&!spotEligibleObjectV91(objectRows.get(a.objectId)))BLOCK(a.objectId+' 不是当前可用的不透明原生简单几何，或含工艺/技术内容。');
  const name=a.inkName;
  if(typeof name!=='string'||name!==name.trim()||!/^[A-Za-z][A-Za-z0-9 _-]{0,31}$/.test(name)||RESERVED.has(normName(name)))BLOCK('墨色名须为 1–32 个英文、数字、空格、-、_；禁止 CMYK、All/None、结构刀线及专用工艺保留名。');
  if(structuralNames.has(normName(name)))BLOCK(name+' 与本项目自定义结构刀线墨色名冲突；请使用独立的实际印刷墨色名。');
  if(!numeric(a.tint)||exact(a.tint)<=0||!Array.isArray(a.alternateCmyk)||a.alternateCmyk.length!==4||!a.alternateCmyk.every(v=>numeric(v))||typeof a.overprint!=='boolean')BLOCK(name+'：必须明确填写 0–100%（大于0）的实际网 tint、4 个 0–100% CMYK 预览替代值、以及叠印/挖空。');
  const alt=a.alternateCmyk.map(exact);if(alt.every(x=>x===0))BLOCK(name+'：全零 CMYK 替代色会在无专色设备上隐形；此版本不支持透明/白墨特种墨，须填写可见近似色。');
  const old=inks.get(name.toLowerCase());
  if(old&&(old.name!==name||old.alt.some((v,i)=>v!==alt[i])))BLOCK('同一墨色名须严格同大小写及同 CMYK 替代值；不同油墨使用不同名。');
  if(!old){if(inks.size>=8)BLOCK('单次生产 PDF 最多 8 个不同命名专色。');inks.set(name.toLowerCase(),{name,alt});}
  out.push({objectId:a.objectId,inkName:name,tint:exact(a.tint),alternateCmyk:alt,overprint:a.overprint});
 }
 return out;
}
export const pdfSpotNameV91=name=>'/'+name.replace(/ /g,'#20');
export function createNamedSpotAuditV91({report,placements,source,ids},input){
 const config=normalizeNamedSpotAssignmentsV91(input,report.objects),sources=new Map(report.objects.map(o=>[o.id,o])),byId=new Map(config.map(a=>[a.objectId,{...a,sourceType:sources.get(a.objectId).type,paintOperations:0,geometryNodes:0}])),inks=[];
 for(const a of config){
  const index=report.objects.findIndex(o=>o.id===a.objectId),group=source?.children[index],id='v86-object-'+(index+1),expected=Number(report.actualBleedMm)>0?2:1,refs=[];
  const inspect=n=>{if(n?.tag==='use'){if(n.attrs.href!=='#'+id||(n.attrs['xlink:href']??n.attrs.href)!=='#'+id||n.children.length||Object.keys(n.attrs).some(k=>k!=='href'&&k!=='xlink:href'))BLOCK(a.objectId+' 的实际专色引用不是本人源图元。');refs.push(id);return;}if(n?.tag!=='g'||!n.children.length)BLOCK(a.objectId+' 专色注册组含额外绘制内容。');for(const c of n.children)inspect(c);};
  if(group?.attrs['data-v86-source-id']!==a.objectId||ids?.get(id)?.tag!=='g')BLOCK(a.objectId+' 没有实绘的唯一注册源。');
  inspect(group);if(refs.length!==expected)BLOCK(a.objectId+' 的实际源引用次数与裁切/出血配准不一致。');
 }
 for(const a of config){const old=inks.find(ink=>ink.inkName===a.inkName);if(old)old.objectCount++;else inks.push({inkName:a.inkName,alternateCmyk:[...a.alternateCmyk],objectCount:1});}
 function track(row,node,{fill,stroke,hasFill,hasStroke,fillA,strokeA,opacity,gradient}){
  if(!row)return;
  if(gradient||node.tag!==TAGS[row.sourceType]||!hasFill&&!hasStroke||opacity!==1||hasFill&&(fillA!==1||!Array.isArray(fill?.rgb))||hasStroke&&(strokeA!==1||!Array.isArray(stroke?.rgb)))BLOCK(row.objectId+' 实际图元不是已核验的实色不透明填描；拒绝渐变、透明、位图或未知墨色。');
  row.paintOperations+=(hasFill?1:0)+(hasStroke?1:0);row.geometryNodes++;
 }
 function finish(){
  const expectedNodes=Number(report.actualBleedMm)>0?2:1;
  for(const row of byId.values())if(!row.paintOperations||row.geometryNodes!==expectedNodes)BLOCK(row.objectId+' 并非单个已核验原生几何（出血时仅允许同一原生几何在内/外两区复用）；禁止隐藏/附带复杂素材或空墨版。');
  return{enabled:config.length>0,mode:config.length?'process-plus-named-spots':'process-only',inkCount:inks.length,objectCount:config.length,placementCount:placements.length,printedObjectCount:config.length*placements.length,
   inks,assignments:[...byId.values()].map(({geometryNodes,...row})=>row),alternateIsApproximate:true,isolatedTransparency:false,processOverprintDisabled:config.length>0,opm:0,sourceSvgColorMode:'RGB-original',limitations:config.length?[
    '仅用户本次明确选择的注册原生几何之全部实色填色和描边替换为命名 Separation 及实际网 tint；普通图文仍按选定 ICC 转换，刀线/工艺版独立。',
    '叠印真值 OP/op=true 只在已选专色对象上；false 挖空该处其它未指定墨色。OPM=0；其余普通图文及技术码禁止叠印。对象层序决定先后，未自动陷印、补色或改层；四色墨量统计不含独立专色叠加量。',
    '替代 CMYK 是用户给出的 100% 墨色近似值（同选定 ICC），仅供没有该专色设备的替代显示/输出；实际命名墨版由 tint 独立生成，未使用实测配方或商业 PANTONE 色库。',
    '本路径仅不透明图文，禁止与原生 CMYK 透明组、非 Normal 混合、位图/渐变专色及特种白墨/光油/烫金混用。保留刀线/独立工艺版的真实毫米配准。',
    '印厂必须启用对应实际命名油墨通道、核对叠印/挖空与纸材实样，使用目标 ICC 作为设备条件或保数分色。不等同于屏幕 RGB 原稿、无印刷色差/实物质量或 PDF/X 认证。'
   ]:[]};
 }
 return{enabled:!!config.length,config,byId,inks,track,finish};
}
