import {foldPresentationPointV80} from './foldPresentationV80.js';
import {motionAuthoringV78} from './foldMotionV78.js';
import {boardSurfacesV80 as boardSurfacesV77} from './boardReliefV80.js';
import {paperAppearanceV77,paperBaseResponseV85} from './paperMaterialsV77.js';
import {insideResponseV92} from './paperTwoSideV92.js';
import {PAPER_FINISHES_V75} from './studioConfigV75.js';
import {buildTextureProofModel} from './threeArtworkProof.js';
import {buildFoldTransformsV50} from './threeArtworkProofV50.js';
import {renderPanelArtworkCanvas,textureQrWarningV106} from './panelArtwork.js';

const apply=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const normal=(a,b,c)=>{const n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n)||1;return n.map(v=>v/l);};
const pad4=n=>Math.ceil(n/4)*4;
export function foldedMeshesV71(state,geo,graph,{progress=100,authoring={}}={}){
 const model=buildTextureProofModel(state,geo,graph),transforms=buildFoldTransformsV50(graph,geo,progress,motionAuthoringV78(graph,progress,authoring));
 const panels=model.panels.map(p=>{const m=transforms.get(p.nodeId),points=p.uvMap.points.map(q=>foldPresentationPointV80(apply(m,[q[0]-geo.width/2,-(q[1]-geo.height/2),0]),geo,progress));return{...p,points,uvMap:{...p.uvMap,triangles:p.uvMap.triangles.map(t=>[...t].reverse())},normal:normal(...[...p.uvMap.triangles[0]].reverse().map(i=>points[i]))};});
 if(!panels.length)throw new Error('没有可导出的 3D 面板。');
 const all=panels.flatMap(p=>p.points);if(all.some(p=>p.some(v=>!Number.isFinite(v))))throw new Error('3D 坐标无效。');
 const min=[0,1,2].map(i=>Math.min(...all.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...all.map(p=>p[i]))),center=min.map((v,i)=>(v+max[i])/2);
 return{...(geo.template==='mailer-150010'?{thicknessMm:Number(state.structure.thickness)||0,innerColor:paperAppearanceV77(state.structure).inner}:{}),panels,min,max,center,span:Math.max(...max.map((v,i)=>v-min[i])),upAxis:geo.foldRoot==='base'?'Z':'Y',paperV79:paperAppearanceV77(state.structure).textureV79,insideV92:paperAppearanceV77(state.structure).insideV92,paperFinishV85:paperAppearanceV77(state.structure).finish,paperRoughnessV85:paperBaseResponseV85(paperAppearanceV77(state.structure)).roughness,progress};
}
export async function artworkTexturesV71(meshes,{maxPixels=1024,background='#ffffff'}={}){
 if(typeof document==='undefined')throw new Error('图文贴图需要浏览器。');await document.fonts?.ready;
 const sources=[...new Set(meshes.panels.flatMap(p=>p.plan?.commands.filter(c=>c.type==='image').map(c=>c.src)||[]))];
 // Prime the shared renderer cache, then wait for actual pixel data. A failed
 // artwork image is an export error rather than a silently blank texture.
 for(const p of meshes.panels)if(p.plan)renderPanelArtworkCanvas(p.plan,{maxPixels,background});
 await Promise.all(sources.map(src=>new Promise((resolve,reject)=>{const image=new Image(),timer=setTimeout(()=>reject(new Error('图片加载超时，无法生成完整贴图。')),12000);image.onload=()=>{clearTimeout(timer);resolve();};image.onerror=()=>{clearTimeout(timer);reject(new Error('图片无法加载，无法生成完整贴图。'));};image.src=src;})));
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 return new Map(meshes.panels.map(p=>[p.nodeId,renderPanelArtworkCanvas(p.plan,{maxPixels,background})]));
}
export function encodeGlbV71(meshes,{textures=new Map(),name='BoxStudio',thicknessMm=0,innerColor=meshes.innerColor||'#c7b799',finish='paper'}={}){
 const json={asset:{version:'2.0',generator:'BoxStudio V0.77'},scene:0,scenes:[{name,nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],materials:[],images:[],textures:[],samplers:[{magFilter:9729,minFilter:9729,wrapS:33071,wrapT:33071}],extras:{units:'meters',sourceUnits:'mm',foldProgress:meshes.progress,boardThicknessMm:thicknessMm,...(meshes.insideV92?{insideV92:meshes.insideV92,materialScope:'base color / PBR; full textured GLB from 3D studio'}:{})}},chunks=[];let offset=0;
 const view=(bytes,target)=>{const data=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength),index=json.bufferViews.length;json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length,...(target?{target}:{})});chunks.push({offset,data});offset+=pad4(data.length);return index;};
 const accessor=(values,size,type)=>{const arr=new Float32Array(values),index=json.accessors.length,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];if(type==='VEC3')for(let i=0;i<arr.length;i++){const k=i%3;min[k]=Math.min(min[k],arr[i]);max[k]=Math.max(max[k],arr[i]);}json.accessors.push({bufferView:view(arr,34962),componentType:5126,count:arr.length/size,type,...(type==='VEC3'?{min,max}:{})});return index;};
 const useExtension=id=>{if(!json.extensionsUsed)json.extensionsUsed=[];if(!json.extensionsUsed.includes(id))json.extensionsUsed.push(id);};
 const optical=PAPER_FINISHES_V75[finish]||PAPER_FINISHES_V75.paper,specular=meshes.paperV79?.specularIntensityV85??1;
 const linearColor=hex=>[1,3,5].map(i=>{const c=parseInt(hex.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
 for(const panel of meshes.panels){
  const material={name:panel.label,doubleSided:false,pbrMetallicRoughness:{baseColorFactor:[...linearColor(optical.color),1],metallicFactor:optical.metalness,roughnessFactor:meshes.paperV79?.surfaceRoughnessV85??optical.roughness}};
  if(optical.clearcoat){useExtension('KHR_materials_clearcoat');material.extensions={...material.extensions,KHR_materials_clearcoat:{clearcoatFactor:optical.clearcoat,clearcoatRoughnessFactor:optical.clearcoatRoughness??.2}};}
  if(specular!==1){useExtension('KHR_materials_specular');material.extensions={...material.extensions,KHR_materials_specular:{specularFactor:specular}};}
  if(optical.iridescence){useExtension('KHR_materials_iridescence');material.extensions={...material.extensions,KHR_materials_iridescence:{iridescenceFactor:optical.iridescence,iridescenceThicknessMinimum:120,iridescenceThicknessMaximum:420}};}
  const texture=textures.get(panel.nodeId);if(texture){if(!(texture instanceof Uint8Array)||texture.length<8||texture[0]!==137||texture[1]!==80)throw new Error('3D 贴图必须是有效 PNG。');const image=json.images.length;json.images.push({bufferView:view(texture),mimeType:'image/png',name:panel.nodeId});const ti=json.textures.length;json.textures.push({source:image,sampler:0});material.pbrMetallicRoughness.baseColorTexture={index:ti};}
  const mi=json.materials.length;json.materials.push(material);
  const color=String(innerColor).match(/^#([0-9a-f]{6})$/i)?.[1]||'c7b799',rgb=[0,2,4].map(i=>{const c=parseInt(color.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
  const response=insideResponseV92({insideV92:meshes.insideV92}),inside=json.materials.length,insideMaterial={name:panel.label+' · unprinted paper',doubleSided:false,pbrMetallicRoughness:{baseColorFactor:[...rgb,1],metallicFactor:0,roughnessFactor:response?.roughness??.95}};
  if(response){if(response.clearcoat){useExtension('KHR_materials_clearcoat');insideMaterial.extensions={KHR_materials_clearcoat:{clearcoatFactor:response.clearcoat,clearcoatRoughnessFactor:response.clearcoatRoughness}};}if(response.specular!==1){useExtension('KHR_materials_specular');insideMaterial.extensions={...insideMaterial.extensions,KHR_materials_specular:{specularFactor:response.specular}};}}
  json.materials.push(insideMaterial);let edge=inside;
  if(response){edge=json.materials.length;json.materials.push({name:panel.label+' · paper core',doubleSided:false,pbrMetallicRoughness:{baseColorFactor:[...linearColor(response.coreColor),1],metallicFactor:0,roughnessFactor:.95}});}
  const primitives=boardSurfacesV77(panel,thicknessMm,meshes.paperV79).map(surface=>{const positions=[],normals=[];for(let i=0;i<surface.positions.length;i+=3){let p=surface.positions.slice(i,i+3).map((v,k)=>(v-meshes.center[k])/1000),n=surface.normals.slice(i,i+3);if(meshes.upAxis==='Z'){p=[p[0],-p[2],p[1]];n=[n[0],-n[2],n[1]];}positions.push(...p);normals.push(...n);}return{attributes:{POSITION:accessor(positions,3,'VEC3'),NORMAL:accessor(normals,3,'VEC3'),...(surface.name==='front'?{TEXCOORD_0:accessor(surface.uv,2,'VEC2')}:{})},material:surface.name==='front'?mi:surface.name==='edge'?edge:inside,mode:4};});
  const mesh=json.meshes.length;json.meshes.push({name:panel.nodeId,primitives});json.scenes[0].nodes.push(json.nodes.length);json.nodes.push({name:panel.label,mesh,extras:{panelId:panel.panelId}});
 }
 if(!json.images.length){delete json.images;delete json.textures;delete json.samplers;}
 json.buffers.push({byteLength:offset});const encoded=new TextEncoder().encode(JSON.stringify(json)),jlen=pad4(encoded.length),length=12+8+jlen+8+offset,out=new Uint8Array(length),dv=new DataView(out.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,length,true);dv.setUint32(12,jlen,true);dv.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jlen);out.set(encoded,20);dv.setUint32(20+jlen,offset,true);dv.setUint32(24+jlen,0x004e4942,true);for(const c of chunks)out.set(c.data,28+jlen+c.offset);return out;
}
export async function buildArtworkGlbV71(state,geo,graph,options={}){
 if(geo.physicalWindowV89?.status==='invalid')throw Error(geo.physicalWindowV89.reason);
 await (await import('./fontSystemV74.js')).prepareFontsV74(state);const paper=paperAppearanceV77(state.structure),meshes=foldedMeshesV71(state,geo,graph,options),warning=textureQrWarningV106(meshes);if(warning)throw Error(warning);const canvases=await artworkTexturesV71(meshes,{background:paper.face,...options}),textures=new Map();
 for(const[id,canvas]of canvases){const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('3D 贴图编码失败。')),'image/png'));textures.set(id,new Uint8Array(await blob.arrayBuffer()));}
 return encodeGlbV71(meshes,{textures,name:state.projectName||'BoxStudio',thicknessMm:geo.manufacturing?.T||state.structure?.thickness||0,innerColor:paper.inner,finish:paper.finish});
}
