import {receiverProcessBleedV105} from './receiverProcessBleedV105.js';
import {sourceInkInventoryV104} from './sourceInkInventoryV104.js';
import {auditReceiverPdfBytesV103} from './receiverPdfBytesV103.js';
import {verifiedReceiverInkV102,assertReceiverRecordDocV102,assertReceiverRecordShapeV102} from './receiverInkV102.js';
import {verifyReceiverArtworkFilesV102} from './handoffReceiverProofV102.js';
import {dielineDocumentFromStateV38,validateDielineDocumentV38} from './dielineCadV38.js';
import {buildDielineSvgV38,buildDielinePdfV38,buildDxfV38,exportSummaryV38} from './productionExportV38.js';
import {runPreflightV38} from './preflightV38.js';
import {generateGeometry,calibrationReportV88} from './geometry.js';
import {paperAppearanceV77} from './paperMaterialsV77.js';
import {validateInsideV92} from './paperTwoSideV92.js';
import {activeProductionJob,approvalGate} from './productionJobs.js';
import {buildFinishFilesV79} from './finishExportV79.js';
import {packageShaV81,readPackageZipV81,buildProjectPackageV81} from './projectPackageV81.js';
import {zipStoredV74} from './zipStoredV74.js';
import {normalizeNamedSpotAssignmentsV91} from './namedSpotInksV91.js';
import {validateWindowBleedV91} from './windowInkV90.js';
import {verifyWindowStructuralSvgV91} from './handoffWindowProofV91.js';
import {measureDielineV84} from './impositionV84.js';

export const HANDOFF_SCHEMA_V86='boxstudio-production-handoff-v86';
export const HANDOFF_LIMIT_V86=96*1024*1024;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),HEX=/^[0-9a-f]{64}$/,safePath=/^[a-zA-Z0-9_.\-/]+$/;
const num=x=>Number.isFinite(Number(x))?Number(Number(x).toFixed(4)):null;
const clone=x=>structuredClone(x);
function stable(x,depth=0){if(depth>70)throw Error('设计数据层级过深。');if(Array.isArray(x))return x.map(v=>stable(v,depth+1));if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>[k,stable(x[k],depth+1)]));return x;}
const stableBytes=x=>enc.encode(JSON.stringify(stable(x)));
function item(severity,code,title,detail,elementId=''){return{severity,code,title,detail:String(detail??''),elementId:String(elementId??'')};}
function normalizeCheck(c){
 const code=String(c?.code||'REVIEW'),detail=String(c?.detail||c?.message||c?.code||'');let title=String(c?.title||'软件检查'),shown=detail;
 if(code==='POLYGON_OFFSET_REVIEW'){title='异形面 · 出血与安全区';const count=/^(\d+)/.exec(detail)?.[1];shown=(count?count+' 个异形面':'异形面')+'需要真实多边形/曲线偏移核对；矩形出血区不代表已验证异形外延。';}
 else if(code==='IMAGE_DPI'){title='图片有效分辨率'+(c?.entityId?' · '+c.entityId:'');}
 else if(code==='IMAGE_DPI_UNKNOWN'){title='图片有效分辨率未知';}
 else if(code==='ARTWORK_CROSSES_CREASE'){title='图文跨折线 · '+(c?.entityId||'');const count=/crosses (\d+)/.exec(detail)?.[1];shown='图文跨越'+(count?' '+count+' 条':'')+'折线，请逐面核对设计与折叠。';}
 return item(['error','warning','pass'].includes(c?.severity)?c.severity:'warning',code,title,shown,c?.elementId||c?.entityId||'');
}
export function handoffRevisionInputV86(s){return{
 projectId:s.projectId||'',projectName:s.projectName||'',structure:s.structure||{},dieline:s.dielineV38||null,
 variables:s.variables||{},elements:s.elements||[],hiddenGroups:s.hiddenGroups||{},exportOptions:s.exportOptions||{},
 customerProfileId:s.customerProfileId||'',packagingRuleProfileId:s.packagingRuleProfileId||'',markTemplateId:s.markTemplateId||'',
 customCustomerProfiles:s.customCustomerProfiles||{},customPackagingRules:s.customPackagingRules||{},customMarkTemplates:s.customMarkTemplates||{},
 // These fields may affect the design; editor selection, zoom, history and fold preview do not.
 syncDimensions:Boolean(s.syncDimensions),brandSeriesV79:s.brandSeriesV79||null,brandSystemV86:s.brandSystemV86||null,
 customMarkAssets:s.customMarkAssets||{},repairTolerance:s.repairTolerance||null
};}
export async function handoffRevisionV86(s){return packageShaV81(stableBytes(handoffRevisionInputV86(s)));}
function point(p){return [num(p?.x),num(p?.y)];}
function edgeSignature(e,nodes){
 const a=point(nodes.get(e.a)),b=point(nodes.get(e.b));
 const rev=JSON.stringify(a)>JSON.stringify(b),ends=rev?[b,a]:[a,b],type=e.curve||'line';
 if([...a,...b].some(x=>x===null))throw Error('刀版节点缺失或坐标无效。');
 let extras=[];if(type==='cubic'){extras=[point(rev?e.c2:e.c1),point(rev?e.c1:e.c2)];if(extras.flat().some(x=>x===null))throw Error('曲线控制点无效。');}
 else if(type==='arc'){extras=[num(e.arc?.rx),num(e.arc?.ry),num(e.arc?.rotation),Boolean(e.arc?.largeArc),rev?!e.arc?.sweep:!!e.arc?.sweep];if(extras.slice(0,3).some(x=>x===null))throw Error('圆弧参数无效。');}
 else if(type!=='line')throw Error('未知刀线类型。');
 return JSON.stringify([e.lineType,type,...ends,...extras]);
}
export function handoffGeometrySignatureV86(doc){
 const nodes=new Map((doc.nodes||[]).map(n=>[n.id,n]));
 const lines=(doc.edges||[]).map(e=>edgeSignature(e,nodes)).sort();
 return JSON.stringify([num(doc.width),num(doc.height),lines]);
}
function validTaperedTrayReviewV93(t){if(!t||t.schema!=='boxstudio.tapered-glue-tray-v93'||t.status!=='verified-ideal-crease-geometry'||t.basis!=='base-crease-length-width-vertical-height'||t.physicalSampleRequired!==true||t.idealMidSurface!==true||t.cutLoopCount!==1||t.creaseCount!==8)return false;const L=t.baseMm?.L,W=t.baseMm?.W,H=t.verticalHeightMm,F=t.flareMm;return[L,W,H,t.openingMm?.L,t.openingMm?.W,t.wallSlantMm,t.wallFoldAngleDeg,t.glueTabWidthMm,t.caliperMm].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0)&&typeof F==='number'&&Number.isFinite(F)&&F>=0&&Math.abs(t.openingMm.L-L-2*F)<.0001&&Math.abs(t.openingMm.W-W-2*F)<.0001&&Math.abs(t.wallSlantMm-Math.hypot(H,F))<.0001&&Math.abs(t.wallFoldAngleDeg-Math.atan2(H,F)*180/Math.PI)<.0001;}
export function handoffStructureV86(state){
 const active=dielineDocumentFromStateV38(state),current=state.dielineV38;
 const checks=[];
 if(current){try{const same=handoffGeometrySignatureV86(current)===handoffGeometrySignatureV86(active);checks.push(item(same?'pass':'error','CAD_ACTIVE_MATCH','CAD 与当前设计配准',same?'CAD 刀线与当前实际结构在同一毫米坐标。':'CAD 草稿与当前印刷设计不同，请先应用刀版并核对印刷面。'));}catch(e){checks.push(item('error','CAD_ACTIVE_MATCH','CAD 与当前设计配准',e.message));}}
 else checks.push(item('pass','CAD_ACTIVE_MATCH','CAD 与当前设计配准','从当前设计参数生成刀线，没有未应用的 CAD 草稿。'));
 const physical=active.metadata?.physicalWindowV89;
 if(state.structure?.windowV89!=null){
  if(physical?.status==='valid')checks.push(item('warning','PHYSICAL_WINDOW_V89','真实结构开窗',physical.panelId+' · '+physical.width+' × '+physical.height+' mm，圆角 R '+physical.radius+' mm。'+physical.limitations));
  else checks.push(item('error','PHYSICAL_WINDOW_V89','结构开窗未验证',physical?.reason||'当前结构开窗没有生成可核验的生产刀线。'));
 }
 const tray=active.metadata?.taperedTrayV93;if(state.structure?.template==='tapered-glue-tray'){if(validTaperedTrayReviewV93(tray))checks.push(item('warning','TAPERED_TRAY_V93','斜壁纸托 · 折线基准','底部折线 '+tray.baseMm.L+' × '+tray.baseMm.W+' mm，理想竖高 '+tray.verticalHeightMm+' mm；理想上口 '+tray.openingMm.L+' × '+tray.openingMm.W+' mm。无真实内/外尺寸补偿，实际纸厚、糊口配合及工艺必须实样核验。'));else checks.push(item('error','TAPERED_TRAY_V93_INVALID','斜壁纸托结构未验证','没有可靠的理想折线及真实切折几何记录。'));}
 if(['fefco-0427','fefco-0203'].includes(state.structure?.template)&&state.structure?.topologyRevisionV101===1)checks.push(item('warning','CORRUGATED_REVISION_V101','修订瓦楞结构 · 实样待核','刀线符合软件几何检查；压线、纸厚叠加、插舌配合、糊口强度及真实内外尺寸仍须同材质实样核验。'));
 const validation=validateDielineDocumentV38(active);for(const c of validation.issues||[])checks.push(normalizeCheck({...c,title:'结构刀线'}));
 const summary=exportSummaryV38(active);
 if(!summary.cut)checks.push(item('error','NO_CUT','结构刀线','未找到可输出的裁切线。'));
 if(!active.width||!active.height)checks.push(item('error','SHEET_DIM','展开图尺寸','展开图毫米尺寸无效。'));
 // Export only actual manufacturing line layers (not Safe/Bleed construction guides).
 const doc={...clone(active),zones:{bleed:[],safe:[],glue:[]}};
 return {active,doc,checks,summary,ok:!checks.some(c=>c.severity==='error')};
}
function paperReview(s,doc){const p=paperAppearanceV77(s.structure||{}),legacyDimensionCalibration=calibrationReportV88(s.structure||{});return{legacyDimensionCalibration,...(s.structure?.template==='fefco-0427'&&s.structure.topologyRevisionV101===1?{receiverStructureV102:{revision:1,slotCount:4,physicalSampleRequired:true}}:{}),...(doc.metadata?.physicalWindowV89?{physicalWindowV89:clone(doc.metadata.physicalWindowV89)}:{}),...(doc.metadata?.taperedTrayV93?{taperedTrayV93:clone(doc.metadata.taperedTrayV93)}:{}),boxTemplate:s.structure?.template||'',sizeType:s.structure?.sizeType||'未定义',nominalMm:{length:num(s.structure?.length),width:num(s.structure?.width),height:num(s.structure?.height)},sheetMm:{width:doc.width,height:doc.height},paper:{name:p.name||'',id:p.id||'',thicknessMm:num(s.structure?.thickness??p.thickness),flute:s.structure?.flute||p.flute||'',finish:p.finish||'',texture:p.textureV79||{},...(p.insideV92?{insideV92:clone(p.insideV92),exteriorColor:p.face,interiorColor:p.inner,appearanceIllustrativeOnly:true}:{})},bleedSettingMm:num(s.structure?.bleed),safeSettingMm:num(s.structure?.safe),printProfile:s.exportOptions?.printProfile||'generic',spotNames:s.exportOptions?.spotNames||{}};}
// The R90 artwork window policy is bound to the actual structural knife report.
function sameWindowRecordV90(a,b){return JSON.stringify(stable(a))===JSON.stringify(stable(b));}
function validWindowArtworkV90(physical,ink,bleed){
 if(!physical||physical.status!=='valid'||!ink||ink.schema!=='boxstudio.physical-window-ink-v90'||ink.status!=='verified'||ink.panelId!==physical.panelId||ink.clipRule!=='evenodd'||ink.actualBleedMm!==bleed||!Number.isFinite(bleed)||bleed<0||bleed>10)return false;
 const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<.00001;
 return ink.strictClip===true&&ink.nativeArcCount===physical.nativeArcCount&&Number.isFinite(ink.criticalContentClearanceMm)&&ink.criticalContentClearanceMm>=0&&typeof ink.clipPathD==='string'&&ink.clipPathD.length>0&&typeof ink.holePathD==='string'&&ink.holePathD.length>0&&near(ink.radiusMm,physical.radius)&&['x','y','w','h'].every(k=>near(ink.boundsMm?.[k],physical.bounds?.[k]))&&ink.knifeLoopEdgeCount===physical.nativeLineCount+physical.nativeArcCount;
}
function assertWindowHandoffV90(physical,ink,bleed,doc=null){
 if(!validWindowArtworkV90(physical,ink,bleed))throw Error('开窗图文缺少与实际刀线、请求出血及原生孔裁切一致的校验记录。');
 if(bleed===0){if(ink.bleedV91)throw Error('零出血不应声明开窗外扩记录。');return;}
 const m=doc?measureDielineV84(doc).cut:null;
 validateWindowBleedV91(physical,ink,bleed,m?{outerBoundsMm:{x:m.minX,y:m.minY,w:m.maxX-m.minX,h:m.maxY-m.minY}}:{});
 if(doc&&(ink.bleedV91.outerBleedBoundsMm.x<-.001||ink.bleedV91.outerBleedBoundsMm.y<-.001||ink.bleedV91.outerBleedBoundsMm.x+ink.bleedV91.outerBleedBoundsMm.w>doc.width+.001||ink.bleedV91.outerBleedBoundsMm.y+ink.bleedV91.outerBleedBoundsMm.h>doc.height+.001))throw Error('开窗单张外扩超出真实画板。');
}
function assertWindowSvgV91(svg,ink){
 if(!ink?.bleedV91)return;
 // The report must describe literal native source clip paths, not metadata alone.
 const items=[[ink.clipPathId,ink.clipPathD],[ink.bleedV91.outerClipId,ink.bleedV91.outerBleedPathD],[ink.bleedV91.outerRingClipId,ink.bleedV91.outerRingPathD]];
 for(const [id,path] of items){
  const q=String(svg).match(new RegExp('<clipPath\\b[^>]*\\bid="'+id+'"[^>]*>([\\s\\S]*?)<\\/clipPath>'))?.[1];
  if(!q||!q.includes('d="'+path+'"'))throw Error('开窗实际 SVG 裁切路径与出血报告不一致：'+id);
 }
}

