// Real, local LCMS 2.16 ICC transform. No algebraic RGB->CMYK fallback.
// User-supplied ICC bytes live only for this export, with SHA-256 provenance.
export const MAX_PRINT_ICC_BYTES_V88=8*1024*1024;
export const CMYK_WASM_SHA256_V88='dbcbee3fb3a49459a60bb6b29d6ab25fe7c219b0cc0c2b9579c0cc78f7390ddd';
export const CMYK_INTENTS_V88=Object.freeze({perceptual:0,relative:1,saturation:2,absolute:3});
const aliases=Object.freeze({'relative-colorimetric':'relative','absolute-colorimetric':'absolute'});
const renderTag=Object.freeze({perceptual:'B2A0',relative:'B2A1',saturation:'B2A2',absolute:'B2A1'});
const u16=65535,block=(message)=>{throw Object.assign(new Error(message),{code:'ARTWORK_CMYK_BLOCKED'});};
const byteCopy=b=>b instanceof Uint8Array?new Uint8Array(b):b instanceof ArrayBuffer?new Uint8Array(b.slice(0)):ArrayBuffer.isView(b)?new Uint8Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)):block('请选择有效 CMYK ICC 文件。');
const ascii=(b,i,n)=>String.fromCharCode(...b.subarray(i,i+n));
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('');
const nameFor=n=>String(n||'output.icc').split(/[\\/]/).at(-1).replace(/[\x00-\x1f\x7f]/g,'').slice(0,180)||'output.icc';
export function normalizeCmykIntentV88(intent='relative'){
 const key=aliases[intent]||intent;if(!Object.hasOwn(CMYK_INTENTS_V88,key))block('不支持的 ICC 渲染意图。');return key;
}
export async function validateCmykProfileV88(profileBytes,profileName='output.icc',renderingIntent='relative'){
 const bytes=byteCopy(profileBytes),intent=normalizeCmykIntentV88(renderingIntent);
 if(bytes.length<132||bytes.length>MAX_PRINT_ICC_BYTES_V88)block('ICC 文件大小必须为 132 字节至 8 MB。');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),len=v.getUint32(0);
 if(len!==bytes.length||ascii(bytes,36,4)!=='acsp')block('ICC 文件签名或声明大小不正确。');
 const deviceClass=ascii(bytes,12,4),space=ascii(bytes,16,4),pcs=ascii(bytes,20,4),major=bytes[8];
 if(deviceClass!=='prtr'||space!=='CMYK'||!['Lab ','XYZ '].includes(pcs)||![2,4].includes(major))block('请选择 ICC v2/v4 CMYK 印刷输出类（prtr）profile；不接受 RGB、显示器、设备链接、抽象 profile。');
 const count=v.getUint32(128),tags=new Map(),ranges=[];
 if(count<1||count>512||132+12*count>len)block('ICC 标签目录无效或数量过多。');
 for(let i=0;i<count;i++){
  const a=132+i*12,key=ascii(bytes,a,4),off=v.getUint32(a+4),size=v.getUint32(a+8);
  if(!/^[\x20-\x7e]{4}$/.test(key)||tags.has(key)||off%4||off<132+count*12||size<8||off+size>len)block('ICC 标签目录中有无效或重复的条目。');
  for(const t of ranges){if(off<t.off+t.size&&off+size>t.off&&(off!==t.off||size!==t.size))block('ICC 标签内容不正常重叠。');}
  const type=ascii(bytes,off,4);tags.set(key,{type,off,size});ranges.push({off,size});
 }
 const selected=renderTag[intent],target=tags.get(selected),input=tags.get('A2B0'),check=(tag,role,inputCh,outputCh)=>{
  const directionType=role==='A2B0'?'mAB ':'mBA ';
  if(!tag||!['mft1','mft2',directionType].includes(tag.type)||tag.size<12||bytes[tag.off+8]!==inputCh||bytes[tag.off+9]!==outputCh)block('ICC 缺少可核验的 '+role+' '+inputCh+'→'+outputCh+' LUT；本路径不隐式替换 profile 或意图。');
  // Bound ICC LUT table dimensions before handing untrusted profile bytes to
  // the sandboxed native engine. Complex curve parsing remains LittleCMS.
  if(tag.type==='mft1'||tag.type==='mft2'){
   const grid=bytes[tag.off+10],wide=tag.type==='mft2',head=wide?52:48;
   if(tag.size<head||grid<2)block('ICC LUT 数据表不完整。');
   const i=wide?v.getUint16(tag.off+48):256,o=wide?v.getUint16(tag.off+50):256,
    need=head+(wide?2:1)*(inputCh*i+grid**inputCh*outputCh+outputCh*o);
   if(i<2||o<2||!Number.isSafeInteger(need)||need>tag.size)block('ICC LUT 数据表尺寸越界。');
  }else{
   if(tag.size<32)block('ICC 多阶段 LUT 头不完整。');
   for(const pos of [12,16,20,24,28]){const at=v.getUint32(tag.off+pos);if(at&&(at<32||at%4||at>=tag.size))block('ICC 多阶段 LUT 偏移越界。');}
   const clut=v.getUint32(tag.off+24);if(!clut||clut+20>tag.size)block('ICC 多通道 LUT 缺少完整 CLUT。');
   const grid=[...bytes.subarray(tag.off+clut,tag.off+clut+inputCh)],precision=bytes[tag.off+clut+16],need=clut+20+grid.reduce((a,b)=>a*b,1)*outputCh*precision;
   if(grid.some(x=>x<2)||![1,2].includes(precision)||!Number.isSafeInteger(need)||need>tag.size)block('ICC 多阶段 CLUT 数据表尺寸越界。');
  }
 };
 check(tags.get('B2A0'),'B2A0',3,4);check(input,'A2B0',4,3);check(target,selected,3,4);
 return{bytes,name:nameFor(profileName),profileSha256:await sha(bytes),deviceClass,colorSpace:'CMYK',pcs:pcs.trim(),iccVersion:[major,bytes[9]>>4,bytes[9]&15].join('.'),renderingIntent:intent,selectedLut:selected,selectedLutType:target.type,tagCount:count};
}
let vendorBytesPromise;
async function getVerifiedWasm(){
 if(vendorBytesPromise)return vendorBytesPromise;
 vendorBytesPromise=(async()=>{
  const url=new URL('../vendor/lcms-wasm-1.0.5/lcms.wasm',import.meta.url);let b;
  if(typeof process==='object'&&process.versions?.node&&typeof document==='undefined'){const {readFile}=await import('node:fs/promises');b=new Uint8Array(await readFile(url));}
  else{const response=await fetch(url,{credentials:'same-origin'});if(!response.ok)block('本地 LittleCMS 转换模块无法载入。');b=new Uint8Array(await response.arrayBuffer());}
  if(await sha(b)!==CMYK_WASM_SHA256_V88)block('LittleCMS 转换模块完整性校验失败。');return b;
 })().catch(e=>{vendorBytesPromise=null;throw e;});return vendorBytesPromise;
}
const normalized=(rgb)=>{if(!Array.isArray(rgb)||rgb.length!==3||rgb.some(v=>!Number.isFinite(v)||v<0||v>1))block('无效的 sRGB 颜色值。');return rgb;};
// Identify live local transforms at the boundary of the four-receiver production path.
const localActiveTransformsV103=new WeakMap();
export async function genuineLocalTransformV103(value){
 const expected=localActiveTransformsV103.get(value);
 return !!expected&&value.report.profileSha256===expected&&await sha(value.profileBytes)===expected;
}
export async function createCmykTransformV88({profileBytes,profileName,renderingIntent='relative',blackPointCompensation=false}={}){
 const profile=await validateCmykProfileV88(profileBytes,profileName,renderingIntent),intent=profile.renderingIntent,bpc=blackPointCompensation;
 if(typeof bpc!=='boolean'||intent==='absolute'&&bpc)block('绝对色度模式不支持开启黑点补偿；请明确选择。');
 const lib=await import('../vendor/lcms-wasm-1.0.5/lcms.js');
 const {instantiate,TYPE_RGB_8,TYPE_RGB_16,TYPE_CMYK_8,TYPE_CMYK_16,cmsFLAGS_NOOPTIMIZE,cmsFLAGS_BLACKPOINTCOMPENSATION,LCMS_VERSION}=lib;
 if(LCMS_VERSION!==2160)block('LittleCMS 版本不匹配。');
 let runtime;try{runtime=await instantiate({wasmBinary:await getVerifiedWasm(),print:()=>{},printErr:()=>{}});}catch(e){block('LittleCMS WebAssembly 初始化失败：'+e.message);}
 // Retain the in-memory profile byte block until all handles are disposed.
 const {bytes}=profile,flags=cmsFLAGS_NOOPTIMIZE|(bpc?cmsFLAGS_BLACKPOINTCOMPENSATION:0),intentNumber=CMYK_INTENTS_V88[intent],
  cache=new Map(),stats={vectorColors:0,convertedImagePixels:0,gradientFunctions:0,gradientSamples:0,maxGradientInterpolationErrorInkPct:0,maximumObservedTotalInkPercent:0};
 let p=0,source=0,target=0,t16=0,t8=0,back=0,closed=false;
 let transform=null;const dispose=()=>{if(closed)return;closed=true;if(transform)localActiveTransformsV103.delete(transform);for(const t of [back,t8,t16])if(t)runtime._cmsDeleteTransform(t);for(const h of [target,source])if(h)runtime._cmsCloseProfile(h);if(p){runtime.HEAPU8.fill(0,p,p+bytes.length);runtime._free(p);}cache.clear();};
 const convert=(handle,input,Input,Output,channelsIn=3,channelsOut=4)=>{
  if(closed||!handle||!(input instanceof Input)||!input.length||input.length%channelsIn!==0)block('ICC 变换上下文或像素数组无效。');
  const count=input.length/channelsIn,len=count*channelsOut;let a=0,b=0;
  try{
   a=runtime._malloc(input.byteLength);b=runtime._malloc(len*Output.BYTES_PER_ELEMENT);if(!a||!b)block('LittleCMS 像素缓冲区内存不足。');
   new Input(runtime.HEAPU8.buffer,a,input.length).set(input);
   runtime._cmsDoTransform(handle,a,b,count);
   return new Output(runtime.HEAPU8.buffer,b,len).slice();
  }finally{if(a){runtime.HEAPU8.fill(0,a,a+input.byteLength);runtime._free(a);}if(b){runtime.HEAPU8.fill(0,b,b+len*Output.BYTES_PER_ELEMENT);runtime._free(b);}}
 };
 const tac=(b,n)=>{let max=0;for(let i=0;i<b.length;i+=4)max=Math.max(max,b[i]+b[i+1]+b[i+2]+b[i+3]);stats.maximumObservedTotalInkPercent=Math.max(stats.maximumObservedTotalInkPercent,100*max/n);};
 const rgb16=arr=>convert(t16,arr,Uint16Array,Uint16Array);
 try{
  p=runtime._malloc(bytes.length);if(!p)block('ICC profile 内存不足。');runtime.HEAPU8.set(bytes,p);
  source=runtime._cmsCreate_sRGBProfile();target=runtime._cmsOpenProfileFromMem(p,bytes.length);if(!source||!target||runtime.cmsGetColorSpaceASCII(target)!=='CMYK'||runtime.cmsGetColorSpaceASCII(source)!=='RGB')block('LittleCMS 无法打开已选择的 CMYK 输出 profile。');
  t16=runtime._cmsCreateTransform(source,TYPE_RGB_16,target,TYPE_CMYK_16,intentNumber,flags);
  t8=runtime._cmsCreateTransform(source,TYPE_RGB_8,target,TYPE_CMYK_8,intentNumber,flags);
  back=runtime._cmsCreateTransform(target,TYPE_CMYK_16,source,TYPE_RGB_16,1,cmsFLAGS_NOOPTIMIZE);
  if(!t16||!t8||!back)block('LittleCMS 无法建立 sRGB→CMYK 及反向校验变换，所选 profile 或意图不支持。');
  if(runtime._cmsGetTransformInputFormat(t16)!==TYPE_RGB_16||runtime._cmsGetTransformOutputFormat(t16)!==TYPE_CMYK_16||runtime._cmsGetTransformInputFormat(t8)!==TYPE_RGB_8||runtime._cmsGetTransformOutputFormat(t8)!==TYPE_CMYK_8)block('LittleCMS 输出格式与预期 4 通道 CMYK 不符。');
  const probes=[[0,0,0],[1,1,1],[1,0,0],[0,1,0],[0,0,1],[.5,.5,.5],[.13,.71,.42],[.81,.28,.37]],values=rgb16(Uint16Array.from(probes.flat().map(v=>Math.round(v*u16)))),reverse=convert(back,values,Uint16Array,Uint16Array,4,3);
  if(!reverse.length||new Set(probes.map((_,i)=>values.slice(i*4,i*4+4).join(','))).size<4)block('ICC 变换校验未生成足够的不同 CMYK 样本。');
  const report={colorMode:'cmyk',colorSpace:'CMYK',profileSha256:profile.profileSha256,profileName:profile.name,profileBytes:bytes.length,profileDeviceClass:profile.deviceClass,profilePcs:profile.pcs,profileVersion:profile.iccVersion,profileSelectedLut:profile.selectedLut,profileSelectedLutType:profile.selectedLutType,renderingIntent:intent,renderingIntentNumber:intentNumber,blackPointCompensation:bpc,inputColorSpace:'sRGB',iccBased:true,pdfX:false,outputIntent:false,colorEngine:'LittleCMS 2.16 WASM',colorEngineWasmSha256:CMYK_WASM_SHA256_V88,lcmsFlags:flags,lcmsOptimization:'NOOPTIMIZE',validationSamples:probes.map((rgb,i)=>({rgb16:rgb.map(v=>Math.round(v*u16)),cmyk16:[...values.slice(i*4,i*4+4)],roundtripRgb16:[...reverse.slice(i*3,i*3+3)]}))};
  transform={
   profileBytes:new Uint8Array(bytes),report,stats,dispose,
   color(rgb){normalized(rgb);const input=Uint16Array.from(rgb.map(v=>Math.round(v*u16))),key=input.join(',');let raw=cache.get(key);if(!raw){raw=rgb16(input);if(cache.size<30000)cache.set(key,raw);}stats.vectorColors++;tac(raw,u16);return [...raw].map(v=>v/u16);},
   async image(rgb){if(!(rgb instanceof Uint8Array)||rgb.length%3||!rgb.length)block('图像必须有完整，不透明 sRGB 像素。');const count=rgb.length/3,out=new Uint8Array(count*4),chunk=131072;for(let i=0,j=0;i<count;i+=chunk,j++){const e=Math.min(count,i+chunk),r=convert(t8,rgb.subarray(i*3,e*3),Uint8Array,Uint8Array);out.set(r,i*4);tac(r,255);if(j%4===3&&typeof document!=='undefined')await new Promise(r=>setTimeout(r,0));}stats.convertedImagePixels+=count;return out;},
   gradient(a,b){
    normalized(a);normalized(b);
    // PDF sampled function interpolates actual CMYK samples instead of
    // incorrectly converting just endpoint colors. Validate every midpoint.
    const rgbAt=(n,half)=>{const out=new Uint16Array(n*3);for(let i=0;i<n;i++){const t=half?(i+.5)/n:i/(n-1);for(let c=0;c<3;c++)out[i*3+c]=Math.round((a[c]+t*(b[c]-a[c]))*u16);}return out;};
    for(const n of [1025,2049,4097,8193]){
     const endpoints=rgb16(rgbAt(n,false)),mid=rgb16(rgbAt(n-1,true));let maxError=0;for(let i=0;i<n-1;i++)for(let c=0;c<4;c++)maxError=Math.max(maxError,Math.abs(mid[i*4+c]-(endpoints[i*4+c]+endpoints[(i+1)*4+c])/2));
     const err=100*maxError/u16;if(err<=.25){const be=new Uint8Array(endpoints.length*2),view=new DataView(be.buffer);for(let i=0;i<endpoints.length;i++)view.setUint16(i*2,endpoints[i]);stats.gradientFunctions++;stats.gradientSamples+=n;stats.maxGradientInterpolationErrorInkPct=Math.max(stats.maxGradientInterpolationErrorInkPct,err);tac(endpoints,u16);tac(mid,u16);return{bytes:be,samples:n,maxMidpointErrorInkPct:err};}
    }
    block('选定印刷 ICC 下的渐变插值未通过 0.25% 逐通道中点校验；请保留 RGB 或改用可验证的渐变。');
   }
  };
  localActiveTransformsV103.set(transform,profile.profileSha256);return transform;
 }catch(e){dispose();if(e.code==='ARTWORK_CMYK_BLOCKED')throw e;block('LittleCMS 变换失败：'+e.message);}
}
