import {validateInsideV92,INSIDE_FINISHES_V92,INSIDE_TEXTURES_V92} from './paperTwoSideV92.js';
import {PAPER_FINISHES_V75} from './studioConfigV75.js';
import {PAPER_TEXTURES_V79} from './paperTextureV79.js';
import {paperBaseResponseV85} from './paperMaterialsV77.js';
import {generateGeometry} from './geometry.js';
import {buildFoldGraph} from './foldgraph.js';
import {editStructureV83} from './structureControlsV83.js';
import {prepareSceneV71,renderSceneV71} from './scene3dV71.js';
const defaultInside=p=>({schema:'boxstudio.paper-inside-v92',finish:'paper',coreColor:p.inner,roughness:.95,specular:1,texture:{kind:'fiber',scale:12,strength:.55,angle:0}});
export function mountPaperDraftV92(form,{paper,initial,readPaper}){
 const fs=document.createElement('fieldset');fs.className='v92-paper-inside';fs.innerHTML=`<legend>内外双面与纸芯</legend><label class="v92-switch"><input type="checkbox" name="insideEnabledV92"> 独立内侧纸面（不复制外侧印刷）</label><div data-v92-inside-fields class="v92-inside-fields"><label>内侧效果<select name="insideFinishV92">${INSIDE_FINISHES_V92.map(k=>`<option value="${k}">${PAPER_FINISHES_V75[k].label}</option>`).join('')}</select></label><label>内侧粗糙度<input name="insideRoughnessV92" type="number" min=".08" max="1" step=".01"></label><label>内侧高光<input name="insideSpecularV92" type="number" min="0" max="1" step=".01"></label><label>内侧纹理<select name="insideKindV92">${INSIDE_TEXTURES_V92.map(k=>`<option value="${k}">${PAPER_TEXTURES_V79[k].label}</option>`).join('')}</select></label><label>内侧纹理重复 · mm<input name="insideScaleV92" type="number" min="2" max="80" step="1"></label><label>内侧纸纹方向 · °<input name="insideAngleV92" type="number" min="0" max="180" step="1"></label><label>内侧纹理强度<input name="insideStrengthV92" type="range" min="0" max="1" step=".05"></label><label>切边纸芯色<input name="coreColorV92" type="color"></label></div><p class="v92-paper-note">纸色、粗糙度、纸纹与纸芯是视觉模拟值；厚度用实测值。内侧不含印刷或工艺；不代表强度、光泽检测或材料认证。</p>`;
 const preview=document.createElement('section');preview.className='v92-paper-draft';preview.innerHTML='<div class="v92-draft-heading"><strong>草稿 3D 纸样</strong><button type="button" data-v92-preview>试看当前草稿</button></div><div role="group" aria-label="纸样视角" class="v92-draft-views"><button type="button" data-v92-view="folded" aria-pressed="true">成盒</button><button type="button" data-v92-view="front" aria-pressed="false">展开外面</button><button type="button" data-v92-view="reverse" aria-pressed="false">展开内面</button></div><canvas hidden data-v92-paper-canvas aria-label="当前草稿真实盒型 3D 材质预览"></canvas><div role="status" data-v92-preview-status>先选纸材，再试看本盒实际结构。不应用草稿、不修改项目；纸样不显示印刷内容。</div>';
 form.insertBefore(fs,form.querySelector('label:last-of-type'));form.insertBefore(preview,form.querySelector('p[role=status]'));
 const f=form.elements,c=preview.querySelector('canvas'),status=preview.querySelector('[data-v92-preview-status]');
 let enabled=false,closed=false,rev=0,timer=0,view='folded',loading=false;
 const sync=()=>{const active=f.insideEnabledV92.checked;fs.querySelector('[data-v92-inside-fields]').hidden=!active;for(const input of fs.querySelectorAll('[data-v92-inside-fields] select,[data-v92-inside-fields] input'))input.disabled=!active;};
 const setPaper=p=>{const tuned=p.insideV92||defaultInside(p);f.insideEnabledV92.checked=!!p.insideV92;f.insideFinishV92.value=tuned.finish;f.insideRoughnessV92.value=tuned.roughness;f.insideSpecularV92.value=tuned.specular;f.insideKindV92.value=tuned.texture.kind;f.insideScaleV92.value=tuned.texture.scale;f.insideStrengthV92.value=tuned.texture.strength;f.insideAngleV92.value=tuned.texture.angle;f.coreColorV92.value=tuned.coreColor;sync();queue();};
 const readInside=()=>f.insideEnabledV92.checked?validateInsideV92({schema:'boxstudio.paper-inside-v92',finish:f.insideFinishV92.value,roughness:f.insideRoughnessV92.valueAsNumber,specular:f.insideSpecularV92.valueAsNumber,coreColor:f.coreColorV92.value,texture:{kind:f.insideKindV92.value,scale:f.insideScaleV92.valueAsNumber,strength:f.insideStrengthV92.valueAsNumber,angle:f.insideAngleV92.valueAsNumber}}):undefined;
 function queue(){if(!enabled||closed)return;clearTimeout(timer);const stamp=++rev;timer=setTimeout(()=>paint(stamp),200);}
 async function paint(stamp){if(closed||stamp!==rev)return;if(loading){timer=setTimeout(()=>paint(stamp),180);return;}loading=true;try{
   status.textContent='正在生成实际结构纸样…';const p=readPaper(),structure={...editStructureV83(initial.structure,'thickness',p.thickness),materialId:p.id,paperV77:p,flute:p.flute},state={...structuredClone(initial),structure,elements:[],sceneV71:{...initial.sceneV71,objectsV79:[],backgroundImage:''},hiddenGroups:{}},geo=generateGeometry(structure),graph=buildFoldGraph(geo);
   const prepared=await prepareSceneV71(state,geo,graph,{progress:view==='folded'?100:0,maxPixels:512});
   if(closed||stamp!==rev)return;
   const pitch=view==='folded'?.55:(view==='front'?1.45:-1.45),yaw=view==='folded'?.65:0,mesh=prepared.meshes,ext=mesh.max.map((v,i)=>(v-mesh.min[i])/Math.max(1,mesh.span)),flatZoom=Math.min(2.5,1.76*.86*(640/440)/Math.max(.01,ext[0]),1.76*.86/Math.max(.01,ext[mesh.upAxis==='Z'?1:2])),settings={preset:'paper',background:'#e7e9ed',finish:p.finish,roughness:paperBaseResponseV85(p).roughness,lightRig:'soft',shadow:false,objectsV79:[],projection:'orthographic',yaw,pitch,zoom:view==='folded'?1.3:flatZoom,contrast:1};
   renderSceneV71(prepared.meshes,prepared.textures,settings,640,440,c);c.hidden=false;c.dataset.v92View=view;c.dataset.v92Thickness=String(p.thickness);
   status.textContent=c.dataset.renderer==='physical-webgl'?'真实结构 · WebGL 材质校样 · 草稿未应用':'兼容渲染：仅核对形状及纸色；高光/纹理需 WebGL 复核。';
  }catch(error){if(!closed&&stamp===rev){c.hidden=true;status.textContent='纸样未生成：'+error.message;}}finally{loading=false;}}
 f.insideEnabledV92.addEventListener('change',()=>{sync();});
 f.insideFinishV92.addEventListener('change',()=>{f.insideRoughnessV92.value=PAPER_FINISHES_V75[f.insideFinishV92.value].roughness;queue();});
 preview.querySelector('[data-v92-preview]').onclick=()=>{enabled=true;queue();};
 for(const b of preview.querySelectorAll('[data-v92-view]'))b.onclick=()=>{view=b.dataset.v92View;for(const n of preview.querySelectorAll('[data-v92-view]'))n.setAttribute('aria-pressed',String(n===b));enabled=true;queue();};
 form.addEventListener('input',queue);form.addEventListener('change',queue);
 setPaper(paper);
 return{readInside,setPaper,close(){closed=true;++rev;clearTimeout(timer);}};
}
