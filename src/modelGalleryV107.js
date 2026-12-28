import {gallerySearchQueryV114,gallerySearchRankV114} from './gallerySearchV114.js';
import {orderMailerDisplayV108} from './mailerFoldV108.js';
// Original previews use the existing physical structure and fold engines, never a
// sample asset or a competitor's graphic. Default validation is not factory approval.
import {actionableTemplatesV47,prepareTemplateStateV47} from './productExperienceV47.js';
import {defaultState,cloneState} from './model.js';
import {defaultsForTemplate,generateGeometry} from './geometry.js';
import {buildFoldGraph} from './foldgraph.js';
import {foldedMeshesV71} from './threeExportV71.js';
import {scenePointV71} from './scene3dV71.js';
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from './dielineCadV38.js';
import {buildDielineSvgV38} from './productionExportV38.js';
import {resolveMaterialV32} from './materialsV32.js';
import {paperAppearanceV77} from './paperMaterialsV77.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(Number(n).toFixed(3));
export const MODEL_GALLERY_PREFS_V107='boxstudio-model-gallery-v107';
function blank(id,quick){const s=cloneState(defaultState);s.structure=quick?prepareTemplateStateV47(s,id,quick).structure:defaultsForTemplate(id);s.dielineV38=null;s.elements=[];s.selectedId=null;return s;}
export function modelGalleryInspectionV107(id,quick=null){
 if(!actionableTemplatesV47().some(t=>t.id===id))throw Error('没有可计算的原生盒型。');
 const state=blank(id,quick),geo=generateGeometry(state.structure),doc=dielineDocumentFromStateV38(state),check=validateDielineDocumentV38(doc),paper=paperAppearanceV77(state.structure),material=resolveMaterialV32(state.structure);
 const meshes=foldedMeshesV71(state,geo,buildFoldGraph(geo),{progress:100});
 return {state,geo,doc,check,paper,material,meshes};
}
function positionModel(m,yaw=.68,pitch=.45){
 const view=q=>{const p=scenePointV71(m,q),cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),x=cy*p[0]-sy*p[2],z=sy*p[0]+cy*p[2];return[x,cx*p[1]-sx*z,sx*p[1]+cx*z];};
 const all=m.panels.flatMap(p=>p.points.map(view)),xmin=Math.min(...all.map(q=>q[0])),xmax=Math.max(...all.map(q=>q[0])),ymin=Math.min(...all.map(q=>q[1])),ymax=Math.max(...all.map(q=>q[1]));if(!all.length||all.some(p=>p.some(v=>!Number.isFinite(v))))throw Error('无效折叠几何。');
 const width=260,height=158,scale=Math.min((width-32)/Math.max(.001,xmax-xmin),(height-24)/Math.max(.001,ymax-ymin)),project=q=>[num(width/2+(q[0]-(xmin+xmax)/2)*scale),num(height/2-(q[1]-(ymin+ymax)/2)*scale)];
 const raw=m.panels.map(p=>{let pp=p.points.map(view),rings=(p.uvMap.boundaries||[p.points.map((_,i)=>i)]).map(r=>r.map(i=>project(pp[i])));const ring=rings[0],area=ring.reduce((a,u,i)=>{const v=ring[(i+1)%ring.length];return a+u[0]*v[1]-v[0]*u[1];},0);return {p,panel:p.plan.panelId,rings,outer:area>0,depth:pp.reduce((a,b)=>a+b[2],0)/pp.length};});
 // Share the native mailer coplanar-painter ordering with the fallback renderer.
 const panels=orderMailerDisplayV108(raw,m.progress).map(({p,...row})=>row);
 return {width,height,panels};
}
export const GALLERY_CAMERAS_V108=Object.freeze({iso:Object.freeze([.68,.45]),opposite:Object.freeze([Math.PI+.68,.45]),top:Object.freeze([0,Math.PI/2]),front:Object.freeze([0,0]),side:Object.freeze([Math.PI/2,0])});
export function modelGalleryProjectionV107(model,view='iso'){return positionModel(model.meshes,...(GALLERY_CAMERAS_V108[view]||GALLERY_CAMERAS_V108.iso));}
export function modelGallerySvgV107(model,view='3d'){
 if(view==='2d'){
  const raw=buildDielineSvgV38(model.doc,{includeZones:false});
  // Card-only copy, without IDs shared across cards. Actual native file exporter is unmodified.
  return raw.replace('<svg ', '<svg class="v48-template-svg v107-model-net" role="img" aria-label="默认尺寸原生刀线预览" ').replace(/ id="[^"]*"/g,'').replace(/<g data-line-type="([^"]*)"/g,'<g class="v107-model-$1" data-line-type="$1"');
 }
 const g=modelGalleryProjectionV107(model,view),tone=(p,i)=>{const color=p.outer?model.paper.face:model.paper.inner,hex=/^#[0-9a-f]{6}$/i.test(color)?color:'#d8c6a8',factor=.89+.11*(i+1)/g.panels.length;return '#'+[1,3,5].map(j=>Math.round(parseInt(hex.slice(j,j+2),16)*factor).toString(16).padStart(2,'0')).join('');};
 return '<svg class="v107-model-fold" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+g.width+' '+g.height+'" role="img" aria-label="真实折叠几何正交示意"><ellipse cx="130" cy="146" rx="72" ry="5" fill="#101b29" opacity=".07"/>'+g.panels.map((p,i)=>'<path data-v107-panel="'+esc(p.panel)+'" d="'+p.rings.map(r=>r.map((v,j)=>(j?'L':'M')+v.join(' ')).join(' ')+' Z').join(' ')+'" fill="'+tone(p,i)+'" fill-rule="evenodd" stroke="#8e775e" stroke-width=".65" stroke-linejoin="round"/>').join('')+'</svg>';
}
let cached;
export function modelGalleryRowsV107(){
 if(cached)return cached.map(r=>({...r}));
 cached=actionableTemplatesV47().map((t,index)=>{const m=modelGalleryInspectionV107(t.id);return {...t,index,materialFamily:m.material.category,materialLabel:m.paper.name,thickness:m.state.structure.thickness,dimensions:[m.state.structure.length,m.state.structure.width,m.state.structure.height],nativeOk:m.check.ok,nativeErrors:m.check.errors.map(e=>String(e.detail||e.message||e.code))};});return cached.map(r=>({...r}));
}
export function readModelGalleryPrefsV107(storage=globalThis.localStorage){
 const allowed=new Set(actionableTemplatesV47().map(t=>t.id)),valid=a=>Array.isArray(a)?[...new Set(a.filter(id=>allowed.has(id)))].slice(0,40):[];
 const legacy=()=>{try{return valid(JSON.parse(storage?.getItem('boxstudio-v75-box-favorites')||'[]'));}catch{return[];}};
 try{const r=JSON.parse(storage?.getItem(MODEL_GALLERY_PREFS_V107)||'null');if(!r||typeof r!=='object')return {favorites:legacy(),recent:[],view:'3d'};return {favorites:valid(r.favorites),recent:valid(r.recent),view:r.view==='2d'?'2d':'3d'};}catch{return {favorites:legacy(),recent:[],view:'3d'};}
}
export function writeModelGalleryPrefsV107(storage,p){storage?.setItem(MODEL_GALLERY_PREFS_V107,JSON.stringify(p));storage?.setItem('boxstudio-v75-box-favorites',JSON.stringify(p.favorites));}
export function modelGalleryFilterV107(rows,{q='',category='all',material='all',status='all',favorites=false,sort='default',prefs={favorites:[],recent:[]}}={}){
 const parsed=gallerySearchQueryV114(q),ranks=new Map();const rs=rows.filter(t=>{if(!((category==='all'||category===t.category)&&(material==='all'||material===t.materialFamily)&&(status==='all'||(status==='native')===t.nativeOk)&&(!favorites||prefs.favorites.includes(t.id))))return false;const rank=gallerySearchRankV114(t,parsed);ranks.set(t.id,rank);return rank>=0;});
 if(sort==='name')rs.sort((a,b)=>(a.nameZh||a.name).localeCompare(b.nameZh||b.name,'zh-CN')||a.index-b.index);
 if(sort==='code')rs.sort((a,b)=>a.code.localeCompare(b.code,'zh-CN',{numeric:true})||a.index-b.index);
 if(sort==='recent')rs.sort((a,b)=>{const i=prefs.recent.indexOf(a.id),j=prefs.recent.indexOf(b.id);return (i<0?1000:i)-(j<0?1000:j)||a.index-b.index;});else if(parsed.raw)rs.sort((a,b)=>ranks.get(b.id)-ranks.get(a.id)||a.index-b.index);return rs;
}
