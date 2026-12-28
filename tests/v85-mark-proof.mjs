import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {loadShapingV79,attachShapingV79} from '../src/shapingV79.js';
import {registerFontV74} from '../src/fontSystemV74.js';
import {checkBarcodePdfV70} from '../src/barcodePdfCheckV70.js';
import {MARK_TEMPLATES_V85,createMarkTemplateV85} from '../src/markTemplatesV85.js';
import {CUSTOMER_MARK_TEMPLATES_V79,createCustomerMarkV79} from '../src/markTemplatesV79.js';
import {proofFieldsV85,parseProofTableV85,encodeProofCsvV85,markProofStateV85,verifyMarkProofV85,auditMarkProofRowsV85,markProofFilesV85,markProofZipV85,markProofSummaryV85,markProofSvgV85} from '../src/markProofV85.js';
await loadShapingV79();for(const row of JSON.parse(readFileSync('assets/fonts-v79/sources.json')).filter(x=>x.id==='noto-sc-full'&&[400,700].includes(x.weight))){const bytes=gunzipSync(readFileSync('assets/fonts-v79/'+row.file));attachShapingV79(registerFontV74(row.id,row.weight,bytes,{italic:row.italic}),bytes);}
for(const t of [...MARK_TEMPLATES_V85,...CUSTOMER_MARK_TEMPLATES_V79]){const state=t.id.startsWith('v85-')?createMarkTemplateV85(t.id):createCustomerMarkV79(t.id),p=verifyMarkProofV85(state);assert.ok(p.ok,t.id+': '+JSON.stringify(p.faces.map(f=>f.errors)));assert.equal(p.faces.length,2);assert.ok(p.faces.every(f=>f.state.structure.length===f.size.width&&f.state.structure.width===f.size.height));assert.ok(p.faces.every(f=>markProofSvgV85(f).includes('width="'+f.size.width+'mm"')));}
const state=createMarkTemplateV85('v85-us-side-seal'),before=structuredClone(state),fields=proofFieldsV85(state);
assert.ok(fields.some(f=>f.key==='customer'&&f.used));assert.ok(fields.some(f=>f.key==='sku'&&f.used));
const raw='\uFEFFsku,packageIndex,packageCount,customer\r\n"00123",1,2,"COMPANY, ""A"""\r\n00124,2,2,客户甲';
const parsed=parseProofTableV85(raw,fields);assert.deepEqual(parsed.rows,[{sku:'00123',packageIndex:'1',packageCount:'2',customer:'COMPANY, "A"'},{sku:'00124',packageIndex:'2',packageCount:'2',customer:'客户甲'}]);assert.equal(parsed.delimiter,'CSV');
assert.deepEqual(parseProofTableV85(encodeProofCsvV85(parsed.headers,parsed.rows),fields).rows,parsed.rows);
assert.equal(parseProofTableV85('货号\t箱号\t总箱数\n0002\t1\t2',fields).rows[0].sku,'0002');
assert.equal(parseProofTableV85('sku,customer\nABC,"first\nsecond"',fields).rows[0].customer,'first\nsecond');
for(const bad of ['sku,sku\nA,B','sku,bogus\nA,B','sku,customer\nA','sku,customer\nA,"B','sku,customer\nA,"B"x','sku\n'+Array.from({length:31},(_,i)=>'SKU-'+i).join('\n'),'__proto__\nanything'])assert.throws(()=>parseProofTableV85(bad,fields));
assert.throws(()=>markProofStateV85(state,{notReal:'x'}));assert.throws(()=>markProofStateV85(state,{sku:100}));
const rows=auditMarkProofRowsV85(state,parsed.rows,{qrFollowSku:true});assert.ok(rows.every(r=>r.ok));assert.equal(rows[0].state.variables.qrValue,'00123');assert.equal(rows[1].state.variables.qrValue,'00124');assert.equal(rows[0].faces[0].state.variables.customer,'COMPANY, "A"');assert.equal(rows[0].faces[1].state.variables.sku,'00123');
const first=markProofSvgV85(rows[0].faces[0]),second=markProofSvgV85(rows[1].faces[0]);assert.notEqual(first,second);assert.ok(first.includes('width="340mm" height="270mm"'));
const report=markProofSummaryV85(rows);assert.equal(report.count,2);assert.equal(report.pass,2);assert.equal(report.rows[0].variables.sku,'00123');assert.equal(report.rows[1].faces[1].width,220);
const files=markProofFilesV85(rows,{format:'both',allowWarnings:true});assert.equal(files.length,9);assert.equal(files.filter(f=>f.name.endsWith('.pdf')).length,4);assert.equal(files.filter(f=>f.name.endsWith('.svg')).length,4);assert.ok(files.every(f=>f.name==='proof-report.json'||/^00[12]-0012[34]\/((front)|(side))\.(svg|pdf)$/.test(f.name)));
for(const f of files.filter(f=>f.name.endsWith('.pdf'))){const str=new TextDecoder().decode(f.bytes);assert.ok(str.startsWith('%PDF'));assert.match(str,/\/MediaBox/);}
for(const [i,r] of rows.entries()){const f=files.find(f=>f.name===String(i+1).padStart(3,'0')+'-'+r.state.variables.sku+'/front.pdf');const codes=checkBarcodePdfV70(r.faces[0].state,f.bytes);assert.equal(codes.length,1);assert.ok(codes[0].ok,JSON.stringify(codes[0]));assert.equal(codes[0].qr.decoded,r.state.variables.qrValue);assert.equal(codes[0].barcode.decoded,r.state.variables.sku);}
assert.ok(new DataView(markProofZipV85(rows,{format:'svg',allowWarnings:true}).buffer).getUint32(0,true)===0x04034b50);
const blanks=auditMarkProofRowsV85(state,parseProofTableV85('sku,qrValue,customer\nABC,,',fields).rows,{qrFollowSku:true});assert.equal(blanks[0].state.variables.qrValue,'');assert.ok(!blanks[0].ok);assert.throws(()=>markProofFilesV85(blanks,{allowWarnings:true}),/禁止/);
const invalid=auditMarkProofRowsV85(state,[{sku:'DEMO',packageIndex:'3',packageCount:'2'},{sku:'OK',gw:'3',nw:'9'}],{qrFollowSku:true});assert.ok(invalid.every(r=>!r.ok));assert.throws(()=>markProofFilesV85(invalid,{allowWarnings:true}),/禁止/);
const overflow=auditMarkProofRowsV85(state,[{sku:'GOOD',customer:'W'.repeat(200)}],{qrFollowSku:true});assert.ok(!overflow[0].ok,'real glyph overflow blocks long customer text');
const stale=auditMarkProofRowsV85(state,[{sku:'CHANGED'}],{qrFollowSku:false});assert.ok(stale[0].warnings>0);assert.throws(()=>markProofFilesV85(stale),/提醒/);
assert.deepEqual(state,before,'proof does not mutate original template or project');
console.log('PASS V85 shipping proof: '+(MARK_TEMPLATES_V85.length+CUSTOMER_MARK_TEMPLATES_V79.length)+' dual-face templates, strict CSV/TSV, exact IDs including leading zeros, real fonts, independent physical PDF/SVG, invalid batch gate, overflow and source immutability');
