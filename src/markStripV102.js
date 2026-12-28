// R21 native, local, non-destructive transport symbol composition. No private library access.
import {handlingParamsV72,handlingSymbolV72} from './handlingSymbolsV72.js';
import {validateMarkBlockV89} from './markBlocksV89.js';
export const STRIP_FIELDS_V102=Object.freeze({
 stackLimit:[['stackLimit','最多层数',1,99,1]],
 stackHeight:[['stackHeight','高度上限 · m',.1,20,.1]],
 stackWeight:[['stackWeight','承重上限 · kg',1,9999,1]],
 temperature:[['temperatureMin','最低温 · °C',-99,99,1],['temperatureMax','最高温 · °C',-99,99,1]]
});
export const STRIP_STARTS_V102=Object.freeze([
 ['fragile','易碎防护','row',['up','fragile','dry','v95-no-drop']],
 ['pack','包装缓冲','grid',['v95-corner-guards','v95-void-fill','v95-individual-wrap','v95-double-box']],
 ['surface','表面保护','row',['v95-protect-scratch','v95-dust-protect','v95-anti-vibration']],
 ['store','仓储提醒','column',['v95-keep-off-floor','v95-ventilated-storage','v95-fifo']],
 ['inspect','收货查验','row',['v95-inspect-damage','v95-open-seam','v95-no-blade']],
 ['recover','拆分回收','grid',['v95-flatten-carton','v95-separate-materials','v95-film-separate','v95-reuse-pack']]
]);
export const MAX_STRIP_V102=8;
const fail=m=>{throw Error(m);};
export function stripDraftV102(id=STRIP_STARTS_V102[0][0]){
 const t=STRIP_STARTS_V102.find(x=>x[0]===id);if(!t)fail('未知起始组合。');
 return {name:t[1],layout:t[2],columns:2,size:24,gap:4,entries:t[3].map(icon=>({icon,params:{}}))};
}
function number(v,min,max,label,integer=false){
 if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v))||Math.abs(v*1000-Math.round(v*1000))>.000001)fail(label+'须为 '+min+'–'+max+' 的'+(integer?'整数。':'有效数字，最多三位小数。'));return v;
}
export function stripParamsV102(entry){
 if(!entry||typeof entry.icon!=='string'||!handlingSymbolV72(entry.icon))fail('仅支持已登记的公共原生标识。');
 const specs=STRIP_FIELDS_V102[entry.icon]||[],p=entry.params||{};
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!specs.some(s=>s[0]===k)))fail('标识参数不匹配。');
 const vals={};for(const [key,label,min,max,step]of specs)vals[key]=number(p[key],min,max,label,step===1);
 return handlingParamsV72({icon:entry.icon,...vals});
}
export function stripBlockV102(draft,{id='builtin-v102-draft',personal=false}={}){
 if(!draft||typeof draft.name!=='string'||!draft.name.trim()||draft.name.trim().length>70)fail('请输入 1–70 字的组合名称。');
 if(!['row','column','grid'].includes(draft.layout))fail('版式无效。');
 const size=number(draft.size,4,80,'图框边长'),gap=number(draft.gap,0,30,'净间距');
 if(!Array.isArray(draft.entries)||!draft.entries.length||draft.entries.length>MAX_STRIP_V102)fail('请选 1–8 种标识。');
 if(new Set(draft.entries.map(e=>e?.icon)).size!==draft.entries.length)fail('同一条编排中不重复添加同一标识。');
 const cols=draft.layout==='grid'?number(draft.columns,2,4,'列数',true):draft.layout==='row'?draft.entries.length:1;
 const elements=draft.entries.map((e,i)=>({type:'icon',icon:e.icon,...stripParamsV102(e),id:'member-'+(i+1),panelId:'label',group:'marks',x:+((i%cols)*(size+gap)).toFixed(3),y:+(Math.floor(i/cols)*(size+gap)).toFixed(3),w:size,h:size,r:0,locked:false,hidden:false}));
 return validateMarkBlockV89({id,name:draft.name.trim(),category:'搬运与保护',source:personal?'user':'builtin',description:'自定义标识编排 · '+size+' mm 图框 / '+gap+' mm 净间距',elements},{builtin:!personal});
}
