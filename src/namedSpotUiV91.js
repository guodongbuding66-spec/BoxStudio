import {normalizeNamedSpotAssignmentsV91,spotEligibleObjectV91} from './namedSpotInksV91.js';
// Export-local only. Object IDs come from the already registered artwork
// report. A vanished object stays visibly invalid, never silently dropped.
const CSS=()=>{if(document.querySelector('[data-v91-spot-css]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./namedSpotUiV91.css',import.meta.url).href;l.dataset.v91SpotCss='true';document.head.append(l);};
const create=(tag,attrs={},text)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e;};
const typeName={shape:'原生形状',line:'线条','production-polygon':'填色轮廓','artwork-path-v86':'编辑路径','artwork-compound-v87':'复合路径'};
export function mountNamedSpotControlsV91(container,{getObjects,onChange=()=>{},onInvalidate=()=>{},getStructuralSpotNames=()=>({})}={}){
 CSS();const section=create('details',{class:'v91-spot-control',open:''}),summary=create('summary',{},'命名专色 / 叠印 · 原生墨版'),head=create('p',{},'可选，仅 CMYK 不透明 PDF。明确指定对象的全部实色填色、描边改用同一命名专色网 tint；未选择对象保持 ICC 色彩。SVG / RGB 校样仍为原稿，不模拟专色叠印。');
 const field=create('fieldset'),pickerLabel=create('label',{},'选择已配准的原生对象'),picker=create('select',{'data-v91-spot-object':'', 'aria-label':'选择命名专色对象'}),add=create('button',{type:'button','data-v91-spot-add':''},'添加专色对象'),pick=create('div',{class:'v91-spot-picker'}),rowsEl=create('div',{'data-v91-spot-rows':''}),status=create('p',{'data-v91-spot-status':'',role:'status','aria-live':'polite'}),warning=create('small',{},'叠印会保留底层其它墨色；挖空会清除该处其它墨色。替代 CMYK 仅近似，非实测油墨配方。实际分版、墨名、纸材与印厂 RIP 须核验；不与透明组混用。');
 pickerLabel.append(picker);pick.append(pickerLabel,add);field.append(pick,rowsEl);section.append(summary,head,field,status,warning);container.append(section);
 let known=[],rows=[],disabled=false,disposed=false;
 const sync=()=>{const newRows=getObjects?.();if(Array.isArray(newRows))known=newRows;return known;};
 const percentage=(input,what)=>{const s=input.value.trim(),n=Number(s);if(!s||!Number.isFinite(n)||n<0||n>100)throw Error(what+' 须填写 0–100%。');return n/100;};
 const validation=()=>{
  let assignments=[];
  try{
   assignments=normalizeNamedSpotAssignmentsV91(rows.map(r=>({objectId:r.objectId,inkName:r.name.value.trim(),tint:percentage(r.tint,'网 tint'),alternateCmyk:r.cmyk.map((x,i)=>percentage(x,'CMYK'[i])),overprint:r.overprint.checked})));
   normalizeNamedSpotAssignmentsV91(assignments,sync(),{structuralSpotNames:getStructuralSpotNames?.()||{}});
   return{valid:true,assignments,error:null};
  }catch(e){return{valid:false,assignments,error:e.message};}
 };
 function renderStatus(){
  const result=validation(),inkCount=new Set(result.assignments.map(x=>x.inkName)).size;status.dataset.tone=result.valid?'normal':'error';
  status.textContent=result.valid?rows.length?rows.length+' 个指定对象 · '+inkCount+' 个命名墨版 · 本次导出专用，原稿不改。':'未指定专色：全部普通图文按 ICC 转换。':result.error;
  summary.textContent='命名专色 / 叠印 · '+(rows.length?rows.length+' 个对象':'可选原生墨版');
  const knownMap=new Map(known.map(x=>[x.id,x]));for(const r of rows){const item=knownMap.get(r.objectId);r.title.textContent=r.objectId+' · '+(item?((typeName[item.type]||item.type)+' / '+(item.panelId||'原生对象')):'对象已失效，请删除或重新选择');r.el.dataset.invalid=String(!spotEligibleObjectV91(item));}
  return result;
 }
 function refresh(opts={}){
  if(disposed)return;if(typeof opts.disabled==='boolean')disabled=opts.disabled;sync();
  const selected=picker.value,used=new Set(rows.map(r=>r.objectId));picker.replaceChildren(create('option',{value:''},'选择可用对象…'));
  for(const o of known)if(spotEligibleObjectV91(o)&&!used.has(o.id)){const option=create('option',{value:o.id},o.id+' · '+(typeName[o.type]||o.type)+' / '+(o.panelId||'原生对象'));picker.append(option);}
  if([...picker.options].some(x=>x.value===selected))picker.value=selected;
  field.disabled=disabled;add.disabled=disabled||!picker.value||rows.length>=100;picker.disabled=disabled||picker.options.length===1;
  renderStatus();
 }
 function changed(){refresh();onChange(validation());}
 function typing(){if(disposed)return;const current=renderStatus();onInvalidate(current);}
 function number(label,data,value=''){const l=create('label',{},label),i=create('input',{type:'number',min:'0',max:'100',step:'0.1',...data});i.value=value;l.append(i);i.addEventListener('input',typing);i.addEventListener('change',changed);return{l,i};}
 add.onclick=()=>{
  const id=picker.value;if(!id||disabled||rows.some(r=>r.objectId===id)||rows.length>=100||!sync().some(o=>o.id===id&&spotEligibleObjectV91(o)))return;
  const el=create('section',{'data-v91-spot-row':'','data-object-id':id,class:'v91-spot-row'}),title=create('strong'),remove=create('button',{type:'button','data-v91-spot-remove':'', 'aria-label':'移除该专色对象'},'移除'),top=create('div',{class:'v91-spot-row-top'}),nameLabel=create('label',{},'实际油墨名'),name=create('input',{type:'text','data-v91-spot-name':'',maxlength:'32',placeholder:'Brand Orange','aria-label':'实际油墨名'}),tint=number('网 tint %',{'data-v91-spot-tint':'','aria-label':'网 tint %'},'100'),alt=create('div',{class:'v91-spot-alt'}),altLabels=['C','M','Y','K'].map(k=>number(k+' %',{'data-v91-spot-cmyk':k,'aria-label':k+' 替代色 %'})),overLabel=create('label',{class:'v91-spot-overprint'}),overprint=create('input',{type:'checkbox','data-v91-spot-overprint':'', 'aria-label':'叠印该专色'}),overTxt=create('span',{},'叠印其它墨色（不勾选 = 挖空）'),main=create('div',{class:'v91-spot-main'});
  nameLabel.append(name);main.append(nameLabel,tint.l);top.append(title,remove);for(const r of altLabels)alt.append(r.l);overLabel.append(overprint,overTxt);el.append(top,main,create('small',{},'100% 油墨的 CMYK 替代色 · 仅近似预览'),alt,overLabel);rowsEl.append(el);
  const row={objectId:id,el,title,name,tint:tint.i,cmyk:altLabels.map(r=>r.i),overprint};rows.push(row);name.addEventListener('input',typing);name.addEventListener('change',changed);overprint.addEventListener('change',changed);remove.onclick=()=>{rows=rows.filter(r=>r!==row);el.remove();changed();};picker.value='';changed();name.focus();
 };
 picker.onchange=()=>{add.disabled=disabled||!picker.value||rows.length>=100;};
 refresh();return{getValidation:validation,getAssignments(){const r=validation();if(!r.valid)throw Error(r.error);return r.assignments;},refresh,dispose(){disposed=true;section.remove();rows=[];known=[];}};
}
