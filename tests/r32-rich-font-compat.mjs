import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadShapingV79,attachShapingV79} from '../src/shapingV79.js';
import {registerFontV74,getFontV74,fontTextSvgV74,fontGlyphIssuesV74} from '../src/fontSystemV74.js';
import {textSpecimenV82} from '../src/personalSpecimensV82.js';
import {TEXT_PRESETS_ALL_V82} from '../src/textPresetsV77.js';
import {layoutTextV76} from '../src/textLayoutV76.js';
import {createMarkDocumentV67,setMarkArtboardV67,buildMarkSvgV67,buildMarkPdfV67,markPreflightV67} from '../src/standaloneMarksV67.js';
import {mkdir,writeFile} from 'node:fs/promises';
const id='tea-note',p=TEXT_PRESETS_ALL_V82.find(x=>x.id===id);
await loadShapingV79();
async function font(id,n){const b=await readFile('assets/fonts-v74/'+id+'-'+n+'.ttf');attachShapingV79(registerFontV74(id,n,b),b);}
const legacy=textSpecimenV82(p,140,48);
assert.equal(legacy.bold,true);
assert.ok(legacy.textRunsV77.every(r=>r.bold===false&&!Object.hasOwn(r,'fontWeightV79')));
await font('serif-sc',700);
await font('sans-sc',400);
assert.equal(getFontV74('sans-sc',700),null,'cold profile lacks the unintended sans-bold face');
const explicit={...legacy,textRunsV77:legacy.textRunsV77.map(r=>({...r,fontWeightV79:400}))};
const baseline=fontTextSvgV74(explicit,explicit.template);
assert.ok(baseline.includes('data-font-v74="sans-sc"')&&baseline.includes('#916743'));
assert.deepEqual(fontGlyphIssuesV74(legacy,legacy.template),[],'implicit false bold field loads its own regular face, not inherited 700');
assert.equal(fontTextSvgV74(legacy,legacy.template),baseline,'cold legacy and explicit regular-run glyphs are byte-identical');
// A warmed gallery cache must not alter real glyph outlines of exactly the same saved preset.
await font('sans-sc',700);
assert.equal(fontTextSvgV74(legacy,legacy.template),baseline,'warm and cold typography match');
const opposite={...legacy,fontIdV74:'sans-sc',bold:false,fontWeightV79:400,textRunsV77:legacy.textRunsV77.map(r=>({...r,fontId:'serif-sc',bold:true}))};
const explicitBold={...opposite,textRunsV77:opposite.textRunsV77.map(r=>({...r,fontWeightV79:700}))};
assert.equal(getFontV74('serif-sc',400),null,'no phantom regular face loaded for bold range');
const bold=fontTextSvgV74(explicitBold,explicitBold.template);assert.equal(fontTextSvgV74(opposite,opposite.template),bold);
await font('serif-sc',400);assert.equal(fontTextSvgV74(opposite,opposite.template),bold);
// Confirm regular and bold outline geometry genuinely differ; no "set everything regular" workaround.
const changed={...legacy,textRunsV77:legacy.textRunsV77.map(r=>({...r,bold:true,fontWeightV79:700}))};
assert.notEqual(fontTextSvgV74(changed,changed.template),baseline);
assert.equal(layoutTextV76(getFontV74('serif-sc',700),legacy.template,legacy).overflow,false);
const out='artifacts/r32-rich-font-compat';await mkdir(out,{recursive:true});
function mark(element){const doc=setMarkArtboardV67(createMarkDocumentV67('blank'),180,105);doc.elements=[{id:'typed-mixed',type:'text',name:'茶与风土',panelId:'label',group:'marks',x:12,y:14,r:0,...element}];return doc;}
for(const [name,left,right]of [['regular',legacy,explicit],['bold',opposite,explicitBold]]){
 const q=mark(left),ref=mark(right);assert.ok(markPreflightV67(q,{pdf:true}).ok);
 const svg=buildMarkSvgV67(q),pdf=buildMarkPdfV67(q);assert.equal(svg,buildMarkSvgV67(ref),'Native SVG implicit vs explicit actual outline');assert.deepEqual(pdf,buildMarkPdfV67(ref),'Native PDF implicit vs explicit actual outline');
 await writeFile(out+'/'+name+'.svg',svg);await writeFile(out+'/'+name+'.pdf',pdf);
}
console.log('PASS native PDF/SVG with correct explicitly and implicitly weighted runs');
console.log('PASS mixed-weight legacy runs: cold regular and bold, warmed cache, explicit-weight equivalence, distinct actual glyph outlines, bounds');

// Optional independent previous-revision worktree: explicit runs were already
// correct, so no published outline, PDF or SVG bytes may change for them.
if(process.argv[2]){
 const base=resolve(process.argv[2],'src'),m=name=>import(pathToFileURL(resolve(base,name+'.js')).href);
 const oldFonts=await m('fontSystemV74'),oldShape=await m('shapingV79'),oldMarks=await m('standaloneMarksV67');await oldShape.loadShapingV79();
 for(const id of ['serif-sc','sans-sc'])for(const n of [400,700]){const b=await readFile('assets/fonts-v74/'+id+'-'+n+'.ttf');oldShape.attachShapingV79(oldFonts.registerFontV74(id,n,b),b);}
 for(const el of [explicit,explicitBold]){
  const doc=mark(el);assert.equal(fontTextSvgV74(el,el.template),oldFonts.fontTextSvgV74(el,el.template));assert.equal(buildMarkSvgV67(doc),oldMarks.buildMarkSvgV67(doc));assert.deepEqual(buildMarkPdfV67(doc),oldMarks.buildMarkPdfV67(doc));
 }
 console.log('PASS previous version: 6 exact explicitly weighted outline/SVG/PDF byte regressions');
}
