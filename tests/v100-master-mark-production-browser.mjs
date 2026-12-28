import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {createReadStream} from 'node:fs';import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {tmpdir} from 'node:os';import {execFileSync} from 'node:child_process';import puppeteer from 'puppeteer-core';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {zipStoredV74} from '../src/zipStoredV74.js';
import {inspectProjectPackageV81} from '../src/projectPackageV81.js';
const root=resolve(process.argv[3]||'.'),out=resolve('artifacts/v100-master-mark-production/browser'),temp=await mkdtemp(resolve(tmpdir(),'bs-r19-master-'));
await mkdir(out,{recursive:true});await mkdir(temp+'/a');await mkdir(temp+'/b');
const checks=[],errors=[],check=(ok,name)=>{assert.ok(ok,name);checks.push(name);console.log('CHECK',name);};
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,file=resolve(root,'.'+(['/','/marks','/box'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',({'.mjs':'text/javascript','.wasm':'application/wasm','.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'}[extname(file)]||'application/octet-stream'));createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await puppeteer.launch({executablePath:process.argv[2]||'/tmp/boxstudio-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const open=async viewport=>{const ctx=await browser.createBrowserContext(),p=await ctx.newPage();await p.setViewport(viewport);p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message)});p.setDefaultTimeout(90000);await p.goto(url+'/marks',{waitUntil:'domcontentloaded'});await p.waitForSelector('.v67-mark-workspace');return{ctx,p};};
const master='v85-us-side-seal-master-v100',proof=async p=>{await p.locator('[data-v79-customer]').click();await p.waitForSelector('.v85-mark-dialog[open]');await p.locator('[data-v85-preview="'+master+'"]').click();await p.waitForFunction(()=>document.querySelector('[data-v85-title]')?.textContent.includes('主生产')&&document.querySelector('[data-v85-pass]')?.textContent==='1');};
const svgs=p=>p.$$eval('[data-v85-face] img',els=>Promise.all(els.map(async e=>await(await fetch(e.src)).text())));
const faceNotice=s=>s.includes('data-mark-object="v100-front-notice"')||s.includes('data-mark-object="v100-side-notice"');
const snapshot=p=>p.evaluate(async()=> (await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67.getState());
function workbook(){
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
 const headers=['SKU','CRN','packageIndex','packageCount','qrValue','contractNo','nw','gw','length','width','height'];
 const txt=(a,v)=>'<c r="'+a+'" t="inlineStr"><is><t>'+v+'</t></is></c>',num=(a,v,s)=>'<c r="'+a+'" '+(s===undefined?'':'s="'+s+'"')+'><v>'+v+'</v></c>';
 const head='<row r="1">'+headers.map((v,i)=>txt(String.fromCharCode(65+i)+'1',v)).join('')+'</row>';
 const row=(r,style,idx,count,qr)=>'<row r="'+r+'">'+(style==='text'?txt('A'+r,'000123')+txt('B'+r,'000045'):num('A'+r,123,style)+num('B'+r,45,style))+num('C'+r,idx)+num('D'+r,count)+txt('E'+r,qr)+txt('F'+r,'000678')+['7.25','8.75','13.50','8.25','10.00'].map((v,i)=>txt(String.fromCharCode(71+i)+r,v)).join('')+'</row>';
 const sheet=body=>'<worksheet xmlns="'+ns+'"><sheetData>'+head+body+'</sheetData></worksheet>';
 return zipStoredV74([
 {name:'[Content_Types].xml',bytes:'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
 {name:'_rels/.rels',bytes:'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
 {name:'xl/workbook.xml',bytes:'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="原始出货" sheetId="1" r:id="rId1"/><sheet name="未确认公式" sheetId="2" r:id="rId2"/></sheets></workbook>'},
 {name:'xl/_rels/workbook.xml.rels',bytes:'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/worksheet" Target="worksheets/sheet2.xml"/></Relationships>'},
 {name:'xl/styles.xml',bytes:'<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="000000"/></numFmts><cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="2"/></cellXfs></styleSheet>'},
 {name:'xl/worksheets/sheet1.xml',bytes:sheet(row(2,'text',1,1,'QR-TEXT')+row(4,1,1,2,'QR-MASK')+row(7,0,2,2,'QR-PLAIN')+row(9,2,1,2,'QR-AMBIG'))},
 {name:'xl/worksheets/sheet2.xml',bytes:sheet('<row r="2"><c r="A2"><f>1+1</f><v>2</v></c></row>')},
 ]);
}
let p,native,native2;
try{
 const {ctx,p:page}=await open({width:1440,height:960});p=page;native=await nativeDownloadsV74(browser,ctx,temp+'/a');
 await proof(p);
 const original=await snapshot(p),one=await svgs(p);check(one.length===2&&one.every(s=>s.includes('data-font-v74')&&!faceNotice(s)),'Real initial one-package master proof has true native outlines and conditional notice absent');
 check(await p.$eval('[data-v85-field="weightUnit"]',e=>e.disabled&&e.value==='LBS')&&await p.$eval('[data-v85-field="dimensionUnit"]',e=>e.disabled&&e.value==='INCH')&&await p.$eval('[data-v85-field="originCountry"]',e=>e.readOnly&&e.value==='China'),'Actual master fixed business fields locked in proof UI');
 await p.locator('[data-v85-field="sku"]').fill('000123');await p.locator('[data-v85-field="crn"]').fill('000045');await p.locator('[data-v85-field="contractNo"]').fill('000678');await p.locator('[data-v85-field="packageCount"]').fill('2');await p.locator('[data-v85-field="packageIndex"]').fill('2');
 await p.waitForFunction(async()=>{const imgs=[...document.querySelectorAll('[data-v85-face] img')];return document.querySelector('[data-v85-pass]')?.textContent==='1'&&imgs.length===2&&imgs.every(i=>i.alt.endsWith('000123'))&&(await Promise.all(imgs.map(async i=>(await(await fetch(i.src)).text()).includes('-notice"')))).every(Boolean)});
 const two=await svgs(p);check(two.every(faceNotice)&&two.every((s,i)=>s!==one[i]),'Actual variable edit 1→2 activates native notice on both faces; leading-zero SKU and CRN change real glyphs');
 check(await p.$eval('[data-v85-field="qrValue"]',e=>e.value==='000123'),'Explicit follow-SKU single QR preserves literal leading zeros');
 await p.screenshot({path:out+'/master-single-two.png'});
 await p.locator('[data-v85-mode="batch"]').click();
 const workbookFile=resolve(out,'synthetic-identifiers.xlsx');await writeFile(workbookFile,workbook());await(await p.$('[data-v85-file]')).uploadFile(workbookFile);
 await p.waitForFunction(()=>document.querySelector('[data-v85-table]')?.value.includes('QR-PLAIN')&&document.querySelector('[data-v85-sheet]')?.options.length===2);
 const csv=await p.$eval('[data-v85-table]',e=>e.value);check(csv.includes('"000123","000045","1","1","QR-TEXT"')&&csv.includes('"000123","000045","1","2","QR-MASK"')&&csv.includes('"123","45","2","2","QR-PLAIN"'),'Actual XLSX import: literal text, numeric 000000 display mask, and General 123 distinct without guessing');await writeFile(out+'/import-preview.csv',csv);
 await p.select('[data-v85-sheet]','1');await p.waitForFunction(()=>document.querySelector('[data-status]')?.textContent.includes('公式'));check(await p.$eval('[data-v85-download]',e=>e.disabled),'Actual formula sheet blocked; no cached result exported');
 await p.select('[data-v85-sheet]','0');await p.waitForFunction(()=>document.querySelector('[data-v85-table]')?.value.includes('QR-PLAIN'));
 await p.locator('[data-v85-audit]').click();await p.waitForFunction(()=>document.querySelector('[data-v85-total]')?.textContent==='4'&&document.querySelector('[data-v85-pass]')?.textContent==='3'&&document.querySelector('[data-v85-blocked]')?.textContent==='1');
 check(await p.$eval('[data-v85-download]',e=>e.disabled),'Default production ZIP blocked when one source identifier format unverified');
 await p.locator('[data-v85-row="0"]').click();check(await p.$eval('[data-v85-issues]',e=>e.textContent.includes('A2')&&e.textContent.includes('Excel 文本'))&&(await svgs(p)).every(s=>!faceNotice(s)),'Source text A2, actual one-package SVG notice absent');
 await p.locator('[data-v85-row="1"]').click();check(await p.$eval('[data-v85-issues]',e=>e.textContent.includes('A4')&&e.textContent.includes('数字零掩码'))&&(await svgs(p)).every(faceNotice),'Source numeric zero-mask A4, actual two-package notices');
 await p.locator('[data-v85-row="2"]').click();check(await p.$eval('[data-v85-issues]',e=>e.textContent.includes('A7')&&e.textContent.includes('普通数字（不猜前导零）')),'Source plain numeric A7 explicitly 123 with no inferred zeros');
 await p.locator('[data-v85-row="3"]').click();check(await p.$eval('[data-v85-issues]',e=>e.textContent.includes('A9')&&e.textContent.includes('无法可靠还原'))&&await p.$$eval('.v100-blocked-preview',x=>x.length)===2,'Known ambiguous numeric format blocked with exact sheet/cell; no fake artwork');await p.screenshot({path:out+'/blocked-row.png'});
 const reportBytes=await native.capture('boxstudio-mark-proof-report.json',()=>p.locator('[data-v100-report]').click(),90000);await writeFile(out+'/report-only.json',reportBytes);const report=JSON.parse(reportBytes);check(report.count===4&&report.pass===3&&report.blocked===1&&report.exported===0&&report.rows[3].sourceLineage.row===9,'Actual report-only download contains all rows and no claimed production files');
 await p.locator('[data-v100-passed-only]').click();check(await p.$eval('[data-v85-download]',e=>!e.disabled&&e.textContent.includes('已通过')),'Explicit partial mode permits only approved production rows');
 const bytes=await native.capture('boxstudio-audited-marks.zip',()=>p.locator('[data-v85-download]').click(),120000);const z=resolve(out,'passed-only-production.zip');await writeFile(z,bytes);
 const members=execFileSync('unzip',['-Z1',z],{encoding:'utf8'}).trim().split('\n');check(members.length===13&&!members.some(m=>m.startsWith('004-'))&&members.includes('001-000123/front.pdf')&&members.includes('002-000123/front.pdf')&&members.includes('003-123/front.pdf'),'Actual native 3-row partial ZIP contains exactly 12 face artworks + total report; no failed-row output');
 const outputReport=JSON.parse(execFileSync('unzip',['-p',z,'proof-report.json']));check(outputReport.exported===3&&outputReport.omitted===1&&outputReport.rows[0].sourceLineage.fields.sku.kind==='excel-text'&&outputReport.rows[1].sourceLineage.fields.sku.formatCode==='000000'&&outputReport.rows[2].sourceLineage.fields.sku.raw==='123'&&outputReport.rows[3].exported===false,'Actual report binds exact types/raw/format, original Excel row IDs and skipped row');
 for(const row of outputReport.rows.filter(r=>r.exported))check(row.faces.find(f=>f.face==='front').digitalDecode[0].barcode.decoded===row.sku,'Actual dry-run final PDF decoded row '+row.index+' literal SKU');
 await p.locator('[data-v85-row="1"]').click();await p.screenshot({path:out+'/batch-approved.png'});
 check(JSON.stringify(await snapshot(p))===JSON.stringify(original),'Single and batch calibration never mutate original editor project');
 await p.locator('[data-v85-create]').click();await p.waitForFunction(()=>!document.querySelector('.v85-mark-dialog[open]')&&window.BoxStudioV67.getMarkState().variables.sku==='000123');
 const created=await snapshot(p);check(created.masterMarkV100?.profile==='us-side-seal'&&created.variables.crn==='000045'&&created.variables.packageCount==='2'&&created.variables.weightUnit==='LBS'&&created.variables.qrValue==='QR-MASK','Actual editable project created from selected audited Excel row retains all literal values');
 await p.locator('[data-v66-projects]').click();await p.locator('[data-v81-package]').click();await p.waitForSelector('[data-v81-project-package][open]');
 const zip=await native.capture('boxstudio-marks-project.zip',()=>p.locator('[data-v81-export]').click(),120000);await writeFile(out+'/editable-project.zip',zip);check((await inspectProjectPackageV81(zip)).state.masterMarkV100.profile==='us-side-seal','Actual portable project archive retains native managed marker');
 await p.locator('[data-v81-project-package] [data-close]').click();
 const mobile=await open({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1}),q=mobile.p;native2=await nativeDownloadsV74(browser,mobile.ctx,temp+'/b');
 check((await snapshot(q)).projectId!==created.projectId,'Clean 390px browser has no original project');await q.locator('[data-v66-projects]').click();await q.locator('[data-v81-package]').click();await q.waitForSelector('[data-v81-project-package][open]');await(await q.$('[data-v81-file]')).uploadFile(out+'/editable-project.zip');await q.waitForSelector('[data-v81-open]:not([disabled])');await q.locator('[data-v81-open]').click();await q.waitForFunction(()=>document.querySelector('[data-v81-status]')?.textContent.includes('已恢复'));await q.locator('[data-v81-project-package] [data-close]').click();
 const opened=await snapshot(q);assert.deepEqual(opened.markFacesV74,created.markFacesV74);check(opened.variables.sku==='000123'&&opened.variables.crn==='000045'&&opened.masterMarkV100.profile==='us-side-seal','Independent cold restore preserves both native faces and original leading-zero business data');
 await q.waitForFunction(()=>document.querySelector('[data-mark-object="v100-front-sku"] path[data-font-v74]')&&document.querySelector('[data-mark-object="v100-front-notice"] path[data-font-v74]'));check(true,'Cold restore prepares actual master native glyphs before opening export');
 // Actual export UI prepares the bundled fonts; cold unprepared state must
 // not quietly output a system-font fallback.
 await q.locator('[data-mark-preflight]').click();await q.waitForSelector('dialog[open] [data-export="both"]');
 const both=await native2.capture('boxstudio-front-and-side-marks.zip',()=>q.locator('dialog[open] [data-export="both"]').click(),120000);await writeFile(out+'/restored-both-native.zip',both);const bz=out+'/restored-both-native.zip';
 for(const face of ['front','side']){const data=execFileSync('unzip',['-p',bz,face+'-mark.svg']);check(data.toString().includes('data-mark-object="v100-'+face+'-notice"')&&data.toString().includes('data-font-v74'),'Cold restore actual '+face+' native notice/curves export');}
 await q.locator('dialog[open] [data-close]').click();check(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390px actual restored workspace has no horizontal document overflow');
 await q.screenshot({path:out+'/restored-mobile.png'});
 // Actual user entry on desktop verified above; mobile sizing of full proof
 // workspace verified on the same documented customer-dialog controller.
 await q.evaluate(()=>window.BoxStudioV79.openCustomerMarks());await q.waitForSelector('.v85-mark-dialog[open]');
 await q.locator('[data-v85-preview="'+master+'"]').click();await q.waitForFunction(()=>document.querySelector('[data-v85-title]')?.textContent.includes('主生产')&&document.querySelector('[data-v85-pass]')?.textContent==='1');
 check(await q.$eval('.v85-mark-dialog',d=>d.scrollWidth<=d.clientWidth+2&&d.querySelector('[data-v85-download]').getBoundingClientRect().bottom<=d.getBoundingClientRect().bottom+2),'390px real managed proof dialog no overflow and action reachable');await q.screenshot({path:out+'/master-mobile.png'});
 check(errors.length===0,'Zero uncaught browser errors');await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,errors},null,2));console.log('PASS R19 actual managed master spreadsheet/print workflow',checks.length);
}catch(e){if(p)await p.screenshot({path:out+'/failure.png'}).catch(()=>{});throw e;}finally{await native?.dispose();await native2?.dispose();await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});}
