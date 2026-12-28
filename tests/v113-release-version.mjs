import assert from 'node:assert/strict';
import {versionTuple,compareRelease,atLeastRelease,htmlReleaseTitle,assertReleaseTitle,assertRepositoryRelease} from './release-version-gate.mjs';
let n=0;
for(const [a,b,result] of [
 ['1.12.0','0.81.1',1],['1.12.0','0.99.99',1],['1.12.0','0.100.0',1],
 ['1.12.0','1.9.17',1],['1.2.0','1.12.0',-1],['0.9.0','0.10.0',-1],
 ['0.81.0','0.81.1',-1],['0.81.10','0.81.2',1],['V0.81','0.81.0',0],['V0.81.1','0.81.1',0],
 ['1.12.0','1.12.1',-1],['1.12.0','2.0.0',-1],['1.10000.0','2.0.0',-1],
 ['1.0.100000000000000000000','1.0.99999999999999999999',1],['2.0.0','1.99999.99999',1]
]){assert.equal(compareRelease(a,b),result);assert.equal(compareRelease(b,a),-result===0?0:-result);assert.equal(atLeastRelease(a,b),result>=0);n+=3;}
for(const bad of ['1','1.2.3x','V1.12.0 · R31','1.12.0-beta','1.12.0.1','01.2.0','1.012.0','1.12.00','1.2e3.4',' 1.12.0','1.12.0 ','','-1.2.3',null,1.12]){assert.throws(()=>versionTuple(bad));n++;}
assert.equal(htmlReleaseTitle('<html><title>BoxStudio V1.12.0</title></html>'),'V1.12.0');n++;
assert.equal(assertReleaseTitle('<title>BoxStudio V0.65</title>','0.65.0','0.65.0'),'V0.65');n++;
assert.equal(assertReleaseTitle('<title>BoxStudio V0.81.1</title>','0.65.0','0.81.1'),'V0.81.1');n++;
for(const html of ['<title>BoxStudio V0.64.9</title>','<title>BoxStudio V1.12</title>','<title>BoxStudio V1.12.1</title>','<title>BoxStudio V1.12.0 local</title>','<title>Not BoxStudio V1.12.0</title>','<p>BoxStudio V1.12.0</p>','<title>BoxStudio V1.12.0</title><title>BoxStudio V1.12.0</title>']){
 assert.throws(()=>assertReleaseTitle(html,'0.65.0','1.12.0'));n++;
}
assert.ok(atLeastRelease(await assertRepositoryRelease('0.65.0'),'1.12.0'));n++;
console.log('PASS stable full release version and exact Shell gate:',n,'checks');
