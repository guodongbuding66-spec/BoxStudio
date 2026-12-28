// Stable product release comparison. No decimal coercion, minor-only check or
// regex matching an unrelated serializer/fixture. Legacy badge V0.81 may omit .0.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export function versionTuple(version){
 const m=typeof version==='string'&&/^V?(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\.(0|[1-9]\d*))?$/.exec(version);
 if(!m)throw Error('Expected stable numeric release: '+version);
 return [BigInt(m[1]),BigInt(m[2]),BigInt(m[3]||'0')];
}
export function compareRelease(a,b){
 const av=versionTuple(a),bv=versionTuple(b);
 for(let i=0;i<3;i++){if(av[i]<bv[i])return -1;if(av[i]>bv[i])return 1;}
 return 0;
}
export const atLeastRelease=(actual,min)=>compareRelease(actual,min)>=0;
export function htmlReleaseTitle(html){
 if(typeof html!=='string')throw Error('HTML required');
 const titles=[...html.matchAll(/<title\s*>([\s\S]*?)<\/title\s*>/gi)];
 if(titles.length!==1)throw Error('Expected a single product title');
 const m=/^BoxStudio (V(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?)$/.exec(titles[0][1].trim());
 if(!m)throw Error('Invalid BoxStudio release title');
 versionTuple(m[1]);return m[1];
}
export function assertReleaseTitle(html,minimum,pkgVersion=undefined){
 const v=htmlReleaseTitle(html);
 assert.ok(atLeastRelease(v,minimum), 'Expected title >= '+minimum+', got '+v);
 if(pkgVersion!==undefined){assert.equal(compareRelease(v,pkgVersion),0,'Product title must match package release');if(versionTuple(pkgVersion)[0]>0n)assert.equal(v,'V'+pkgVersion,'Public 1.x+ title must display full package release');}
 return v;
}
export async function assertRepositoryRelease(minimum,{packagePath='package.json',titlePath='index.html',script=undefined}={}){
 const pkg=JSON.parse(await readFile(packagePath,'utf8')),html=await readFile(titlePath,'utf8');
 assert.ok(/^\d+\.\d+\.\d+$/.test(pkg.version),'Package must use full stable release');
 assert.ok(atLeastRelease(pkg.version,minimum),'Expected package >= '+minimum+', got '+pkg.version);
 const title=assertReleaseTitle(html,minimum,pkg.version);
 if(script)assert.equal(pkg.scripts[script],'node tests/'+script.replace('test:','')+'.mjs');
 return title;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const minimum=process.argv[2];if(!minimum)throw Error('Minimum release required');
 console.log('PASS stable package and title at or above '+minimum+': '+await assertRepositoryRelease(minimum,{script:process.argv[3]}));
}
