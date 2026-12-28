import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {modelGalleryRowsV107,modelGalleryFilterV107} from '../src/modelGalleryV107.js';
const rows=modelGalleryRowsV107(),before=JSON.stringify(rows),checks=[];
const ck=(v,m)=>{assert.ok(v,m);checks.push(m);};
const ids=o=>modelGalleryFilterV107(rows,o).map(r=>r.id);
for(const q of ['FEFCO 0427','0427 自锁','ＦＥＦＣＯ－０４２７','FEFCO0427','  0427  FEFCO  ','roll end 0427','mailer 0427'])ck(ids({q}).join()==='fefco-0427',q+' single exact real 0427');
for(const q of ['sliding sleeve double wall','DOUBLE-WALL-TRAY sliding'])ck(ids({q}).join()==='sleeved-double-wall-tray',q+' cross-field terms');
ck(ids({q:'Mailer 瓦楞'}).join()==='mailer-150010,fefco-0427,roll-lock-mailer','Bilingual material across fields');
ck(ids({q:'双壁 托盘'}).includes('double-wall-tray'),'Chinese multiword');
ck(ids({q:'STE'})[0]==='straight-tuck-end','Exact real code first');
ck(ids({q:'0427',category:'tray'}).length===0,'Conflicting filter retains zero results');
ck(ids({q:'Mailer 瓦楞',material:'paperboard'}).length===0,'No material inference or fake alternate');
ck(ids({q:'锁底',status:'review'}).join()==='auto-lock-bottom','Review model is not falsely native');
ck(ids({q:'锁底',status:'native'}).length===0,'Production gate remains');
for(const q of ['不存在 xyz','!!!','<img src=x onerror=alert(1)>','FEFCO 99999'])ck(ids({q}).length===0,'No fabricated results '+q);
const prefs={favorites:['fefco-0427','mailer-150010'],recent:['mailer-150010']};
ck(ids({q:'邮寄',favorites:true,prefs}).join()==='fefco-0427','Favorite intersection');
ck(ids({q:'mailer',sort:'recent',prefs})[0]==='mailer-150010','Explicit recent sort takes priority');
const cats=[...new Set(rows.map(r=>r.category))];
for(const q of ['', 'tray','FEFCO','paperboard','瓦楞纸','!!!','0427'])for(const material of ['all','paperboard','corrugated'])for(const status of ['all','native','review'])for(const favorites of [false,true]){
 const opts={q,material,status,favorites,prefs},all=ids(opts),sum=cats.flatMap(category=>ids({...opts,category}));
 ck(sum.length===all.length&&new Set(sum).size===all.length&&sum.every(id=>all.includes(id)),'Faceted count partition '+[q,material,status,favorites].join('/'));
}
ck(ids({}).length===39&&ids({status:'native'}).length===38,'Preserved exact real catalog');
ck(before===JSON.stringify(rows),'Search and sorting do not mutate project/catalog');
await mkdir('artifacts/v114-gallery-search',{recursive:true});await writeFile('artifacts/v114-gallery-search/model.json',JSON.stringify({checks},null,2));console.log('PASS R33 model search',checks.length);
