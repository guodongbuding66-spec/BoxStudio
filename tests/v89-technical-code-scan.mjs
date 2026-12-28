// Decode actual K process plate crops from independent Ghostscript render.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {prepareZXingModule,readBarcodes,ZXING_WASM_VERSION} from 'zxing-wasm/reader';
const d='artifacts/v89-technical-code-ink',scans=JSON.parse(await readFile(d+'/scanner-input.json','utf8'));await prepareZXingModule({overrides:{wasmBinary:await readFile('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm')},fireImmediately:true});
const decoded=[];
for(const scan of scans){
 const results=(await readBarcodes(await readFile(scan.file),{tryHarder:true,tryRotate:true,maxNumberOfSymbols:6,textMode:'Plain'})).filter(r=>r.isValid).map(r=>[r.text,r.format]);
 for(const expected of scan.expected)assert.ok(results.some(r=>r[0]===expected[0]&&r[1]===expected[1]),JSON.stringify({scan,results}));decoded.push({...scan,decoded:results});
}
await writeFile(d+'/actual-K-plate-scan.json',JSON.stringify({status:'PASS',decoder:'ZXing WASM '+ZXING_WASM_VERSION,source:'Actual Ghostscript K separation, 254dpi',physicalBarcodeGrade:null,decoded},null,2));console.log('PASS actual rendered K process plate: '+decoded.length+' crops / '+decoded.reduce((n,x)=>n+x.expected.length,0)+' expected barcode & QR decodes; not physical ISO/GS1 grade');
