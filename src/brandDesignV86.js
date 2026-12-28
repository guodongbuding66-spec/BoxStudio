import {prepareTemplateStateV47,artworkProfileV71} from './productExperienceV47.js';
import {defaultsForTemplate,generateGeometry} from './geometry.js';
import {innerFrameV83} from './assetDestinationV83.js';
import {createPanelFillV61} from './artworkStudioV61.js';
import {createArtworkV74} from './artworkLibraryV74.js';
import {textStyleV76} from './textLayoutV76.js';

const palette=(id,label,paper,ink,field,accent,reverse)=>Object.freeze({id,label,paper,ink,field,accent,reverse});
export const BRAND_PALETTES_V86=Object.freeze([
 palette('terrace','山茶 · 青苔','#F4F0DF','#1D382F','#365C48','#ADBD8C','#F4F0DF'),
 palette('clay','晚秋 · 赤陶','#F6E9DB','#472D29','#934D3D','#D8AD7F','#FFF1D9'),
 palette('tide','海岸 · 深蓝','#E2EDF0','#143847','#2D6172','#9EBFC2','#F2F9F8'),
 palette('veil','雾杏 · 温润','#F8EEE8','#4A302C','#A66E63','#D7AF97','#FFF7F2'),
 palette('violet','夜兰 · 紫雾','#F1EBF5','#352845','#66527E','#C2AED6','#FFF8FF'),
 palette('module','石墨 · 科技','#E8ECEB','#172D3E','#203D4D','#9AC9C5','#F2F7F6'),
 palette('carbon','煤墨 · 柠光','#EBEBE3','#282C29','#272F2C','#CFDE65','#F2F3DE'),
 palette('aster','深夜 · 香槟','#272638','#FAEAD0','#44374D','#D6AB7B','#FCE9D4'),
 palette('merlot','梅酒 · 浆果','#472D3C','#FCECE5','#6D384A','#DEA9A8','#FFF1DF'),
 palette('ivory','象牙 · 午夜','#F5EDD9','#303249','#303249','#C6A66D','#F5EDD9')
]);
export const BRAND_ROLE_LABELS_V86=Object.freeze({paper:'纸面底色',ink:'主文字',field:'主视觉色块',accent:'强调 / 签名',reverse:'反白文字 / 图形'});
export const BRAND_TYPE_STYLES_V86=Object.freeze({
 editorial:{label:'编辑 · 宋体 × 人文',display:['noto-serif-full',700],sub:['noto-sc-full',500],meta:['noto-sc-full',400]},
 modern:{label:'现代 · 黑体 × 半粗',display:['noto-sc-full',700],sub:['noto-sc-full',600],meta:['noto-sc-full',400]},
 poetic:{label:'精雅 · 宋体 × 细字',display:['noto-serif-full',400],sub:['noto-serif-full',400],meta:['noto-sc-full',400]}
});
const master=[
 ['terrace','禾岫 · 山茶礼','禾岫','TERRACE','food','山间茶礼','MOUNTAIN TEA','hexagonal-prism',[120,105,170],'terrace','editorial','brand-ridge','brand-seed','editorial'],
 ['veil','雾屿 · 香氛护理','雾屿','VEIL','care','香氛护理','BODY & HOME','hinged-three-wall-box',[165,95,55],'veil','poetic','brand-veil','brand-petal','seal'],
 ['module','矩序 · 配件系统','矩序','MODULE','electronics','连接配件','CONNECTION KIT','drawer-box',[180,115,50],'module','modern','brand-module','brand-register','technical'],
 ['aster','星阈 · 典藏礼盒','星阈','ASTER','gift','典藏礼盒','SEASONAL EDITION','lid-base-box',[160,120,60],'aster','editorial','brand-orbit','brand-aster','ribbon']
];
export const BRAND_DESIGNS_V86=Object.freeze(master.map(([id,name,brandZh,brand,category,product,subtitle,recommendedTemplate,[length,width,height],paletteId,typeStyle,asset,signature,composition],i)=>{
 const p=BRAND_PALETTES_V86.find(t=>t.id===paletteId);
 return Object.freeze({id:'brand-v86-'+id,masterId:id,name,brandZh,brand,category,product,subtitle,sku:'EDITION-'+String(i+1).padStart(2,'0'),series:'品牌视觉系统',variant:i,recommendedTemplate,dimensions:Object.freeze({length,width,height}),paletteId,typeStyle,asset,signature,composition,layout:({editorial:'frame',seal:'arch',technical:'band',ribbon:'diagonal'})[composition],background:p.paper,foreground:p.ink,accent:p.accent,featuredV84:true,brandV86:true});
}));
export const BRAND_VARIABLES_V86=Object.freeze([['brand','品牌中文名',40],['brandEnglish','品牌英文名',60],['product','品名',80],['brandEdition','系列副标题',80],['sku','货号',40],['netContent','规格 / 净含量',80]]);
const paletteById=id=>BRAND_PALETTES_V86.find(t=>t.id===id);
const safeColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
const eqColor=(a,b)=>safeColor(a)&&safeColor(b)&&a.toLowerCase()===b.toLowerCase();
const typeSpec=(style,role)=>BRAND_TYPE_STYLES_V86[style]?.[role];
const visibleRole=(e,style)=>e.brandRoleV86&&Object.hasOwn(style.palette,e.brandRoleV86);
export function brandProjectV86(state){
 const style=state?.brandStyleV86;
 return !!(style&&BRAND_DESIGNS_V86.some(p=>p.masterId===style.masterId)&&BRAND_TYPE_STYLES_V86[style.typeStyle]&&style.palette&&Object.keys(BRAND_ROLE_LABELS_V86).every(k=>safeColor(style.palette[k]))&&state.elements?.some(e=>e.brandMasterV86===style.masterId&&visibleRole(e,style)));
}
export function brandContrastV86(a,b){
 const lum=c=>{const rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;},x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
// Color/font linkage is deliberately optimistic only for attributes still matching
// the last applied system value. Changed attributes, rich runs and locked objects
// are retained. User-edited placement, templates, objects and variables never rebuilt.
export function patchBrandV86(source,{paletteId=source.brandStyleV86?.paletteId,palette={},typeStyle=source.brandStyleV86?.typeStyle,variables={}}={}){
 if(!brandProjectV86(source))throw new Error('当前项目没有可连接的品牌视觉系统。');
 const style=source.brandStyleV86,base=paletteById(paletteId),nextPalette={};
 for(const k of Object.keys(BRAND_ROLE_LABELS_V86)){
  const proposed=palette[k]??(base&&paletteId!==style.paletteId?base[k]:style.palette[k]);
  if(!safeColor(proposed))throw new Error('品牌颜色必须是 6 位 RGB 色值。');nextPalette[k]=proposed.toUpperCase();
 }
 if(!BRAND_TYPE_STYLES_V86[typeStyle])throw new Error('品牌字体方案不存在。');
 const next=structuredClone(source),counts={color:0,font:0,preserved:0,linked:0,variable:0};
 for(const e of next.elements){
  if(e.brandMasterV86!==style.masterId||!visibleRole(e,style))continue;
  counts.linked++;let skipped=false;const role=e.brandRoleV86,prev=style.palette[role],value=nextPalette[role],text=e.type==='text';
  // Panel fills are intentionally locked at runtime; theme controls own their fill.
  if((e.locked&&!e.v61PanelFill)||e.textRunsV77?.length){counts.preserved++;continue;}
  const current=text?e.textStyleV76?.color:e.fillColor;
  const customColor=e.brandOverridesV86?.color===true||!eqColor(current,prev);
  if(customColor){skipped=true;if(!eqColor(prev,value))e.brandOverridesV86={...e.brandOverridesV86,color:true};}
  else if(!eqColor(prev,value)){if(text)e.textStyleV76={...e.textStyleV76,color:value};else e.fillColor=e.v61PanelFill?value.toLowerCase():value;counts.color++;}
  if(text&&e.brandTypeRoleV86){
   const previous=typeSpec(style.typeStyle,e.brandTypeRoleV86),proposed=typeSpec(typeStyle,e.brandTypeRoleV86);
   const customFont=e.brandOverridesV86?.font===true||!previous||e.fontIdV74!==previous[0]||Number(e.fontWeightV79)!==previous[1]||!!e.bold!==(previous[1]>=700);
   if(customFont){skipped=true;if(typeStyle!==style.typeStyle)e.brandOverridesV86={...e.brandOverridesV86,font:true};}
   else if(proposed&&(previous[0]!==proposed[0]||previous[1]!==proposed[1])){e.fontIdV74=proposed[0];e.fontWeightV79=proposed[1];e.bold=proposed[1]>=700;counts.font++;}
  }
  if(skipped)counts.preserved++;
 }
 next.variables={...next.variables};
 for(const [key,,limit] of BRAND_VARIABLES_V86)if(Object.hasOwn(variables,key)){
  if(typeof variables[key]!=='string'||variables[key].length>limit)throw new Error('品牌变量 '+key+' 长度超出限制。');
  if(next.variables[key]!==variables[key]){next.variables[key]=variables[key];counts.variable++;}
 }
 next.brandStyleV86={...style,paletteId:base?.id||style.paletteId,palette:nextPalette,typeStyle};
 return {state:next,counts,contrast:{paper:brandContrastV86(nextPalette.ink,nextPalette.paper),field:brandContrastV86(nextPalette.reverse,nextPalette.field)}};
}
export function createBrandDesignV86(current,preset,{templateId,title}={}){
 const chosen=templateId||preset.recommendedTemplate,dims=chosen===preset.recommendedTemplate?{...defaultsForTemplate(chosen),...preset.dimensions}:defaultsForTemplate(chosen),next=prepareTemplateStateV47(current,chosen,dims);
 const geo=generateGeometry(next.structure),p=paletteById(preset.paletteId),{masterId,typeStyle}=preset,link=(e,role,typ)=>Object.assign(e,{brandMasterV86:masterId,brandRoleV86:role,...(typ?{brandTypeRoleV86:typ}:{})});
 const style=next.brandStyleV86={masterId,paletteId:p.id,palette:Object.fromEntries(Object.keys(BRAND_ROLE_LABELS_V86).map(k=>[k,p[k]])),typeStyle};
 Object.assign(next,artworkProfileV71(next.structure));
 next.variables={...next.variables,brand:preset.brandZh,brandEnglish:preset.brand,product:preset.product,brandEdition:preset.subtitle,sku:preset.sku,netContent:'规格：请填写',ingredients:'成分 / 配料：请按实物填写',instructions:'使用与保存：请填写',manufacturer:'生产商及联系方式：请填写'};
 next.elements=[];const add=e=>next.elements.push(e);
 const print=geo.panels.filter(a=>a.kind!=='glue'),frames=new Map(print.map(a=>[a.id,innerFrameV83(a,geo,{minMargin:Math.max(4,Math.min(8,Math.min(a.w,a.h)*.07))})]));
 const mainPanels=print.filter(a=>a.kind==='panel'&&frames.get(a.id).w>=30&&frames.get(a.id).h>=30);
 const front=mainPanels.find(a=>a.id==='sleeve-top'||a.id==='lid-base'||a.id==='lid')||mainPanels.find(a=>a.id==='front')||[...mainPanels].sort((a,b)=>b.w*b.h-a.w*a.h)[0];
 const rear=mainPanels.find(a=>a.id===({ 'sleeve-top':'sleeve-base','lid-base':'base','lid':'base','front':chosen==='hexagonal-prism'?'wall-3':'back'})[front?.id])||mainPanels.find(a=>a.id!==front?.id&&a.id.includes('back'))||[...mainPanels].filter(a=>a.id!==front?.id).sort((a,b)=>b.w*b.h-a.w*a.h)[0];
 for(const panel of print){
  const rawFrame=frames.get(panel.id),f=panel.points?{x:rawFrame.x+rawFrame.w*.025,y:rawFrame.y+rawFrame.h*.025,w:rawFrame.w*.95,h:rawFrame.h*.95}:rawFrame,isFront=panel.id===front?.id,isRear=panel.id===rear?.id,bgRole=(masterId==='aster'&&isFront)?'field':masterId==='module'&&isRear?'field':'paper';
  const fill=createPanelFillV61(panel,p[bgRole]);if(panel.points)fill.points=panel.points.map(([x,y])=>[x-panel.x,y-panel.y]);add(link(fill,bgRole));
  if(f.w<15||f.h<11)continue;
  const id=key=>'brand-v86-'+key+'-'+panel.id,rect=(x,y,w,h)=>({x:f.x+x*f.w,y:f.y+y*f.h,w:w*f.w,h:h*f.h});
  // True vector geometry primitives and individually editable native vector shapes.
  const shape=(key,x,y,w,h,role='accent')=>{const r=rect(x,y,w,h);add(link({id:id(key),name:'品牌色块 · '+key,type:'shape',assetIdV74:'brand-band',group:'artwork',panelId:panel.id,...r,r:0,fillColor:p[role],zIndex:0,attributionV79:'BoxStudio 原创可伸缩色块'},role));};
  const art=(key,asset,x,y,w,h,role='accent')=>{const r=rect(x,y,w,h),size=Math.min(r.w,r.h);if(size<4)return;const e=createArtworkV74(asset,{...panel,w:Math.max(24,panel.w),h:Math.max(24,panel.h)},{color:p[role]});add(link({...e,id:id(key),x:r.x+(r.w-size)/2,y:r.y+(r.h-size)/2,w:size,h:size,zIndex:2},role));};
  const txt=(key,variable,x,y,w,h,fs,typ='meta',role='ink',align='left',letter=0)=>{
   const r=rect(x,y,w,h);if(r.w<9||r.h<4)return;
   // Keep actual outline rendering and baseline padding within frame.
   const [fontId,weight]=typeSpec(style.typeStyle,typ),fontSize=Math.max(1,Math.min(fs,r.h*.70,(r.w-6)/(typ==='display'?4:5)));
   add(link({id:id(key),name:key,type:'text',group:'artwork',panelId:panel.id,...r,r:0,template:variable,fontSize,fontIdV74:fontId,fontWeightV79:weight,bold:weight>=700,textStyleV76:textStyleV76({color:p[role],align,verticalAlign:'center',wrap:true,lineHeight:1.14,letterSpacing:letter}),zIndex:4},role,typ));
  };
  const big=Math.min(14,f.w/5.5,f.h/6),medium=Math.min(6.2,f.w/12,f.h/10),small=Math.min(3.6,f.w/24,f.h/14);
  if(isFront){
   if(masterId==='terrace'){
    shape('spine',0,.04,.018,.40,'field');txt('系列','{{brandEnglish}} / {{brandEdition}}',.055,.025,.945,.11,small,'meta','ink','left',.15);txt('品牌','{{brand}}',.04,.145,.96,.23,big,'display');txt('品名','{{product}}',.06,.38,.94,.095,medium,'sub');
    shape('landscape',0,.51,1,.38,'field');art('层峦',preset.asset,.03,.51,.94,.38,'reverse');txt('货号','{{sku}}',0,.9,.48,.10,small,'meta');txt('规格','{{netContent}}',.48,.9,.52,.10,small,'meta','ink','right');
   }else if(masterId==='veil'){
    txt('系列','{{brandEnglish}}',0,0,1,.10,small,'meta','ink','center',.35);art('花窗',preset.signature,.31,.12,.38,.19,'field');txt('品牌','{{brand}}',.06,.32,.88,.20,big,'display','ink','center');txt('品名','{{product}}',.06,.53,.88,.10,medium,'sub','ink','center');
    art('水雾',preset.asset,.04,.64,.92,.22,'field');txt('规格','{{netContent}} / {{sku}}',0,.87,1,.13,small,'meta','ink','center');
   }else if(masterId==='module'){
    shape('right-field',.59,0,.41,1,'field');shape('indicator',.59,0,.41,.06,'accent');art('折面模组',preset.asset,.61,.17,.37,.66,'reverse');txt('系列','{{brandEnglish}}',0,.03,.57,.12,small,'meta','ink','left',.3);txt('品牌','{{brand}}',0,.17,.56,.29,big,'display');shape('data-rule',0,.49,.55,.013,'field');txt('品名','{{product}}',0,.55,.56,.15,medium,'sub');txt('规格','{{netContent}}',0,.72,.56,.11,small,'meta');txt('货号','{{sku}}',0,.86,.56,.14,small,'meta');
   }else{
    shape('inner-rule-top',.05,.035,.90,.009,'accent');shape('inner-rule-bottom',.05,.95,.90,.009,'accent');txt('系列','{{brandEnglish}}',.05,.065,.9,.10,small,'meta','reverse','center',.3);art('星轨',preset.asset,.26,.18,.48,.37,'accent');txt('品牌','{{brand}}',.07,.57,.86,.18,big,'display','reverse','center');txt('品名','{{product}}',.07,.75,.86,.10,medium,'sub','reverse','center');txt('货号 / 规格','{{sku}} / {{netContent}}',.06,.86,.88,.075,small,'meta','reverse','center');
   }
  }else if(isRear){
   const fg=bgRole==='field'?'reverse':'ink',rule=bgRole==='field'||masterId==='aster'?'accent':'field';
   txt('背面题签','{{brandEnglish}}',0,0,.70,.15,small,'meta',fg,'left',.2);art('品牌签名',preset.signature,.76,0,.24,.18,rule);
   txt('产品说明','{{product}}',0,.16,1,.18,medium,'sub',fg);shape('information-rule',0,.35,1,.012,rule);
   txt('产品信息','{{ingredients}}\n{{instructions}}\n{{manufacturer}}',0,.38,1,.43,Math.min(small,3.2,f.h/20),'meta',fg);
   shape('footer-rule',0,.83,1,.009,rule);txt('背面货号','SKU / {{sku}}',0,.86,.5,.14,small,'meta',fg);txt('背面规格','{{netContent}}',.5,.86,.5,.14,small,'meta',fg,'right');
  }else if(panel.kind==='panel'&&f.h>=23&&f.w>=22){
   if(f.w/f.h>2){
    shape('side-rule',0,.08,1,.025,masterId==='aster'?'accent':'field');art('侧面图形',preset.signature,0,.18,.20,.65,masterId==='aster'?'accent':'field');txt('侧面品牌','{{brand}}',.22,.14,.40,.46,Math.min(big,6),'display');txt('侧面信息','{{sku}}',.62,.10,.38,.70,small,'meta','ink','right');
   }else{
    shape('side-rule',0,0,1,.018,masterId==='aster'?'accent':'field');txt('侧面品牌','{{brand}}',0,.08,1,.22,Math.min(big,7),'display','ink','center');art('侧面图形',preset.signature,.12,.34,.76,.33,masterId==='aster'?'accent':'field');txt('侧面信息','{{brandEnglish}}\n{{sku}}',0,.73,1,.25,small,'meta','ink','center');
   }
  }else if(panel.kind==='panel'||f.w>=30&&f.h>=16){
   art('封口签名',preset.signature,.10,0,.28,1,masterId==='aster'?'accent':'field');if(!panel.points)txt('封口品牌','{{brandEnglish}}',.40,0,.6,1,small,'meta','ink','center');
  }
 }
 next.projectName=String(title||preset.name+' / 品牌系统').trim().slice(0,120);next.designPresetV71=preset.id;next.brandSeriesV79={name:preset.series,sku:preset.sku,variant:preset.variant};next.editorTab='Design';next.hiddenGroups={};next.lockedGroups={dieline:true};next.selectedIds=[];next.selectedId=next.elements.find(e=>e.name==='品牌')?.id||next.elements.find(e=>e.type==='text')?.id||null;
 return next;
}
