import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
import {loadShapingV79,attachShapingV79} from '../src/shapingV79.js';
import {registerFontV74} from '../src/fontSystemV74.js';
import {createMarkTemplateV85} from '../src/markTemplatesV85.js';
import {MASTER_MARK_ID_V100,masterMarkChecksV100,masterMarkFixedVariablesV100,masterMarkActiveV100} from '../src/masterMarkV100.js';
import {buildMarkSvgV67,buildMarkPdfV67,markPreflightV67,parseMarkDocumentV67,setMarkArtboardV67,validateMarkDocumentV67} from '../src/standaloneMarksV67.js';
import {buildProductionPdf,buildMultiPagePdf} from '../src/export.js';
import {applyMarkDataV66} from '../src/shippingMarkLayoutV66.js';
import {switchMarkFaceV74,syncMarkFacesV74} from '../src/markFacesV74.js';
import {buildProjectPackageV81,inspectProjectPackageV81} from '../src/projectPackageV81.js';
import {proofFieldsV85,parseProofTableV85,markProofStateV85,verifyMarkProofV85,auditMarkProofRowsV85,markProofFilesV85,markProofSummaryV85} from '../src/markProofV85.js';
import {checkBarcodePdfV70} from '../src/barcodePdfCheckV70.js';
const out='artifacts/v100-master-mark-production/model';mkdirSync(out,{recursive:true});const checks=[],check=(ok,name)=>{assert.ok(ok,name);checks.push(name);},throws=(fn,name)=>{assert.throws(fn);check(true,name);};
const base=createMarkTemplateV85(MASTER_MARK_ID_V100);check(masterMarkActiveV100(base)&&masterMarkChecksV100(base).length===0,'explicit master marker with actual stored customer profile rules');
assert.deepEqual(masterMarkFixedVariablesV100(base),{originCountry:'China',destinationCountry:'US',dimensionUnit:'INCH',weightUnit:'LBS'});check(true,'exact existing fixed data');
check(!masterMarkActiveV100(createMarkTemplateV85('v85-us-side-seal')),'legacy ordinary dual-face demo unchanged / not implicitly promoted');
const cold=await buildProjectPackageV81('marks',base,async()=>{throw Error('no assets');});const coldState=(await inspectProjectPackageV81(cold.bytes)).state;check(coldState.masterMarkV100.profile==='us-side-seal','cold portable project structural marker restores without fonts');
throws(()=>buildMarkSvgV67(base),'managed direct SVG requires prepared actual native fonts');
throws(()=>buildProductionPdf(base),'managed direct native PDF requires prepared actual fonts');
throws(()=>applyMarkDataV66(base,{weightUnit:'KG'}),'fixed weight unit mutation rejected without auto-conversion');
throws(()=>applyMarkDataV66(base,{destinationCountry:'CA'}),'fixed destination mutation rejected');
throws(()=>applyMarkDataV66(base,{sku:'000123'},{syncDimensions:true}),'paper size cannot overwrite packaging business dimensions');
const before=JSON.stringify(base);await loadShapingV79();for(const row of JSON.parse(readFileSync('assets/fonts-v79/sources.json')).filter(x=>x.id==='noto-sc-full'&&[400,700].includes(x.weight))){const bytes=gunzipSync(readFileSync('assets/fonts-v79/'+row.file));attachShapingV79(registerFontV74(row.id,row.weight,bytes,{italic:row.italic}),bytes);}
const patch={sku:'000123',crn:'000045',contractNo:'000678',qrValue:'QR000123',nw:'7.25',gw:'8.75',length:'13.50',width:'8.25',height:'10.00',packageIndex:'1',packageCount:'1'};
const first=markProofStateV85(base,patch),second=markProofStateV85(base,{...patch,packageIndex:'2',packageCount:'2'});
for(const [name,state,count] of [['one',first,1],['two',second,2]]){
 const proof=verifyMarkProofV85(state);check(proof.ok,JSON.stringify(proof.faces.map(f=>f.errors)));
 for(const f of proof.faces){const svg=buildMarkSvgV67(f.state),pdf=buildMarkPdfV67(f.state);check(svg.includes('data-mark-object="v100-'+f.id+'-references"')&&svg.includes('data-font-v74'),'actual native CRN and contract paths '+f.id);
  check(svg.includes('data-mark-object="v100-'+f.id+'-notice"')===(count===2),'conditional native printing notice '+f.id+' count'+count);
  check(f.state.variables.sku==='000123'&&f.state.variables.crn==='000045'&&f.state.variables.contractNo==='000678','literal leading zeros both actual print faces');
  if(f.id==='front'){const codes=checkBarcodePdfV70(f.state,pdf);check(codes[0]?.ok&&codes[0].barcode.decoded==='000123'&&codes[0].qr.decoded==='QR000123'&&f.digitalDecode?.[0]?.ok,'actual native PDF decode before proof row is considered pass');}
  writeFileSync(out+'/'+name+'-'+f.id+'.svg',svg);writeFileSync(out+'/'+name+'-'+f.id+'.pdf',pdf);
 }
}
const change=(fn)=>{const s=structuredClone(second);fn(s);return s;};
const bads=[
 ['missing CRN',s=>s.variables.crn='','MASTER_REQUIRED_crn'],
 ['invalid package index',s=>s.variables.packageIndex='3','MASTER_PACKAGE_INDEX'],
 ['exponential numeric weight',s=>s.variables.nw='1e0','MASTER_NUMBER_nw'],
 ['false leading SKU case',s=>s.variables.sku='lowercase','MASTER_SKU_CODE39'],
 ['wrong fixed unit',s=>s.variables.weightUnit='KG','MASTER_FIXED_weightUnit'],
 ['wrong destination',s=>s.variables.destinationCountry='CA','MASTER_FIXED_destinationCountry'],
 ['hidden CRN',s=>s.markFacesV74.side.elements.find(e=>e.id==='v100-side-references').hidden=true,'MASTER_ROLE_references'],
 ['literal CRN',s=>s.markFacesV74.side.elements.find(e=>e.id==='v100-side-references').template='CRN: 000999\nCONTRACT: 000678','MASTER_ROLE_references'],
 ['manual duplicate SKU',s=>s.elements.push({...s.elements[1],id:'bad-copy',template:'SKU: WRONG'}),'MASTER_EXTRA_LITERAL'],
 ['missing conditional notice',s=>s.elements=s.elements.filter(e=>e.id!=='v100-front-notice'),'MASTER_ROLE_notice'],
 ['manual hidden notice',s=>s.elements.find(e=>e.type==='notice').hidden=true,'MASTER_ROLE_notice'],
 ['incorrect QR literal',s=>s.elements.find(e=>e.type==='barcode-qr-group').qrValue='UNBOUND','MASTER_CODE_BINDING'],
 ['nonlocked code',s=>s.elements.find(e=>e.type==='barcode-qr-group').lockAspect=false,'MASTER_CODE_BINDING'],
 ['relabeled code type',s=>s.elements.find(e=>e.type==='barcode-qr-group').barcodeType='CODE128','MASTER_CODE_BINDING'],
 ['code overlap',s=>s.elements.find(e=>e.type==='barcode-qr-group').y=100,'MASTER_ROLE_OVERLAP'],
 ['notice reserved area covered',s=>s.elements.push({id:'obscure',type:'shape',group:'marks',panelId:'label',x:15,y:230,w:30,h:15,r:0}),'MASTER_EXTRA_OVERLAP'],
 ['side unsafe',s=>s.markFacesV74.side.elements.find(e=>e.id==='v100-side-sku').x=1,'MASTER_SAFE_sku'],
 ['template marker removed',s=>delete s.masterMarkV100,'MASTER_MARKER'],
 ['profile changed',s=>s.customerProfileId='generic','MASTER_PROFILE'],
];
for(const [name,fn,code] of bads){const s=change(fn);check(masterMarkChecksV100(s).some(c=>c.code===code),name);check(!markPreflightV67(s).ok,name+' native preflight');throws(()=>buildMarkPdfV67(s),name+' active native PDF blocked');throws(()=>buildMarkSvgV67(s),name+' direct SVG blocked');throws(()=>buildProductionPdf(s),name+' raw Production PDF blocked');throws(()=>buildMultiPagePdf([second,s]),name+' raw batch PDF blocked');}
check(JSON.stringify(base)===before,'strict master checks never modify source template');
const restored=await inspectProjectPackageV81((await buildProjectPackageV81('marks',second,async()=>null)).bytes);check(restored.state.variables.sku==='000123'&&restored.state.markFacesV74.side.elements.some(e=>e.id==='v100-side-notice')&&restored.state.masterMarkV100.schema==='boxstudio.master-mark-v100','portable exact both-face editable business snapshot');
const fields=proofFieldsV85(base),parsed=parseProofTableV85('SKU,CRN,packageIndex,packageCount,qrValue\r\n000123,000045,1,2,QR000123\r\n\r\n000124,000046,3,2,QR000124\r\n000125,000047,2,2,QR000125',fields);
assert.deepEqual(parsed.lineage.map(r=>r.line),[2,4,5]);check(parsed.rows[0].sku==='000123'&&parsed.lineage[1].fields.crn.raw==='000046','CSV physical rows, skipped blank line and literal leading zeros retained');
const audited=auditMarkProofRowsV85(base,parsed.rows,{lineage:parsed.lineage});check(audited.map(r=>r.ok).join(',')==='true,false,true','per-row actual business/PDF acceptance and isolated failure');
throws(()=>markProofFilesV85(audited,{allowWarnings:true}),'entire production batch blocks by default');
const files=markProofFilesV85(audited,{allowWarnings:true,passedOnly:true});check(files.length===9&&files.filter(f=>f.name.endsWith('.pdf')).length===4&&!files.some(f=>f.name.startsWith('002-')),'explicit passed-only package has no rejected row production assets');
const report=JSON.parse(files.find(f=>f.name==='proof-report.json').bytes);check(report.count===3&&report.pass===2&&report.blocked===1&&report.exported===2&&report.omitted===1&&report.rows[1].exported===false&&report.rows[1].sourceLineage.line===4,'all passed/failed/omitted rows and source lineage preserved in actual package report');
const stale=structuredClone(audited);stale[0].state.variables.sku='DIFFERENT';throws(()=>markProofFilesV85(stale,{allowWarnings:true,passedOnly:true}),'cached success cannot produce changed state');
const rows=auditMarkProofRowsV85(base,[{sku:'001',qrValue:'001'},{unknown:'x'},{sku:'002',qrValue:'002'}]);check(rows.map(r=>r.ok).join(',')==='true,false,true'&&rows[1].faces.every(f=>f.state===null),'row exception does not throw away other rows or show fake preview');
const invalidCell=auditMarkProofRowsV85(base,[{sku:'001',qrValue:'001'}],{lineage:[{kind:'XLSX',row:9,invalidFields:[{key:'sku',address:'A9',message:'A9 格式不可靠'}]}]});check(!invalidCell[0].ok&&invalidCell[0].faces.every(f=>f.errors.some(e=>e.code==='ROW_CELL_FORMAT')),'uncertain imported identifier format is explicit row-level block');
writeFileSync(out+'/results.json',JSON.stringify({status:'PASS',checks,report},null,2));console.log('PASS R19 managed native master marks',checks.length);
