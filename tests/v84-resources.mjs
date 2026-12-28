import assert from 'node:assert/strict';
import {saveSpecimenV82,favoriteSpecimenV83,rememberSpecimenV83,textSpecimenV82} from '../src/personalSpecimensV82.js';
import {TEXT_PRESETS_ALL_V82} from '../src/textPresetsV77.js';
import {readResourcesV84,exportResourcesV84,inspectResourcesV84,prepareResourceMergeV84,commitResourcePlanV84,editResourcePlanV84,RESOURCE_KEYS_V84} from '../src/portableResourcesV84.js';
class Local{
 map=new Map();fail=null;
 getItem(k){return this.map.get(k)??null}
 setItem(k,v){if(this.fail===k)throw Error('quota');this.map.set(k,v)}
 removeItem(k){this.map.delete(k)}
}
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const image={type:'image',w:20,h:10,mime:'image/png',src:png,pixelWidth:1,pixelHeight:1,opacity:.85,fit:'contain',attributionV79:'owner original'};
const design={...textSpecimenV82(TEXT_PRESETS_ALL_V82.at(-1),120,54),type:'text'};
const old=new Local();saveSpecimenV82(old,'Logo',image,'user-logo');saveSpecimenV82(old,'文字',design,'user-text');
favoriteSpecimenV83(old,'user-logo');favoriteSpecimenV83(old,'tea-note');rememberSpecimenV83(old,'user-text');favoriteSpecimenV83(old,'art-pack-1f34b');
old.setItem(RESOURCE_KEYS_V84.vectors,JSON.stringify(['leaf','coffee']));old.setItem(RESOURCE_KEYS_V84.vectorRecent,JSON.stringify(['coffee']));old.setItem(RESOURCE_KEYS_V84.patterns,JSON.stringify(['architect']));old.setItem(RESOURCE_KEYS_V84.patternRecent,JSON.stringify(['architect']));old.setItem(RESOURCE_KEYS_V84.boxModels,JSON.stringify(['straight-tuck-end']));
old.setItem(RESOURCE_KEYS_V84.papers,JSON.stringify([{id:'custom-kraft',name:'自有纸',face:'#fed473',inner:'#ffeeaa',thickness:.6,finish:'paper',textureV79:{kind:'fiber',scale:12,strength:.5,flutePitch:3.2},flute:'E'}]));
const original=readResourcesV84(old),file=await exportResourcesV84(old);assert.match(file.sha256,/^[a-f0-9]{64}$/);await assert.rejects(exportResourcesV84(old,{selectedIds:['missing']}),/已发生变化/);
const inspected=await inspectResourcesV84(file.text);assert.deepEqual(inspected.data,original);
const newDevice=new Local(),plan=prepareResourceMergeV84(newDevice,inspected);assert.equal(plan.summary.added,2);assert.equal(plan.summary.paperAdded,1);assert.equal(newDevice.map.size,0,'preview is read-only');
commitResourcePlanV84(newDevice,plan);assert.deepEqual(readResourcesV84(newDevice),original);
const repeated=prepareResourceMergeV84(newDevice,inspected);assert.equal(repeated.summary.added,0);assert.equal(repeated.summary.duplicates,2);commitResourcePlanV84(newDevice,repeated);
const edit=editResourcePlanV84(newDevice,{rename:{id:'user-logo',name:'品牌商标'}});commitResourcePlanV84(newDevice,edit);assert.equal(readResourcesV84(newDevice).specimens[0].name,'品牌商标');
commitResourcePlanV84(newDevice,editResourcePlanV84(newDevice,{remove:['user-logo']}));assert.equal(readResourcesV84(newDevice).specimens.length,1);assert.ok(!readResourcesV84(newDevice).prefs.favorites.includes('user-logo'));
const only=await inspectResourcesV84((await exportResourcesV84(old,{selectedIds:['user-logo']})).text);assert.equal(only.data.specimens.length,1);assert.deepEqual(only.data.prefs.favorites,['user-logo']);assert.equal(only.data.papers.length,0);assert.deepEqual(only.data.vectors,[]);
const conflict=new Local();saveSpecimenV82(conflict,'Logo',{...image,w:21},'user-logo');favoriteSpecimenV83(conflict,'user-logo');const merged=prepareResourceMergeV84(conflict,inspected);assert.equal(merged.summary.renumbered,1);commitResourcePlanV84(conflict,merged);const rows=readResourcesV84(conflict).specimens;assert.equal(rows[0].specimen.w,21,'old resource retained');const copy=rows.find(x=>x.id.startsWith('user-import-'));assert.equal(copy.specimen.src,png);assert.ok(readResourcesV84(conflict).prefs.favorites.includes(copy.id)&&readResourcesV84(conflict).prefs.favorites.includes('user-logo'));assert.equal(prepareResourceMergeV84(conflict,inspected).summary.added,0,'repeated conflict copy is deduplicated');
const corrupted=JSON.parse(file.text);corrupted.payload.resources.specimens[0].specimen.w=777;await assert.rejects(inspectResourcesV84(JSON.stringify(corrupted)),/SHA-256/);
assert.throws(()=>prepareResourceMergeV84(new Local(),{data:{...original,specimens:[original.specimens[0],original.specimens[0]]}}),/重复编号/);
const full=new Local();for(let i=0;i<60;i++)saveSpecimenV82(full,'已有预设 '+i,design,'user-full-'+i);const fullBefore=new Map(full.map);assert.throws(()=>prepareResourceMergeV84(full,inspected),/60 个个人预设/);assert.deepEqual(full.map,fullBefore);
const rollback=new Local();saveSpecimenV82(rollback,'旧文字',design,'user-existing');const before=new Map(rollback.map),pending=prepareResourceMergeV84(rollback,inspected);rollback.fail=RESOURCE_KEYS_V84.vectors;assert.throws(()=>commitResourcePlanV84(rollback,pending),/恢复原资料/);assert.deepEqual(rollback.map,before);
const changed=new Local(),pending2=prepareResourceMergeV84(changed,inspected);saveSpecimenV82(changed,'new',design,'user-new');assert.throws(()=>commitResourcePlanV84(changed,pending2),/已发生变化/);
const malformed=new Local();saveSpecimenV82(malformed,'broken',{...image,src:'data:image/png;base64,QUJDREVGRw=='},'user-broken');await assert.rejects(exportResourcesV84(malformed),/文件头/);
console.log('PASS V84 resources: byte-exact image and mixed text, all seven collection groups & material transfer, read-only preview, digest, duplicate/conflict copies, selected subset, rename/delete and atomic rollback');
