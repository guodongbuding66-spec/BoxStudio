// Independent browser SVG parser reference: no BoxStudio importer/rendering code.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
const dir='artifacts/v97-personal-color/model',source=await readFile(dir+'/source-synthetic.svg','utf8'),fixture=JSON.parse(await readFile(dir+'/results.json','utf8'));
const browser=await puppeteer.launch({executablePath:process.argv[2]||'/tmp/boxstudio-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage();await page.setContent('<!doctype html><html><head><meta charset="UTF-8"></head><body></body></html>');
 const result=await page.evaluate(async({source,samples})=>{const img=new Image(),u=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));img.src=u;await img.decode();const c=document.createElement('canvas');c.width=1200;c.height=1000;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);return {png:c.toDataURL('image/png'),samples:samples.map(s=>({id:s.id,expected:s.rgb,actual:Array.from(ctx.getImageData(Math.round(s.source[0]*10),Math.round(s.source[1]*10),1,1).data)}))};},{source,samples:fixture.samples});
 for(const s of result.samples){if(s.expected===null)assert.equal(s.actual[3],0,s.id);else{assert.equal(s.actual[3],255,s.id);assert.ok(s.expected.every((n,i)=>Math.abs(n-s.actual[i])<=1),JSON.stringify(s));}}
 await writeFile(dir+'/independent-original-browser.png',Buffer.from(result.png.split(',')[1],'base64'));delete result.png;await writeFile(dir+'/independent-original-browser.json',JSON.stringify(result,null,2));
 console.log('PASS Independent Chromium original SVG color and hole references',result.samples.length);
}finally{await browser.close();}
