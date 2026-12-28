// Bilingual local search and portable-safe UI preferences; only stable icon IDs
// are stored. A saved project never depends on a user's favourites or recents.
import {HANDLING_SYMBOLS_V72} from './handlingSymbolsV72.js';
import {HANDLING_SOURCES_V73} from './handlingSourcesV73.js';
const LEGACY=Object.freeze({
 up:['This way up',['向上','朝上','立放','upright','orientation','arrows'],'保持规定朝向，不宜倒置。'],
 fragile:['Fragile',['易碎','轻拿轻放','glass','handle with care','breakable'],'易碎物品，轻拿轻放。'],
 dry:['Keep dry',['防雨','防水','怕雨','保持干燥','umbrella','rain','moisture'],'注意防雨和保持干燥。'],
 stackLimit:['Stacking limit by number',['最大层数','堆码层数','stack count','height layers'],'按实际确认的层数限制使用。'],
 stackHeight:['Stacking height limit',['最大高度','堆码高度','stack height'],'按实际确认的堆码高度使用。'],
 stackWeight:['Stacking weight limit',['最大载荷','堆码重量','load limit','stack load','kilogram'],'按实际确认的上部堆码重量使用。'],
 noStack:['Do not stack',['禁止叠放','禁止堆码','no stacking','non stackable'],'不可堆码。'],
 noHooks:['Use no hooks',['禁止吊钩','手钩','no hook','handling hook'],'不应使用手钩搬运。'],
 noClamp:['Do not clamp',['禁止夹持','夹抱','no clamp','clamp truck'],'不应夹持该包装。'],
 clampHere:['Clamp here',['夹持位置','夹抱位置','clamp point','clamp truck'],'指示经过确认的夹持位置。'],
 slingHere:['Sling here',['吊带','吊起','起吊点','sling point','lift'],'从经过确认的吊点吊起。'],
 centerGravity:['Centre of gravity',['重心','center of gravity','balance','cog'],'标示实际重心位置。'],
 protectHeat:['Keep away from heat',['怕晒','防晒','太阳','热源','sun','heat','sunlight'],'远离热源或强日晒。'],
 temperature:['Temperature limits',['温度范围','温度限制','冷链','temperature range','thermometer'],'填写真实确认的上下限温度。'],
 noRoll:['Do not roll',['禁止翻滚','禁止滚动','no rolling','roll'],'不可翻滚包装。'],
 noHandTruck:['Do not use hand truck',['禁止手推车','手动搬运','hand truck','trolley','dolly'],'禁止使用手推车搬运。'],
 recycle:['Recycle',['回收标识','回收','循环利用','recycling','recyclable'],'通用回收提示；不等同产品已取得回收认证。'],
});
const legacyOrder=['方向','保护','堆码','搬运','回收','包装','仓储','运输','拆包','材料'];
export const SYMBOL_PREFS_KEY_V95='boxstudio-handling-library-v95';
export function symbolCatalogV95(rows=HANDLING_SYMBOLS_V72){
 return rows.map(x=>{
  const old=LEGACY[x.id],license=HANDLING_SOURCES_V73.find(s=>s.id===x.id)?.license;
  return {...x,nameZh:x.nameZh||x.label,nameEn:x.nameEn||old?.[0]||x.id,
   keywords:[...(old?.[1]||[]),...(Array.isArray(x.keywords)?x.keywords:[])],
   description:x.description||old?.[2]||x.label,
   descriptionEn:x.descriptionEn||'',
   sourceKind:x.sourceKind||'legacy',
   license:x.license||license||'查看素材来源'};
 });
}
export function symbolCategoriesV95(rows=symbolCatalogV95()){
 const cats=[...new Set(rows.map(x=>x.category).filter(Boolean))];
 return ['全部',...legacyOrder.filter(x=>cats.includes(x)),...cats.filter(x=>!legacyOrder.includes(x))];
}
const norm=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('en').replace(/[\-_/·、，。:：]+/g,' ').replace(/\s+/g,' ').trim();
export function symbolPrefsV95(v,rows=symbolCatalogV95()){
 const known=new Set(rows.map(x=>x.id)),clean=(items,max)=>[...new Set((Array.isArray(items)?items:[]).filter(x=>typeof x==='string'&&known.has(x)))].slice(0,max);
 return {favorites:clean(v?.favorites,rows.length),recent:clean(v?.recent,24)};
}
export function findSymbolsV95(rows,{search='',category='全部',collection='all',prefs={}}={}){
 const p=symbolPrefsV95(prefs,rows),tokens=norm(search).split(' ').filter(Boolean);
 const matching=rows.filter(x=>{
  if(category!=='全部'&&x.category!==category)return false;
  if(collection==='favorites'&&!p.favorites.includes(x.id)||collection==='recent'&&!p.recent.includes(x.id))return false;
  const hay=norm([x.id,x.label,x.nameZh,x.nameEn,x.category,...x.keywords,x.description,x.descriptionEn].join(' '));
  const compact=hay.replace(/ /g,'');
  return tokens.every(t=>hay.includes(t)||compact.includes(t.replace(/ /g,'')));
 });
 if(collection==='recent')matching.sort((a,b)=>p.recent.indexOf(a.id)-p.recent.indexOf(b.id));
 return matching;
}
export function toggleSymbolFavoriteV95(prefs,id,rows=symbolCatalogV95()){
 const p=symbolPrefsV95(prefs,rows);if(!rows.some(x=>x.id===id))return p;
 p.favorites=p.favorites.includes(id)?p.favorites.filter(x=>x!==id):[...p.favorites,id];return p;
}
export function recordSymbolRecentV95(prefs,id,rows=symbolCatalogV95()){
 const p=symbolPrefsV95(prefs,rows);if(!rows.some(x=>x.id===id))return p;
 p.recent=[id,...p.recent.filter(x=>x!==id)].slice(0,24);return p;
}
