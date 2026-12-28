// Rigid rotations evaluated once from original face-local mm coordinates, never
// rounded iteratively. The source graph and original handles stay untouched.
import {repeatContextV93,repeatBoundsV93,safeRepeatCellV104,repeatObstaclesV104,repeatOverlapV104} from './repeatGridV93.js';
import {boxInkLineV105,plainFaceFontV105,checkPlainFrameV105} from './boxLegacyPrintV105.js';
import {assertPivotRasterV106} from './boxRasterV106.js';
import {solidShapePaintV87} from './solidShapePaintV87.js';
import {visualRectV82,unionV82} from './snapPlacementV82.js';
import {PATH_TYPE_V86,pathInsidePanelV86} from './artworkPathV86.js';
import {COMPOUND_TYPE_V87,compoundInsidePanelV87} from './compoundPathV87.js';
const fail=msg=>{throw Error(msg);},round=n=>Math.round(n*1e8)/1e8||0;
export const pivotNamesV104=['左上','上中','右上','左中','中心','右中','左下','下中','右下'];
export function pivotContextV104(s,g,ids,isolate=null){
 if(!g)fail('请选择纸盒印刷面。');
 const c=repeatContextV93(s,ids,{geometry:g,isolate});
 if(g.physicalWindowV89?.status==='invalid')fail('真实开窗无效；请先修正开窗。');
 if(s.hiddenGroups?.marks)fail('图文图层已隐藏。');
 if(c.source.some(e=>e.separateFinish||e.critical||e.brandMasterV86))fail('关键印刷、独立工艺、品牌母版图文不支持此变换。');
 // Refuse system fallback, externally backed imagery, derived SVG segments and
 // unverified objects. Embedded unstyled text also needs real, in-frame glyphs.
 for(const e of c.source){
  if((boxInkLineV105(s,e)||plainFaceFontV105(s,e))&&g.panelMap[c.face]?.rollSlotsV101?.length)fail('此面有真实插孔，普通图文线和旧式文字暂不开放定点旋转；请改选无插孔印刷面。');
  if(e.type==='image'){if(g.physicalWindowV89||g.panelMap[c.face]?.rollSlotsV101?.length)fail('开窗或插孔面暂不开放位图定点旋转。');assertPivotRasterV106(e);continue;}
  if(boxInkLineV105(s,e))continue;
  if(plainFaceFontV105(s,e)){checkPlainFrameV105(e,s.variables);continue;}
  if(![PATH_TYPE_V86,COMPOUND_TYPE_V87].includes(e.type)&&!(e.type==='shape'&&!e.assetIdV74&&!e.patternIdV76&&solidShapePaintV87(e.fill))&&!(e.type==='text'&&e.textStyleV76))fail('目前支持实色矩形、图文线、原生曲线、复合路径、样式文字和已载入项目字体的普通文字；另支持已嵌入的 RGB JPEG；系统字体、图标与派生素材暂不支持。');
 }
 return {...c,frame:unionV82(c.source.map(visualRectV82))};
}
export function pivotPointV104(c,{origin=4,x,y}={}){
 if(origin==='custom'){if(![x,y].every(Number.isFinite)||x<0||y<0||x>c.descriptor.w||y>c.descriptor.h)fail('轴心 X/Y 必须是面板坐标范围内的有效毫米数。');return {x,y};}
 if(!Number.isInteger(origin)||origin<0||origin>8)fail('参考点无效。');const b=c.frame;return{x:b.x+b.w*(origin%3)/2,y:b.y+b.h*Math.floor(origin/3)/2};
}
export function pivotPlanV104(c,{origin=4,x,y,angle=90,copies=0,makeId=()=>globalThis.crypto.randomUUID()}={}){
 const {state:s,geometry:g,descriptor:t,source}=c, pivot=pivotPointV104(c,{origin,x,y});
 if(!Number.isFinite(angle)||Math.abs(angle)>360||Math.abs(angle)<.001||Math.abs(angle)>=360)fail('每步角度须在 −360° 至 360° 之间且不小于 0.001°（绝对值）。');
 if(!Number.isInteger(copies)||copies<0||copies>36)fail('副本数必须为 0–36 的整数。');
 if(copies&&s.elements.length+copies*source.length>500)fail('项目最多 500 个对象。');
 if(copies&&JSON.stringify(source).length*copies>12*1024*1024)fail('新增图文超过 12 MB。');
 const sel=new Set(c.ids), obstacles=repeatObstaclesV104(s,g,t).filter(o=>copies||!sel.has(o.id)), groups=[],results=[],occ=[...obstacles],angles=new Set([0]);
 for(let i=1;i<=Math.max(1,copies);i++){
  const deg=angle*i,phase=round((deg%360+360)%360);
  if(angles.has(phase))fail('第 '+i+' 步将重合；请调整角度或副本数。');angles.add(phase);
  const a=phase*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),entries=[],bounds=[];
  for(const e of source){
   const u=e.x+e.w/2-pivot.x,v=e.y+e.h/2-pivot.y;
   const n={...e,x:round(pivot.x+cs*u-sn*v-e.w/2),y:round(pivot.y+sn*u+cs*v-e.h/2),r:round(((((e.r||0)+deg+180)%360)+360)%360-180)};
   const b=repeatBoundsV93(n,{box:true}),msg='第 '+i+' 步 · '+String(e.label||e.name||e.id).slice(0,60)+'：';
   if(!b||!safeRepeatCellV104(b,t,true)||n.type===PATH_TYPE_V86&&!pathInsidePanelV86(n,g)||n.type===COMPOUND_TYPE_V87&&!compoundInsidePanelV87(n,g))fail(msg+'超出安全区、开窗或实体边界。');
   const hit=occ.find(o=>repeatOverlapV104(b,o));if(hit)fail(msg+'与 '+(hit.name||'已有对象')+' 的占位框相交。');
   bounds.push({...b,name:'第 '+i+' 步副本'});entries.push(n);
  }
  occ.push(...bounds);groups.push(entries);results.push({index:i,angle:deg,objects:entries.map(({id,type,x,y,w,h,r})=>({id,type,x,y,w,h,r}))});
 }
 const next=structuredClone(s);let selectedIds;
 if(!copies){const updates=new Map(groups[0].map(e=>[e.id,e]));next.elements=next.elements.map(e=>updates.has(e.id)?{...e,x:updates.get(e.id).x,y:updates.get(e.id).y,r:updates.get(e.id).r}:e);selectedIds=[...c.ids];}
 else {
  const used=new Set(s.elements.flatMap(e=>[e.id,e.boxGroupV85,...(e.compoundOperandsV87||[]).map(o=>o.sourceId)]).filter(Boolean)),fresh=prefix=>{for(let i=0;i<10;i++){const id=prefix+makeId();if(/^[A-Za-z0-9_-]{1,150}$/.test(id)&&!used.has(id)){used.add(id);return id;}}fail('无法生成独立副本标识。');};
  let z=Math.max(-1,...s.elements.map((e,i)=>Number.isFinite(Number(e.zIndex))?Number(e.zIndex):i));
  for(const batch of groups){const ids=[],mapped=new Map();for(const orig of batch){const e=structuredClone(orig);e.id=fresh('pivot-art-');e.zIndex=++z;if(e.boxGroupV85){if(!mapped.has(e.boxGroupV85))mapped.set(e.boxGroupV85,fresh('grp-'));e.boxGroupV85=mapped.get(e.boxGroupV85);}if(e.compoundOperandsV87)for(const op of e.compoundOperandsV87)op.sourceId=fresh('pivot-op-');next.elements.push(e);ids.push(e.id);}selectedIds=ids;}
 }
 next.selectedId=selectedIds.includes(s.selectedId)?s.selectedId:selectedIds[0];return{state:next,selectedIds,pivot,results,count:groups.length*source.length};
}
