// User-facing native structural export gate. Rendering/diagnostic SVG
// serializers remain available to show the actual unapproved geometry.
import {STRUCTURE_AUDITED_V101} from './structureRevisionV101.js';
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from './dielineCadV38.js';
import {handoffGeometrySignatureV86} from './productionHandoffV86.js';
export function assertNativeStructureDocV101(doc){
 const r=validateDielineDocumentV38(doc);
 if(!r.ok)throw Error('结构生产文件已阻止：'+r.errors.slice(0,4).map(e=>e.detail||e.message||e.code).join('；')+'。请先在 CAD 核对实际刀线。');
 return doc;
}
export function assertAuditedStructureExportV101(state,{doc=null}={}){
 if(state?.schema==='boxstudio-standalone-mark'||!STRUCTURE_AUDITED_V101.includes(state?.structure?.template))return doc;
 const active=dielineDocumentFromStateV38(state);
 assertNativeStructureDocV101(active);
 if(state.dielineV38&&handoffGeometrySignatureV86(state.dielineV38)!==handoffGeometrySignatureV86(active))throw Error('结构生产文件已阻止：CAD 草稿与当前盒型不同，请先核对实际结构。');
 if(doc&&handoffGeometrySignatureV86(doc)!==handoffGeometrySignatureV86(active))throw Error('结构生产文件已阻止：导出刀版与当前盒型不同。');
 return doc||active;
}

// Four physical receiver slots are not yet covered by all artwork exporters.
export function assertCorrugatedArtworkV101(state){if(state?.structure?.template==='fefco-0427'&&state.structure.topologyRevisionV101===1&&(state.elements||[]).some(e=>!e.hidden))throw Error('0427 四个真实插孔不支持旧版图文生产导出；请在「生产交接与核验」选择经过四孔核验的 RGB/SVG 或不透明 ICC CMYK 路径，或独立结构刀版。');}
