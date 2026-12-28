import assert from 'node:assert/strict';import {mkdir,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';import puppeteer from 'puppeteer-core';import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const server=createPreviewServer(resolve(process.argv[3]||'.'));await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{const p=await b.newPage();await p.goto('http://127.0.0.1:'+server.address().port+'/src/styles.css');const result=await p.evaluate(async()=>{
 const {VERSION_DB_V107,versionStoreV107:db,makeVersionV107,inspectVersionV107}=await import('/src/projectVersionsV107.js'),{defaultState}=await import('/src/model.js'),s=structuredClone(defaultState);s.projectName='Concurrent synthetic sample';
 const item=await makeVersionV107('box',s,'并行边界',()=>null);const fork=()=>({meta:{...item.meta,id:crypto.randomUUID()},data:item.data});
 const settled=await Promise.allSettled(Array.from({length:36},()=>db.put(fork()))),rows=await db.list('box'),marks=await db.list('marks');
 const other=await db.read(rows[0].id),badSameId={meta:{...other.meta,name:'不应覆盖'},data:other.data};
 const rejected=async cb=>{try{await cb();return false;}catch{return true;}};
 const fullDuplicate=await rejected(()=>db.put(badSameId));await db.remove(rows[1].id,rows[1].sha256,'box');const keyCollision=await rejected(()=>db.put(badSameId));
 const retained=await db.read(rows[0].id),wrong=await rejected(()=>db.remove(rows[0].id,'0'.repeat(64),'box')),mismatch=await rejected(()=>db.remove(rows[0].id,rows[0].sha256,'marks'));
 const open=await new Promise((resolve,reject)=>{const r=indexedDB.open(VERSION_DB_V107,1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 const corrupt=retained.data.slice();corrupt[87]^=1;await new Promise((resolve,reject)=>{const t=open.transaction('packages','readwrite');t.objectStore('packages').put(corrupt,rows[0].id);t.oncomplete=resolve;t.onabort=reject;});
 const invalid=await rejected(async()=>inspectVersionV107(await db.read(rows[0].id),'box'));await db.remove(rows[0].id,rows[0].sha256,'box');
 const counts=await new Promise(resolve=>{const t=open.transaction(['packages','entries'],'readonly'),m=t.objectStore('entries').count(),z=t.objectStore('packages').count();t.oncomplete=()=>resolve([m.result,z.result]);});open.close();
 return{fulfilled:settled.filter(x=>x.status==='fulfilled').length,rejected:settled.filter(x=>x.status==='rejected').length,rows:rows.length,marks:marks.length,fullDuplicate,keyCollision,retained:retained.meta.name===item.meta.name,wrong,mismatch,invalid,counts};
 });assert.deepEqual(result,{fulfilled:32,rejected:4,rows:32,marks:0,fullDuplicate:true,keyCollision:true,retained:true,wrong:true,mismatch:true,invalid:true,counts:[30,30]});await mkdir('artifacts/v107-project-versions',{recursive:true});await writeFile('artifacts/v107-project-versions/storage.json',JSON.stringify(result,null,2));console.log('PASS 36 concurrent native IndexedDB writers, 32 committed; duplicate/modified/foreign keys, corrupt ZIP, and paired deletion verified.',JSON.stringify(result));}
finally{await b.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
