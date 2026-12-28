// Embedded raster images have no EXIF orientation or external source in this pivot contract.
import {normalizeImageElementV60,imageSvgFrameV106,V60_IMAGE_LIMITS} from './artworkImageV60.js';
import {isPlainRgbJpegV106} from './boxJpegV106.js';
export function assertPivotRasterV106(raw){
 const e=normalizeImageElementV60(raw),bad=()=>{throw Error('图片定点旋转仅支持已嵌入的 RGB JPEG 原图：请导入无配置的基线 RGB JPEG；透明 PNG、外部链接、带方向或色彩配置的原文件尚未验证。');};
 if(e.mime!=='image/jpeg'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(e.src)||e.src.length>V60_IMAGE_LIMITS.storedBytes*2.6||raw.svgSourceId||raw.crossPanelSourceId||raw.assetIdV74||raw.patternIdV76||Math.max(e.pixelWidth,e.pixelHeight)>V60_IMAGE_LIMITS.maxDimension)bad();
 const bytes=Uint8Array.from(atob(e.src.slice(e.src.indexOf(',')+1)),c=>c.charCodeAt(0));
 if(!isPlainRgbJpegV106(bytes,e.pixelWidth,e.pixelHeight)||!['contain','cover','stretch'].includes(raw.fit??'contain')||!Number.isFinite(raw.opacity??1)||(raw.opacity??1)<0||(raw.opacity??1)>1)bad();
 const scale=(e.fit==='contain'?Math.min:Math.max)(e.w/e.pixelWidth,e.h/e.pixelHeight);if(25.4/scale<V60_IMAGE_LIMITS.minDpi)throw Error('图片有效分辨率低于 72 DPI，请缩小物理尺寸或更换原图。');
}
export function guardLegacyRasterPdfV106(s){
 if(!s.hiddenGroups?.marks&&(s.elements||[]).some(e=>e.type==='image'&&!e.hidden&&!s.hiddenGroups?.[e.group]))throw Error('此旧版 PDF 引擎未实现位图嵌入，已阻止漏印。请使用导出页的生产 PDF 或拼版的图文 PDF。');
}
export function printImageSvgV106(raw,x,y){
 const e=normalizeImageElementV60(raw);if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(e.src))throw Error('无法导出：图片必须是项目中内嵌的 PNG、JPEG 或 WebP。');
 const frame=imageSvgFrameV106(e);return '<g transform="translate('+x+' '+y+') rotate('+e.r+' '+e.w/2+' '+e.h/2+')"><image x="'+frame.x+'" y="'+frame.y+'" width="'+frame.w+'" height="'+frame.h+'" preserveAspectRatio="'+frame.ratio+'" opacity="'+e.opacity+'" href="'+e.src+'" xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="'+e.src+'"/></g>';
}
