import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm,copyFile,cp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {startPreview,PREVIEW_URL} from '../scripts/local-preview/serve-preview.mjs';
const root=await mkdtemp(join(tmpdir(),'boxstudio-preview-')),checks=[];
const check=(value,label)=>{assert.ok(value,label);checks.push(label);console.log('CHECK',label);};
const close=s=>new Promise(r=>s.close(r));let old,next;
try{
 for(const round of [5,6]){const f=join(root,String(round));await mkdir(f);await writeFile(join(f,'release.json'),JSON.stringify({candidateRound:round}));await writeFile(join(f,'index.html'),'<h1>Round '+round+'</h1>');}
 let opened=[];old=await startPreview({root:join(root,'5'),open:true,openPage:url=>opened.push(url)});
 check(opened.length===1&&opened[0]===PREVIEW_URL+'/box','Open exact stable URL only after bind succeeds');
 await assert.rejects(()=>startPreview({root:join(root,'6'),open:true,openPage:url=>opened.push(url)}),{code:'EADDRINUSE'});check(opened.length===1,'Occupied port does not open the old build or change origins');
 const candidate=join(root,'candidate-cli');await mkdir(candidate);await cp(join(root,'6'),join(candidate,'dist'),{recursive:true});await copyFile(fileURLToPath(new URL('../scripts/local-preview/serve-preview.mjs',import.meta.url)),join(candidate,'serve-preview.mjs'));
 const occupied=spawnSync(process.execPath,[join(candidate,'serve-preview.mjs'),'--open'],{encoding:'utf8',timeout:10000});check(occupied.status===1&&occupied.stderr.includes('Port 4173 is occupied')&&occupied.stderr.includes('No browser was opened'),'Actual launcher exits with clear occupied-port message before browser opens');
 check((await (await fetch(PREVIEW_URL+'/release.json')).json()).candidateRound===5,'Candidate identity at fixed origin remains old until stopped');
 await close(old);old=null;
 next=await startPreview({root:join(root,'6'),open:true,openPage:url=>opened.push(url)});
 check(opened.length===2&&opened[1]===opened[0],'Upgraded build opens same origin');
 for(const path of ['/box','/marks'])check((await (await fetch(PREVIEW_URL+path)).text()).includes('Round 6'),'Correct candidate entry '+path);
 const rel=await fetch(PREVIEW_URL+'/release.json');check((await rel.json()).candidateRound===6&&rel.headers.get('cache-control')==='no-cache','Candidate identity on served origin and no stale cache');
 check((await fetch(PREVIEW_URL+'/missing')).status===404,'Unknown path not silently rerouted to app');
 check((await fetch(PREVIEW_URL+'/box',{method:'HEAD'})).status===200,'HEAD on application entry works');
 const cmd=await readFile(new URL('../scripts/local-preview/Start-BoxStudio.cmd',import.meta.url),'utf8');check(!/^start /mi.test(cmd)&&cmd.includes('node serve-preview.mjs --open'),'Windows batch defers browser launch until verified bind');
 console.log('PASS local preview',checks.length);
}finally{if(old)await close(old);if(next)await close(next);await rm(root,{recursive:true,force:true});}
