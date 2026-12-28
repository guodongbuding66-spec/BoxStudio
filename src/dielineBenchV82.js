// Original rectangular net composer. Dimensions are physical millimetres, not screen pixels.
import {dielineDocumentFromGeometryV38,buildProductionZonesV38} from './dielineCadV38.js';
import {buildDielineSvgV38} from './productionExportV38.js';
import {applyDielineV77} from './dielineApplyV77.js';
import {defaultState} from './model.js';
import {artworkProfileV71} from './productExperienceV47.js';
import {buildFoldGraph} from './foldgraph.js';
import {generateGeometry} from './geometry.js';
import {validatePaperV77} from './paperMaterialsV77.js';
const round=n=>Math.round(n*1000)/1000;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finiteMm=n=>{n=Number(n);if(!Number.isFinite(n)||n<2||n>1500)throw Error('每段尺寸需在 2–1500 mm 之间。');return round(n);};
export const seedNet=()=>({width:120,height:80,faces:[]});
export function netDocument(recipe){
 if(!recipe||typeof recipe!=='object')throw Error('无效的刀版配置。');
 const panels=[{id:'base',label:'基面',kind:'panel',role:'base',x:0,y:0,w:finiteMm(recipe.width),h:finiteMm(recipe.height)}],byId=new Map([['base',panels[0]]]),directions=['left','right','top','bottom'],occupied=new Set();
 if(!Array.isArray(recipe.faces)||recipe.faces.length>47)throw Error('一个刀版最多 48 个面。');
 for(const [i,row] of recipe.faces.entries()){
  const p=byId.get(row.parent),d=row.side,l=finiteMm(row.depth);
  if(!p||!directions.includes(d)||occupied.has(p.id+':'+d))throw Error('请选择已有面的一条空闲边。');
  const q={id:'face-'+(i+1),label:String(row.label||'接面 '+(i+1)).trim().slice(0,40),kind:'panel',role:'panel',parent:p.id,x:round(d==='left'?p.x-l:d==='right'?p.x+p.w:p.x),y:round(d==='top'?p.y-l:d==='bottom'?p.y+p.h:p.y),w:['left','right'].includes(d)?l:p.w,h:['top','bottom'].includes(d)?l:p.h};
  for(const old of panels){if(old===p)continue;
   const dx=round(Math.min(old.x+old.w,q.x+q.w)-Math.max(old.x,q.x)),dy=round(Math.min(old.y+old.h,q.y+q.h)-Math.max(old.y,q.y));
   if(dx>=0&&dy>=0&&(dx>0||dy>0))throw Error('新面会与「'+old.label+'」重叠或额外共边，请换方向或缩短深度。');
  }
  occupied.add(p.id+':'+d);occupied.add(q.id+':'+({left:'right',right:'left',top:'bottom',bottom:'top'}[d]));panels.push(q);byId.set(q.id,q);
 }
 const x=Math.min(...panels.map(p=>p.x)),y=Math.min(...panels.map(p=>p.y));for(const p of panels){p.x=round(p.x-x+5);p.y=round(p.y-y+5);}
 const edges=new Map();for(const p of panels){const x=p.x,y=p.y,r=round(x+p.w),b=round(y+p.h);for(const [x1,y1,x2,y2]of[[x,y,r,y],[r,y,r,b],[x,b,r,b],[x,y,x,b]]){const key=[x1,y1,x2,y2].join(':');const prior=edges.get(key);if(prior)prior.kind='CREASE';else edges.set(key,{x1,y1,x2,y2,kind:'CUT'});}}
 const all=[...edges.values()],width=round(Math.max(...panels.map(p=>p.x+p.w))+5),height=round(Math.max(...panels.map(p=>p.y+p.h))+5);
 if(width>6000||height>6000)throw Error('展开画板最大 6000 × 6000 mm。');
 const geometry={panels,width,height,template:'custom-rect-net',cutLines:all.filter(e=>e.kind==='CUT'),creaseLines:all.filter(e=>e.kind==='CREASE'),structure:{bleed:3,safe:3}};
 const doc=dielineDocumentFromGeometryV38(geometry);return buildProductionZonesV38(doc,{bleed:3,safe:3});
}
export function openNetProject(current,recipe){
 if(!recipe.faces.length)throw Error('请至少添加一个可折叠的面。');const doc=netDocument(recipe);
 const blank=structuredClone(defaultState);blank.elements=[];blank.selectedIds=[];blank.selectedId=null;blank.variables={};blank.projectId='';blank.projectName='自建刀版';blank.page='editor';
 for(const k of ['materialId','paperV77','thickness','flute'])if(current.structure?.[k]!=null)blank.structure[k]=structuredClone(current.structure[k]);
 const result=applyDielineV77(blank,doc),geo=result.structure.importedGeometry;
 // Traverse the designer's fold tree, with each shared edge oriented consistently.
 const map=new Map(doc.panels.map(p=>[p.id,p]));geo.foldRoot='base';geo.foldCandidates=recipe.faces.map((row,i)=>{
  const p=map.get(row.parent),child='face-'+(i+1),v=['left','right'].includes(row.side),x=p.x+(row.side==='right'?p.w:0),y=p.y+(row.side==='bottom'?p.h:0),hinge={x1:x,y1:y,x2:v?x:x+p.w,y2:v?y+p.h:y,orientation:v?'vertical':'horizontal'};
  return{id:'crease-'+(i+1),a:p.id,b:child,confirmed:true,angle:['right','top'].includes(row.side)?90:-90,hinge};
 });
 result.foldProgress=0;result.structure.length=doc.width;result.structure.width=doc.height;
 Object.assign(result,artworkProfileV71(result.structure));result.markEditorPanelId='base';result.topologyV39.graph=buildFoldGraph(generateGeometry(result.structure));return result;
}
const ID=/^custom-[a-z0-9_-]{1,70}$/i, FLUTES=['CUSTOM','F','E','B','C','EB','BC','AA'];
function sanitizePaper(p){
 if(!p||!ID.test(p.id)||typeof p.name!=='string'||!p.name.trim())throw Error('预设标识或名称无效。');
 const {id,name,face,inner,thickness,finish,textureV79,insideV92}=validatePaperV77(p);
 return{id,name,face,inner,thickness,finish,textureV79,...(insideV92?{insideV92}:{}),...(FLUTES.includes(p.flute)?{flute:p.flute}:{})};
}
export function upsertPaperPreset(storedText,preset){
 let current;try{current=JSON.parse(storedText??'[]');}catch{throw Error('现有材质库无法读取，未覆盖。');}
 if(!Array.isArray(current)||current.length>40)throw Error('现有材质库无效，未覆盖。');
 const rows=current.map(sanitizePaper),p=sanitizePaper(preset),index=rows.findIndex(r=>r.name===p.name);
 if(index<0){if(rows.length>=40)throw Error('已达到 40 个自定义预设，请先导出或删除不需要的预设。');if(rows.some(r=>r.id===p.id))throw Error('预设标识重复，请重试。');rows.push(p);}else{p.id=rows[index].id;rows[index]=p;}
 return{rows,preset:p};
}
export function encodePaperLibrary(papers){
 if(!Array.isArray(papers)||papers.length>40)throw Error('最多支持 40 个自定义纸材。');return JSON.stringify({schema:'boxstudio.paper-library',version:1,presets:papers.map(sanitizePaper)},null,2);
}
export function mergePaperLibrary(existing,text){
 if(typeof text!=='string'||text.length>512000)throw Error('预设文件超过 500 KB。');
 let file;try{file=JSON.parse(text);}catch{throw Error('不是有效的预设 JSON。');}
 if(file?.schema!=='boxstudio.paper-library'||file.version!==1||!Array.isArray(file.presets)||file.presets.length>40)throw Error('无法识别纸材预设格式或版本。');
 const rows=existing.map(sanitizePaper),names=new Set(rows.map(r=>r.name)),ids=new Set(rows.map(r=>r.id));let skipped=0;
 for(const raw of file.presets){const p=sanitizePaper(raw);if(names.has(p.name)){skipped++;continue;}if(ids.has(p.id)){let i=1;while(ids.has('custom-import-'+i))i++;p.id='custom-import-'+i;}rows.push(p);names.add(p.name);ids.add(p.id);}
 if(rows.length>40)throw Error('合并后超过 40 个预设；未覆盖原库。');return{rows,skipped,added:rows.length-existing.length};
}
export function proofSheet(doc,{detail=true}={}){
 const w=Number(doc.width),h=Number(doc.height);if(![w,h].every(n=>Number.isFinite(n)&&n>0&&n<=20000))throw Error('无效的展开画板尺寸。');
 const fs=Math.max(1,Math.max(w,h)/100),pad=fs*5,foot=fs*4,sw=Math.max(w+2*pad,fs*65),sh=h+2*pad+foot;
 const ink=buildDielineSvgV38(doc,{includeZones:false}).replace(/^.*?<svg[^>]*>/s,'').replace(/<\/svg>$/,'').replaceAll(' vector-effect="non-scaling-stroke"','');
 const num=n=>String(Math.round(n*100)/100);
 const labels=detail?(doc.panels||[]).map(p=>{let {x,y,w,h}=p;if(p.points?.length){const xx=p.points.map(q=>q[0]),yy=p.points.map(q=>q[1]);x=Math.min(...xx);y=Math.min(...yy);w=Math.max(...xx)-x;h=Math.max(...yy)-y;}
 if(![x,y,w,h].every(Number.isFinite)||Math.min(w,h)<fs*4)return'';
 const size=Math.min(fs*1.05,w/13,h/5);return '<text x="'+(x+w/2)+'" y="'+(y+h/2)+'" font-size="'+size+'" text-anchor="middle" fill="#274e70">'+num(w)+' × '+num(h)+'</text>';}).join(''):'';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+sw+' '+sh+'" width="'+sw+'" height="'+sh+'" font-family="sans-serif"><rect width="100%" height="100%" fill="white"/><style>path[data-edge-id]{stroke-width:'+Math.max(fs*.075,.08)+'}#layer-CUT path {stroke:#17415b} #layer-CREASE path {stroke:#bd5e20;stroke-dasharray:3 1} #layer-PERF path {stroke:#70428b} #layer-GLUE path {stroke:#368169}</style><g transform="translate('+pad+' '+pad+')">'+ink+labels+'</g><g fill="none" stroke="#2473a7" stroke-width="'+(fs/9)+'"><path d="M '+pad+' '+(pad/2)+' h '+w+' m 0 '+(-fs/2)+' v '+fs+' M '+pad+' '+(pad/2-fs/2)+' v '+fs+' M '+(pad/2)+' '+pad+' v '+h+' m '+(-fs/2)+' 0 h '+fs+' M '+(pad/2-fs/2)+' '+pad+' h '+fs+'"/></g><g fill="#195681" text-anchor="middle" font-size="'+fs+'"><text x="'+(pad+w/2)+'" y="'+(pad/2-fs/2)+'">'+num(w)+' mm</text><text transform="translate('+(pad/2-fs*.5)+' '+(pad+h/2)+') rotate(-90)">'+num(h)+' mm</text></g><text x="'+pad+'" y="'+(sh-fs*2)+'" fill="#274e70" font-size="'+fs+'">BoxStudio · 展开画板 '+esc(num(w))+' × '+esc(num(h))+' mm / 面板外接尺寸 · 核对稿，非生产刀线</text></svg>';
 return{svg,width:sw,height:sh};
}
export async function proofJpeg(doc,{detail=true,maxSide=2800}={}){
 const sheet=proofSheet(doc,{detail}); // Raster size is a preview setting, not print DPI.
 if(!Number.isInteger(maxSide)||maxSide<256||maxSide>6000)throw Error('预览分辨率无效。');
 const width=Math.max(1,Math.round(sheet.width*Number(maxSide)/Math.max(sheet.width,sheet.height))),height=Math.max(1,Math.round(sheet.height*Number(maxSide)/Math.max(sheet.width,sheet.height)));
 if(![width,height].every(n=>n>0&&n<=6000))throw Error('预览分辨率无效。');
 const url=URL.createObjectURL(new Blob([sheet.svg],{type:'image/svg+xml'}));try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');if(!ctx)throw Error('浏览器无法生成校样。');ctx.drawImage(img,0,0,width,height);return await new Promise((resolve,reject)=>c.toBlob(blob=>blob?.type==='image/jpeg'?resolve(blob):reject(Error('无法编码 JPG。')),'image/jpeg',.94));}finally{URL.revokeObjectURL(url);}
}
