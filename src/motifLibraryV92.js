import {MOTIFS_V92,MOTIF_FAMILIES_V92,MOTIF_ROLES_V92,motifByIdV92,motifPartV92,motifCreditV92} from './motifDataV92.js';
import {packArtworkPathV86,artworkPathCommandsV86,pathCommandsSvgV86,pathCornerV86} from './artworkPathV86.js';
import {artworkSvgV74} from './artworkLibraryV74.js';
import {placeMarkBlockV89} from './markBlocksV89.js';
import {placeCartonKitV90} from './cartonKitsV90.js';
import {unionV82} from './snapPlacementV82.js';
import {scopePanelsV84,scopeLabelV84} from './boxEditingV84.js';
export {MOTIFS_V92,MOTIF_FAMILIES_V92,MOTIF_ROLES_V92};
const fail=s=>{throw Error(s);},round=n=>Math.round(n*1e8)/1e8||0,fmt=n=>Number(Number(n).toFixed(5));
const hex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const MOTIF_BASE_SIZE_V92=40;
export const MOTIF_MIN_SIZE_V92=24;
export const MOTIF_MAX_SIZE_V92=180;
export const MOTIF_COLOR_SETS_V92=Object.freeze([...MOTIF_FAMILIES_V92.map(f=>({id:f.id,label:f.name,palette:f.palette})),{id:'mono',label:'单墨 · 深黑',palette:{primary:'#25313b',secondary:'#25313b',accent:'#25313b',detail:'#25313b'}},{id:'mono-paper',label:'单墨 · 米白',palette:{primary:'#e8dfc9',secondary:'#e8dfc9',accent:'#e8dfc9',detail:'#e8dfc9'}}]);
export function motifPaletteV92(id,palette){
 const motif=motifByIdV92(id);if(!motif)fail('原创素材不存在。');
 const p=palette??motif.palette;if(!p||Object.keys(p).length!==4||Object.keys(MOTIF_ROLES_V92).some(key=>!Object.hasOwn(p,key)||!hex(p[key])))fail('调色板必须为四个实际六位颜色。');return Object.fromEntries(Object.keys(MOTIF_ROLES_V92).map(k=>[k,p[k].toLowerCase()]));
}
export function queryMotifsV92({query='',family='all',collection='all',favorites=[],recent=[]}={}){
 const keys=String(query).normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean),pref=f=>MOTIF_FAMILIES_V92.find(v=>v.id===f);
 const rows=MOTIFS_V92.filter(m=>(family==='all'||m.family===family)&&(collection==='all'||collection==='favorites'&&favorites.includes('art-'+m.id)||collection==='recent'&&recent.includes('art-'+m.id))&&keys.every(k=>[m.id,m.label,m.en,m.keywords,pref(m.family).name,pref(m.family).en,pref(m.family).keywords].join(' ').normalize('NFKC').toLowerCase().includes(k)));
 if(collection==='recent')rows.sort((a,b)=>recent.indexOf('art-'+a.id)-recent.indexOf('art-'+b.id));return rows;
}
export function motifThumbnailV92(m){
 if(!motifByIdV92(m.id))fail('未知原创素材。');
 return '<svg viewBox="0 0 1 1" role="img" aria-label="'+esc(m.label)+'">'+m.parts.map(part=>'<path d="'+part.ops.map(([op,...v])=>op+v.map(fmt).join(' ')).join(' ')+'" fill="'+(part.fill?m.palette[part.role]:'none')+'" stroke="'+(part.stroke?m.palette[part.role]:'none')+'" stroke-width="'+part.stroke+'" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd"/>').join('')+'</svg>';
}
function nodesFor(part,size){
 const nodes=[];for(const [op,...v] of part.ops){
  if(op==='Z')continue;
  if(op==='M'||op==='L')nodes.push(pathCornerV86(v.map(n=>n*size)));
  else if(op==='C'){
   const [c1,c2,end]=[v.slice(0,2),v.slice(2,4),v.slice(4,6)].map(q=>q.map(n=>n*size)),last=nodes.at(-1),first=nodes[0];
   last.out=c1;
   if(Math.hypot(end[0]-first.p[0],end[1]-first.p[1])<1e-7){first.in=c2;}else{const n=pathCornerV86(end);n.in=c2;nodes.push(n);}
  }else fail('未知原创矢量操作。');
 }
 // The native editor requires at least three closed anchors. A two-cubic
 // lens is subdivided exactly at t=.5; no rasterization or approximation.
 if(part.ops.at(-1)[0]==='Z'&&nodes.length===2){const [a,b]=nodes,mid=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2],p01=mid(a.p,a.out),p12=mid(a.out,b.in),p23=mid(b.in,b.p),p012=mid(p01,p12),p123=mid(p12,p23),p=mid(p012,p123);a.out=p01;b.in=p23;nodes.splice(1,0,{p,in:p012,out:p123,kind:'smooth'});}
 return nodes;
}
export function prepareMotifV92(id,{mode='box',size=MOTIF_BASE_SIZE_V92,palette}={}){
 const motif=motifByIdV92(id);if(!motif||!['box','marks'].includes(mode)||!Number.isFinite(size)||size<MOTIF_MIN_SIZE_V92||size>MOTIF_MAX_SIZE_V92)fail('请选择有效原创素材，设计基准边长 24–180 mm。');
 const colors=motifPaletteV92(id,palette);
 const raw=motif.parts.map((part,i)=>{
  const color=colors[part.role],name=motif.label+' · '+part.name;
  if(mode==='box')return packArtworkPathV86({id:'member-'+(i+1),type:'artwork-path-v86',panelId:'kit',group:'artwork',label:name,boxGroupV85:'grp-motif',r:0},nodesFor(part,size),{closed:part.ops.at(-1)[0]==='Z',style:{fill:part.fill?color:'none',stroke:part.stroke?color:'none',strokeWidth:part.stroke?part.stroke*size:.05}});
  const f=motifPartV92(part.id).frame;
  return {id:'member-'+(i+1),type:'shape',panelId:'label',group:'marks',name,assetIdV74:part.id,x:round(f.x*size),y:round(f.y*size),w:round(f.side*size),h:round(f.side*size),r:0,fillColor:color,attributionV79:motifCreditV92(part.id)};
 });
 const b=unionV82(raw);if(!b||!b.w||!b.h)fail('原创图形尺寸无效。');
 const objects=raw.map(e=>({...e,x:round(e.x-b.x),y:round(e.y-b.y)}));
 const bounds=unionV82(objects);
 return {motif,mode,size,palette:colors,objects,bounds};
}
export function motifSvgV92(prepared){
 const {bounds:b,objects,motif,mode}=prepared;
 const content=objects.map(e=>mode==='box'?'<g data-motif-part="'+esc(e.id)+'"><path d="'+pathCommandsSvgV86(artworkPathCommandsV86(e,null,{space:'panel'}))+'" fill="'+(e.pathClosedV86?e.pathPaintV86.fill:'none')+'" stroke="'+e.pathPaintV86.stroke+'" stroke-width="'+fmt(e.pathPaintV86.strokeWidth)+'" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd"/></g>':'<g data-motif-part="'+esc(e.id)+'" transform="translate('+fmt(e.x)+' '+fmt(e.y)+')">'+artworkSvgV74(e)+'</g>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+fmt(b.w)+'mm" height="'+fmt(b.h)+'mm" viewBox="0 0 '+fmt(b.w)+' '+fmt(b.h)+'"><title>'+esc(motif.label)+'</title><metadata>BoxStudio 原创装饰插画 · 可免费用于包装设计 · /assets/motif-v92/SOURCES.txt</metadata>'+content+'</svg>';
}
export function motifTargetsV92(s,g,mode){
 if(mode==='marks')return ['front','side'].map(id=>{const f=(s.activeMarkFaceV74||'front')===id?s:s.markFacesV74?.[id];return{id,name:id==='front'?'正唛':'侧唛',w:f?.artboard?.width,h:f?.artboard?.height};}).filter(t=>Number.isFinite(t.w)&&Number.isFinite(t.h));
 return scopePanelsV84(g).map(p=>({id:p.id,name:scopeLabelV84(p),w:p.w,h:p.h}));
}
export function placeMotifV92(state,g,prepared,{target,placement='auto',x=8,y=8,makeId=()=>globalThis.crypto.randomUUID()}={}){
 const {objects,motif,mode}=prepared;
 if(!['auto','exact'].includes(placement)||placement==='exact'&&(!Number.isFinite(x)||!Number.isFinite(y)))fail('请输入有效毫米坐标。');
 if(mode==='marks'){
  const faces=target==='both'?['front','side']:[target],block={id:'builtin-'+motif.id,name:motif.label,category:'原创插画',description:motif.en,source:'builtin',elements:objects};
  const out=placeMarkBlockV89(state,block,{faces,mode:placement,x,y,makeId});
  const active=state.activeMarkFaceV74||'front';return{state:out.state,inserts:out.inserts,selectedIds:out.inserts[active]?.ids||[]};
 }
 const kit={id:'builtin-'+motif.id,name:motif.label,category:'原创插画',description:motif.en,source:'builtin',slots:[{id:'slot-1',name:motif.label,preferred:target,objects}]};
 const out=placeCartonKitV90(state,g,kit,{'slot-1':{panelId:target,mode:placement,x,y}},{makeId});
 return{state:out.state,inserts:out.inserts,selectedIds:out.newIds};
}
