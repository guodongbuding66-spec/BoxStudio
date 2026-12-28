import {readFile} from 'node:fs/promises';
import {fixture111} from './v111-anchored-fixture.mjs';
import {createImageElementV60} from '../src/artworkImageV60.js';
export const samplesDir112='assets/examples-v112';
export async function imageFixture112(template='mailer-150010',fit='contain'){
 const s=fixture111(template),face=template==='mailer-150010'?'lid':'front';
 const bytes=await readFile(samplesDir112+'/field-swatches.jpg'),asset={src:'data:image/jpeg;base64,'+bytes.toString('base64'),name:'Field swatches · 原创配色样',pixelWidth:840,pixelHeight:420,originalPixelWidth:840,originalPixelHeight:420,originalBytes:bytes.length,assetBytes:bytes.length,mime:'image/jpeg',pdfSrc:'',pdfBytes:0,pdfMatte:'#ffffff',pdfTransparencyFlattened:false};
 const e=createImageElementV60(asset,{id:face,w:300,h:200},{id:'swatch-art',fit});
 Object.assign(e,{x:170,y:32,w:64,h:40});s.elements.push(e);s.projectId='field-swatches-r31';s.projectName='FIELD COLOURS · 彩样卡改尺';s.selectedId=e.id;return s;
}
