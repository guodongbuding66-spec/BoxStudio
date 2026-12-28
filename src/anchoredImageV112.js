// This gate applies only to the optional anchor workflow, never to opening an older document.
import {assertPivotRasterV106} from './boxRasterV106.js';
import {dataUrlByteSizeV60,V60_IMAGE_LIMITS} from './artworkImageV60.js';
export const imageFields112='src,mime,fit,opacity,pixelWidth,pixelHeight,assetBytes,originalPixelWidth,originalPixelHeight,originalBytes,pdfSrc,pdfBytes,pdfMatte,pdfTransparencyFlattened';
export function fixedImageDpi112(e){
 const scale=(e.fit==='contain'?Math.min:Math.max)(e.w/e.pixelWidth,e.h/e.pixelHeight);
 return 25.4/scale;
}
const verified112=new WeakMap();
export function checkAnchoredImage112(e){
 const fail=msg=>{throw Error(e.id+'：'+msg);};
 if(e.mime!=='image/jpeg'||typeof e.src!=='string'||!Number.isInteger(e.pixelWidth)||!Number.isInteger(e.pixelHeight)||e.pixelWidth<1||e.pixelHeight<1||!['contain','cover','stretch'].includes(e.fit)||e.opacity!==1||e.pdfSrc||e.pdfBytes||e.pdfTransparencyFlattened)fail('仅支持不透明、无伴随图的嵌入式基线 RGB JPEG。');
 const n=dataUrlByteSizeV60(e.src);if(n<8||n>V60_IMAGE_LIMITS.storedBytes||e.assetBytes!==undefined&&e.assetBytes!==n)fail('图片数据大小不匹配或超过单图 1500 KiB 限制。');
 // Numeric nudges reuse the verified input buffer; compare every field read by the JPEG gate.
 const key=[e.src,e.pixelWidth,e.pixelHeight,e.w,e.h,e.fit];const prev=verified112.get(e);if(prev&&prev.every((v,i)=>v===key[i]))return n;
 try{assertPivotRasterV106(e);}catch{fail('图片需为无 EXIF、ICC 的基线 RGB JPEG，最长边 1600 px，当前适配下至少 72 DPI。');}
 verified112.set(e,key);return n;
}
export async function decodeAnchoredImages112(elements){
 await Promise.all(elements.filter(e=>e.type==='image').map(async e=>{
  const image=new Image();image.src=e.src;
  try{await image.decode();if(image.naturalWidth!==e.pixelWidth||image.naturalHeight!==e.pixelHeight)throw Error();}
  catch{throw Error(e.id+'：无法按项目记录的像素尺寸解码图片，未修改项目。');}
 }));
}
