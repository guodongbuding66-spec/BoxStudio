import './prepare-codes.mjs';
import {cp,mkdir,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=resolve(root,'dist');
const pkg=JSON.parse(await readFile(resolve(root,'package.json'),'utf8'));
const candidateRound=process.env.BOXSTUDIO_CANDIDATE_ROUND;
let candidate={};
if(candidateRound!==undefined){
 const n=Number(candidateRound),baseCommit=process.env.BOXSTUDIO_BASE_COMMIT||'',sourcePatchSha256=process.env.BOXSTUDIO_SOURCE_PATCH_SHA256||'';
 if(!Number.isSafeInteger(n)||n<1||n>99999||!/^[1-9]\d{0,4}$/.test(candidateRound)||!(/^[a-f0-9]{40}$/.test(baseCommit))||!(/^[a-f0-9]{64}$/.test(sourcePatchSha256)))throw Error('Candidate metadata requires round, base commit, and exact full patch SHA-256.');
 if(process.env.VERCEL_GIT_COMMIT_SHA)throw Error('Local candidate metadata cannot label a deployed Git build.');
 candidate={candidateRound:n,baseCommit,sourcePatchSha256};
}
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const name of ['src','vendor','assets'])await cp(resolve(root,name),resolve(out,name),{recursive:true});
let html=(await readFile(resolve(root,'index.html'),'utf8')).replaceAll('="./src/','="/src/').replaceAll('="./vendor/','="/vendor/');
if(candidateRound!==undefined)html=html.replace('</title>',' · R'+candidate.candidateRound+' 本地候选</title>\n  <meta name="boxstudio-candidate-round" content="'+candidate.candidateRound+'" />');
await writeFile(resolve(out,'index.html'),html);
await cp(resolve(root,'changelog.html'),resolve(out,'changelog.html'));
const styles=[...html.matchAll(/href="(\/src\/[^"\s]+)"/g)].map(m=>m[1]);
const modules=[...html.matchAll(/src="(\/(?:src|vendor)\/[^"\s]+)"/g)].map(m=>m[1]);
for(const path of [...styles,...modules])if(!(await stat(resolve(out,'.'+path))).isFile())throw new Error('Missing production asset: '+path);
let commit=candidateRound===undefined?(process.env.VERCEL_GIT_COMMIT_SHA||''):'';
if(!commit&&candidateRound===undefined)try{commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();}catch{}
if(commit&&!/^[a-f0-9]{40}$/.test(commit))throw new Error('Invalid release commit');
await writeFile(resolve(out,'release.json'),JSON.stringify({version:pkg.version,commit,workspaces:['box','marks'],storage:'browser-local',builtAt:new Date().toISOString(),...candidate},null,2)+'\n');
await writeFile(resolve(out,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /src/\nDisallow: /vendor/\n');
console.log(`Built BoxStudio ${pkg.version}: ${modules.length} scripts, ${styles.length} styles; public output contains only app assets.`);
