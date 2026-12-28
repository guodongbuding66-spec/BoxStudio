// V108 trial inputs never become project settings. Only this versioned, validated
// optical package is accepted in the full studio. No ink/dieline/board fields here.
import {normalizeCoatingV108} from './coatingProofV108.js';
import {paperAppearanceV77} from './paperMaterialsV77.js';
export function readStudioCoatV109(scene) {
 const s=scene?.studioCoatV109;
 if(s===undefined)return null;
 const value=normalizeCoatingV108(s);
 if(!value||s.v!==1||Object.keys(s).sort().join(',')!=='amount,type,v')throw Error('纸面方案格式不受支持。未生成带涂层的场景。');
 return value;
}
export function writeStudioCoatV109(scene,coat) {
 const next={...scene};delete next.coatingV108;delete next.studioCoatV109;
 if(coat!==null){const v=normalizeCoatingV108(coat);if(!v)throw Error('纸面强度或类型无效。');next.studioCoatV109={v:1,...v};}
 return next;
}
// Well-specified, deliberately narrow first output scope. Other projects keep
// all V108 visual comparisons, without pretending to have qualified native export.
export function coatScopeV109(project,scene) {
 const board=project?.structure;
 if(board?.template!=='straight-tuck-end'||board.materialId!=='sbs-paperboard'||board.importedGeometry||scene?.objectsV79?.length||scene?.finish!=='matte')return false;
 // Selecting the same registry paper in the UI can embed a duplicate paperV77.
 // Accept an optically equivalent choice, not arbitrary same-ID custom paper.
 const ref=paperAppearanceV77({materialId:'sbs-paperboard'}),p=paperAppearanceV77(board);
 return ['face','inner','finish','insideV92','textureV79'].every(k=>equalStudioJsonV109(ref[k],p[k]));
}
// Project JSON may be rehydrated in a different key order. Array order and
// every value/field remain significant; missing fields are not silently guessed.
export function equalStudioJsonV109(a,b) {
 if(a===b)return true;
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 if(Array.isArray(a))return a.length===b.length&&a.every((v,i)=>equalStudioJsonV109(v,b[i]));
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalStudioJsonV109(a[k],b[k]));
}
export function sameStudioProjectV109(a,b) {
 return !!a&&!!b&&['projectId','projectName','structure','elements','variables'].every(k=>equalStudioJsonV109(a[k],b[k]));
}
