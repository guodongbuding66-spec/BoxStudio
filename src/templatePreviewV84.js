import {generateGeometry} from './geometry.js';
import {buildFoldGraph} from './foldgraph.js';
import {foldedMeshesV71,artworkTexturesV71} from './threeExportV71.js';
import {renderSceneV71} from './scene3dV71.js';
import {paperAppearanceV77} from './paperMaterialsV77.js';
import {dielineDocumentFromGeometryV38,buildProductionZonesV38} from './dielineCadV38.js';
import {buildDielineSvgV38} from './productionExportV38.js';
import {runPreflight} from './preflight.js';
import {prepareFontsV74} from './fontSystemV74.js';
import {prepareTemplatePhotosV80} from './industryTemplatesV80.js';
export function templatePreviewModelV84(state){
 const geo=generateGeometry(state.structure),graph=buildFoldGraph(geo),meshes=foldedMeshesV71(state,geo,graph,{progress:100}),paper=paperAppearanceV77(state.structure);
 const records=meshes.panels.map(mesh=>({nodeId:mesh.nodeId,panelId:mesh.plan.panelId,label:mesh.plan.label||mesh.plan.panelId,width:mesh.plan.width,height:mesh.plan.height,objects:state.elements.filter(e=>e.panelId===mesh.plan.panelId&&!e.hidden&&!e.v61PanelFill).length}));
 const brand=state.elements.find(e=>!e.hidden&&e.type==='text'&&e.name==='品牌'),selected=state.elements.find(e=>e.id===state.selectedId&&!e.hidden),preferred=records.find(r=>r.panelId===brand?.panelId)||records.find(r=>r.panelId===selected?.panelId&&r.objects>0)||[...records].sort((a,b)=>b.objects-a.objects||b.width*b.height-a.width*a.height)[0];
 const doc=buildProductionZonesV38(dielineDocumentFromGeometryV38(geo),{bleed:state.structure.bleed??3,safe:state.structure.safe??3});
 const check=runPreflight(state),errors=check.filter(x=>x.severity==='error').length,warnings=check.filter(x=>x.severity==='warning').length;
 return {state,geo,graph,meshes:{...meshes,innerColor:paper.inner,thicknessMm:state.structure.thickness||paper.thickness},paper,records,preferred:preferred?.nodeId,doc,checks:{errors,warnings}};
}
export function templateDielineSvgV84(model){const raw=buildDielineSvgV38(model.doc,{includeZones:false});return raw.replace('</svg>','<style>#layer-CREASE path{stroke:#315cda;stroke-dasharray:2 1}#layer-PERF path{stroke:#965814;stroke-dasharray:1 1}#layer-GLUE path{stroke:#16764e}</style></svg>');}
export async function prepareTemplatePreviewV84(source){
 const state=structuredClone(source);await prepareFontsV74(state);await prepareTemplatePhotosV80(state);const model=templatePreviewModelV84(state);model.textures=await artworkTexturesV71(model.meshes,{maxPixels:520,background:model.paper.face});return model;
}
export function renderTemplateCameraV84(model,view='iso',options={}){
 const [yaw,pitch]=({iso:[.65,.45],opposite:[Math.PI+.65,.45],top:[0,1.45]})[view]||[.65,.45];
 return renderSceneV71(model.meshes,model.textures,{preset:'paper',projection:'orthographic',yaw,pitch,shadow:true,contrast:1,zoom:options.zoom??1,objectsV79:[]},720,500);
}
