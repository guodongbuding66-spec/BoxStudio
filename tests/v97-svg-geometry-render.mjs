import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
const out='artifacts/v97-svg-geometry';
const original=await readFile(out+'/synthetic-original.svg','utf8'),native=await readFile(out+'/synthetic-native.svg','utf8');
const browser=await puppeteer.launch({executablePath:process.argv[2]||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));let checks=0;
try{
 const result=await p.evaluate(async({original,native})=>{
  async function raster(svg,sz){const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));try{const image=new Image();image.src=url;await image.decode();const c=document.createElement('canvas');c.width=c.height=sz;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,sz,sz);return{data:ctx.getImageData(0,0,sz,sz).data,png:c.toDataURL('image/png')};}finally{URL.revokeObjectURL(url);}}
  const rows=[];
  for(const size of [1200,300,64,32]){const a=await raster(original,size),b=await raster(native,size);let both=0,either=0,mae=0,alpha=0,over8=0,max=0;
   for(let i=0;i<a.data.length;i+=4){const aa=a.data[i+3],ba=b.data[i+3];if(aa>127&&ba>127)both++;if(aa>127||ba>127)either++;let px=Math.abs(aa-ba);alpha+=px;mae+=px;max=Math.max(max,px);for(let k=0;k<3;k++){const d=Math.abs(a.data[i+k]*aa/255-b.data[i+k]*ba/255);mae+=d;px=Math.max(px,d);max=Math.max(max,d);}if(px>8)over8++;}
   rows.push({size,binaryAlphaIoU:both/either,meanAbsolutePremultRGBA255:mae/(size*size*4),alphaMAE255:alpha/(size*size),fractionPixelsAnyChannelOver8:over8/(size*size),maxChannelDelta255:max,originalPng:a.png,nativePng:b.png});}
  return rows;
 },{original,native});
 // At tiny sizes, one antialiased edge pixel is a large fraction of
 // binary area. Continuous alpha/color error is also independently gated.
 const rows=[];for(const row of result){const {originalPng,nativePng,...r}=row;assert.ok(r.binaryAlphaIoU>(r.size<=64?.95:.995),JSON.stringify(r));checks++;assert.ok(r.meanAbsolutePremultRGBA255<(r.size<=64?1.5:.25),JSON.stringify(r));checks++;assert.ok(r.fractionPixelsAnyChannelOver8<(r.size<=64?.07:.01),JSON.stringify(r));checks++;
  rows.push(r);if(r.size===1200||r.size===32){await writeFile(out+'/browser-original-'+r.size+'.png',Buffer.from(originalPng.split(',')[1],'base64'));await writeFile(out+'/browser-native-'+r.size+'.png',Buffer.from(nativePng.split(',')[1],'base64'));}}
 assert.deepEqual(errors,[]);checks++;await writeFile(out+'/browser-render-results.json',JSON.stringify({status:'PASS',checks,errors,renderer:'Chromium independent SVG decode + canvas image comparison',rows},null,2));console.log('PASS V97 Chromium independent raster:',checks,'checks',JSON.stringify(rows));
}finally{await browser.close();}
