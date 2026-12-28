// One native, keyboard-operable picker; no mouse-only wheel or implicit selection.
import {prepareHarmonyV106,shiftRgbV106,applyHarmonyV106} from './colorHarmonyV106.js';
const node=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
export function harmonyUiV106(host,{doc,geometry,state,commit,finish,output,applyButton}){
 let preview,ctx,inputs,selected,swatches,selectionHint;
 function reflect(){
  const value=k=>inputs[k].value.trim()===''?NaN:Number(inputs[k].value);
  const request={h:value('h'),s:value('s'),l:value('l'),ids:[...selected]};
  for(const row of swatches){try{const color=selected.has(row.src.id)?shiftRgbV106(row.src.color,request):row.src.color;row.after.style.backgroundColor=color;row.to.textContent=color.toUpperCase();}catch{row.after.style.backgroundColor='transparent';row.to.textContent='—';}row.wrap.classList.toggle('selected',selected.has(row.src.id));}
  selectionHint.textContent='已选 '+selected.size+' / '+swatches.length;
  try{preview=ctx.propose(request);output.textContent='将更新 '+preview.updated+' 个源色、'+preview.changes+' 个链接位置；保留 '+preview.overrides+' 个本地覆盖。可一步撤销。';}catch(e){preview=null;output.textContent=e.message;}
  applyButton.disabled=!preview;
 }
 return {open(){
  preview=null;selected=new Set();swatches=[];inputs={};host.replaceChildren();applyButton.disabled=true;applyButton.textContent='应用整组改色';
  try{ctx=prepareHarmonyV106(doc,geometry);}catch(e){output.textContent=e.message;return;}
  const section=node('div');section.className='h106-intro';section.append(node('strong','RGB 色样联调'),node('p','同一组调整作用于勾选的源色。仅真实链接跟随；同色的独立对象不动。'));host.append(section);
  const fields=node('div');fields.className='h106-inputs';
  for(const [k,title,unit,max] of [['h','色相','°',180],['s','饱和度','百分点',100],['l','明度','百分点',100]]){
   const label=node('label'),box=node('span'),i=node('input');i.type='number';i.min=-max;i.max=max;i.step=1;i.value=0;i.setAttribute('data-h106-'+k,'');i.setAttribute('aria-label',title+'变化（'+unit+'）');i.oninput=reflect;inputs[k]=i;box.append(i,node('small',unit));label.append(node('b',title),box);fields.append(label);
  }host.append(fields);const legend=node('div');legend.className='h106-legend';selectionHint=node('span');legend.append(node('strong','参与调整的文档色样'),selectionHint);host.append(legend);
  for(const src of ctx.sources){const wrap=node('label');wrap.className='h106-row';const checkbox=node('input');checkbox.type='checkbox';checkbox.value=src.id;checkbox.setAttribute('data-h106-source',src.id);checkbox.setAttribute('aria-label',src.name);checkbox.onchange=()=>{checkbox.checked?selected.add(src.id):selected.delete(src.id);reflect();};
   const title=node('b',src.name),colorPair=node('span'),before=node('i'),after=node('i'),to=node('code');colorPair.className='h106-pair';before.style.backgroundColor=src.color;before.setAttribute('aria-hidden','true');after.setAttribute('aria-hidden','true');colorPair.append(before,node('code',src.color.toUpperCase()),node('span','→'),after,to);wrap.append(checkbox,title,colorPair);host.append(wrap);swatches.push({src,wrap,after,to});
  }host.append(node('small','调整灰色时只改变明度。此处调整的是文档 sRGB，不是印刷专色或 ICC 分色。'));reflect();
 },apply(){if(!preview)return;applyButton.disabled=true;try{if(state()!==doc)throw Error('文档已更改，请关闭后重新预览。');const n=applyHarmonyV106(doc,geometry,preview);commit(n);finish();}catch(e){preview=null;output.textContent='未写入：'+e.message;}}};
}
