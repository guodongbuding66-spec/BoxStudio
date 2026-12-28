import {openPreGlueStudyV112} from './preGlueStudyUiV112.js';
import {generateGeometry} from './geometry.js';
import {STRUCTURE_AUDITED_V101,STRUCTURE_REVISED_V101,structureRevisionV101} from './structureRevisionV101.js';
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from './dielineCadV38.js';
import {buildDielineSvgV38} from './productionExportV38.js';
import {openDielineCadV38} from './v38Ui.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const precise=x=>Number(x.toFixed(2));
function ensureCss(){if(document.querySelector('[data-v101-topology-css]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./topologyRevisionV101.css',import.meta.url).href;l.dataset.v101TopologyCss='true';document.head.append(l);}
function report(state,label){
 try{
  const doc=dielineDocumentFromStateV38(state),r=validateDielineDocumentV38(doc),svg=buildDielineSvgV38(doc,{includeZones:false});
  return '<section class="v101-topology-card"><h3>'+esc(label)+'</h3><span class="v101-badge '+(r.ok?'ok':'bad')+'">'+(r.ok?'软件几何无错误':'结构生产阻断 · '+r.errors.length+' 项')+'</span><div class="v101-topology-canvas">'+svg+'</div><dl><dt>展开画板 · mm</dt><dd>'+precise(doc.width)+' × '+precise(doc.height)+'</dd><dt>实际 CUT / CREASE</dt><dd>'+r.stats.cut+' / '+r.stats.crease+'</dd></dl><p>'+esc(r.ok?'几何软件检查不代表物理样箱、纸厚折痕与生产批准。':r.errors.slice(0,4).map(e=>e.detail||e.code).join('；'))+'</p></section>';
 }catch(e){return '<section class="v101-topology-card"><h3>'+esc(label)+'</h3><p role="alert">'+esc(e.message)+'</p></section>';}
}
export function openTopologyCompareV101(editor,anchor){
 if(document.querySelector('dialog[open]'))return;
 const old=editor.getState();if(!STRUCTURE_REVISED_V101.includes(old.structure.template)||structureRevisionV101(old.structure)!=='legacy')return;
 ensureCss();
 const revised=structuredClone(old);revised.structure.topologyRevisionV101=1;revised.dielineV38=null; // preview same numeric parameters, NOT old art mapping or CAD draft
 const d=document.createElement('dialog');d.className='v101-topology-dialog';d.setAttribute('aria-label','历史与修订刀版比较');
 d.innerHTML='<header><div><small>BOXSTUDIO · STRUCTURE REVISION</small><h2>历史刀版与修订结构</h2></div><button data-v101-close aria-label="关闭">×</button></header><main><p>同一输入尺寸下只比较原生结构。未移动或缩放任何已有图文；不应用修订，也不改变原工程。旧 CAD 草稿和物理样箱仍须独立核对。</p><div class="v101-topology-grid">'+report(old,'历史工程 · 原始刀线')+report(revised,'修订结构 · 参数预览')+'</div><p class="v101-topology-note">如需采用修订结构，请先备份当前工程，再由盒型库新建；必须重新核对图文落面、项目尺寸与实物，不自动迁移。</p></main><footer><button data-v101-close-b>继续保留原工程</button><button class="primary" data-v101-library>打开盒型库</button></footer>';
 document.body.append(d);d.querySelector('[data-v101-close]').onclick=d.querySelector('[data-v101-close-b]').onclick=()=>d.close();d.querySelector('[data-v101-library]').onclick=()=>{d.close();document.querySelector('[data-v66-library]')?.click();};d.addEventListener('close',()=>{d.remove();if(anchor?.isConnected)anchor.focus();},{once:true});d.showModal();
}
export function mountTopologyRevisionV101(host,editor){
 const s=editor.getState(),id=s.structure.template;if(!STRUCTURE_AUDITED_V101.includes(id)||host.querySelector('[data-v101-topology-status]'))return;
 ensureCss();const block=document.createElement('section');block.className='v101-topology-status';block.dataset.v101TopologyStatus='true';
 if(id==='auto-lock-bottom'){block.innerHTML='<strong>自动锁底 · 工程验证未通过</strong><p>现有折底仅供工程研究，未验证真实预糊、附着与自动闭合；生产文件保持阻断。</p><button data-v101-audit-cad>在 CAD 查看实际诊断</button>';block.querySelector('button').onclick=()=>openDielineCadV38();
   const study=document.createElement('button');study.type='button';study.dataset.v112StudyOpen='';study.style.minHeight='44px';study.textContent='查看预糊底片联动原理（非刀版）';block.append(study);
   study.onclick=()=>{const g=generateGeometry(editor.getState().structure);openPreGlueStudyV112({length:g.panelMap.front.w,width:g.panelMap.left.w,height:g.panelMap.front.h},study);};
 }
 else if(structureRevisionV101(s.structure)==='legacy'){block.innerHTML='<strong>历史刀版 · 保持原工程</strong><p>未自动改写原刀线。可只读比较修订结构；采用新版前请备份，并重新核对落面。</p><button data-v101-compare>比较历史 / 修订刀版</button>';block.querySelector('button').onclick=e=>openTopologyCompareV101(editor,e.currentTarget);}
 else{block.innerHTML='<strong>修订拓扑 · V101</strong><p>基于修订原生刀线；仍需压线补偿、纸材与实际样箱核验。'+(id==='fefco-0427'?'四个真实插孔支持经过核验的零出血或几何允许的实绘正出血（RGB/SVG、不透明 ICC CMYK 及可选技术码单 K），使用「生产交接与核验」；未验证的曲线、附加孔、CMYK 透明/专色或工艺仍阻断。':'')+'</p>';}
 host.append(block);
}
