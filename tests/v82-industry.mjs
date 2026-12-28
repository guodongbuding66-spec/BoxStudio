import assert from 'node:assert/strict';
import {INDUSTRY_PRESETS_V82} from '../src/industryTemplatesV82.js';
import {DESIGN_PRESETS_ALL_V82,DESIGN_PRESETS_ALL_V80,createArtworkProjectV71,designCategoryLabelV71} from '../src/designTemplatesV71.js';
import {ARTWORK_CATALOG_ALL_V80,artworkSvgV74} from '../src/artworkLibraryV74.js';
import {STANDARD_TEMPLATE_CATALOG} from '../src/templates.js';
import {defaultState} from '../src/model.js';
import {generateGeometry} from '../src/geometry.js';
import {runPreflight} from '../src/preflight.js';
const old=JSON.stringify(defaultState),ids=new Set(ARTWORK_CATALOG_ALL_V80.map(x=>x.id)),types=new Set(STANDARD_TEMPLATE_CATALOG.filter(x=>x.engine).map(x=>x.id));
assert.equal(INDUSTRY_PRESETS_V82.length,32);assert.equal(DESIGN_PRESETS_ALL_V80.length,160);assert.equal(DESIGN_PRESETS_ALL_V82.length,192);assert.equal(new Set(DESIGN_PRESETS_ALL_V82.map(x=>x.id)).size,192);
for(const p of INDUSTRY_PRESETS_V82){
 assert.ok(ids.has(p.asset),p.id+' valid icon');assert.ok(types.has(p.recommendedTemplate));assert.notEqual(designCategoryLabelV71(p.category),p.category);
 const s=createArtworkProjectV71(defaultState,p.id),geo=generateGeometry(s.structure);
 assert.equal(s.structure.template,p.recommendedTemplate);for(const [k,v] of Object.entries(p.dimensions))assert.equal(s.structure[k],v,p.id+' '+k);
 assert.equal(s.variables.product,p.product);assert.equal(s.brandSeriesV79.sku,p.sku);assert.equal(s.designPresetV71,p.id);
 assert.ok(s.elements.some(e=>e.type==='text'&&e.name==='品牌'));assert.ok(s.elements.some(e=>e.assetIdV74===p.asset));assert.ok(s.elements.every(e=>geo.panelMap[e.panelId]));
 assert.ok(artworkSvgV74(s.elements.find(e=>e.assetIdV74===p.asset)).includes('<path'));
 assert.deepEqual(runPreflight(s).filter(e=>e.severity==='error'),[],p.id+' preflight');
 const override=createArtworkProjectV71(defaultState,p.id,{templateId:'straight-tuck-end',title:'custom title'});assert.equal(override.structure.template,'straight-tuck-end');assert.equal(override.projectName,'custom title');assert.deepEqual(runPreflight(override).filter(e=>e.severity==='error'),[],p.id+' explicit structure override');
}
assert.equal(JSON.stringify(defaultState),old);console.log('PASS V82 industry: 32 new editable briefs, 192 unique design templates, actual recommended geometry and dimensions, artwork, preflight, explicit structure override, no source mutation');
