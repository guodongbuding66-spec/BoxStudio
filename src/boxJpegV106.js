export function jpegDctV106(bytes,width,height){
 if(bytes.length<8||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)return null;
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let jpeg=null,jfif=false,unsafe=false,scan=false,p=2;
 while(p+3<bytes.length){if(bytes[p++]!==255)return null;while(bytes[p]===255)p++;const marker=bytes[p++];if(marker===0xda){scan=true;break;}if(marker===0xd9||marker===0x00||p+2>bytes.length)return null;const size=v.getUint16(p);if(size<2||p+size>bytes.length)return null;
  if(marker===0xe0&&String.fromCharCode(...bytes.subarray(p+2,p+7))==='JFIF\x00')jfif=true;
  if(marker===0xe1||marker===0xe2||marker===0xee)unsafe=true;
  if([0xc0,0xc1,0xc2].includes(marker)&&size>=8){jpeg={depth:bytes[p+2],h:v.getUint16(p+3),w:v.getUint16(p+5),channels:bytes[p+7]};}
  p+=size;
 }
 if(!scan||!jfif||unsafe||!jpeg||jpeg.depth!==8||![1,3].includes(jpeg.channels)||jpeg.w!==width||jpeg.h!==height)return null;
 return{width,height,dct:bytes,channels:jpeg.channels,mode:'jpeg-original-dct'};
}

// Eligibility is intentionally narrower than general PDF decoding. A single
// baseline scan, 3 colour components, JFIF, and no secondary application
// markers (including metadata between scans). Imported browser JPEGs qualify.
function plainJfif(bytes){
 let p=2,baseline=false,jfif=false;
 while(p+3<bytes.length){
  if(bytes[p++]!==255)return false;while(bytes[p]===255)p++;const tag=bytes[p++],n=(bytes[p]<<8)+bytes[p+1];if(n<2||p+n>bytes.length)return false;
  if(tag===0xe0){if(jfif||String.fromCharCode(...bytes.subarray(p+2,p+7))!=='JFIF\0')return false;jfif=true;}
  else if(tag===0xc0){if(baseline)return false;baseline=true;}
  else if(tag===0xda){if(!baseline||!jfif)return false;for(let i=p+n;i<bytes.length-2;i++)if(bytes[i]===255){while(bytes[i+1]===255)i++;const m=bytes[++i];if(m!==0&&!(m>=0xd0&&m<=0xd7))return false;}return true;}
  else if(![0xdb,0xc4,0xdd,0xfe].includes(tag))return false;
  p+=n;
 }return false;
}
export function isPlainRgbJpegV106(bytes,w,h){return jpegDctV106(bytes,w,h)?.channels===3&&plainJfif(bytes);}
