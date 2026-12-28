import assert from 'node:assert/strict';
import {defaultsForTemplate,generateGeometry,TEMPLATE_DEFAULTS} from '../src/geometry.js';
import {defaultState} from '../src/model.js';
import {dimensionsSummaryV83,sizeRangesV83,editStructureV83,commitStructureDraftV83,hasEditedCadV83} from '../src/structureControlsV83.js';
import {seedNet,netDocument,openNetProject} from '../src/dielineBenchV82.js';
import {dielineDocumentFromStateV38} from '../src/dielineCadV38.js';
import {buildDielineSvgV38,buildDielinePdfV38,buildDxfV38} from '../src/productionExportV38.js';
import {edgeMeasurementV83,cadPositionV83,exactCadCoordinateV83} from '../src/cadInteractionV83.js';
let checks=0;const check=(condition,message)=>{assert.ok(condition,message);checks++;},equal=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const exactIds=[];for(const id of Object.keys(TEMPLATE_DEFAULTS)){
 if(id==='imported')continue;const s=defaultsForTemplate(id),info=dimensionsSummaryV83(s);check(sizeRangesV83(s).length>=4,id+' has dimension controls');
 if(info.legacy){assert.throws(()=>editStructureV83(s,'sizeType','external'));checks++;continue;}
 if(info.exact){exactIds.push(id);const e=editStructureV83(s,'sizeType','external'),m=editStructureV83(e,'sizeType','manufacturing'),b=editStructureV83(m,'sizeType','internal');equal([b.length,b.width,b.height],[s.length,s.width,s.height],id+' retains physical inside dimensions');
  const ge=generateGeometry(e);check(Math.abs(ge.width-info.geo.width)<.01&&Math.abs(ge.height-info.geo.height)<.01,id+' retains physical expanded board');}
}
const s=defaultsForTemplate('straight-tuck-end'),before=dimensionsSummaryV83(s),state={...structuredClone(defaultState),structure:s,elements:[]};const e=editStructureV83(s,'sizeType','external'),mode=commitStructureDraftV83(state,e);equal(mode.variables,state.variables,'pure dimension oral mode changes do not modify mark variables');
let edited=editStructureV83(s,'length',150);edited=editStructureV83(edited,'flapTaper',2);edited=editStructureV83(edited,'notch',3);edited=editStructureV83(edited,'shoulder',2);edited=editStructureV83(edited,'cornerAutoV83',true);
let g=generateGeometry(edited);check(g.width!==before.geo.width,'width changes actual die board');check(g.advancedV42.applied.every(x=>x.taper===2&&x.notch===3&&x.shoulder===2),'real flap controls generate cuts');check(g.advancedV43.curvesAdded===4&&edited.cornerRadius===.54,'automatic stock-derived cutting radius generates four actual curves');
const thicker=editStructureV83(edited,'thickness',1);equal(thicker.cornerRadius,1.2,'auto cutting radius follows physical thickness');const manual=editStructureV83(thicker,'cornerRadius',2);check(!manual.cornerAutoV83&&generateGeometry(manual).advancedV43.curvesAdded===4,'manual actual radius disables auto');
const doc=dielineDocumentFromStateV38({structure:manual});check(buildDielineSvgV38(doc).includes('data-curve="cubic"'),'native SVG cubic');check(buildDxfV38(doc).includes('\nSPLINE\n'),'native DXF spline');check(new TextDecoder().decode(buildDielinePdfV38(doc)).startsWith('%PDF'),'native PDF valid');
assert.throws(()=>editStructureV83(s,'length',''));assert.throws(()=>editStructureV83(s,'width',-1));assert.throws(()=>editStructureV83(s,'cornerRadius',Infinity));assert.throws(()=>editStructureV83(defaultsForTemplate('mailer-150010'),'cornerAutoV83',true));checks+=4;
const draft=dielineDocumentFromStateV38(state);draft.nodes[0].x+=1;const stored={...state,dielineV38:draft,topologyV39:{draft:true}};check(hasEditedCadV83(stored),'edited CAD detected');assert.throws(()=>commitStructureDraftV83(stored,edited));checks++;
const next=commitStructureDraftV83(stored,edited,{replaceCad:true});check(!next.dielineV38&&!next.topologyV39&&stored.dielineV38===draft,'explicit replacement invalidates stale parametric cache, original unchanged');
const net=seedNet();net.faces.push({parent:'base',side:'top',depth:30});const imported=openNetProject(defaultState,net);
equal(sizeRangesV83(imported.structure).map(x=>x.key),['thickness'],'imported dimensions not silently rescaled');assert.throws(()=>editStructureV83(imported.structure,'length',120));checks++;
const netDoc=netDocument(net),line=netDoc.edges.find(x=>{const a=netDoc.nodes.find(n=>n.id===x.a),b=netDoc.nodes.find(n=>n.id===x.b);return a.y===b.y&&b.x>a.x;});const measured=edgeMeasurementV83(netDoc,line.id);
check(measured.length===120&&measured.angle===0&&!measured.approx,'straight edge uses real mm and directed angle');equal(cadPositionV83(netDoc,{x:10.24,y:20.76},{step:.5}),{x:10,y:21},'half-mm snapping');equal(cadPositionV83(netDoc,{x:10.24,y:20.76},{step:.5,skip:true}),{x:10.24,y:20.76},'Alt bypass');equal(cadPositionV83(netDoc,{x:-1,y:999},{step:.5}),{x:0,y:netDoc.height},'node drag clamped to view');
assert.throws(()=>exactCadCoordinateV83('',{axis:'x',doc:netDoc}));checks++;console.log('PASS V83 structure/CAD checks:',checks,'across',exactIds.length,'true dimension-engine templates');
