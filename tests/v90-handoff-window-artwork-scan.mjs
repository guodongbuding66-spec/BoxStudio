import assert from 'node:assert/strict';import {readFile,writeFile} from 'node:fs/promises';import {prepareZXingModule,readBarcodes,ZXING_WASM_VERSION} from 'zxing-wasm/reader';
const d='artifacts/v90-handoff-window-artwork';await prepareZXingModule({overrides:{wasmBinary:await readFile('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm')},fireImmediately:true});
const decoded=(await readBarcodes(await readFile(d+'/combined-qr-k-plate.png'),{tryHarder:true,tryRotate:true,maxNumberOfSymbols:1,textMode:'Plain'})).filter(r=>r.isValid).map(r=>[r.text,r.format]);
assert.ok(decoded.some(v=>v[0]==='WINDOW-TEST-009'&&v[1]==='QRCode'),JSON.stringify(decoded));
await writeFile(d+'/combined-qr-scan.json',JSON.stringify({status:'PASS',decoder:ZXING_WASM_VERSION,decoded,source:'actual K plate from the combined browser-downloaded window/alpha/K CMYK PDF',physicalGrade:null},null,2));console.log('PASS actual combined window/alpha/K plate QR decode',decoded);
