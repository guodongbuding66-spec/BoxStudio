// The configuration inspector consumes the actual existing fold mesh and UV mesh.
// Overlays are for UI only; production exports continue to use the native document.
import {buildFoldGraph} from './foldgraph.js';
import {foldedMeshesV71} from './threeExportV71.js';
import {scenePointV71} from './scene3dV71.js';
import {modelGalleryProjectionV107,modelGallerySvgV107,GALLERY_CAMERAS_V108} from './modelGalleryV107.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=x=>Number(Number(x).toFixed(3));
const ringsFor=p=>(p.uvMap.boundaries||[p.uvMap.points.map((_,i)=>i)]).map(r=>r.map(i=>p.uvMap.points[i]));
const ringArea=r=>Math.abs(r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+p[0]*q[1]-q[0]*p[1];},0))/2;
const path=r=>r.map(poly=>poly.map((p,i)=>(i?'L':'M')+p.map(n).join(' ')).join(' ')+' Z').join(' ');
export const INSPECT_VIEWS_V108=Object.freeze([['iso','斜视'],['opposite','反向'],['top','俯视'],['front','正视'],['side','侧视']].map(Object.freeze));
export function inspectorFrameV108(model,progress=100){
 if(!Number.isFinite(Number(progress))||Number(progress)<0||Number(progress)>100)throw Error('折叠进度须为 0–100。');
 const p=Number(progress),meshes=p===100?model.meshes:foldedMeshesV71(model.state,model.geo,buildFoldGraph(model.geo),{progress:p});
 const xyz=meshes.panels.flatMap(x=>x.points).map(q=>scenePointV71(meshes,q));
 const bounds=[0,1,2].map(i=>n(Math.max(...xyz.map(q=>q[i]))-Math.min(...xyz.map(q=>q[i]))));
 return {...model,meshes,progress:p,bounds};
}
export function inspectorPanelsV108(frame){
 return frame.meshes.panels.map(p=>{
  const rings=ringsFor(p),r=rings[0],xs=r.map(q=>q[0]),ys=r.map(q=>q[1]),area=ringArea(r)-rings.slice(1).reduce((a,q)=>a+ringArea(q),0);
  return {id:p.plan.panelId,label:p.label||p.plan.panelId,rings,w:n(Math.max(...xs)-Math.min(...xs)),h:n(Math.max(...ys)-Math.min(...ys)),area:n(area),holes:rings.length-1};
 });
}
export function inspectorNetV108(frame,selected=''){
 const raw=modelGallerySvgV107(frame,'2d'),overlay=inspectorPanelsV108(frame).map(p=>'<path data-v108-net-panel="'+esc(p.id)+'" data-v108-active="'+String(p.id===selected)+'" d="'+path(p.rings)+'" fill-rule="evenodd" vector-effect="non-scaling-stroke" aria-label="'+esc(p.label)+'"/>').join('');
 return raw.replace(/(<svg[^>]*>)/,'$1<g data-v108-net-overlay="true">'+overlay+'</g>');
}
export function inspectorFoldV108(frame,view='iso',selected=''){
 if(!Object.hasOwn(GALLERY_CAMERAS_V108,view))throw Error('不支持的视角。');
 const raw=modelGallerySvgV107(frame,view),g=modelGalleryProjectionV107(frame,view),p=g.panels.find(p=>p.panel===selected);
 // The dashed line locates the selected face even if another panel occludes it.
 const overlay=p?'<path data-v108-fold-locator="'+esc(selected)+'" d="'+path(p.rings)+'" fill="none" stroke="#315cda" stroke-width="1.8" stroke-dasharray="4 2" vector-effect="non-scaling-stroke" pointer-events="none"/>':'';
 return raw.replace('</svg>',overlay+'</svg>');
}
