import assert from 'node:assert/strict';
import {symbolCatalogV95,symbolCategoriesV95,findSymbolsV95,symbolPrefsV95,toggleSymbolFavoriteV95,recordSymbolRecentV95} from '../src/symbolCatalogV95.js';
import {LEGACY_HANDLING_SYMBOLS_V72} from '../src/handlingSymbolsV72.js';
const rows=symbolCatalogV95(),categories=symbolCategoriesV95(rows);
let checks=0;const check=(v,label)=>{assert.ok(v,label);checks++;};
check(rows.length===75,'17 legacy, 50 R14 and 8 R15 original');check(rows.filter(r=>r.sourceKind==='original').length===58,'original metadata');check(rows.filter(r=>r.id.startsWith('v95-')).length===50&&rows.filter(r=>r.id.startsWith('v96-')).length===8,'prior originals retained plus eight new');check(categories.length===11,'all ten real categories');check(new Set(rows.map(r=>r.id)).size===75,'stable unique IDs');
for(const old of LEGACY_HANDLING_SYMBOLS_V72)check(rows.some(r=>r.id===old.id&&r.label===old.label&&r.nameEn&&r.description),'legacy label preserved '+old.id);
for(const row of rows){check(findSymbolsV95(rows,{search:row.id}).some(r=>r.id===row.id),'ID search '+row.id);check(findSymbolsV95(rows,{search:row.label}).some(r=>r.id===row.id),'Chinese search '+row.id);check(findSymbolsV95(rows,{search:row.nameEn}).some(r=>r.id===row.id),'English search '+row.id);check(findSymbolsV95(rows,{category:row.category}).some(r=>r.id===row.id),'category '+row.id);}
check(findSymbolsV95(rows,{search:'ＦＯＲＫＬＩＦＴ'}).some(r=>r.id==='v95-forklift'),'NFKC full width English');check(findSymbolsV95(rows,{search:'this way up'}).some(r=>r.id==='up'),'legacy phrase');check(findSymbolsV95(rows,{search:'no-drop'}).some(r=>r.id==='v95-no-drop'),'punctuation aliases');check(findSymbolsV95(rows,{search:'NO DROP',category:'保护'}).some(r=>r.id==='v95-no-drop'),'multi token with category');check(findSymbolsV95(rows,{search:'unmatch-xyz-999'}).length===0,'true no match');
const clean=symbolPrefsV95({favorites:['__proto__','v95-forklift','v95-forklift',42,'invalid'],recent:['dry','dry','up']},rows);
assert.deepEqual(clean,{favorites:['v95-forklift'],recent:['dry','up']});checks++;
const a=toggleSymbolFavoriteV95(clean,'v95-no-drop',rows);
assert.deepEqual(a.favorites,['v95-forklift','v95-no-drop']);checks++;
assert.deepEqual(toggleSymbolFavoriteV95(a,'v95-forklift',rows).favorites,['v95-no-drop']);checks++;
check(findSymbolsV95(rows,{collection:'favorites',prefs:a}).length===2,'filter actual favorites');
let p=clean;for(const r of rows)p=recordSymbolRecentV95(p,r.id,rows);
check(p.recent.length===24&&new Set(p.recent).size===24,'bounded recent IDs');p=recordSymbolRecentV95(p,'up',rows);check(p.recent[0]==='up'&&p.recent.length===24,'move recent to front');
assert.deepEqual(findSymbolsV95(rows,{collection:'recent',prefs:p}).map(r=>r.id),p.recent);checks++;
console.log('PASS V95 SYMBOL CATALOG',checks,'checks');
