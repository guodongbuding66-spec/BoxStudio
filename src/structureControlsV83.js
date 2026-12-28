import {sleeveActiveV110,chooseSleeveV110,cornerLimitsV110} from './facetedSleeveV110.js';
import {openDimensionBasisV109} from './dimensionBasisUiV109.js';
import {displayFrontRangeV108} from './slopedDisplayV108.js';
import {iconV67} from './uiIconsV67.js';
import {taperedRangesV93} from './parametricTemplatesV93.js';
import {windowTargetsV89} from './physicalWindowV89.js';
import {openPhysicalWindowV89} from './physicalWindowUiV89.js';
// A single millimetre model for quick structure controls. No screen-pixel sizing.
import {generateGeometry,normalizeStructure} from './geometry.js';
import {dielineDocumentFromStateV38} from './dielineCadV38.js';
import {proofSheet} from './dielineBenchV82.js';
import {legacyRangesV88,setLegacyModeV88,setLegacySizeV88} from './legacyCalibrationV88.js';
import {openLegacyCalibrationV88} from './legacyCalibrationUiV88.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const round3=n=>Math.round(Number(n)*1000)/1000;
const fmt=n=>String(round3(n));
const LABELS={internal:'内尺寸',external:'外尺寸',manufacturing:'制造尺寸',artboard:'展开画板'};
const KEYS=['length','width','height'],TRIPLET=['L','W','H'];
const ADVANCED_PANELS={ 'fefco-0427':['lid-tuck'], 'reverse-tuck-end':['top-front-tuck','bottom-back-tuck'], 'auto-lock-bottom':['top-front-tuck'], 'straight-tuck-end':['top-front-tuck','bottom-front-tuck'] };
const LEGACY=new Set(['side-seal-rsc','mailer-150010']);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const difference=(a,b)=>TRIPLET.some(k=>Math.abs(a[k]-b[k])>.005);
function range(key,min,max,step=.1,label=key){return{key,min,max,step,label};}
export function advancedRangesV83(geo){
 if(geo?.taperedTrayV93){const lim=taperedRangesV93(geo.structure);return[range('flareV93',0,lim.flareMax,.001,'单边口沿外扩'),range('glue',2,lim.glueMax,.001,'角胶翼宽度')];}
 const panels=ADVANCED_PANELS[geo?.template]?.map(id=>geo.panelMap[id]).filter(Boolean)||[];
 if(!panels.length)return[];
 const minW=Math.min(...panels.map(p=>p.w)),minH=Math.min(...panels.map(p=>p.h));
 return[range('flapTaper',0,Math.min(30,minW*.2,minH*.55),.1,'翼片收斜'),
  range('notch',0,Math.min(25,minH*.45),.1,'自由边缺口'),
  range('shoulder',0,Math.min(30,minW*.16),.1,'插舌肩位'),
  ...(geo.template==='fefco-0427'?[range('relief',0,Math.min(20,Math.max(1,Math.min(geo.panelMap.base.w,geo.panelMap.base.h)*.08)),.1,'翼根退刀')]:[]),
  range('cornerRadius',0,Math.min(30,minW*.15,minH*.4),.001,'裁切圆角 R')].map(r=>({...r,max:Math.floor(r.max*1000)/1000}));
}
export function dimensionsSummaryV83(structure){
 const g=generateGeometry(structure),d=g.dimensionSet,imported=g.template==='imported',legacy=LEGACY.has(g.template),measurement=g.legacyMeasurementV88;
 if(g.facetedSleeveV110)return {geo:g,mode:'manufacturing',exact:false,artboard:{L:g.width,W:g.height},inside:null,manufacturing:d.manufacturing,external:null,advanced:[],legacy:false,imported:false,faceted:true};
 if(g.taperedTrayV93)return{geo:g,mode:'manufacturing',exact:false,artboard:{L:g.width,W:g.height},inside:null,manufacturing:d.manufacturing,external:null,advanced:advancedRangesV83(g),legacy:false,imported:false,tapered:true};
 return{geo:g,mode:imported?'artboard':legacy?measurement.mode:d?.mode||'internal',exact:legacy?measurement.calibration.active:!!d&&!imported,artboard:{L:g.width,W:g.height},inside:legacy?measurement.inside:d?.inside||(!imported?{L:structure.length,W:structure.width,H:structure.height}:null),manufacturing:legacy?measurement.basis:!imported?d?.manufacturing||g.manufacturing:null,external:legacy?measurement.external:!imported?d?.external||null:null,advanced:advancedRangesV83(g),legacy,imported,measurement};
}
export function sizeRangesV83(structure){
 const info=dimensionsSummaryV83(structure),legacy=info.legacy,min=[25,20,15];
 if(info.faceted)return [range('length',25,1600,.001,'截面长 L'),range('width',20,1600,.001,'轴向 W'),range('height',15,800,.001,'截面高 H'),range('thickness',.1,2,.001,'纸厚')];
 if(info.tapered){const lim=taperedRangesV93(info.geo.structure);return[range('length',25,3000,.001,'底折线 L'),range('width',20,3000,.001,'底折线 W'),range('height',15,3000,.001,'垂直高度 H'),range('thickness',.1,lim.thicknessMax,.001,'纸厚'),...info.advanced];}
 if(!legacy&&!info.imported&&info.exact&&info.mode!=='internal'){
  const m=info[info.mode];for(let i=0;i<3;i++)min[i]+=m[TRIPLET[i]]-info.inside[TRIPLET[i]];
 }
 const dims=legacy?legacyRangesV88(info.geo.structure,info.measurement):info.imported?[]:KEYS.map((k,i)=>range(k,round3(min[i]),Math.max(3000,Number(structure[k])||0),.001,['长 L','宽 W','高 H'][i]));
 return[...dims,range('thickness',.1,Math.max(15,Number(structure.thickness)||.1),.001,'纸厚'),...info.advanced];
}
function deriveAuto(s){
 const geo=generateGeometry(s),r=advancedRangesV83(geo).find(r=>r.key==='cornerRadius');if(!r)return s;
 if(s.cornerAutoV83)s.cornerRadius=round3(Math.min(r.max,s.thickness*1.2));
 return s;
}
export function editStructureV83(initial,key,raw){
 const s=structuredClone(initial);const info=dimensionsSummaryV83(s);
 if(key==='sleeveVariantV110')return chooseSleeveV110(s,raw,info.geo.dimensionSet);
 if(key==='sleeveCornerV110'||key==='sleeveGlueV110'){
  if(!info.faceted||raw===''||!Number.isFinite(Number(raw)))throw Error('请先选择倒角封套并输入有效尺寸。');
  s[key==='sleeveGlueV110'?'glue':key]=round3(Number(raw));generateGeometry(s);return s;
 }
 if(key==='displayVariantV108'){
  if(s.template!=='display-tray'||!['legacy','sloped'].includes(raw))throw Error('未知展示托盘变体。');
  if(raw==='legacy')delete s.displayFrontV108;
  else if(s.displayFrontV108==null){const r=displayFrontRangeV108(info.geo.dimensionSet);s.displayFrontV108=round3(Math.max(r.min,Math.min(r.max,info.manufacturing.H*.45)));}
  generateGeometry(s);return s;
 }
 if(key==='displayFrontV108'){
  if(s.template!=='display-tray'||s.displayFrontV108==null)throw Error('请先选择低前沿斜边结构。');
  if(raw===''||!Number.isFinite(Number(raw)))throw Error('请输入有效前沿高度。');s.displayFrontV108=round3(Number(raw));generateGeometry(s);return s;
 }
 if(key==='sizeType'){
  if(info.legacy)return setLegacyModeV88(s,info.measurement,raw);
  if(!info.exact||!['internal','external','manufacturing'].includes(raw))throw Error('此盒型未实现精确口径切换。');
  if(raw===info.mode)return s;
  const d=raw==='internal'?info.inside:info[raw];s.sizeType=raw;KEYS.forEach((k,i)=>s[k]=round3(d[TRIPLET[i]]));
  const g=dimensionsSummaryV83(s);if(difference(g.inside,info.inside)||difference(g.manufacturing,info.manufacturing))throw Error('此尺寸触及制造范围，无法在保持几何条件下切换。');
  return s;
 }
 if(info.legacy&&KEYS.includes(key)){
  const next=setLegacySizeV88(s,info.measurement,key,raw),after=dimensionsSummaryV83(next);
  if(after.geo.physicalWindowV89?.status==='invalid')throw Error(after.geo.physicalWindowV89.reason+' 请先调整开窗。');
  if(info.measurement.calibration.active&&!after.measurement.calibration.active)throw Error(after.measurement.calibration.reason);
  if(Math.abs(after.measurement.display[TRIPLET[KEYS.indexOf(key)]]-Number(raw))>.005)throw Error('当前折线基准触及旧刀版尺寸范围。');return next;
 }
 if(info.legacy&&key==='thickness'&&info.measurement.calibration.active&&Math.abs(Number(raw)-Number(s.thickness))>.0005)throw Error('当前尺寸已按同纸厚样本校准；请先移除校准，变更纸厚后重新测量。');
 if(key==='cornerAutoV83'){
  if(!info.advanced.some(r=>r.key==='cornerRadius'))throw Error('此盒型尚不支持裁切圆角控制。');s[key]=Boolean(raw);return deriveAuto(s);
 }
 const r=sizeRangesV83(s).find(r=>r.key===key),value=raw===''?NaN:Number(raw);
 if(!r)throw Error('此盒型未支持该参数。');
 if(!Number.isFinite(value)||value<r.min-1e-6||value>r.max+1e-6)throw Error(r.label+'需在 '+fmt(r.min)+'–'+fmt(r.max)+' mm 之间。');
 s[key]=round3(value);
 if(key==='cornerRadius')s.cornerAutoV83=false;
 if(key==='thickness'&&s.paperV77)s.paperV77={...s.paperV77,thickness:s.thickness};
 deriveAuto(s);const next=dimensionsSummaryV83(s);if(next.geo.physicalWindowV89?.status==='invalid')throw Error(next.geo.physicalWindowV89.reason+' 请先调整开窗。');const n=normalizeStructure(s);if(KEYS.includes(key)){const outside=next.advanced.find(a=>(Number(s[a.key])||0)>a.max+.001);if(outside)throw Error('新尺寸下'+outside.label+'超出翼片范围，请先降低该参数。');}
 if(KEYS.includes(key)&&Math.abs(n[key]-s[key])>.005)throw Error('参数超出刀版引擎范围。');
 if(next.exact){const vals=next.mode==='internal'?next.inside:next[next.mode];if(vals&&KEYS.some((k,i)=>Math.abs(vals[TRIPLET[i]]-s[k])>.005))throw Error('输入触及引擎尺寸下限。');}
 return s;
}
function geometrySignature(g){return JSON.stringify([g.template,g.width,g.height,g.cutLines,g.creaseLines,g.perfLines,g.glueLines,g.cutCurves,g.creaseCurves,g.perfCurves,g.glueCurves,g.panels]);}
export function hasEditedCadV83(state){
 if(state.structure.template==='imported'||!state.dielineV38)return false;
 const original=dielineDocumentFromStateV38(state),draft=state.dielineV38;
 return !same([original.nodes,original.edges,original.settings],[draft.nodes,draft.edges,draft.settings]);
}
export function commitStructureDraftV83(current,draft,{replaceCad=false}={}){
 if(current.structure.template!==draft.template)throw Error('当前盒型已变更，请重新打开参数面板。');
 const next=structuredClone(current),oldG=generateGeometry(current.structure),g=generateGeometry(draft),changed=geometrySignature(oldG)!==geometrySignature(g)||!same(current.structure.windowV89,draft.windowV89);
 if(g.physicalWindowV89?.status==='invalid')throw Error(g.physicalWindowV89.reason+' 请先修正或移除开窗。');
 if(changed&&(oldG.facetedSleeveV110||g.facetedSleeveV110)&&(current.elements||[]).length)throw Error('倒角封套变更会改变已有图文的折面或位置。请先另存并在无图文副本调整，不会自动搬移或丢弃对象。');
 if(changed&&(oldG.slopedDisplayV108||g.slopedDisplayV108)&&(current.elements||[]).some(e=>e.panelId!=='base'||oldG.panelMap.base.w!==g.panelMap.base.w||oldG.panelMap.base.h!==g.panelMap.base.h))throw Error('变体调整涉及已有图文面。请在项目副本中将图文移到底板或移除，保留原稿后再调整。');
 if(changed&&hasEditedCadV83(current)&&!replaceCad)throw Error('存在已编辑刀版草稿。请先应用/另存草稿，或明确确认替换。');
 if(draft.template!=='imported'&&changed){delete next.dielineV38;delete next.topologyV39;}
 next.structure=structuredClone(draft);
 // The generic starter points at "front"; this sleeve has a real base but no panel named front.
 // Preserve any still-existing selection. Never silently attach artwork to a different face.
 if(changed&&(g.facetedSleeveV110||oldG.facetedSleeveV110)){
  if(!g.panelMap[next.markEditorPanelId])next.markEditorPanelId=g.foldRoot;
  for(const key of ['linkedV49','reviewV35'])if(next[key]&&!g.panelMap[next[key].selectedPanelId])next[key].selectedPanelId=next.markEditorPanelId;
 }
 if(changed&&next.syncDimensions&&draft.template!=='imported'&&!g.taperedTrayV93&&!g.facetedSleeveV110&&!oldG.facetedSleeveV110){
  const prior=dimensionsSummaryV83(current.structure),after=dimensionsSummaryV83(draft);
  // A pure size-mode conversion alone never changes linked shipping data.
  const dimChanged=difference(prior.inside,after.inside);
  if(dimChanged){const unit=String(next.variables?.dimensionUnit||'INCH').toUpperCase(),k=unit==='INCH'?1/25.4:unit==='CM'?1/10:1;next.variables={...next.variables};KEYS.forEach((name,i)=>{const value=after.legacy&&after.measurement.calibration.active?after.measurement.display[TRIPLET[i]]:draft[name];next.variables[name]=(value*k).toFixed(unit==='INCH'?2:unit==='CM'?1:0);});}
 }
 return next;
}
function actualStatus(info){
 if(info.tapered){const r=info.geo.taperedTrayV93;return '真实斜壁角 '+fmt(r.wallFoldAngleDeg)+'°；斜壁展开高 '+fmt(r.wallSlantMm)+' mm，四个角胶翼通过斜压痕与相邻壁理论面重合。无纸厚压线补偿。';}
 const a=info.geo.advancedV42?.applied||[],c=info.geo.advancedV43?.applied||[];
 const tuples=a.filter(x=>x.panelId).map(x=>[x.taper,x.notch,x.shoulder]);const values=tuples.length?['实际翼片：'+tuples.map(x=>x.map(fmt).join('/')).join('；')+' mm（收斜/缺口/肩位）']:[];
 if(a.some(x=>x.kind==='roll-relief'))values.push('实际退刀 '+fmt(a.find(x=>x.kind==='roll-relief').depth)+' mm');
 if(c.length)values.push('已生成 '+c.length+' 条真实裁切圆角曲线 · R '+[...new Set(c.map(x=>fmt(x.radius)))].join('/')+' mm');
 if(info.advanced.length&&!c.length)values.push('当前无新增裁切圆角。');
 return values.join('；');
}
// Display units never become part of the stored engineering model. Six inch
// decimals resolve the existing 0.001mm engine precision on round trip.
let structureUnitV94='mm';
const inlineDetailsV94=new Map();
export function dimensionDisplayV94(mm,unit='mm'){return unit==='in'?String(Math.round(Number(mm)/25.4*1e6)/1e6):fmt(mm);}
export function dimensionMmV94(value,unit='mm'){if(String(value).trim()===''||!Number.isFinite(Number(value)))return NaN;return round3(Number(value)*(unit==='in'?25.4:1));}
function metrics(info,unit){
 const f=n=>dimensionDisplayV94(n,unit),d=x=>TRIPLET.map(k=>f(x[k])).join(' × ')+' '+unit,m=[];
 if(info.faceted){const r=info.geo.facetedSleeveV110;m.push(['折线截面 L × H',f(r.L)+' × '+f(r.H)+' '+unit],['贯穿轴向 W',f(r.W)+' '+unit],['内 / 外尺寸','未实测、未换算']);}
 else if(info.tapered){const r=info.geo.taperedTrayV93;m.push(['底部折线 / 垂直高（理想基准）',d(info.manufacturing)],['口沿折线 L × W',f(r.openingMm.L)+' × '+f(r.openingMm.W)+' '+unit],['内 / 外尺寸','未实测、未换算']);}
 else if(info.legacy){const x=info.measurement;m.push(['旧设计输入（引擎原参数）',d(x.raw)],['真实折线/裁切基准（实际面板）',d(x.basis)]);if(x.calibration.active){m.push(['内尺寸（实测样本估算）',d(x.inside)],['外尺寸（实测样本估算）',d(x.external)]);}else m.push(['成品内 / 外尺寸','未校准']);}
 else{if(info.inside)m.push(['内尺寸（模型值）',d(info.inside)]);if(info.manufacturing)m.push(['制造尺寸（工程基准）',d(info.manufacturing)]);if(info.external)m.push(['外尺寸（模型值）',d(info.external)]);}
 m.push(['刀版画板 · 含边距',f(info.artboard.L)+' × '+f(info.artboard.W)+' '+unit]);return m.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('');
}
function styles(){
 if(document.querySelector('[data-v94-structure-styles]'))return;
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./structureControlsV94.css',import.meta.url).href;link.dataset.v94StructureStyles='true';document.head.append(link);
}
export function mountStructureControlsV83(host,{editor,mode='inline',onApplied=()=>{}}){
 styles();const base=editor.getState();let draft=structuredClone(base.structure),info=dimensionsSummaryV83(draft),busy=false,frame=0,unit=structureUnitV94;
 const dialog=mode==='dialog',displayValue=k=>info.legacy&&KEYS.includes(k)?info.measurement.display[TRIPLET[KEYS.indexOf(k)]]:draft[k==='sleeveGlueV110'?'glue':k]??0,f=n=>dimensionDisplayV94(n,unit);
 const modeOptions=()=>{const modes=info.tapered||info.faceted?['manufacturing']:info.legacy?info.measurement.supportedModes:Object.keys(LABELS).filter(k=>info.imported?k==='artboard':k!=='artboard');return modes.map(k=>{const name=info.faceted?'理想折线截面 / 轴向':info.tapered?'理想底折线 / 垂直高':info.legacy?k==='manufacturing'?'实际折线基准':k==='external'?'外尺寸 · 样本估算':info.measurement.calibration.active?'内尺寸 · 样本估算':'旧设计输入 · 未校准':LABELS[k];return '<option value="'+k+'" '+(info.mode===k?'selected':'')+'>'+name+'</option>';}).join('');};
 const rows=sizeRangesV83(draft),sliderMax=r=>KEYS.includes(r.key)?Math.min(r.max,Math.max(r.min+100,Math.ceil(Math.max(Number(displayValue(r.key))||0,r.min)*3/10)*10)):r.max,normal=rows.filter(r=>KEYS.includes(r.key)||r.key==='thickness'),adv=rows.filter(r=>!normal.includes(r));
 const row=r=>'<div class="v83-dim-row" data-v83-row="'+r.key+'"><label class="v94-dim-number"><span>'+esc(r.label)+'</span><span class="v94-number-box"><input type="number" inputmode="decimal" data-size="'+r.key+'" aria-label="'+esc(r.label)+' '+unit+'" min="'+f(r.min)+'" max="'+f(r.max)+'" step="'+f(r.step)+'" value="'+f(displayValue(r.key))+'"><span data-v94-unit-suffix>'+unit+'</span></span></label><input type="range" aria-label="'+esc(r.label)+'滑杆" data-v83-range="'+r.key+'" data-v94-slider-max="'+sliderMax(r)+'" min="'+f(r.min)+'" max="'+f(sliderMax(r))+'" step="'+f(Math.max(r.step,.1))+'" value="'+f(displayValue(r.key))+'"></div>';
 const displayRange=()=>{const lim=displayFrontRangeV108(info.geo.dimensionSet);return range('displayFrontV108',lim.min,lim.max,.001,'前沿折线高度');};
 const displayVariant=draft.template==='display-tray'?'<div class="v94-structure-special v108-display-choice"><label>陈列侧壁 <select style="width:100%;min-height:44px;max-width:100%" data-v108-display-variant aria-label="陈列侧壁结构"><option value="legacy">原版高背托盘</option><option value="sloped">连续斜边 · 低前沿</option></select></label><div data-v108-front-field>'+row(displayRange())+'</div><small data-v108-display-hint></small></div>':'';
 const sleeveRanges=()=>{const t=info.manufacturing||{L:0,H:0},lim=cornerLimitsV110(t,info.geo.dimensionSet?.T||.5);return[range('sleeveCornerV110',lim.min,Math.max(lim.min,lim.max),.001,'四角退距 C'),range('sleeveGlueV110',3,Math.min(50,(t.L-2*(draft.sleeveCornerV110||0))*.85),.001,'粘口宽度')];};
 const sleeveVariant=draft.template==='four-panel-sleeve'?'<div class="v94-structure-special"><label>封套截面 <select data-v110-sleeve-variant aria-label="封套截面" style="width:100%;min-height:44px;max-width:100%"><option value="legacy">矩形 · 原版四面</option><option value="faceted">八面倒角 · 两端开口</option></select></label><div data-v110-sleeve-fields>'+sleeveRanges().map(row).join('')+'<div data-v110-section></div></div><small data-v110-sleeve-hint></small></div>':'';
 const tools=sleeveVariant+displayVariant+'<div class="v94-structure-special">'+(info.legacy?'<button type="button" data-v88-calibration>'+iconV67('settings',16)+'实测样本 / 口径校准</button><button type="button" data-v109-basis>'+iconV67('dieline',16)+'刀版尺寸核对 · 三口径</button><button type="button" data-v111-anchored>'+iconV67('dieline',16)+'带图文改尺 · 位置锚点</button><small data-v88-calibration-status></small>':'')+((windowTargetsV89(info.geo).length||draft.windowV89!=null)?'<button type="button" data-v89-window>'+iconV67('shape',16)+'物理开窗</button><small data-v89-window-status></small>':'')+'</div>';
 const advanced=info.tapered?'<details data-v83-advanced open><summary>斜壁与角胶翼</summary><div data-v83-advanced-grid>'+adv.map(row).join('')+'<small>胶翼与斜壁须满足展开无相交。口沿为理想折线，不是实测内外尺寸。</small></div></details>':adv.length?'<details data-v83-advanced><summary>翼片与裁切圆角</summary><div data-v83-advanced-grid><label><input type="checkbox" data-v83-auto '+(draft.cornerAutoV83?'checked':'')+'> 按纸厚估算建议裁切 R</label><small>建议值 1.2 × 纸厚（实际裁切曲线，不是内侧物理折弯半径）。</small>'+adv.map(row).join('')+'</div></details>':'';
 const unitPicker='<div class="v94-unit-picker" role="group" aria-label="参数显示单位"><button type="button" data-v94-unit="mm" aria-pressed="'+(unit==='mm')+'">mm</button><button type="button" data-v94-unit="in" aria-pressed="'+(unit==='in')+'">in</button></div>';
 host.classList.add('v83-structure-panel');host.dataset.v94StructureMode=mode;host.innerHTML='<div class="v83-primary-fields"><div class="v94-basis-row"><label>输入口径<select aria-label="尺寸口径" data-v83-mode>'+modeOptions()+'</select></label>'+unitPicker+'</div>'+
 normal.map(row).join('')+'<p role="status" aria-live="polite" data-v83-status></p>'+tools+advanced+
 (info.imported?'<small>自建 / 导入刀版尺寸须通过 CAD 节点编辑。此处仅调整纸厚。</small>':'')+'</div>'+
 '<div class="v83-preview-fields"><details data-v94-size-readout '+(dialog?'open':'')+'><summary>尺寸核对 <small>只读</small></summary><dl class="v83-metrics" data-v83-metrics></dl><small data-v83-actual></small><small>工程尺寸与预览需实际打样确认；图文不会自动缩放，请复核安全区。</small></details><div class="v94-structure-preview"><div data-v83-preview aria-label="尺寸调整刀版预览"></div><small>'+ (dialog?'参数草稿；应用后统一更新 2D / 3D。':'当前参数草稿；松开滑杆或确认输入后更新 2D / 3D。')+'</small></div></div><label data-v83-replace-wrap hidden><input type="checkbox" data-v83-replace> 确认替换已有 CAD 草稿（可用项目撤销恢复）</label><button type="button" class="primary" data-v94-variant="solid" data-v83-apply '+(dialog?'':'hidden')+'>应用结构尺寸</button>';
 const q=s=>host.querySelector(s),status=q('[data-v83-status]');
 if(!dialog){for(const k of ['[data-v83-advanced]','[data-v94-size-readout]']){const d=q(k);if(!d)continue;const key=draft.template+k;if(inlineDetailsV94.has(key))d.open=inlineDetailsV94.get(key);d.addEventListener('toggle',()=>{if(d.isConnected)inlineDetailsV94.set(key,d.open);});}}
 const setStatus=(t='',isError=false)=>{status.textContent=t;status.dataset.error=String(isError);};
 function refreshPreview(){
  cancelAnimationFrame(frame);frame=0;if(!host.isConnected)return;
  info=dimensionsSummaryV83(draft);host.dataset.v94Draft=String(!same(base.structure,draft));q('[data-v83-metrics]').innerHTML=metrics(info,unit);q('[data-v83-actual]').textContent=actualStatus(info);if(q('[data-v88-calibration-status]'))q('[data-v88-calibration-status]').textContent=(info.measurement.calibration.active?'已校准 · ':info.measurement.calibration.stale?'校准已失效 · ':'')+info.measurement.calibration.reason+(info.measurement.calibration.active?' 纸厚锁定。尺寸变化时，联动唛头按当前输入口径；使用外箱尺寸请选外尺寸。':'');
  const window=info.geo.physicalWindowV89;if(q('[data-v89-window-status]'))q('[data-v89-window-status]').textContent=window?.status==='valid'?'已开窗 · '+window.width+'×'+window.height+' mm · 独立图文按验证范围裁切':window?.status==='invalid'?window.reason:'主面可创建真实物理通孔。';
  const doc=draft.template==='imported'&&base.dielineV38?base.dielineV38:dielineDocumentFromStateV38({structure:draft});q('[data-v83-preview]').innerHTML=window?.status==='invalid'?'<p>'+esc(window.reason)+'</p>':proofSheet(doc,{detail:false}).svg;
 }
 function updateFields(key=null,activeInput=null){
  for(const r of [...sizeRangesV83(draft),...(draft.template==='display-tray'?[displayRange()]:[]),...(draft.template==='four-panel-sleeve'?sleeveRanges():[])]){const input=q('[data-size="'+r.key+'"]'),slider=q('[data-v83-range="'+r.key+'"]');if(!input||!slider)continue;
   const mm=Number(displayValue(r.key)||0),prevMax=Number(slider.dataset.v94SliderMax)||sliderMax(r),nextMax=KEYS.includes(r.key)?Math.min(Math.max(r.max,mm),Math.max(r.min+.1,prevMax,mm>prevMax?sliderMax(r):mm)):Math.max(r.max,mm);slider.dataset.v94SliderMax=String(nextMax);const rangeUnit=v=>String(v/(unit==='in'?25.4:1));input.min=f(r.min);slider.min=rangeUnit(r.min);input.max=f(Math.max(r.max,mm));slider.max=rangeUnit(nextMax);input.step=f(r.step);slider.step=rangeUnit(Math.max(r.step,.1));input.disabled=slider.disabled=(r.key==='cornerRadius'&&!!draft.cornerAutoV83)||(r.key==='thickness'&&info.legacy&&info.measurement.calibration.active);
   if(activeInput!==input)input.value=f(displayValue(r.key));
   if(activeInput!==slider)slider.value=rangeUnit(displayValue(r.key));
   input.setAttribute('aria-label',r.label+' '+(unit==='mm'?'毫米':'英寸'));
   if(activeInput!==input)input.removeAttribute('aria-invalid');
  }
  if(q('[data-v110-sleeve-variant]')){
   const r=info.geo.facetedSleeveV110,sel=q('[data-v110-sleeve-variant]');sel.value=r?'faceted':'legacy';q('[data-v110-sleeve-fields]').hidden=!r;
   const titles=info.faceted?['截面长 L','轴向 W','截面高 H']:['长 L','宽 W','高 H'];KEYS.forEach((k,i)=>{q('[data-v83-row="'+k+'"] label span').textContent=titles[i];});
   q('[data-v83-mode]').innerHTML=modeOptions();
   const win=q('[data-v89-window]');if(win){win.hidden=!!r;const w=q('[data-v89-window-status]');if(w)w.hidden=!!r;}
   q('[data-v110-sleeve-hint]').textContent=r?'斜面宽 '+f(r.diagonalMm)+' '+unit+' · 截面周长 '+f(r.perimeterMm)+' '+unit+'。8 条 45° 压痕；不含纸厚与胶合补偿。':'矩形适合直角内盒；八面倒角可调四角退距，以折线截面为准。两端均开口，不自动覆盖旧项目。';
   if(r){const {L,H,C}=r,S=106/Math.max(L,H),w=L*S,h=H*S,c=C*S,x=(132-w)/2,y=(122-h)/2;
    const vs=[[c,0],[w-c,0],[w,c],[w,h-c],[w-c,h],[c,h],[0,h-c],[0,c]].map(([a,b])=>(x+a)+','+(y+b)).join(' ');
    q('[data-v110-section]').innerHTML='<svg viewBox="0 0 132 122" width="132" height="96" role="img" aria-label="按当前长高和退距绘制的封套开口截面" style="display:block;max-width:100%;margin:auto"><polygon points="'+vs+'" fill="#eef3ff" stroke="#315cda" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>';
   }
  }
  if(q('[data-v108-display-variant]')){const a=info.geo.slopedDisplayV108;q('[data-v108-display-variant]').value=a?'sloped':'legacy';q('[data-v108-front-field]').hidden=!a;q('[data-v108-display-hint]').textContent=a?'前 '+f(a.front)+' / 后 '+f(a.back)+' '+unit+' · 侧沿坡度 '+fmt(a.slopeDeg)+'° · 有效胶翼深 '+f(a.glueDepth)+' '+unit+'。理想折线尺寸，须实物打样。':'选择连续斜边可调节取物口高度；原版刀线不会自动升级。';}
  host.querySelectorAll('[data-v94-unit-suffix]').forEach(e=>e.textContent=unit);
  host.querySelectorAll('[data-v94-unit]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.v94Unit===unit)));
  if(info.legacy){q('[data-v83-mode]').innerHTML=modeOptions();q('[data-v83-mode]').value=info.mode;}else q('[data-v83-mode]').value=info.imported?'artboard':draft.sizeType||info.mode;
  q('[data-v83-mode]').disabled=info.imported||(!info.legacy&&!info.exact);
  if(q('[data-v83-auto]'))q('[data-v83-auto]').checked=Boolean(draft.cornerAutoV83);
 }
 function apply(){
  if(busy)return;try{const current=editor.getState();if(!same(current.structure,base.structure))throw Error('当前结构已改变，请重新打开参数面板。');
   if(same(current.structure,draft)){onApplied();return;}const next=commitStructureDraftV83(current,draft,{replaceCad:q('[data-v83-replace]').checked});
   busy=true;editor.commitState(next);onApplied();}catch(e){busy=false;setStatus(e.message,true);if(hasEditedCadV83(editor.getState())){q('[data-v83-replace-wrap]').hidden=false;q('[data-v83-apply]').hidden=false;}}
 }
 function edit(key,value,commit=false,input=null){try{const raw=key==='sizeType'||key==='cornerAutoV83'||key==='displayVariantV108'||key==='sleeveVariantV110'?value:dimensionMmV94(value,unit);draft=editStructureV83(draft,key,raw);info=dimensionsSummaryV83(draft);input?.removeAttribute('aria-invalid');setStatus(!commit&&!dialog?'参数草稿 · 确认后应用。':'');updateFields(key,commit?null:input);cancelAnimationFrame(frame);frame=requestAnimationFrame(refreshPreview);if(commit&&!dialog)apply();}
 catch(e){input?.setAttribute('aria-invalid','true');setStatus(e.message,true);if(commit&&!dialog){updateFields();refreshPreview();setStatus('未应用：'+e.message+' 已恢复上一有效值。',true);}}}
 for(const input of host.querySelectorAll('[data-size],[data-v83-range]')){
  const key=input.dataset.size||input.dataset.v83Range;input.addEventListener('input',()=>edit(key,input.value,false,input));input.addEventListener('change',()=>edit(key,input.value,true,input));input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();draft=structuredClone(base.structure);info=dimensionsSummaryV83(draft);updateFields();refreshPreview();setStatus('已取消未应用的参数修改。');e.stopPropagation();}if(e.key==='Enter'&&input.type==='number'){e.preventDefault();input.blur();}});
 }
 for(const b of host.querySelectorAll('[data-v94-unit]'))b.onclick=()=>{const next=b.dataset.v94Unit;if(next===unit)return;if(host.querySelector('[aria-invalid=true]')){setStatus('请先更正无效参数，再切换显示单位。',true);return;}unit=structureUnitV94=next;updateFields();refreshPreview();setStatus('显示单位已切换；刀版始终以毫米保存。');};
 if(q('[data-v110-sleeve-variant]'))q('[data-v110-sleeve-variant]').onchange=e=>edit('sleeveVariantV110',e.target.value,true);
 if(q('[data-v108-display-variant]'))q('[data-v108-display-variant]').onchange=e=>edit('displayVariantV108',e.target.value,true);
 q('[data-v83-mode]').onchange=e=>edit('sizeType',e.target.value,true);
 if(q('[data-v111-anchored]'))q('[data-v111-anchored]').onclick=async()=>{if(!same(draft,base.structure)||host.querySelector('[aria-invalid=true]')){setStatus('请先应用或取消本面板的参数草稿；带图文改尺从已保存尺寸开始。',true);return;}try{const {openAnchoredResize111}=await import('./anchoredResizeUiV111.js');await openAnchoredResize111(editor,onApplied);}catch(e){setStatus(e.message,true);}};
 if(q('[data-v109-basis]'))q('[data-v109-basis]').onclick=()=>{if(hasEditedCadV83(editor.getState())||host.querySelector('[aria-invalid=true]')){setStatus('请先应用或另存已编辑的 CAD 草稿，并更正无效输入，再核对原生折线。',true);return;}try{openDimensionBasisV109({structure:draft,unit,hasArt:!!(editor.getState().elements||[]).length,onApply:next=>{draft=next;info=dimensionsSummaryV83(draft);setStatus(dialog?'已带回参数草稿，应用结构尺寸后写入项目。':'');updateFields();refreshPreview();if(!dialog)apply();}});}catch(e){setStatus(e.message,true);}};
 if(q('[data-v88-calibration]'))q('[data-v88-calibration]').onclick=()=>openLegacyCalibrationV88({structure:draft,normalized:info.geo.structure,info:info.measurement,onChange:next=>{draft=next;info=dimensionsSummaryV83(draft);setStatus('实测口径状态已更新，实际刀版保持不变。');updateFields();refreshPreview();if(mode==='inline')apply();}});
 if(q('[data-v89-window]'))q('[data-v89-window]').onclick=()=>openPhysicalWindowV89({structure:draft,onChange:next=>{draft=next;info=dimensionsSummaryV83(draft);setStatus('物理开窗结构已更新；图文不缩放，独立图文裁切与已绘出血须预检。');updateFields();refreshPreview();if(mode==='inline')apply();}});
 if(q('[data-v83-auto]'))q('[data-v83-auto]').onchange=e=>edit('cornerAutoV83',e.target.checked,true);
 q('[data-v83-apply]').onclick=()=>{if(status.dataset.error==='true'&&q('[data-v83-replace-wrap]').hidden){return;}apply();};
 updateFields();refreshPreview();
 return{getDraft:()=>structuredClone(draft),apply};
}
export function openStructureControlsV83(editor){
 const d=document.createElement('dialog');d.className='v77-dialog v83-structure-dialog';d.innerHTML='<header><div><small>STRUCTURE / 参数草稿</small><h2>画板尺寸与结构参数</h2></div><button type="button" aria-label="关闭">'+iconV67('close',20)+'</button></header><main><div data-v83-quick></div></main>';document.body.append(d);d.querySelector('header button').onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();mountStructureControlsV83(d.querySelector('[data-v83-quick]'),{editor,mode:'dialog',onApplied:()=>d.close()});return d;
}
