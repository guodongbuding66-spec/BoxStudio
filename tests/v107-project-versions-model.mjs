import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {mkdir,writeFile} from 'node:fs/promises';
import {defaultState} from '../src/model.js';import {createMarkDocumentV67} from '../src/standaloneMarksV67.js';import {syncMarkFacesV74} from '../src/markFacesV74.js';
import {versionNameV107,versionCapacityV107,versionSummaryV107,versionDiffV107,makeVersionV107,inspectVersionV107} from '../src/projectVersionsV107.js';
import {readPackageZipV81} from '../src/projectPackageV81.js';
const checks=[];const check=(fn,label)=>{fn();checks.push(label);},cl=structuredClone;
for(const [input,ok] of [['  客户校样  ',true],['🟧'.repeat(64),true],['🟧'.repeat(65),false],['',false],[' \n ',false],['a\tb',false],[42,false],['<b>原样文本</b>',true]])check(()=>ok?assert.equal(versionNameV107(input),input.trim()):assert.throws(()=>versionNameV107(input)),'name '+String(input).slice(0,10)+' '+ok);
for(const [n,k,size,ok] of [[31,'box',1,true],[32,'box',1,false],[32,'marks',1,true],[1,'box',99,true],[1,'marks',100,false],[0,'box',0,false],[0,'other',1,false]])check(()=>{const rows=Array.from({length:n},()=>({kind:'box',bytes:1}));if(ok)versionCapacityV107(rows,k,size,{countPerKind:32,totalBytes:100});else assert.throws(()=>versionCapacityV107(rows,k,size,{countPerKind:32,totalBytes:100}));},'limits '+n+k+size);
const a=cl(defaultState);a.projectName='确认 A';const b=cl(a);b.projectName='确认 B';b.structure.length++;b.variables.sku='R26-2';[b.elements[0],b.elements[1]]=[b.elements[1],b.elements[0]];b.elements[1].x++;b.elements.pop();b.elements.push({...b.elements[0],id:'r26-new'});
const d=versionDiffV107('box',a,b);check(()=>assert.deepEqual([d.added,d.removed,d.modified,d.order],[1,1,1,true]),'carton distinct adds/removes/changes/z order');
check(()=>assert.deepEqual(d.fields,['项目名称','字段值','盒型 / 材质']),'physical and document differences');
const m=syncMarkFacesV74(createMarkDocumentV67()),m2=cl(m);m2.markFacesV74.side.elements[0].x+=2;
check(()=>assert.equal(versionDiffV107('marks',m,m2).modified,1),'inactive side is in comparison');check(()=>assert.equal(versionSummaryV107('marks',m).objects,m.elements.length+m.markFacesV74.side.elements.length),'both faces counted without duplication');
for(const kind of ['marks','box']){
 const state=kind==='box'?cl(a):cl(m);state.projectName='R26 '+kind;const original=cl(state);
 const bytes=new Uint8Array([11,52,27,91,23,134]),h=createHash('sha256').update(bytes).digest('hex');
 if(kind==='box')state.printProofsV80=[{photoSha256:h,photoName:'proof.bin'}];
 const rec=await makeVersionV107(kind,state,'冻结 A',async r=>{assert.equal(r.sha256,h);return new File([bytes],'proof.bin');});
 const inspected=await inspectVersionV107(rec,kind);
 check(()=>assert.equal(inspected.state.projectName,'R26 '+kind),kind+' exact title preserved');
 check(()=>assert.equal(inspected.manifest.kind,kind),kind+' same V81 portable format');
 check(()=>assert.deepEqual(JSON.parse(new TextDecoder().decode(readPackageZipV81(rec.data).get('project.json'))),state),kind+' exact JSON, including extension keys');
 check(()=>assert.equal(rec.meta.sha256,createHash('sha256').update(rec.data).digest('hex')),kind+' independently hashed complete ZIP');
 if(kind==='box')check(()=>assert.deepEqual([...inspected.assets[0].bytes],[...bytes]),'original binary attachment retained');
 const bad=cl(rec);bad.data[40]^=1;await assert.rejects(inspectVersionV107(bad,kind));checks.push(kind+' corrupted payload blocked');
 await assert.rejects(inspectVersionV107(rec,kind==='box'?'marks':'box'));checks.push(kind+' cross-workspace rejected');
 if(kind==='box'){await assert.rejects(makeVersionV107(kind,state,'缺件',async()=>null));checks.push('missing source evidence blocks snapshot');}
 check(()=>assert.equal(state.elements.length,original.elements.length),kind+' no mutation of workspace');
}
await mkdir('artifacts/v107-project-versions',{recursive:true});await writeFile('artifacts/v107-project-versions/model.json',JSON.stringify({checks},null,2));console.log('R26 project versions model PASS',checks.length);
