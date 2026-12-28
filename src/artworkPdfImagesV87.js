// Image XObjects preserve stored image sampling dimensions; no screenshot or white matte.
// Native 8-bit PNG decode uses exact channel bytes, unsupported/profiled inputs use
// browser decoding at actual pixel size (explicitly reported). Output is RGB/Gray + SMask.
import {jpegDctV106 as jpegDct} from './boxJpegV106.js';
import {zipCrcV74} from './zipStoredV74.js';
import {rasterHeaderV86} from './imposedArtworkV86.js';
import {failPdfV87} from './artworkPdfGeometryV87.js';
export const ARTWORK_PDF_PIXEL_LIMIT_V87=16_000_000;
const eq=(a,b)=>a.every((v,i)=>v===b[i]);
const ascii=(a)=>String.fromCharCode(...a);
const pngSig=[137,80,78,71,13,10,26,10];
const dataUrlBytes=src=>Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),x=>x.charCodeAt(0));
export async function transformBytesV87(data,streamType,maxBytes=96*1024*1024){
 const stream=new Blob([data]).stream().pipeThrough(streamType),reader=stream.getReader(),parts=[];let size=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();failPdfV87('图像或 PDF 解压数据超过安全上限。');}parts.push(value);}}catch(e){if(e.code==='ARTWORK_PDF_BLOCKED')throw e;failPdfV87('图像压缩数据无法校验：'+e.message);}
 const out=new Uint8Array(size);let p=0;for(const c of parts){out.set(c,p);p+=c.length;}return out;
}
export const compressPdfV87=async(data)=>{if(typeof CompressionStream==='undefined')return null;return transformBytesV87(data,new CompressionStream('deflate'));};
function parsePng(bytes){
 if(bytes.length<33||!eq(pngSig,bytes.slice(0,8)))failPdfV87('PNG 文件头无效。');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),chunks=new Map(),idat=[];let p=8,end=false,hasHeader=false;
 while(p<bytes.length){if(p+12>bytes.length)failPdfV87('PNG 文件截断。');const size=d.getUint32(p),tag=ascii(bytes.slice(p+4,p+8));if(size>bytes.length-p-12||!(/^[A-Za-z]{4}$/).test(tag))failPdfV87('PNG 文件块无效。');const data=bytes.slice(p+8,p+8+size);if(zipCrcV74(bytes.subarray(p+4,p+8+size))!==d.getUint32(p+8+size))failPdfV87('PNG 数据 CRC 校验失败。');
  if(!hasHeader&&tag!=='IHDR')failPdfV87('PNG 缺少 IHDR。');if(tag==='IHDR'){if(hasHeader||size!==13)failPdfV87('PNG IHDR 不合法。');hasHeader=true;}
  if(tag==='IDAT')idat.push(data);else if(chunks.has(tag)&&['IHDR','PLTE','tRNS','IEND','gAMA','cHRM','sRGB','iCCP'].includes(tag))failPdfV87('PNG 重复关键数据块。');else chunks.set(tag,data);
  p+=12+size;if(tag==='IEND'){if(size||p!==bytes.length)failPdfV87('PNG 文件结尾无效。');end=true;break;}
  if(!['IHDR','PLTE','IDAT','IEND'].includes(tag)&&tag[0]===tag[0].toUpperCase())failPdfV87('PNG 含未知关键块。');
 }
 if(!end||!idat.length)failPdfV87('PNG 数据块不完整。');if(chunks.has('acTL')||chunks.has('fcTL')||chunks.has('fdAT'))failPdfV87('动画 PNG 无确定印刷帧，请先导入需要印刷的静态画面。');
 const a=chunks.get('IHDR'),h=new DataView(a.buffer,a.byteOffset,a.byteLength),w=h.getUint32(0),height=h.getUint32(4);if(!w||!height||w*height>ARTWORK_PDF_PIXEL_LIMIT_V87||a[10]!==0||a[11]!==0||![0,1].includes(a[12]))failPdfV87('PNG 尺寸或压缩方式不支持。');
 const c=chunks.get('gAMA'),gamma=c?.length===4?new DataView(c.buffer,c.byteOffset,c.byteLength).getUint32(0):null,profile=chunks.has('iCCP')||(!chunks.has('sRGB')&&(gamma!==null&&Math.abs(gamma-45455)>25||chunks.has('cHRM')));
 return{width:w,height,depth:a[8],type:a[9],interlaced:a[12]===1,chunks,idat,profile};
}
const paeth=(a,b,c)=>{const p=a+b-c,x=Math.abs(p-a),y=Math.abs(p-b),z=Math.abs(p-c);return x<=y&&x<=z?a:y<=z?b:c;};
async function pngPixels(parsed){
 const {width:w,height:h,depth,type,idat,chunks}=parsed,channels=({0:1,2:3,3:1,4:2,6:4})[type];if(!channels||depth!==8||parsed.interlaced||parsed.profile)return null;
 if(typeof DecompressionStream==='undefined')return null;
 const payload=new Uint8Array(idat.reduce((n,a)=>n+a.length,0));let cursor=0;for(const a of idat){payload.set(a,cursor);cursor+=a.length;}
 const row=w*channels,expect=(row+1)*h,filtered=await transformBytesV87(payload,new DecompressionStream('deflate'),expect);if(filtered.length!==expect)failPdfV87('PNG 解码后像素行长度不一致。');
 const decoded=new Uint8Array(row*h);for(let y=0;y<h;y++){const filter=filtered[y*(row+1)],src=y*(row+1)+1,dest=y*row;if(filter>4)failPdfV87('PNG 像素滤波方式不支持。');for(let i=0;i<row;i++){const left=i>=channels?decoded[dest+i-channels]:0,up=y?decoded[dest+i-row]:0,corner=y&&i>=channels?decoded[dest+i-row-channels]:0;decoded[dest+i]=(filtered[src+i]+(filter===1?left:filter===2?up:filter===3?Math.floor((left+up)/2):filter===4?paeth(left,up,corner):0))&255;}}
 const palette=chunks.get('PLTE'),trns=chunks.get('tRNS'),trView=trns&&new DataView(trns.buffer,trns.byteOffset,trns.byteLength);if(type===3&&(!palette||!palette.length||palette.length%3!==0||palette.length>768||trns&&trns.length>palette.length/3))failPdfV87('PNG 调色板无效。');if(trns&&((type===0&&trns.length!==2)||(type===2&&trns.length!==6)||[4,6].includes(type)))failPdfV87('PNG 透明色数据不支持。');
 const rgb=new Uint8Array(w*h*3),alpha=new Uint8Array(w*h);let transparent=false;
 for(let i=0;i<w*h;i++){
  const k=i*channels;let r,g,b,a=255;
  if(type===0||type===4){r=g=b=decoded[k];if(type===4)a=decoded[k+1];else if(trView&&r===trView.getUint16(0))a=0;}
  else if(type===3){const p=decoded[k];if(p>=palette.length/3)failPdfV87('PNG 调色板索引越界。');r=palette[p*3];g=palette[p*3+1];b=palette[p*3+2];a=trns?.[p]??255;}
  else{r=decoded[k];g=decoded[k+1];b=decoded[k+2];if(type===6)a=decoded[k+3];else if(trView&&r===trView.getUint16(0)&&g===trView.getUint16(2)&&b===trView.getUint16(4))a=0;}
  rgb[i*3]=r;rgb[i*3+1]=g;rgb[i*3+2]=b;alpha[i]=a;if(a!==255)transparent=true;
 }return{width:w,height:h,rgb,alpha:transparent?alpha:null,mode:'png-exact-8bit'};
}
// JPEG direct DCT storage is restricted to common 8-bit JFIF Gray/YCbCr files
// without ICC, Exif, unusual color encoding, or orientation metadata. Otherwise
// browser decode at exact dimensions avoids mismatched orientation/color profiles.
async function browserPixels(src,header){
 if(typeof createImageBitmap==='undefined'||typeof document==='undefined')failPdfV87('该图像需要浏览器以原像素尺寸解码，当前环境无法可靠输出。');
 let bmp;try{bmp=await createImageBitmap(new Blob([dataUrlBytes(src)],{type:header.mime}),{colorSpaceConversion:'default',premultiplyAlpha:'none',imageOrientation:'from-image'});if(bmp.width!==header.width||bmp.height!==header.height)failPdfV87('图像方向或像素尺寸与项目不一致，需重新导入图片。');const canvas=document.createElement('canvas');canvas.width=bmp.width;canvas.height=bmp.height;const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true,colorSpace:'srgb'});if(!ctx)failPdfV87('无法在原像素尺寸解码图像。');ctx.globalCompositeOperation='copy';ctx.drawImage(bmp,0,0);const rgba=ctx.getImageData(0,0,bmp.width,bmp.height).data,count=bmp.width*bmp.height,rgb=new Uint8Array(count*3),alpha=new Uint8Array(count);let transparent=false;for(let i=0;i<count;i++){rgb[i*3]=rgba[i*4];rgb[i*3+1]=rgba[i*4+1];rgb[i*3+2]=rgba[i*4+2];alpha[i]=rgba[i*4+3];if(alpha[i]!==255)transparent=true;}canvas.width=canvas.height=1;return{width:bmp.width,height:bmp.height,rgb,alpha:transparent?alpha:null,mode:'browser-decoded-rgb-same-dimensions'};}catch(e){if(e.code==='ARTWORK_PDF_BLOCKED')throw e;failPdfV87('不能可靠解码图像：'+e.message);}finally{bmp?.close();}
}
export async function decodePdfImageV87(src,{forceRgb=false}={}){
 const header=rasterHeaderV86(src),bytes=dataUrlBytes(src),{width,height}=header;if(width*height>ARTWORK_PDF_PIXEL_LIMIT_V87)failPdfV87('单张图像超过 1600 万像素 PDF 限制。');
 if(header.mime==='image/webp'&&ascii(bytes.subarray(12,16))==='VP8X'&&(bytes[20]&2))failPdfV87('动画 WebP 无确定印刷帧，请先导入需要印刷的静态画面。');
 let image;if(header.mime==='image/png'){const png=parsePng(bytes);if(width!==png.width||height!==png.height)failPdfV87('PNG 图像尺寸不一致。');image=await pngPixels(png);}else if(header.mime==='image/jpeg'&&!forceRgb)image=jpegDct(bytes,width,height);
 if(image?.dct&&typeof document!=='undefined'&&typeof createImageBitmap!=='undefined'){let decoded;try{decoded=await createImageBitmap(new Blob([bytes],{type:header.mime}),{imageOrientation:'from-image',premultiplyAlpha:'none',colorSpaceConversion:'default'});if(decoded.width!==width||decoded.height!==height)failPdfV87('JPEG 解码尺寸与存储图元不一致。');}catch(e){if(e.code==='ARTWORK_PDF_BLOCKED')throw e;failPdfV87('JPEG 原始图像解码校验失败。');}finally{decoded?.close();}}
 if(!image)image=await browserPixels(src,header);return{...image,sourceMime:header.mime,storedBytes:bytes.length};
}
