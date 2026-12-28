import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
const out='artifacts/v98-path-nodes';
const input=Object.fromEntries(await Promise.all(['original','split','moved'].map(async k=>[k,await readFile(out+'/synthetic-'+k+'.svg','utf8')])));
const browser=await puppeteer.launch({executablePath:process.argv[2]||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let checks=0;
try{
 const result=await page.evaluate(async input=>{
  async function raster(svg,sz){const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));try{const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=c.height=sz;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,sz,sz);return{data:ctx.getImageData(0,0,sz,sz).data,png:c.toDataURL('image/png')};}finally{URL.revokeObjectURL(url);}}
  const stats=(a,b,size)=>{let both=0,either=0,mae=0,alpha=0,over8=0,max=0,other=0;for(let i=0;i<a.length;i+=4){const aa=a[i+3],ba=b[i+3];if(aa>127&&ba>127)both++;if(aa>127||ba>127)either++;let px=Math.abs(aa-ba);alpha+=px;mae+=px;max=Math.max(max,px);for(let k=0;k<3;k++){const d=Math.abs(a[i+k]*aa/255-b[i+k]*ba/255);mae+=d;px=Math.max(px,d);max=Math.max(max,d);}if(px>8)over8++;const [x,y]=[(i/4)%size,Math.floor(i/4/size)];if(px>0&&(x>=size/2||y>=size/2))other++;}
   return{binaryAlphaIoU:both/either,meanAbsolutePremultRGBA255:mae/(size*size*4),alphaMAE255:alpha/(size*size),fractionPixelsAnyChannelOver8:over8/(size*size),maxChannelDelta255:max,changedPixels:over8,otherQuadrantsChangedPixels:other};};
  const rows=[];for(const size of [1200,300,64]){const a=await raster(input.original,size),b=await raster(input.split,size),c=await raster(input.moved,size);rows.push({size,split:stats(a.data,b.data,size),move:stats(a.data,c.data,size),pngs:{original:a.png,split:b.png,moved:c.png}});}return rows;
 },input);
 const rows=[];for(const row of result){const{pngs,...r}=row;assert.ok(r.split.binaryAlphaIoU>(r.size<=64?.94:.995),JSON.stringify(r));checks++;assert.ok(r.split.meanAbsolutePremultRGBA255<(r.size<=64?1.5:.25),JSON.stringify(r));checks++;assert.ok(r.split.fractionPixelsAnyChannelOver8<(r.size<=64?.07:.01),JSON.stringify(r));checks++;assert.ok(r.move.changedPixels>r.size/6,'actual moved curve differs');checks++;assert.equal(r.move.otherQuadrantsChangedPixels,0,'every independent other path/quadrant unchanged');checks++;
  rows.push(r);if(r.size===1200)for(const [kind,png]of Object.entries(pngs))await writeFile(out+'/browser-'+kind+'-'+r.size+'.png',Buffer.from(png.split(',')[1],'base64'));}
 assert.deepEqual(errors,[]);checks++;await writeFile(out+'/browser-render-results.json',JSON.stringify({status:'PASS',checks,errors,renderer:'Chromium independent original vs split/native moved geometry',rows},null,2));console.log('PASS V98 independent browser rendering:',checks,'checks',JSON.stringify(rows));
}finally{await browser.close();}
