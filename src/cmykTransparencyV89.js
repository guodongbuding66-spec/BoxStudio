// PDF 1.7 native transparency policy. The source is the already-registered
// SVG. Colors are converted first by verified LittleCMS; compositing is then
// in the SAME chosen calibrated CMYK components, not sRGB. No flattening.
import {transformPointV87} from './artworkPdfGeometryV87.js';
export const newCmykTransparencyStatsV89=()=>({constantAlphaPaints:0,softMaskImages:0,softMaskGradients:0,isolatedObjectGroups:0,transparentImagePlacements:0});
export function transparencyPolicyV89(enabled,profileSha256,stats){
 return{enabled,used:enabled&&(stats.constantAlphaPaints>0||stats.softMaskImages>0||stats.softMaskGradients>0||stats.isolatedObjectGroups>0),mode:enabled?'native-icc-cmyk-normal':'opaque-only',blendSpace:enabled?'ICCBased-CMYK':null,profileSha256:enabled?profileSha256:null,sourceIsolated:enabled,pageIsolated:enabled,normalBlendOnly:true,groupKnockout:false,flattened:false,defaultCmykRemappedToProfile:enabled,...stats,
  limitations:enabled?['先将每一色值/像素真实转换到选定的 CMYK ICC，然后在同一四通道 ICCBased 混合空间按 Normal 模式合成；非 RGB 透明混合等色。','页面/每个配准源版及需要整体透明度的对象使用隔离组（I=true，K=false），原生 alpha、不透明度与软遮罩，不截图、不白底展平。','原始精确解码 8 位 PNG 使用直通（未预乘）色值及独立灰度 alpha 软遮罩；未验证浏览器透明位图路径、非 Normal 混合模式及任意复杂遮罩仍阻断。','原生渐变采用逐段 LittleCMS 采样色值与独立透明度软遮罩；颜色渐变与透明度先独立求值，再在 CMYK 中实际合成。','须用支持原生 PDF 透明度的 RIP，按所选 CMYK ICC 及目标纸材打样，保留目标设备色值；无物理印刷色差或 PDF/X 认证。']:['未显式启用时仅允许不透明印刷图文；透明对象不自动展平，不回退 RGB。']};
}
// Bounding every point of the clipped authored source in the current local
// coordinate system is conservative for an isolated group, including strokes.
// The real effective trim/face/bleed clips remain outside the group invocation.
export function isolatedLocalBoundsV89(ctx){
 const [a,b,c,d,e,f]=ctx.ctm,det=a*d-b*c;
 if(!Number.isFinite(det)||Math.abs(det)<1e-12)throw Error('透明组局部变换不可逆。');
 const inv=[d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det],r=Number(ctx.report.actualBleedMm||0)+1;
 const pts=[[-r,-r],[ctx.sourceW+r,-r],[ctx.sourceW+r,ctx.sourceH+r],[-r,ctx.sourceH+r]].map(p=>transformPointV87(inv,...p)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 if(bounds.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6))throw Error('透明组局部包围盒超出可靠输出范围。');
 return bounds;
}
