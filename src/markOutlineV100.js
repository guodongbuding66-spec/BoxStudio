// Explicit physical-mm outline intent for native standalone rectangles.
// An absent marker is intentionally NOT a migrated/default marker: historical
// SVG .6 mm / zero-angle PDF .6 pt remains exactly the old renderer contract.
export const MARK_OUTLINE_STROKE_SCHEMA_V100='boxstudio.mark-outline-stroke-v100';
export const MARK_OUTLINE_MIN_MM_V100=.1;
export const MARK_OUTLINE_MAX_MM_V100=3;
export const MARK_OUTLINE_DEFAULT_MM_V100=.6;
const fail=message=>{throw Object.assign(new Error(message),{code:'MARK_OUTLINE_STROKE_BLOCKED_V100'});};
const empty=v=>v===undefined||v===null||v===false||v===''||v==='none';
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const widthValid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=MARK_OUTLINE_MIN_MM_V100&&v<=MARK_OUTLINE_MAX_MM_V100&&Math.round(v*100)/100===v;
export function markOutlineEligibleV100(e){
 // Only the actual standalone native stroke-only rectangle. Reject other
 // style carriers (and semantic fields ignored by this exact renderer).
 return !!(e&&e.type==='shape'&&e.panelId==='label'&&e.group==='marks'&&
 !e.assetIdV74&&!e.patternIdV76&&!e.v61PanelFill&&!e.personalHandlingV96&&empty(e.fill)&&empty(e.fillColor)&&
 (e.opacity===undefined||e.opacity===1)&&(!e.printFinishV79||e.printFinishV79.type==='none')&&
 e.stroke===undefined&&e.strokeWidth===undefined&&e.lineWidth===undefined&&
 Number.isFinite(e.w)&&Number.isFinite(e.h)&&e.w>=4&&e.h>=4);
}
export function makeMarkOutlineStrokeV100(widthMm=MARK_OUTLINE_DEFAULT_MM_V100){
 if(!widthValid(widthMm))fail('实体矩形描边须为 0.10–3.00 mm 的有效数字，最多两位小数。');
 return Object.freeze({schema:MARK_OUTLINE_STROKE_SCHEMA_V100,widthMm});
}
export function markOutlineStrokeV100(e){
 if(!e||!Object.hasOwn(e,'outlineStrokeV100'))return null;
 const raw=e.outlineStrokeV100;
 if(!plain(raw)||Object.keys(raw).length!==2||!Object.hasOwn(raw,'schema')||!Object.hasOwn(raw,'widthMm')||raw.schema!==MARK_OUTLINE_STROKE_SCHEMA_V100||!widthValid(raw.widthMm))fail('实体矩形描边记录无效；必须是版本化的毫米笔宽。');
 if(!markOutlineEligibleV100(e))fail('实体毫米描边仅用于独立唛头原生无填充矩形；该对象或样式不支持。');
 return raw;
}
// Nonzero R18 rotation OR explicitly physical R19 outline needs full paint
// envelope safety; marker validation never short-circuits for a rotated one.
export function markHasPhysicalBoundsV100(e){const outline=markOutlineStrokeV100(e);return !!(outline||e?.r);}
