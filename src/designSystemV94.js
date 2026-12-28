// Shared chrome presentation and contextual shortcuts for the real editor.
// Never alters document data, stored state, physical paths or export imagery.
import {iconV67} from './uiIconsV67.js';

const roots='.topbar,.v88-workbench,.v63-stage-row,.toolbar,.tabbar,.status,.v67-mark-status,.v67-mark-inspector,.rightpanel,.v67-library,dialog';
const previewSelectors='[data-preview],[data-v83-specimen-preview],.v83-card-preview,.v83-card-insert,.v61-swatches,.v77-paper-presets,.v94-paper-swatches,.v76-text-paper,.v93-proof-pair,.v71-scene-stage,[data-v71-scene-canvas]';
const utilIcons=[
 ['[data-v85-edit]','multi'],['[data-v85-multi]','multi'],['[data-v93-box-array]','grid'],['[data-v91-box-spacing]','distributeX'],['[data-v85-guide]','align'],['[data-v85-rulers]','grid'],['[data-v85-isolate]','layers'],
 ['[data-v86-pen]','pen'],['[data-v86-edit]','select'],['[data-v87-primitives]','shape'],['[data-v87-create]','boolean'],['[data-v87-operands]','layers'],['[data-box-continuous-svg]','file'],['[data-box-continuous-fill]','shape'],['[data-box-clipboard="duplicate"]','copy']
];
function setData(node,key,value){if(node.dataset[key]!==value)node.dataset[key]=value;}
function classify(el){
 if(el.closest(previewSelectors)||el.style.backgroundColor||el.style.background||el.querySelector('img,canvas,svg:not(.v67-icon)'))return null;
 if(el.dataset.v94Variant)return el.dataset.v94Variant;
 if(el.matches('.primary,#quickExport'))return 'solid';
 if(el.matches('.v67-template,.v67-components button,[data-mark-blocks-library],[data-v92-mark-motifs],.v72-open-codes,[data-mark-template],.v67-carton-library [data-v58-mark]'))return 'card';
 if(el.matches('.danger,[data-v60-delete]'))return 'danger';
 if(el.matches('[aria-pressed],[aria-selected],.tool')||el.closest('.v67-modes,.v67-inspector-tabs,.v67-library-tabs'))return 'segment';
 if(el.matches('summary')||!el.textContent.trim()&&el.querySelector('.v67-icon'))return 'icon';
 if(el.closest('.v88-workbench,.v63-stage-row,.topbar,.toolbar,.tabbar,.status,.v67-mark-status'))return 'subtle';
 return 'outline';
}
function iconOnly(b,name){if(!b||b.querySelector('.v67-icon'))return;const title=b.getAttribute('aria-label')||b.title;if(!title)return;b.innerHTML=iconV67(name,16);}
function decorateIcons(){
 for(const b of document.querySelectorAll('.toolbar [data-tool]'))b.setAttribute('aria-pressed',String(b.classList.contains('active')));
 for(const b of document.querySelectorAll('[data-v63-stage]')){if(b.classList.contains('active'))b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');}
 // Preserve full title/accessible label; short visible rail labels prevent
 // Chinese 4–5-character labels from ellipsizing in the fixed rail.
 for(const [tool,label,title] of [['barcode','条码','条码 + 二维码组合'],['mark','搬运','运输唛头 / 搬运标识']]){
  const b=document.querySelector('.toolbar [data-tool="'+tool+'"]'),span=b?.querySelector('span');
  if(span&&span.textContent!==label)span.textContent=label;
  if(b&&!b.hasAttribute('aria-label'))b.setAttribute('aria-label',title);
 }
 for(const [selector,icon] of utilIcons){for(const b of document.querySelectorAll('.v88-command-track '+selector)){if(b.querySelector('.v67-icon'))continue;b.insertAdjacentHTML('afterbegin',iconV67(icon,16));}}
 for(const [selector,name] of [['[data-mark-layer-up]','arrowUp'],['[data-mark-layer-down]','arrowDown'],['[data-mark-zoom="-1"]','zoomOut'],['[data-mark-zoom="1"]','zoomIn']]){
  document.querySelectorAll(selector).forEach(b=>iconOnly(b,name));
 }
 // Utility close glyphs only, never replace arbitrary decorative artwork.
 for(const b of document.querySelectorAll('dialog>header button,dialog header>button')){
  if(/^(×|✕|✖|✗|x)$/i.test(b.textContent.trim())&&/关闭|close/i.test(b.getAttribute('aria-label')||b.title||''))iconOnly(b,'close');
 }
}
function decorateControls(){
 for(const el of document.querySelectorAll(':is('+roots+') :is(button,summary)')){
  if(el.closest(previewSelectors))continue;
  // A real data-color swatch or a vector/bitmap preview renders its own content.
  // Its display color, stroke and dimensions remain untouched.
  const kind=classify(el);if(!kind){if(el.dataset.v94Control)delete el.dataset.v94Control;continue;}
  setData(el,'v94Control',kind);
  // Mark dense library card actions separately: art-card grid cells must not
  // stretch vertically just because a phone dialog has 44px primary targets.
  if(el.closest('.v83-card-actions,.v82-card-actions,.v84-resource-actions,.v93-proof-card'))setData(el,'v94Compact','true');
  if(!el.textContent.trim()&&el.title&&!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby'))el.setAttribute('aria-label',el.title);
 }
 for(const d of document.querySelectorAll('dialog'))setData(d,'v94Dialog','true');
}
const statusRx={
 busy:/^(正在|加载中|保存中|处理中|生成中|构建中|渲染中|读取中|计算中|准备中|Working\b|Loading\b|Saving\b)/i,
 success:/^(已保存|已完成|已导出|已下载|已导入|已应用|已通过|已添加|已生成|已恢复|通过检查|校验通过)/,
 error:/^(错误[:：]|失败[:：]|无法|未能|不能继续|校验失败|预检失败)/
};
function decorateStatus(){
 for(const el of document.querySelectorAll('dialog [role=status],dialog [role=alert],.v67-toast,[data-v66-feedback],.v88-workbench [role=status],.rightpanel [role=status],.v67-mark-inspector [role=status]')){
  const str=(el.textContent||'').trim();let kind='';
  if(str){if(el.dataset.error==='true'||statusRx.error.test(str))kind='error';else if(el.getAttribute('aria-busy')==='true'||statusRx.busy.test(str))kind='busy';else if(statusRx.success.test(str))kind='success';}
  if(kind)setData(el,'v94StatusKind',kind);else if(el.dataset.v94StatusKind)delete el.dataset.v94StatusKind;
 }
}

const entries={
 text:{label:'文字排版',icon:'text',actions:[['typeset','精密排版','text','[data-v76-typeset]'],['styles','品牌样式','layers','[data-v93-type-styles]']]},
 image:{label:'图片对象',icon:'image',actions:[['image-fit','适配与裁切','fit','[data-v60-fit]','focus'],['image-replace','替换图片','image','[data-v60-replace]']]},
 path:{label:'原生路径',icon:'pen',actions:[['node-edit','节点编辑','pen','[data-v86-panel-edit],[data-v86-edit]'],['array','精确阵列','grid','[data-v93-box-array]']]},
 compound:{label:'复合路径',icon:'boolean',actions:[['operands','编辑操作数','layers','[data-v87-panel-operands],[data-v87-operands]'],['array','精确阵列','grid','[data-v93-box-array]']]},
 group:{label:'多对象选择',icon:'multi',actions:[['spacing','精确间距','distributeX','[data-v91-mark-inspector],[data-v91-box-spacing],[data-v91-mark-spacing]'],['array','精确阵列','grid','[data-v93-mark-inspector],[data-v93-box-array],[data-v93-mark-array]']]},
 object:{label:'图文对象',icon:'shape',actions:[['array','精确阵列','grid','[data-v93-mark-inspector],[data-v93-box-array],[data-v93-mark-array]'],['transform','精确变换','align','[data-v85-panel-edit],[data-v85-edit]']]}
};
// Determine only from authoritative editor selection. The menu contains
// existing callable controls; no copied mutation or export operation.
export function contextTypeV94(rows){if(!rows?.length)return null;if(rows.length>1)return'group';const e=rows[0];if(['text','notice'].includes(e.type))return'text';if(e.type==='image')return'image';if(e.type==='artwork-compound-v87')return'compound';if(e.type==='artwork-path-v86')return'path';return'object';}

function findContext(){
 const ed=window.BoxStudioEditor;
 if(document.body.dataset.v67Page==='mark-studio'){
  // Do not show object controls on the transport-data tab when no object
  // inspector is active. A selected object switches to that tab natively.
  const host=document.querySelector('.v67-mark-inspector .v67-inspector-content');
  if(!host||!host.querySelector('[data-mark-properties],.v68-selection-summary'))return null;
  const state=window.BoxStudioV67?.getMarkState(),ids=window.BoxStudioV69?.getMarkSelection()||[];
  const rows=(ids.length?ids:state?.selectedId?[state.selectedId]:[]).map(id=>state?.elements.find(e=>e.id===id)).filter(Boolean);
  return{host,rows,scope:'.v67-mark-workspace'};
 }
 const root=document.querySelector('.workspace[data-v67-tab=Design],.workspace[data-v67-tab=Marks]');if(!root||!ed)return null;
 const host=root.querySelector('[data-v83-pane=inspector]')||root.querySelector('.rightpanel');if(!host)return null;
 const state=ed.getState(),ids=ed.getBoxSelectionV85?.()||[];
 const rows=(ids.length?ids:state.selectedId?[state.selectedId]:[]).map(id=>state.elements.find(e=>e.id===id)).filter(Boolean);
 return{host,rows,scope:'.workspace'};
}
function targetAction(scope,selector){const base=document.querySelector(scope);if(!base)return null;
 // Prefer active native controls in the current inspector; if not visible in
 // the horizontal command rail, the same mounted control still works.
 return [...base.querySelectorAll(selector)].find(el=>!el.closest('[data-v94-context],dialog')&&!el.hidden&&!el.closest('[hidden]'))||null;
}
function disabledAction(target){return !target||target.matches(':disabled')||target.getAttribute('aria-disabled')==='true';}
function buildContext(host,rows,scope){
 const type=contextTypeV94(rows);if(!type)return null;const model=entries[type],locked=rows.some(e=>e.locked===true),count=rows.length,name=count>1?count+' 个已选对象':model.label;
 const section=document.createElement('section');section.className='v94-context';section.dataset.v94Context=type;section.dataset.v94Locked=String(locked);section.setAttribute('role','group');section.setAttribute('aria-label','当前对象快捷工具');
 const head=document.createElement('div');head.className='v94-context-head';head.innerHTML=iconV67(locked?'lock':model.icon,20);
 const copy=document.createElement('div'),strong=document.createElement('strong'),meta=document.createElement('small');strong.textContent=name;meta.textContent=locked?'已锁定 · 解锁后使用编辑工具':count>1?'使用原有多对象指令':type==='text'?'原文字与变量保持可编辑':type==='path'||type==='compound'?'印刷矢量 · 原有编辑工具':type==='image'?'物理尺寸与真实图片源':'当前对象的原有操作';copy.append(strong,meta);head.append(copy);section.append(head);
 const actions=document.createElement('div');actions.className='v94-context-actions';
 for(const [id,label,icon,selector,operation='click']of model.actions){
  const b=document.createElement('button');b.type='button';b.dataset.v94ContextAction=id;b.dataset.v94Control='outline';b.innerHTML=iconV67(icon,16);const text=document.createElement('span');text.textContent=label;b.append(text);
  b.title='打开原有'+label+'工具';b.setAttribute('aria-label',label);b.onclick=()=>{
   // Re-check existence/disabled state and selection at activation time. No
   // stale detached controls, no permission or validation bypass.
   const live=findContext();const now=live?.rows||[];
   if(live?.host!==host||JSON.stringify(now.map(e=>e.id))!==JSON.stringify(rows.map(e=>e.id))||now.some(e=>e.locked)){b.disabled=true;return;}
   const actual=targetAction(scope,selector);if(disabledAction(actual)){b.disabled=true;return;}
   if(operation==='focus'){actual.scrollIntoView({block:'nearest',inline:'nearest'});actual.focus();}else actual.click();
  };actions.append(b);
 }
 section.append(actions);host.prepend(section);return section;
}
const contextCache=new WeakMap();
function applyContext(){
 const context=findContext(),prior=document.querySelector('[data-v94-context]');
 if(!context?.rows.length){prior?.remove();return;}
 const {host,rows,scope}=context,type=contextTypeV94(rows),signature=JSON.stringify([type,rows.map(e=>[e.id,!!e.locked])]);
 if(prior&&prior.parentElement!==host)prior.remove();
 let section=host.querySelector(':scope > [data-v94-context]');
 if(!section||contextCache.get(host)!==signature){section?.remove();section=buildContext(host,rows,scope);contextCache.set(host,signature);}
 if(!section)return;
 const locked=rows.some(e=>e.locked===true);
 for(const [id,, ,selector]of entries[type].actions){const b=section.querySelector('[data-v94-context-action="'+id+'"]'),target=targetAction(scope,selector),disabled=locked||disabledAction(target);
  if(!b)continue;b.disabled=disabled;b.hidden=!target;
 }
 // Empty placeholder cards are not shown for unsupported contexts.
 section.hidden=[...section.querySelectorAll('[data-v94-context-action]')].every(b=>b.hidden);
}
function enhance(){
 if(!document.body?.hasAttribute('data-v67')||!window.BoxStudioEditor)return;
 document.body.dataset.v94System='true';
 decorateIcons();decorateControls();decorateStatus();applyContext();
}
if(typeof document!=='undefined')window.BoxStudioUiRuntimeV64?.register('v94-design-system',enhance);
