import assert from 'node:assert/strict';
import {dimensionMmV94,dimensionDisplayV94,dimensionsSummaryV83} from '../src/structureControlsV83.js';
import {defaultsForTemplate} from '../src/geometry.js';
let checks=0;for(const mm of [.001,.1,.451,1.5,6.5,25.399,25.4,157.248,1200,3000,3000.001,...Array.from({length:30001},(_,k)=>Math.round(k*.10001*1000)/1000)]){
 for(const unit of ['mm','in']){const display=dimensionDisplayV94(mm,unit);assert.equal(dimensionMmV94(display,unit),mm);checks++;}
}
for(const bad of ['', ' ', 'x','Infinity','NaN']){assert.ok(Number.isNaN(dimensionMmV94(bad,'in')));checks++;}
for(const template of ['side-seal-rsc','mailer-150010','straight-tuck-end','tapered-glue-tray']){
 const original=defaultsForTemplate(template),copy=structuredClone(original),info=dimensionsSummaryV83(original);assert.deepEqual(original,copy);checks++;for(const n of [info.artboard.L,info.artboard.W]){assert.ok(Number.isFinite(n));checks++;}
}
console.log('PASS V94 dimension display / precision round-trip:',checks,'checks');
