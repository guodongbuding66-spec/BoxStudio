// Explicit user-selected print profile export. The RGB V87 default remains
// unchanged; the CMYK path cannot silently fall back to RGB or flatten alpha.
import {renderRegisteredArtworkPdfV87} from './artworkPdfV87.js';
import {createCmykTransformV88} from './iccCmykV88.js';
import {normalizeNamedSpotAssignmentsV91} from './namedSpotInksV91.js';
import {buildSingleArtworkSvgV86,buildImposedArtworkV86,prepareArtworkFontsV86} from './imposedArtworkV86.js';
export async function artworkPdfFromSvgV88(result,options={}){
 const technicalCodesKOnly=options.technicalCodesKOnly===undefined?false:options.technicalCodesKOnly,nativeCmykTransparency=options.nativeCmykTransparency===undefined?false:options.nativeCmykTransparency;
 if(typeof nativeCmykTransparency!=='boolean')throw Object.assign(new Error('原生 CMYK 透明混合必须显式选择或取消。'),{code:'ARTWORK_CMYK_BLOCKED'});
 if(typeof technicalCodesKOnly!=='boolean')throw Object.assign(new Error('技术编码单黑必须显式选择或取消。'),{code:'ARTWORK_CMYK_BLOCKED'});
 const namedSpotAssignments=normalizeNamedSpotAssignmentsV91(options.namedSpotAssignments===undefined?[]:options.namedSpotAssignments,result?.report?.objects,{structuralSpotNames:options.structuralSpotNames});
 if(namedSpotAssignments.length&&nativeCmykTransparency)throw Object.assign(new Error('命名专色与原生透明混合不可同时启用；请只选已验证不透明 CMYK + 命名专色。'),{code:'ARTWORK_CMYK_BLOCKED'});
 const transform=await createCmykTransformV88(options);
 try{
  const native=await renderRegisteredArtworkPdfV87(result,transform,{technicalCodesKOnly,nativeCmykTransparency,namedSpotAssignments}),report={...native.report,...transform.report,
   schema:'boxstudio.native-artwork-pdf-v88',sourceSchema:native.report.sourceSchema,cmyk:true,rgb:false,
   iccProfileEmbedded:true,iccBasedColorSpace:namedSpotAssignments.length?'普通图文 4 通道 ICCBased + 用户明确命名的真实 Separation 专色（CMYK 替代色仅近似）':technicalCodesKOnly?'一般图文 4 通道 ICCBased（精确用户 ICC 字节）；原生技术编码显式 DeviceCMYK':'4 channels / ICCBased / exact chosen CMYK ICC bytes',
   colorConversionStats:{...transform.stats},maximumObservedPaintTotalInkPercent:Math.max(transform.stats.maximumObservedTotalInkPercent,native.report.technicalCodePolicy.quietZoneKnockout?100:0),colorWarnings:[...(native.report.technicalCodePolicy.objectCount?[technicalCodesKOnly?'原生条码/二维码、数字标签采用直接 DeviceCMYK 100% K，留白使用零墨四色挖空，明确关闭叠印；普通黑色与其他图文仍按 ICC 转换。须由印厂保留设备 CMYK 数值，不执行二次分色，并核验实物反差与扫码。':'条码/二维码的黑色也按 ICC 实际转换；可能是多色黑。未强制单黑替换，请印厂核验套准及实印扫码。']:[]),'最高观察 ICC 总墨量仅来自本次实际 ICC 转换的颜色、图像像素和已核验渐变采样；非纸材墨量安全上限。',...(nativeCmykTransparency?['已显式启用原生 CMYK Normal 透明合成：在目标四通道 ICC 中混合，可能不同于屏幕 RGB；须使用支持 PDF 原生透明度的印厂 RIP 打样核对。']:[]),...(namedSpotAssignments.length?['已生成独立命名专色墨版；必须由印厂配置对应实际墨色名称并核对各版及显式叠印/挖空。RGB SVG 仍为原始配准图文，CMYK 替代值仅近似，非实测专色。']:[])],imagePolicy:'已嵌入图像以原始像素尺寸解码 sRGB，LittleCMS 转为 8 位 CMYK 四通道图像，嵌入同一 ICC；不使用白底 JPEG companion，不重新采样；'+(nativeCmykTransparency?'原始精确 PNG alpha 单独保留为 8 位灰度软遮罩，不预乘或展平。':'透明像素阻断。'),
   gradientPolicy:'RGB 渐变按 sRGB 插值，通过 LittleCMS 实际采样成 16-bit PDF FunctionType 0；每段自适应中点逐通道误差 ≤0.25% 墨量，否则阻断。不以仅转换端点冒充真实渐变。'+(nativeCmykTransparency?'变化 alpha 使用独立 DeviceGray 原生软遮罩；颜色先转换再混合。':'仅允许不透明色标。'),
   transparencyPolicy:nativeCmykTransparency?'原生 ICCBased CMYK Normal 透明合成；显式隔离源版及页组，原始 PNG 软遮罩、经核验渐变透明度、对象及组透明度；不是 RGB 混合等色，不展平。轮廓及纯白矢量遮罩仍作几何剪裁，未验证特性阻断。':'仅不透明印刷图文；轮廓剪裁/纯白矢量遮罩仅作几何剪裁。对象、图像和渐变透明度或未验证混合空间明确阻断本 CMYK 转换；独立 RGB PDF 保留。',
   limitations:['真实 LittleCMS 2.16 从 sRGB 转到用户所选 CMYK 输出类 ICC，同一 ICCBased 4通道 profile 嵌入，原生 PDF 1.7；非 PDF/X，无 OutputIntent。','显式 16-bit CMYK 图元/经验证采样渐变，8-bit CMYK 原尺寸图像；非印厂实物校样、无签名或法规认证。',nativeCmykTransparency?'仅已验证 Normal 原生透明度；任意非 Normal 混合模式、复杂未验证软遮罩、局部工艺自动模拟等明确阻断。':'未经显式启用的透明混合、透明图像/渐变、局部工艺自动模拟等明确阻断；不静默改色、白底展平或回退 RGB。','所有位置、裁切及刚性拼版源于同一已验证 SVG，刀线、专色工艺独立。仅保留已设计的外延，不自动补色。','原图文 SVG 为 RGB 源稿，CMYK PDF 是按所选 ICC 的实际色彩转换；印厂须核验目标 profile、色差、墨量、纸张和实际印刷。',...(technicalCodesKOnly?native.report.technicalCodePolicy.limitations:[]),...(nativeCmykTransparency?native.report.cmykTransparencyPolicy.limitations:[]),...native.report.namedSpotPolicy.limitations]};
  return{bytes:native.bytes,report};
 }finally{transform.dispose();}
}
export async function buildSingleArtworkPdfV88(state,{doc,bleed=0,separateFinishes=false,...options}={}){
 await prepareArtworkFontsV86(state);return artworkPdfFromSvgV88(buildSingleArtworkSvgV86(state,{doc,bleed,separateFinishes}),options);
}
export async function buildImposedArtworkPdfV88(state,doc,settings,{actualBleed=0,acceptWarnings=false,separateFinishes=false,...options}={}){
 if(separateFinishes)throw Object.assign(new Error('当前拼版图文路径不支持工艺版分离。请单独交付工艺或使用明确无工艺源稿。'),{code:'ARTWORK_CMYK_BLOCKED'});
 await prepareArtworkFontsV86(state);const artwork=buildImposedArtworkV86(state,doc,settings,{actualBleed,acceptWarnings}),pdf=await artworkPdfFromSvgV88(artwork,options);return{...pdf,plan:artwork.plan};
}
