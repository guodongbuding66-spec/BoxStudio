"""Independent physical-format check: ordinary ZIP, native PDF/SVG and actual scanner.
Run after v107-project-versions-browser.mjs, no BoxStudio JS rendering helper required.
"""
from pathlib import Path
from zipfile import ZipFile
from tempfile import TemporaryDirectory
from hashlib import sha256
import json, subprocess, xml.etree.ElementTree as ET, fitz
out=Path('artifacts/v107-project-versions/browser')
report={'packages':{},'files':{},'decodes':[]}
def digest(x):return sha256(x).hexdigest()
for kind in ('box','marks'):
 with ZipFile(out/('saved-'+kind+'.zip')) as z:
  assert z.testzip() is None
  manifest=json.loads(z.read('manifest.json')); doc=json.loads(z.read('project.json'))
  assert manifest['kind']==kind and digest(z.read('project.json'))==manifest['project']['sha256']
  for v in manifest['assets']:assert len(z.read(v['path']))==v['bytes'] and digest(z.read(v['path']))==v['sha256']
  if kind=='box':assert z.read(manifest['assets'][0]['path'])==bytes([1,7,14,38,56,17,72,44,31,99,200,108])
  else:assert doc['markFacesV74']['side']['elements'][0]['textStyleV76']['colorLinkV104']['id']==doc['markSwatchesV104'][0]['id']
  report['packages'][kind]={'files':len(z.namelist()),'assets':len(manifest['assets']),'projectSha256':manifest['project']['sha256']}
for name in ['boxstudio-production.svg','boxstudio-production-1to1.pdf','boxstudio-structure.dxf']:
 a,b=[(out/(prefix+'-'+name)).read_bytes() for prefix in ['before','restored']]
 assert a==b
 if name.endswith('.svg'):assert len(list(ET.fromstring(a).iter()))>5
 if name.endswith('.dxf'):assert b'SECTION' in a and b'ENTITIES' in a and b'LINE' in a.splitlines()
 if name.endswith('.pdf'):
  with fitz.open(stream=a,filetype='pdf') as f:assert len(f[0].get_drawings())>0
 report['files'][name]=digest(a)
with TemporaryDirectory() as t:
 scans=[]
 for phase in ['before','restored']:
  with ZipFile(out/(phase+'-marks.zip')) as z:
   assert z.testzip() is None
   for face in ['front','side']:
    for ext in ['svg','pdf']:
     name=face+'-mark.'+ext; data=z.read(name); h=digest(data)
     if phase=='before':report['files'][name]=h
     else:assert report['files'][name]==h
     if ext=='svg':assert len(list(ET.fromstring(data).iter()))>5
     with fitz.open(stream=data,filetype=ext) as f:
      assert len(f)==1; dim=[round(x*25.4/72,2) for x in [f[0].rect.width,f[0].rect.height]];assert dim==([320,220] if face=='front' else [220,220])
      if face=='front':
       pic=Path(t)/(phase+'-'+ext+'.png');f[0].get_pixmap(matrix=fitz.Matrix(1.8,1.8),alpha=False).save(pic);scans.append(str(pic))
 js="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let all=[];for(const f of process.argv.slice(1)){const r=await readBarcodes(new Blob([readFileSync(f)],{type:'image/png'}),{formats:['QRCode','Code39']});all.push(r.filter(c=>c.isValid).map(c=>[c.format,c.text]).sort());}console.log(JSON.stringify(all));"""
 codes=json.loads(subprocess.check_output(['node','--input-type=module','-e',js,*scans],text=True))
 for values in codes:assert all(any(item[0]==fmt and item[1]=='V26-01' for item in values) for fmt in ['QRCode','Code39']),values
 report['decodes']=codes
(out/'independent.json').write_text(json.dumps(report,indent=2))
print('PASS: standard ZIP verify, binary proof, seven unchanged native exports, both project faces and eight electronic Code39/QR decodes.')