function assertReceiverHandoffV102(s,doc,review,ink,svg,cutSvg,opts,pdfRenderer=null){
 const revised=s.structure?.template==='fefco-0427'&&s.structure.topologyRevisionV101===1;
 if(!revised){if(ink||review.receiverStructureV102)throw Error('四插孔记录与当前结构不符。');return;}
 if(opts.nativeCmykTransparency||opts.namedSpotAssignments?.length||hasFinishes(s))throw Error('0427 四插孔支持已核验 RGB/SVG 或不透明 ICC CMYK，额外工艺、专色和透明混合暂不核验。');
 const expected=verifiedReceiverInkV102(generateGeometry(s.structure),doc,{bleed:opts.actualBleed})?.report;
 if(!sameWindowRecordV90(expected,ink))throw Error('四插孔裁切报告与当前结构/净距不同。');
 assertReceiverRecordDocV102(ink,doc);verifyReceiverArtworkFilesV102(ink,cutSvg,svg,opts.actualBleed);
 if(pdfRenderer&&(!sameWindowRecordV90(pdfRenderer.receiverSlotsV102,ink)||!Number.isInteger(pdfRenderer.resources?.receiverClipOperations)||pdfRenderer.resources.receiverClipOperations<1))throw Error('四插孔原生 PDF 裁切与同源 SVG 不符。');
}
function receiverProcessMatchesV103(renderer,profile,kOnly){
 const p=renderer?.receiverProcessV103;
 if(!profile)return !p;
 return Boolean(p&&p.schema==='boxstudio.receiver-process-v103'&&p.status==='verified'&&p.mode==='opaque-icc-cmyk'&&p.profileSha256===profile.sha256&&p.slotCount===4&&p.clipRule==='evenodd'&&p.sourceClipOperations===renderer.resources?.receiverClipOperations&&p.sourceClipOperations>0&&p.printedClipOperations===p.sourceClipOperations&&p.placementCount===1&&p.actualBleedMm===renderer.receiverSlotsV102?.actualBleedMm&&sameWindowRecordV90(p.authoredBleedV105??null,receiverProcessBleedV105(renderer.receiverSlotsV102,renderer.objects,renderer.resources,1))&&p.technicalCodeMode===(kOnly?'process-k-only':'icc-converted')&&p.technicalCodeMode===renderer.technicalCodePolicy?.mode&&p.printedTechnicalObjects===renderer.technicalCodePolicy?.printedObjectCount&&p.inkFreeHolePolicy==='geometric-clip-no-paint'&&p.pdfX===false&&p.physicalPressVerified===false);
}
async function verifyReceiverPdfV103(bytes,ink,renderer,profile,kOnly){
 if(!receiverProcessMatchesV103(renderer,profile,kOnly))throw Error('四插孔 CMYK 核验策略与实际色彩报告不符。');
 return auditReceiverPdfBytesV103(bytes,ink,renderer,profile);
}
function receiverReviewValidV102(r){return r?.revision===1&&r.slotCount===4&&r.physicalSampleRequired===true;}
function hasFinishes(s){return (s.elements||[]).some(e=>!e.hidden&&e.printFinishV79?.type&&e.printFinishV79.type!=='none');}
function structuralSvg(doc,spots){return buildDielineSvgV38(doc,{includeZones:false,spotNames:spots||undefined});}
function svgInner(s){const m=/^\s*<svg\b[^>]*>([\s\S]*)<\/svg>\s*$/i.exec(s);if(!m)throw Error('图文 SVG 结构无效。');return m[1];}
export function handoffOverlayV86(artwork,structure,doc){
 const marked=svgInner(structure).replace(/stroke="black"/g,'stroke="#d22f41"').replace(/stroke-width="0.2"/g,'stroke-width="0.22"');
 const colors='<metadata>BoxStudio registration review only, not a production artwork file. Red: structural knives. Units mm.</metadata>';
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+doc.width+'mm" height="'+doc.height+'mm" viewBox="0 0 '+doc.width+' '+doc.height+'">'+colors+svgInner(artwork)+'<g id="bs86-handoff-registration-structure" opacity=".8">'+marked+'</g></svg>';
}
export const HANDOFF_ICC_LIMIT_V88=8*1024*1024;
const intentsV88=['relative','perceptual','saturation','absolute'];
const optionSet=o=>{
 const raw=Number(o?.actualBleed??0),mode=o?.mode==='structure'?'structure':'design',includeArtworkPdf=mode!=='structure'&&o?.includeArtworkPdf===true;
 if(!Number.isFinite(raw)||raw<0||raw>10)throw Error('实际图文出血必须为 0–10 mm。');
 const artworkPdfColorMode=includeArtworkPdf?(o?.artworkPdfColorMode??'rgb'):'none';
 if(!['none','rgb','cmyk'].includes(artworkPdfColorMode)||includeArtworkPdf&&artworkPdfColorMode==='none')throw Error('无效的图文 PDF 色彩模式。');
 const renderingIntent=o?.renderingIntent??'relative',blackPointCompensation=o?.blackPointCompensation===true;
 if(artworkPdfColorMode==='cmyk'&&(!intentsV88.includes(renderingIntent)||renderingIntent==='absolute'&&blackPointCompensation))throw Error('无效的 ICC 转换意图；绝对色度不能与黑点补偿同时启用。');
 if(artworkPdfColorMode==='cmyk'&&o?.technicalCodesKOnly!==undefined&&typeof o.technicalCodesKOnly!=='boolean')throw Error('条码单墨色策略必须显式开启或关闭。');
 const technicalCodesKOnly=artworkPdfColorMode==='cmyk'&&o?.technicalCodesKOnly===true;
 if(artworkPdfColorMode==='cmyk'&&o?.nativeCmykTransparency!==undefined&&typeof o.nativeCmykTransparency!=='boolean')throw Error('CMYK 原生透明策略必须显式开启或关闭。');
 const nativeCmykTransparency=artworkPdfColorMode==='cmyk'&&o?.nativeCmykTransparency===true;
 const namedSpotAssignments=normalizeNamedSpotAssignmentsV91(o?.namedSpotAssignments??[]);
 if(namedSpotAssignments.length&&(artworkPdfColorMode!=='cmyk'||nativeCmykTransparency))throw Error('具名专色仅支持不透明 ICCBased CMYK 原生图文 PDF；请清除专色配置或选择对应模式。');
 return{mode,technicalCodesKOnly,nativeCmykTransparency,namedSpotAssignments,actualBleed:mode==='structure'?0:raw,includeFinishes:mode!=='structure'&&o?.includeFinishes===true,includeArtworkPdf,artworkPdfColorMode,renderingIntent,blackPointCompensation,includeProject:o?.includeProject===true,note:String(o?.note||'').slice(0,500)};
};
async function handoffColorProfileV88(profile,opts){
 const input=profile?.bytes;
 if(!(input instanceof Uint8Array)||input.length<128||input.length>HANDOFF_ICC_LIMIT_V88)throw Error('请选择有效且不超过 8 MB 的本地印厂 CMYK ICC/ICM 文件。');
 const profileBytes=new Uint8Array(input),profileName=String(profile?.name||'output.icc').replace(/[\x00-\x1f\x7f]/g,'').split(/[\\/]/).at(-1).slice(0,160)||'output.icc';
 return{profileBytes,profileName,profileSha256:await packageShaV81(profileBytes),renderingIntent:opts.renderingIntent,blackPointCompensation:opts.blackPointCompensation};
}
function handoffColorMetaV88(result,profile){
 const r=result?.report;
 if(r?.colorSpace!=='CMYK'||r.profileSha256!==profile.profileSha256||r.profileName!==profile.profileName||r.renderingIntent!==profile.renderingIntent||r.blackPointCompensation!==profile.blackPointCompensation||r.iccBased!==true||r.pdfX!==false)throw Error('CMYK 输出报告未绑定实际 ICC、转换意图与 ICCBased 图文；禁止交接。');
 return {name:profile.profileName,sha256:profile.profileSha256,renderingIntent:profile.renderingIntent,blackPointCompensation:profile.blackPointCompensation};
}
function validHandoffColorMetaV88(c){return Boolean(c&&typeof c.name==='string'&&c.name.length>0&&c.name.length<=160&&HEX.test(c.sha256||'')&&intentsV88.includes(c.renderingIntent)&&typeof c.blackPointCompensation==='boolean'&&!(c.renderingIntent==='absolute'&&c.blackPointCompensation));}
function reportTechnicalPolicyMatchesV89(r,kOnly){
 if(typeof kOnly!=='boolean')return false;
 if(!kOnly)return (r?.technicalCodesKOnly===undefined||r.technicalCodesKOnly===false)&&(!r?.technicalCodePolicy||r.technicalCodePolicy.enabled===false&&r.technicalCodePolicy.mode==='icc-converted');
 const p=r?.technicalCodePolicy;
 return r?.technicalCodesKOnly===true&&p?.enabled===true&&p.mode==='process-k-only'&&Number.isSafeInteger(p.objectCount)&&p.objectCount>=0&&Number.isSafeInteger(p.placementCount)&&p.placementCount>=1&&p.printedObjectCount===p.objectCount*p.placementCount&&Array.isArray(p.objects)&&p.objects.length===p.objectCount&&p.overprintDisabled===(p.objectCount>0)&&p.quietZoneKnockout===(p.objectCount>0)&&(!p.objectCount||p.deviceColorSpace==='DeviceCMYK');
}
function reportTransparencyMatchesV90(r,enabled,profileSha){
 if(typeof enabled!=='boolean')return false;
 const p=r?.cmykTransparencyPolicy;
 if(!enabled)return (r?.nativeCmykTransparency===undefined||r.nativeCmykTransparency===false)&&(!p||p.enabled===false);
 return r?.nativeCmykTransparency===true&&p?.enabled===true&&p.blendSpace==='ICCBased-CMYK'&&HEX.test(profileSha||'')&&p.profileSha256===profileSha&&p.sourceIsolated===true&&p.pageIsolated===true&&p.normalBlendOnly===true&&p.mode==='native-icc-cmyk-normal'&&p.groupKnockout===false&&p.flattened===false&&p.defaultCmykRemappedToProfile===true&&['constantAlphaPaints','softMaskImages','softMaskGradients','isolatedObjectGroups','transparentImagePlacements'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)&&typeof p.used==='boolean'&&p.used===(p.constantAlphaPaints+p.softMaskImages+p.softMaskGradients+p.isolatedObjectGroups>0);
}
// Check the explicit export assignments against actual native renderer metadata, not RGB swatches.
function sortedSpotAssignmentsV91(items){return [...items].sort((a,b)=>a.objectId.localeCompare(b.objectId));}
function canonicalSpotAssignmentsV91(items){return sortedSpotAssignmentsV91(normalizeNamedSpotAssignmentsV91(items));}
function reportSpotMatchesV91(r,items){
 try{
  const wanted=canonicalSpotAssignmentsV91(items),p=r?.namedSpotPolicy;
  if(!wanted.length)return !p||p.enabled===false&&p.mode==='process-only'&&p.inkCount===0&&p.objectCount===0&&p.printedObjectCount===0&&Array.isArray(p.assignments)&&p.assignments.length===0&&Array.isArray(p.inks)&&p.inks.length===0;
  if(!p||p.enabled!==true||p.mode!=='process-plus-named-spots'||p.objectCount!==wanted.length||p.placementCount!==1||p.printedObjectCount!==p.placementCount*p.objectCount||p.alternateIsApproximate!==true||p.isolatedTransparency!==false||p.processOverprintDisabled!==true||p.opm!==0||p.sourceSvgColorMode!=='RGB-original'||!Array.isArray(p.assignments)||!Array.isArray(p.inks))return false;
  const actual=canonicalSpotAssignmentsV91(p.assignments.map(({objectId,inkName,tint,alternateCmyk,overprint})=>({objectId,inkName,tint,alternateCmyk,overprint})));
  if(!sameWindowRecordV90(actual,wanted)||!p.assignments.every(a=>typeof a.sourceType==='string'&&Number.isSafeInteger(a.paintOperations)&&a.paintOperations>=1))return false;
  const inks=new Map();for(const a of wanted){if(!inks.has(a.inkName))inks.set(a.inkName,{inkName:a.inkName,alternateCmyk:a.alternateCmyk,objectCount:0});inks.get(a.inkName).objectCount++;}
  const cmp=(a,b)=>a.inkName.localeCompare(b.inkName);
  return p.inkCount===inks.size&&sameWindowRecordV90([...inks.values()].sort(cmp),p.inks.map(({inkName,alternateCmyk,objectCount})=>({inkName,alternateCmyk,objectCount})).sort(cmp));
 }catch{return false;}
}
function reportColorMatchesV88(r,c){return validHandoffColorMetaV88(c)&&r?.colorSpace==='CMYK'&&r.profileSha256===c.sha256&&r.profileName===c.name&&r.renderingIntent===c.renderingIntent&&r.blackPointCompensation===c.blackPointCompensation&&r.iccBased===true&&r.pdfX===false;}

export async function prepareHandoffV86(source,options={},deps={}){
 const s=clone(source),opts=optionSet(options),struct=handoffStructureV86(s),checks=[...struct.checks],revision=await handoffRevisionV86(s),spots=s.exportOptions?.spotNames||undefined,review=paperReview(s,struct.active);
 if(review.paper.insideV92)checks.push(item('warning','PAPER_SIDES_V92','双面纸材外观记录','内外纸面与纸芯色、纸纹、高光及粗糙度仅为视觉预览参数，保存在当前交接报告。实际纸材、涂层、克重、纸芯构成和物理成品均须由印厂核验；不代表油墨配方。'));
 const dimension=review.legacyDimensionCalibration?.current;if(dimension){checks.push(item('warning','DIMENSION_CALIBRATION_V88','成品尺寸口径与样本',dimension.modelActive?'内外尺寸来自同工艺用户实测样本的差值估算；当前在允许范围内。折线基准来自实际面板，仍非成品实物测量。':dimension.reason+' 当前折线基准来自实际面板，不把旧输入显示为可靠成品内外尺寸。'));}
 const inkKey=k=>String(k).toLowerCase().replace(/[ _-]/g,'');
 const toolInkNames=new Set(Object.values(spots||{}).map(inkKey));
 if(opts.namedSpotAssignments.some(a=>toolInkNames.has(inkKey(a.inkName))))throw Error('具名专色与当前自定义刀线工艺名称冲突，请设置独立油墨名。');
 let artwork=null,artworkReport=null,artworkPdf=null,artworkPdfReport=null,overlay=null,plates=[],inkInventoryV104=null;
 const job=activeProductionJob(s),gate=job?approvalGate(s,job):null;
 if(job)checks.push(item(gate.ok?'pass':'warning','LOCAL_JOB_STATE','现有本地审批记录',gate.ok?'既有本地批准记录的旧指纹与当前状态匹配。本交接包本身不授予审批。':'既有审批状态未匹配：'+gate.reason+'。本交接包仅作候选核对，不是已批准生产。'));
 if(opts.mode==='design'){
  try{
   const report=runPreflightV38(s,{doc:struct.active});
   // The legacy PDF serializer has a different font, rotation, and color pipeline.
   // Never imply its passes or limitations certify the separate actual SVG/PDF renderer.
   const legacyPdfOnly=new Set(['Production PDF 字体兼容','PDF 旋转兼容','PDF/X readiness','PDF/X-4 Candidate Gate','Technical Vector Shapes']);
   checks.push(...report.checks.filter(c=>!legacyPdfOnly.has(c.title)).map(normalizeCheck));
   if(opts.includeArtworkPdf&&s.exportOptions?.pdfxMode==='candidate')checks.push(item('error','ARTWORK_PDFX_NOT_SUPPORTED','印刷图文 PDF/X 模式不支持','当前独立图文 PDF 不是 PDF/X 候选；请选择普通输出模式或由印厂转换与核验。'));
   if(!opts.includeArtworkPdf)checks.push(item('warning','ARTWORK_PDF_NOT_INCLUDED','印刷图文文件类型','实际图文为独立 SVG；本包 PDF 是结构刀线而非图文印刷 PDF，不宣称 PDF/X 或 CMYK 输出认证。'));
   // The current production-artwork path is explicit: same source geometry, zero added bleed.
   const art=deps.artwork||await import('./imposedArtworkV86.js');
   await art.prepareArtworkFontsV86(s);
   const result=art.buildSingleArtworkSvgV86(s,{doc:struct.active,bleed:opts.actualBleed,separateFinishes:opts.includeFinishes});
   artwork=result.svg;artworkReport=result.report;inkInventoryV104=sourceInkInventoryV104(artwork,artworkReport);
   if(review.receiverStructureV102){assertReceiverHandoffV102(s,struct.active,review,artworkReport?.receiverSlotsV102,artwork,structuralSvg(struct.doc,spots),opts);await (await import('./artworkPdfV87.js')).validateReceiverArtworkSourceV102(artwork,artworkReport);checks.push(item('warning','RECEIVER_ARTWORK_V102','四插孔真实图文裁切','同源四个实际刀孔，关键内容逐孔净距检测；零出血及几何允许的实绘正出血支持 RGB/SVG 或不透明 ICC CMYK，可选技术码单 K，四孔保留无墨核心且实际刀线不变。仍须印厂实样。'));}
   if(review.physicalWindowV89){
    assertWindowHandoffV90(review.physicalWindowV89,artworkReport?.physicalWindowV90,opts.actualBleed,struct.active);
    assertWindowSvgV91(artwork,artworkReport.physicalWindowV90);
    verifyWindowStructuralSvgV91(structuralSvg(struct.doc,spots),review.physicalWindowV89,artworkReport.physicalWindowV90);
    if(hasFinishes(s))throw Error('开窗项目的局部工艺尚未验证，禁止生产图文交接。');
    checks.push(item('warning','PHYSICAL_WINDOW_ARTWORK_V90','开窗真实图文裁切',opts.actualBleed?'同一刀版上的原生孔裁切、矩形外缘和内窗 '+opts.actualBleed+' mm 已绘制出血，未更改实际刀线；不存在自动补色或窗边工艺。仍须检查满版覆盖及印厂实样。':'实际刀线与印刷图文同源原生孔剪裁，零毫米出血；未通过安全净距的关键内容或窗边工艺禁止交接。实物刀模和印刷套准仍需印厂核对。'));
   }
   // Confirm our overlay cannot silently use a different artboard scale.
   const root=artwork.match(/^\s*<svg\b[^>]*>/i)?.[0]||'';
   const dim=(name)=>Number(new RegExp('\\b'+name+'="([0-9.]+)mm"').exec(root)?.[1]);
   if(Math.abs(dim('width')-struct.active.width)>.001||Math.abs(dim('height')-struct.active.height)>.001||!Number.isFinite(dim('width'))||!Number.isFinite(dim('height')))throw Error('图文 SVG 与刀版的毫米尺寸不一致。');
   overlay=handoffOverlayV86(artwork,structuralSvg(struct.doc,spots),struct.active);
   checks.push(item('pass','ARTWORK_MM_MATCH','图文与刀线文件配准','独立 SVG 共用当前设计的毫米原点与展开图尺寸。'));
   for(const w of artworkReport?.warnings||[])checks.push(normalizeCheck(typeof w==='string'?item('warning','ARTWORK_REVIEW','图文边界',w):w));
  }catch(e){artwork=null;overlay=null;inkInventoryV104=null;checks.push(item('error','ARTWORK_UNVERIFIED','实际图文输出已阻止',e.message),...(Array.isArray(e.issues)?e.issues.map(normalizeCheck):[]));}
  if(opts.includeArtworkPdf&&artwork){
   try{
    let result,colorProfile=null;
    if(opts.artworkPdfColorMode==='cmyk'){
     const profile=await handoffColorProfileV88(options.iccProfile,opts);
     const pdf=deps.artworkPdfCmyk||await import('./artworkPdfV88.js');
     result=await pdf.artworkPdfFromSvgV88({svg:artwork,report:artworkReport},{profileBytes:profile.profileBytes,profileName:profile.profileName,renderingIntent:profile.renderingIntent,blackPointCompensation:profile.blackPointCompensation,technicalCodesKOnly:opts.technicalCodesKOnly,nativeCmykTransparency:opts.nativeCmykTransparency,namedSpotAssignments:opts.namedSpotAssignments});
     if(!reportTechnicalPolicyMatchesV89(result.report,opts.technicalCodesKOnly))throw Error('图文 PDF 条码单墨色策略与所选模式不一致。');
     colorProfile=handoffColorMetaV88(result,profile);
     if(!reportTransparencyMatchesV90(result.report,opts.nativeCmykTransparency,colorProfile.sha256))throw Error('图文 PDF 的 CMYK 透明组策略或混合空间与所选 ICC 不一致。');
     if(!reportSpotMatchesV91(result.report,opts.namedSpotAssignments))throw Error('实际图文 PDF 具名专色、浓度、替代色或叠印策略与所选对象不一致。');
    }else{
     const pdf=deps.artworkPdf||await import('./artworkPdfV87.js');
     result=await pdf.artworkPdfFromSvgV87({svg:artwork,report:artworkReport});
    }
    if(!(result?.bytes instanceof Uint8Array)||!dec.decode(result.bytes.slice(0,5)).startsWith('%PDF-')||!result.report||typeof result.report!=='object')throw Error('原生图文 PDF 无有效内容。');
    if(review.physicalWindowV89){
     assertWindowHandoffV90(review.physicalWindowV89,result.report.physicalWindowV90,opts.actualBleed,struct.active);
     if(!sameWindowRecordV90(result.report.physicalWindowV90,artworkReport.physicalWindowV90))throw Error('开窗 PDF 裁切与同源 SVG 报告不一致。');
    }
    let receiverPdfBytesV103=null;
    if(review.receiverStructureV102){assertReceiverHandoffV102(s,struct.active,review,artworkReport?.receiverSlotsV102,artwork,structuralSvg(struct.doc,spots),opts,result.report);receiverPdfBytesV103=await verifyReceiverPdfV103(result.bytes,artworkReport.receiverSlotsV102,result.report,colorProfile,opts.technicalCodesKOnly);checks.push(item('pass','RECEIVER_PDF_BYTES_V103','四插孔原生 PDF 字节核验',colorProfile?'从实际 PDF xref、可绘制 Form 和嵌入 ICC 流读取原生四孔 W* 裁切及 ICC SHA-256。':'从实际 PDF xref 和可绘制 Form 读取原生四孔 W* 裁切。'));}
    artworkPdf=result.bytes;artworkPdfReport={renderer:clone(result.report),...(receiverPdfBytesV103?{receiverPdfBytesV103}:{}),sourceSvgSha256:await packageShaV81(enc.encode(artwork)),pdfSha256:await packageShaV81(artworkPdf),colorMode:opts.artworkPdfColorMode,colorProfile,technicalCodesKOnly:opts.technicalCodesKOnly,nativeCmykTransparency:opts.nativeCmykTransparency,namedSpotAssignments:opts.namedSpotAssignments};
    checks.push(item('pass','ARTWORK_PDF_GENERATED','原生图文 PDF','从本次同一实际图文 SVG 源生成独立 PDF，不混入结构刀线。'));
    if(colorProfile){
     checks.push(item('pass','ARTWORK_ICC_PROFILE_BOUND','实际 CMYK ICC 转换','使用用户指定 '+colorProfile.name+'（SHA-256 '+colorProfile.sha256+'）转换受支持的图文，ICC 与色彩模式、渲染意图绑定到交接报告。'));
     if(opts.technicalCodesKOnly)checks.push(item('warning','ARTWORK_TECHNICAL_CODES_K','条码/二维码单 K 墨色策略','已选用原生单 K 技术码策略：本次识别 '+result.report.technicalCodePolicy.objectCount+' 个技术码对象。其他黑色图片、文字和图形仍经 ICC。需印厂在同一输出条件保留 CMYK 数值与挖空，实印并核验扫码。'));
     if(opts.nativeCmykTransparency)checks.push(item('warning','ARTWORK_CMYK_TRANSPARENCY_V90','原生 CMYK 透明混合','本次显式选择原生 ICCBased CMYK 混合空间和隔离透明组，保留受支持的透明对象，不是 sRGB 混合颜色等价保证或整张位图展平。须在同一印厂设备 ICC 实际渲染、分色并打样。'));
     if(opts.namedSpotAssignments.length)checks.push(item('warning','ARTWORK_NAMED_SPOTS_V91','独立具名专色与挖空/叠印','本次指定 '+result.report.namedSpotPolicy.inkCount+' 个额外命名墨色、'+result.report.namedSpotPolicy.objectCount+' 个原生图文对象。RGB SVG 只用于配准，不是专色输出；PDF 替代色只供近似预览。须核对各个实际印版与设备设置，禁止转为过程色、并确认实物打样。'));
     for(const w of result.report?.colorWarnings||[])if(typeof w==='string'&&w.trim())checks.push(item('warning','ARTWORK_PDF_RENDERER_COLOR_WARNING','PDF 分色提醒',w));
     checks.push(item('warning','ARTWORK_PDF_COLOR_REVIEW','CMYK 图文 PDF 色彩核对','普通 ICCBased CMYK PDF 候选，非 PDF/X 或印厂色彩认证。SVG 仍为原 RGB 配准源；必须使用该印厂输出条件、实样及工艺核验。'));
    }else checks.push(item('warning','ARTWORK_PDF_COLOR_REVIEW','图文 PDF 色彩与工艺','这是保留实际图文的独立 RGB PDF 候选，非 PDF/X 认证或 CMYK 文件；须核对色彩、出血及工艺。'));
   }catch(e){artworkPdf=null;artworkPdfReport=null;checks.push(item('error','ARTWORK_PDF_BLOCKED','独立图文 PDF 已阻止',e.message));}
  }
  checks.push(item('warning','BLEED_REVIEW','印刷图文出血',opts.actualBleed?'要求保留 '+opts.actualBleed+' mm 已绘制图文外延，不代表满版覆盖或自动补色；必须核对印厂出血。':'当前独立图文输出为已确认印刷面上的真实裁切，未自动扩展全盒出血；如客户需要印刷出血、套准或专色工艺，请由印厂核验并补足。'));
  if(hasFinishes(s)){
   if(opts.includeFinishes){try{plates=await buildFinishFilesV79(s,generateGeometry(s.structure));for(const f of plates)if(!/^[A-Za-z0-9_.-]+$/.test(f.name)||f.name==='.'||f.name==='..')throw Error('工艺版文件编号含不支持的字符。');checks.push(item('warning','PROCESS_PLATES','局部工艺文件','局部工艺版按各印刷面本地毫米坐标保存；独立工艺图层并非印厂设备校准文件，确认套准后使用。'));}catch(e){plates=[];checks.push(item('error','PROCESS_PLATES_FAILED','局部工艺版生成失败',e.message));}}
   else checks.push(item('warning','PROCESS_EXCLUDED','局部工艺未包含','当前设计含局部印刷工艺，本次交接未选择独立工艺版文件。'));
  }
 }else checks.push(item('warning','STRUCTURE_ONLY','仅结构交接','该方案不校验或包含印刷图文，不能作为完整印刷工单。'));
 const dedup=[...new Map(checks.map(c=>[c.severity+'|'+c.code+'|'+c.elementId+'|'+c.detail,c])).values()];
 const errors=dedup.filter(c=>c.severity==='error'),warnings=dedup.filter(c=>c.severity==='warning');
 return {state:s,options:opts,revision,struct,review,checks:dedup,errors,warnings,ok:errors.length===0&&(opts.mode==='structure'||!!artwork),artwork,artworkReport,artworkPdf,artworkPdfReport,overlay,plates,inkInventoryV104,cutSvg:s.structure?.windowV89!=null&&struct.active.metadata?.physicalWindowV89?.status!=='valid'?null:structuralSvg(struct.doc,spots),job:{present:Boolean(job),matching:Boolean(gate?.ok),status:job?.status||null}};
}
function validateName(name){if(typeof name!=='string'||name.length>150||!safePath.test(name)||name.startsWith('/')||name.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('交接文件路径无效。');return name;}
const bytes=data=>typeof data==='string'?enc.encode(data):data instanceof Uint8Array?data:new Uint8Array(data);
async function fileRecord(name,role,data){const b=bytes(data);return{record:{path:validateName(name),role,bytes:b.length,sha256:await packageShaV81(b)},name,bytes:b};}
export async function buildHandoffV86(prepared,{acceptWarnings=false,readAsset=null}={}){
 if(!prepared?.ok||prepared.errors?.length)throw Error('存在阻断错误，禁止生成该交接包。');
 if(prepared.warnings?.length&&!acceptWarnings)throw Error('请先核对并确认所有提醒。');
 const {state:s,options:o,review,revision,struct}=prepared;
 if(await handoffRevisionV86(s)!==revision)throw Error('设计数据已改变，请重新校样。');
 if(!sameWindowRecordV90(paperReview(s,struct.active).paper,review.paper))throw Error('纸材外观记录与当前设计快照不一致。');
 if(!sameWindowRecordV90(review.receiverStructureV102??null,paperReview(s,struct.active).receiverStructureV102??null))throw Error('四插孔结构声明与当前快照不一致。');
 if(!sameWindowRecordV90(review.taperedTrayV93??null,struct.active.metadata?.taperedTrayV93??null))throw Error('斜壁纸托理想折线记录与当前结构快照不一致。');
 const files=[],paths=new Set();let total=0;
 const add=async(name,role,data)=>{if(paths.has(name))throw Error('文件重复：'+name);paths.add(name);const f=await fileRecord(name,role,data);total+=f.bytes.length;if(total>HANDOFF_LIMIT_V86)throw Error('交接文件超过96 MB，请缩小范围或不包含可编辑项目。');files.push(f);};
 const spots=s.exportOptions?.spotNames||undefined;
 await add('structure/dieline.svg','structural-svg',prepared.cutSvg);
 await add('structure/dieline.pdf','structural-pdf',buildDielinePdfV38(struct.doc,{spotNames:spots}));
 await add('structure/dieline.dxf','structural-dxf',buildDxfV38(struct.doc));
 if(o.mode==='design'){
  const inventory=sourceInkInventoryV104(prepared.artwork,prepared.artworkReport);if(!sameWindowRecordV90(inventory,prepared.inkInventoryV104))throw Error('实际图文源色清单与候选快照不一致。');
  if(review.receiverStructureV102){if(prepared.plates?.length)throw Error('四插孔图文禁止未核验的工艺版。');assertReceiverHandoffV102(s,struct.active,review,prepared.artworkReport?.receiverSlotsV102,prepared.artwork,prepared.cutSvg,o,o.includeArtworkPdf?prepared.artworkPdfReport?.renderer:null);await (await import('./artworkPdfV87.js')).validateReceiverArtworkSourceV102(prepared.artwork,prepared.artworkReport);if(o.includeArtworkPdf&&prepared.artworkPdfReport?.renderer?.resources?.receiverClipOperations!==prepared.artworkReport.objects.length)throw Error('四插孔 PDF 裁切次数与源对象不符。');}
  if(review.physicalWindowV89){
   assertWindowHandoffV90(review.physicalWindowV89,prepared.artworkReport?.physicalWindowV90,o.actualBleed,struct.active);
   assertWindowSvgV91(prepared.artwork,prepared.artworkReport.physicalWindowV90);
   verifyWindowStructuralSvgV91(prepared.cutSvg,review.physicalWindowV89,prepared.artworkReport.physicalWindowV90);
   if(prepared.plates?.length||hasFinishes(s))throw Error('开窗图文禁止未验证工艺版。');
   if(o.includeArtworkPdf&&!sameWindowRecordV90(prepared.artworkPdfReport?.renderer?.physicalWindowV90,prepared.artworkReport.physicalWindowV90))throw Error('开窗 PDF 裁切与校样不一致。');
  }
  await add('artwork/print.svg','artwork-svg',prepared.artwork);
  if(o.includeArtworkPdf){
   if(!prepared.artworkPdf||!prepared.artworkPdfReport||await packageShaV81(enc.encode(prepared.artwork))!==prepared.artworkPdfReport.sourceSvgSha256||await packageShaV81(prepared.artworkPdf)!==prepared.artworkPdfReport.pdfSha256)throw Error('所选独立图文 PDF 未通过生成检查或与校样摘要不同。');
   const p=prepared.artworkPdfReport;
   if(p.colorMode!==o.artworkPdfColorMode||o.artworkPdfColorMode==='cmyk'&&(!reportColorMatchesV88(p.renderer,p.colorProfile)||p.colorProfile.renderingIntent!==o.renderingIntent||p.colorProfile.blackPointCompensation!==o.blackPointCompensation)||o.artworkPdfColorMode==='rgb'&&p.colorProfile)throw Error('图文 PDF 的色彩模式、ICC 或意图与校样不一致。');
   if(p.technicalCodesKOnly!==o.technicalCodesKOnly||!reportTechnicalPolicyMatchesV89(p.renderer,o.technicalCodesKOnly))throw Error('图文 PDF 条码单墨色策略与校样不一致。');
   if(p.nativeCmykTransparency!==o.nativeCmykTransparency||!reportTransparencyMatchesV90(p.renderer,o.nativeCmykTransparency,p.colorProfile?.sha256))throw Error('图文 PDF 原生透明策略与校样不一致。');
   if(!sameWindowRecordV90(canonicalSpotAssignmentsV91(p.namedSpotAssignments??[]),canonicalSpotAssignmentsV91(o.namedSpotAssignments??[]))||!reportSpotMatchesV91(p.renderer,o.namedSpotAssignments??[]))throw Error('图文 PDF 具名专色与校样不一致。');
   if(review.receiverStructureV102){
    const proof=await verifyReceiverPdfV103(prepared.artworkPdf,prepared.artworkReport.receiverSlotsV102,p.renderer,p.colorProfile,o.technicalCodesKOnly);
    if(!sameWindowRecordV90(proof,p.receiverPdfBytesV103))throw Error('四插孔实际 PDF 字节核验与预检报告不符。');
   }
   await add('artwork/print.pdf','artwork-pdf',prepared.artworkPdf);
  }
  await add('proof/registration-review.svg','nonproduction-proof',prepared.overlay);
  for(const f of prepared.plates)await add('process/'+f.name,'local-face-process',f.bytes);
  if(stateHasPatterns(s))await add('credits/patterns.txt','attribution','Hero Patterns by Steve Schoger · CC BY 4.0 · https://heropatterns.com/ · https://creativecommons.org/licenses/by/4.0/');
 }
 if(o.includeProject){
  const project=await buildProjectPackageV81('box',s,readAsset||(()=>{throw Error('缺少可编辑项目附件访问。');}));
  await add('editable/project.zip','editable-project',project.bytes);
 }
 const receiverSlotsV102=o.mode==='design'&&review.receiverStructureV102?clone(prepared.artworkReport.receiverSlotsV102):null;
 const receiverProcessV103=receiverSlotsV102&&o.includeArtworkPdf?prepared.artworkPdfReport?.renderer?.receiverProcessV103:null,receiverPdfBytesV103=receiverSlotsV102&&o.includeArtworkPdf?prepared.artworkPdfReport?.receiverPdfBytesV103:null;
 const windowArtworkV90=o.mode==='design'&&review.physicalWindowV89?clone(prepared.artworkReport.physicalWindowV90):null;
 const report={schema:HANDOFF_SCHEMA_V86,mode:o.mode,...(o.mode==='design'?{inkInventoryV104:prepared.inkInventoryV104}:{}),...(windowArtworkV90?{windowArtworkV90}:{}),...(receiverSlotsV102?{receiverSlotsV102}:{}),...(receiverProcessV103?{receiverProcessV103}:{}),...(receiverPdfBytesV103?{receiverPdfBytesV103}:{}),requestedArtworkBleedMm:o.actualBleed,revision,review,checks:prepared.checks,outputArtworkReport:prepared.artworkReport||null,outputArtworkPdfV87:prepared.artworkPdfReport||null,artworkPdfColorMode:o.artworkPdfColorMode,technicalCodesKOnly:o.technicalCodesKOnly,nativeCmykTransparency:o.nativeCmykTransparency,namedSpotAssignments:o.namedSpotAssignments??[],colorProfile:prepared.artworkPdfReport?.colorProfile||null,localJob:prepared.job,notes:o.note,limits:['本文件为软件检查后的交接候选，不是印厂批准或签名。','SVG/PDF/DXF 刀版均为独立毫米刀线；叠合红色线为人工配准核对，不作为生产图文。','图文 SVG 及可选图文 PDF 只保留已绘制外延，无自动印刷出血扩展；可选 ICCBased CMYK 不等于 PDF/X 或印厂色彩认证、不保证实际色彩/纸张/折叠/扫码仪器结果。','工艺 SVG 按各印刷面本地坐标提供，须单独配准。','文件清单自校验不能证明发送者身份；请从可信渠道比对独立 SHA-256。']};
 await add('review/report.json','review-report',JSON.stringify(report,null,2));
 await add('README.txt','instructions','BoxStudio 印刷交接候选包（非正式印厂批准）\n模式：'+(o.mode==='structure'?'仅结构刀线':'实际印刷图文 + 结构')+'\n打开 review/report.json 检查当前纸材、尺寸、预检和限制。\nartwork/print.svg = 实际独立印刷图文（仅设计模式）。\n'+(receiverSlotsV102?'0427 四插孔：独立原生裁切，真实无墨核心；实际出血及安全距离见报告；零出血或几何允许的实绘正出血，可选 RGB/SVG 或不透明 ICC CMYK、技术码单 K；实际 PDF 源裁切核验。不含未验证工艺、透明及具名专色。仍需印厂套准和实样。\n':'')+(windowArtworkV90?'开窗图文：同源真实孔裁切，'+(o.actualBleed?o.actualBleed+' mm 已绘制的真实内窗/外周出血；未补色。':'零毫米出血。')+'工艺版及未经验证窗边关键内容禁止。\n':'')+(o.includeArtworkPdf?'artwork/print.pdf = 独立实际图文 '+(o.artworkPdfColorMode==='cmyk'?'ICCBased CMYK':'RGB')+' PDF 候选（非 PDF/X、印厂认证）；色彩转换和 ICC SHA-256 详见报告。\n'+(o.nativeCmykTransparency?'原生 CMYK 隔离透明组：混合空间是所选 ICC，并非 RGB 混合颜色等价保证；须印厂实样核验。\n':'')+(o.namedSpotAssignments?.length?'本次具名专色仅存在于 PDF 印刷文件；RGB SVG 不是专色软打样。请按报告核对实际各独立印版、挖空/叠印与印厂实样。\n':'')+(o.technicalCodesKOnly?'技术码单 K 策略已选；须核对独立分色、保留 CMYK 数值与实际扫码。普通图文继续使用 ICC。\n':''):'')+'structure/dieline.* = 独立结构刀线（不含出血/安全辅助线）。\nproof/registration-review.svg = 红色刀线叠合核对，不可作印刷文件。\nmanifest.json 与 manifest.sha256 用于验证。默认不暴露可编辑项目；若选取则位于 editable/project.zip。\n');
 const manifest={schema:HANDOFF_SCHEMA_V86,version:1,kind:'candidate',mode:o.mode,...(o.mode==='design'?{inkInventoryV104:prepared.inkInventoryV104}:{}),...(windowArtworkV90?{windowArtworkV90}:{}),...(receiverSlotsV102?{receiverSlotsV102}:{}),...(receiverProcessV103?{receiverProcessV103}:{}),...(receiverPdfBytesV103?{receiverPdfBytesV103}:{}),requestedArtworkBleedMm:o.actualBleed,revision,projectName:String(s.projectName||'BoxStudio').slice(0,160),review,createdAt:new Date().toISOString(),notes:o.note,files:files.map(f=>f.record),reviewCounts:{errors:0,warnings:prepared.warnings.length,confirmedWarnings:Boolean(acceptWarnings)},includesEditable:o.includeProject,includesArtworkPdf:Boolean(o.includeArtworkPdf),artworkPdfColorMode:o.artworkPdfColorMode,technicalCodesKOnly:o.technicalCodesKOnly,nativeCmykTransparency:o.nativeCmykTransparency,namedSpotAssignments:o.namedSpotAssignments??[],colorProfile:prepared.artworkPdfReport?.colorProfile||null};
 const manifestBytes=enc.encode(JSON.stringify(manifest,null,2)),hash=await packageShaV81(manifestBytes);
 const output=[...files.map(f=>({name:f.name,bytes:f.bytes})),{name:'manifest.json',bytes:manifestBytes},{name:'manifest.sha256',bytes:hash+'  manifest.json\n'}];
 const zip=zipStoredV74(output);if(zip.length>HANDOFF_LIMIT_V86)throw Error('完整 ZIP 超过96 MB，请缩小范围。');
 return{bytes:zip,manifest,manifestSha256:hash};
}
function stateHasPatterns(s){return(s.elements||[]).some(e=>!e.hidden&&e.patternIdV76);}
export async function verifyHandoffV86(input,{expectedManifestSha256='',currentRevision=''}={}){
 if(input.byteLength>HANDOFF_LIMIT_V86)throw Error('交接包超过96 MB。');
 const files=readPackageZipV81(input),manifestBytes=files.get('manifest.json'),shaFile=files.get('manifest.sha256');
 if(!manifestBytes||!shaFile||manifestBytes.length>1024*1024||shaFile.length>200)throw Error('缺少有效交接清单或摘要。');
 const hash=await packageShaV81(manifestBytes),declared=dec.decode(shaFile).trim();
 if(declared!==hash+'  manifest.json')throw Error('交接清单 SHA-256 不匹配。');
 const expect=String(expectedManifestSha256||'').trim().toLowerCase();
 if(expect&&!HEX.test(expect))throw Error('预期摘要必须为64位十六进制 SHA-256。');
 if(expect&&expect!==hash)throw Error('此交接清单与提供的独立 SHA-256 不匹配。');
 const manifest=JSON.parse(dec.decode(manifestBytes));if(manifest?.schema!==HANDOFF_SCHEMA_V86||manifest.version!==1||manifest.kind!=='candidate'||!['structure','design'].includes(manifest.mode)||!HEX.test(manifest.revision||'')||!Array.isArray(manifest.files)||manifest.files.length<4||manifest.files.length>150||typeof manifest.projectName!=='string'||manifest.projectName.length>160)throw Error('交接清单格式不支持。');
 const seen=new Set();for(const f of manifest.files){
  const path=validateName(f.path);if(['manifest.json','manifest.sha256'].includes(path)||seen.has(path)||!HEX.test(f.sha256)||!Number.isSafeInteger(f.bytes)||f.bytes<1||typeof f.role!=='string'||f.role.length>100)throw Error('交接文件清单无效。');
  seen.add(path);const b=files.get(path);if(!b||b.length!==f.bytes||await packageShaV81(b)!==f.sha256)throw Error('交接文件 SHA-256 或大小不匹配：'+path);
 }
 if(files.size!==seen.size+2)throw Error('交接 ZIP 中存在未列出的文件。');
 for(const path of ['structure/dieline.svg','structure/dieline.pdf','structure/dieline.dxf','review/report.json','README.txt'])if(!seen.has(path))throw Error('交接包缺少必要文件：'+path);
 if(manifest.mode==='design'&&(!seen.has('artwork/print.svg')||!seen.has('proof/registration-review.svg')))throw Error('设计交接缺少图文或叠合核对文件。');
 if(manifest.mode==='structure'&&(seen.has('artwork/print.svg')||seen.has('artwork/print.pdf')||seen.has('proof/registration-review.svg')))throw Error('结构交接包含未声明图文。');
 if(manifest.includesArtworkPdf!==undefined&&typeof manifest.includesArtworkPdf!=='boolean')throw Error('图文 PDF 标记无效。');
 if(Boolean(manifest.includesArtworkPdf)!==seen.has('artwork/print.pdf'))throw Error('独立图文 PDF 与交付清单不一致。');
 if(seen.has('artwork/print.pdf')&&(manifest.mode!=='design'||!dec.decode(files.get('artwork/print.pdf').slice(0,5)).startsWith('%PDF-')||manifest.files.find(f=>f.path==='artwork/print.pdf')?.role!=='artwork-pdf'))throw Error('独立图文 PDF 文件类型或角色无效。');
 if(Boolean(manifest.includesEditable)!==seen.has('editable/project.zip'))throw Error('可编辑项目标记与文件不一致。');
 const reportFile=files.get('review/report.json');if(reportFile.length>4*1024*1024)throw Error('校样报告过大。');
 const report=JSON.parse(dec.decode(reportFile));if(report?.schema!==HANDOFF_SCHEMA_V86||report.mode!==manifest.mode||report.requestedArtworkBleedMm!==manifest.requestedArtworkBleedMm||report.revision!==manifest.revision||!Array.isArray(report.checks)||report.checks.some(c=>c?.severity==='error')||JSON.stringify(stable(report.review))!==JSON.stringify(stable(manifest.review)))throw Error('校样报告与候选清单不一致。');
 if(manifest.inkInventoryV104||report.inkInventoryV104){
  if(manifest.mode!=='design')throw Error('仅结构交接不应声明图文源色清单。');
  const actual=sourceInkInventoryV104(dec.decode(files.get('artwork/print.svg')),report.outputArtworkReport);
  if(!sameWindowRecordV90(actual,manifest.inkInventoryV104)||!sameWindowRecordV90(actual,report.inkInventoryV104))throw Error('实际图文源色清单与接收文件不同。');
 }
 const tray=manifest.review?.taperedTrayV93;if(manifest.review?.boxTemplate==='tapered-glue-tray'?!validTaperedTrayReviewV93(tray):!!tray)throw Error('斜壁纸托理想折线记录与清单类型或尺寸公式不一致。');
 const paper=manifest.review?.paper;if(paper?.insideV92!==undefined){if(!sameWindowRecordV90(validateInsideV92(paper.insideV92),paper.insideV92)||paper.appearanceIllustrativeOnly!==true||!/^#[0-9a-f]{6}$/i.test(paper.exteriorColor)||!/^#[0-9a-f]{6}$/i.test(paper.interiorColor))throw Error('双面纸材外观记录无效；不得冒称物理纸材认证。');}
 if(Boolean(report.outputArtworkPdfV87)!==Boolean(manifest.includesArtworkPdf))throw Error('独立图文 PDF 报告与候选清单不一致。');
 if(manifest.includesArtworkPdf&&(report.outputArtworkPdfV87.sourceSvgSha256!==manifest.files.find(f=>f.path==='artwork/print.svg')?.sha256||report.outputArtworkPdfV87.pdfSha256!==manifest.files.find(f=>f.path==='artwork/print.pdf')?.sha256||!report.outputArtworkPdfV87.renderer))throw Error('独立图文 PDF 与实际图文校样摘要不一致。');
 // Old v86/v87 archives predate explicit colour metadata; they remain verifiable as RGB/none.
 const mode=manifest.artworkPdfColorMode??(manifest.includesArtworkPdf?'rgb':'none'),profile=manifest.colorProfile??null,pdfReport=report.outputArtworkPdfV87;
 if(!['none','rgb','cmyk'].includes(mode)||(mode!=='none')!==Boolean(manifest.includesArtworkPdf)||report.artworkPdfColorMode!==undefined&&report.artworkPdfColorMode!==mode||(pdfReport?.colorMode!==undefined&&pdfReport.colorMode!==mode)||(manifest.artworkPdfColorMode!==undefined&&pdfReport&&pdfReport.colorMode!==mode))throw Error('印刷 PDF 色彩模式标记与清单不一致。');
 if(mode==='cmyk'){
  if(!reportColorMatchesV88(pdfReport?.renderer,profile)||JSON.stringify(stable(pdfReport.colorProfile))!==JSON.stringify(stable(profile))||JSON.stringify(stable(report.colorProfile))!==JSON.stringify(stable(profile)))throw Error('ICC 摘要及 CMYK 渲染意图与候选清单不一致。');
 }else if(profile||report.colorProfile||pdfReport?.colorProfile)throw Error('非 CMYK 交接不能声明转换 ICC。');
 // Older candidates omitted the policy entirely; absence is the prior ICC behavior.
 const receiverReview=manifest.review?.receiverStructureV102,receiver=manifest.receiverSlotsV102,receiverSvg=seen.has('artwork/print.svg')?dec.decode(files.get('artwork/print.svg')):'';
 if(receiverReview&&(manifest.review?.boxTemplate!=='fefco-0427'||!receiverReviewValidV102(receiverReview)))throw Error('四插孔结构声明无效。');
 if(receiverReview&&manifest.mode==='design'){
  assertReceiverRecordShapeV102(receiver);
  if(manifest.nativeCmykTransparency||manifest.namedSpotAssignments?.length||manifest.review?.physicalWindowV89||[...seen].some(p=>p.startsWith('process/')))throw Error('四插孔图文超出实际出血及受支持色彩核验范围。');
  verifyReceiverArtworkFilesV102(receiver,dec.decode(files.get('structure/dieline.svg')),receiverSvg,manifest.requestedArtworkBleedMm);
  await (await import('./artworkPdfV87.js')).validateReceiverArtworkSourceV102(receiverSvg,report.outputArtworkReport);
  if(!sameWindowRecordV90(receiver,report.receiverSlotsV102)||!sameWindowRecordV90(receiver,report.outputArtworkReport?.receiverSlotsV102)||manifest.includesArtworkPdf&&(!sameWindowRecordV90(receiver,pdfReport?.renderer?.receiverSlotsV102)||pdfReport?.renderer?.resources?.receiverClipOperations!==report.outputArtworkReport?.objects?.length))throw Error('四插孔图文及候选清单/PDF 报告不一致。');
  if(manifest.includesArtworkPdf){
   const process=pdfReport.renderer.receiverProcessV103;
   if(!sameWindowRecordV90(process??null,manifest.receiverProcessV103??null)||!sameWindowRecordV90(process??null,report.receiverProcessV103??null))throw Error('四插孔过程色策略与清单不同。');
   const proof=await verifyReceiverPdfV103(files.get('artwork/print.pdf'),receiver,pdfReport.renderer,profile,manifest.technicalCodesKOnly??false);
   // R21 RGB packages did not yet record this independent byte-level proof.
   if(mode==='cmyk'||manifest.receiverPdfBytesV103||report.receiverPdfBytesV103||pdfReport.receiverPdfBytesV103){
    if(!sameWindowRecordV90(proof,manifest.receiverPdfBytesV103)||!sameWindowRecordV90(proof,report.receiverPdfBytesV103)||!sameWindowRecordV90(proof,pdfReport.receiverPdfBytesV103))throw Error('四插孔实际 PDF 字节校验与清单或报告不同。');
   }
  }else if(manifest.receiverProcessV103||report.receiverProcessV103||manifest.receiverPdfBytesV103||report.receiverPdfBytesV103)throw Error('四插孔 SVG 不能声称原生 PDF 核验。');
 }else if(receiver||report.receiverSlotsV102||report.outputArtworkReport?.receiverSlotsV102||pdfReport?.renderer?.receiverSlotsV102||manifest.receiverProcessV103||report.receiverProcessV103||manifest.receiverPdfBytesV103||report.receiverPdfBytesV103||pdfReport?.receiverPdfBytesV103||receiverSvg.includes('data-v102-receiver-clip'))throw Error('未声明四插孔结构，却包含四插孔生产记录。');
 const physical=manifest.review?.physicalWindowV89,windowInk=manifest.windowArtworkV90;
 if(physical&&physical.status!=='valid')throw Error('开窗结构未验证。');
 if(physical&&manifest.mode==='design'){
  assertWindowHandoffV90(physical,windowInk,manifest.requestedArtworkBleedMm);
  assertWindowSvgV91(dec.decode(files.get('artwork/print.svg')),windowInk);
  verifyWindowStructuralSvgV91(dec.decode(files.get('structure/dieline.svg')),physical,windowInk);
  if(!sameWindowRecordV90(windowInk,report.windowArtworkV90)||!sameWindowRecordV90(windowInk,report.outputArtworkReport?.physicalWindowV90)||manifest.includesArtworkPdf&&!sameWindowRecordV90(windowInk,pdfReport?.renderer?.physicalWindowV90)||[...seen].some(p=>p.startsWith('process/')))throw Error('开窗印刷裁切、结构和交接清单不一致。');
 }else if(windowInk||report.windowArtworkV90||report.outputArtworkReport?.physicalWindowV90)throw Error('未声明真实开窗图文，不应出现开窗图文裁切记录。');
 const named=canonicalSpotAssignmentsV91(manifest.namedSpotAssignments??[]);
 const key91=k=>String(k).toLowerCase().replace(/[ _-]/g,'');const declaredTools=new Set(Object.values(manifest.review?.spotNames||{}).map(key91));if(named.some(a=>declaredTools.has(key91(a.inkName))))throw Error('具名专色与交接刀线工艺名称冲突。');
 if(named.length&&(mode!=='cmyk'||manifest.nativeCmykTransparency===true)||!sameWindowRecordV90(named,canonicalSpotAssignmentsV91(report.namedSpotAssignments??[]))||!sameWindowRecordV90(named,canonicalSpotAssignmentsV91(pdfReport?.namedSpotAssignments??[]))||!reportSpotMatchesV91(pdfReport?.renderer,named))throw Error('具名专色、叠印与候选清单不一致。');
 const kOnly=manifest.technicalCodesKOnly??false;
 if(typeof kOnly!=='boolean'||kOnly&&mode!=='cmyk'||(report.technicalCodesKOnly??false)!==kOnly||(pdfReport?.technicalCodesKOnly??false)!==kOnly||!reportTechnicalPolicyMatchesV89(pdfReport?.renderer,kOnly))throw Error('条码单墨色策略与候选清单不一致。');
 const nativeTransparency=manifest.nativeCmykTransparency??false;
 if(typeof nativeTransparency!=='boolean'||nativeTransparency&&mode!=='cmyk'||(report.nativeCmykTransparency??false)!==nativeTransparency||(pdfReport?.nativeCmykTransparency??false)!==nativeTransparency||!reportTransparencyMatchesV90(pdfReport?.renderer,nativeTransparency,profile?.sha256))throw Error('原生 CMYK 透明组策略与候选清单不一致。');
 if(!manifest.reviewCounts||manifest.reviewCounts.errors!==0||manifest.reviewCounts.warnings!==report.checks.filter(c=>c?.severity==='warning').length||(manifest.reviewCounts.warnings>0&&manifest.reviewCounts.confirmedWarnings!==true))throw Error('候选交接报告的提醒确认状态不一致。');
 return {manifest,manifestSha256:hash,fileCount:seen.size,externallyMatched:Boolean(expect),currentRevisionMatch:currentRevision?currentRevision===manifest.revision:null};
}
