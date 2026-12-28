"""Independent actual Chromium downloaded package geometry, conditional notice, and barcode raster proof."""
import io,json,subprocess,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
from collections import Counter
import numpy as np
from PIL import Image
from pypdf import PdfReader
base=Path('artifacts/v100-master-mark-production/browser');out=base.parent/'independent';out.mkdir(parents=True,exist_ok=True)
z=zipfile.ZipFile(base/'passed-only-production.zip');report=json.loads(z.read('proof-report.json'));rows=report['rows']
assert report['count']==4 and report['exported']==3 and report['omitted']==1 and not rows[3]['exported']
assert [(r['sourceLineage']['row'],r['sourceLineage']['fields']['sku']['kind'],r['sourceLineage']['fields']['sku']['raw'],r['sku']) for r in rows]==[(2,'excel-text','000123','000123'),(4,'excel-numeric-zero-mask','123','000123'),(7,'excel-numeric-plain','123','123'),(9,'excel-numeric-other','123','123')]
assert rows[1]['sourceLineage']['fields']['sku']['formatCode']=='000000' and rows[3]['sourceLineage']['invalidFields'][0]['address']=='A9'
assert not any(n.startswith('004-') for n in z.namelist())
ns={'s':'http://www.w3.org/2000/svg'};ppi=254;scale=10
proofs=[];regions=[]
# Native SVG/PDF independent renderer uses actual exported ink at real size.
def invoke(args):subprocess.run([str(a) for a in args],capture_output=True,check=True)
def mask(path):return np.asarray(Image.open(path).convert('RGB')).min(axis=2)<175
def rect(m,b):
 x,y,w,h=b;return m[int(y*scale):int((y+h)*scale),int(x*scale):int((x+w)*scale)]
def iou(a,b):
 union=(a|b).sum();return float((a&b).sum()/union) if union else 1.0
js="""import {readFileSync} from 'node:fs';import {prepareZXingModule,readBarcodes} from 'zxing-wasm/reader';prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')}});const b=readFileSync(process.argv[1]);const r=await readBarcodes(new Blob([b],{type:'image/png'}),{tryHarder:true,formats:['Code39Std','QRCode'],maxNumberOfSymbols:2});console.log(JSON.stringify(r.map(x=>({format:x.format,text:x.text}))));"""
expected_rects={'front':{'sku':(10,31,190,23),'references':(10,62,155,28),'weight':(10,97,320,14),'dimensions':(10,115,320,14),'notice':(10,227,320,35)},'side':{'sku':(10,31,230,23),'references':(10,84,230,26),'weight':(10,147,230,14),'dimensions':(10,165,230,14),'notice':(10,185,230,27)}}
sku_masks={};crn_masks={}
for r in rows:
 if not r['exported']:continue
 folder=f"{r['index']:03}-{r['sku']}"
 for face,w,h in [('front',340,280),('side',250,250)]:
  stem=out/f"{r['index']:03}-{face}";svg=stem.with_suffix('.svg');pdf=stem.with_suffix('.pdf');svg.write_bytes(z.read(f'{folder}/{face}.svg'));pdf.write_bytes(z.read(f'{folder}/{face}.pdf'))
  tree=ET.parse(svg);root=tree.getroot();assert root.attrib['width']==f'{w}mm' and root.attrib['height']==f'{h}mm';objects={g.attrib.get('data-mark-object'):g for g in root.findall('s:g',ns)}
  for role in ['sku','references','weight','dimensions']:
   g=objects[f'v100-{face}-{role}'];assert g.findall('s:path',ns) and not g.findall('s:text',ns)
  shown=int(r['variables']['packageCount'])>1;assert (f'v100-{face}-notice' in objects)==shown
  if shown:assert objects[f'v100-{face}-notice'].findall('s:path',ns)
  p=PdfReader(pdf).pages[0];pt=72/25.4;assert abs(float(p.mediabox.width)/pt-w)<.002 and abs(float(p.mediabox.height)/pt-h)<.002
  ops=Counter(op.decode() for _,op in p.get_contents().operations)
  assert ops['Do']==0 and ops['BI']==0 and ops['c']>100 and ops['Tj']==(1 if face=='front' else 0),ops
  if face=='front':assert r['sku'] in p.extract_text(),(r['sku'],p.extract_text())
  sp=out/f"{r['index']:03}-{face}-svg.png";pp=out/f"{r['index']:03}-{face}-pdf"
  invoke(['inkscape',svg,'--export-filename='+str(sp),'--export-width='+str(w*scale)])
  invoke(['pdftoppm','-r',str(ppi),'-singlefile','-png',pdf,pp])
  a=mask(sp);b=mask(str(pp)+'.png')[:a.shape[0],:a.shape[1]];assert a.shape==b.shape
  for role,bb in expected_rects[face].items():
   aa=rect(a,bb);bbm=rect(b,bb);match=iou(aa,bbm);pixels=int(aa.sum());pdfpixels=int(bbm.sum())
   if role=='notice' and not shown:assert pixels==pdfpixels==0,(r['index'],face,pixels,pdfpixels)
   else:assert pixels>100 and pdfpixels>100 and match>.94,(r['index'],face,role,match)
   regions.append({'row':r['index'],'face':face,'role':role,'inkPixelsSvg':pixels,'inkPixelsPdf':pdfpixels,'inkIou':match})
   if role=='sku':sku_masks[(r['index'],face)]=bbm
   if role=='references':crn_masks[(r['index'],face)]=bbm
  result={'row':r['index'],'face':face,'sizeMm':[w,h],'nativeCurveOperators':ops['c'],'imageXObjects':ops['Do'],'textShowOperators':ops['Tj'],'noticePrinted':shown}
  if face=='front':
   x,y,ww,hh=[int(v*scale) for v in (10,138,250,80)]
   codecrop=out/f"{r['index']:03}-external-code-crop.png";Image.open(str(pp)+'.png').crop((x,y,x+ww,y+hh)).save(codecrop)
   decoded=json.loads(subprocess.check_output(['node','--input-type=module','-e',js,str(codecrop)],text=True));assert {'format':'Code39','text':r['sku']} in decoded and {'format':'QRCode','text':r['variables']['qrValue']} in decoded,decoded
   result['externalRasterDecode']=decoded
  proofs.append(result)
for face in ['front','side']:
 assert np.array_equal(sku_masks[(1,face)],sku_masks[(2,face)]) and not np.array_equal(sku_masks[(1,face)],sku_masks[(3,face)])
 assert np.array_equal(crn_masks[(1,face)],crn_masks[(2,face)]) and not np.array_equal(crn_masks[(1,face)],crn_masks[(3,face)])
# Report digital checks and source lineage match independent decoded actual files.
if (base/'restored-both-native.zip').exists():
 rz=zipfile.ZipFile(base/'restored-both-native.zip')
 for face in ['front','side']:
  for ext in ['svg','pdf']:assert rz.read(f'{face}-mark.{ext}')==z.read(f'002-000123/{face}.{ext}'),(face,ext)
 restored_byte_match=True
else:restored_byte_match=False
result={'status':'PASS','actualRows':3,'blockedRows':1,'renderDpi':ppi,'regionsCompared':len(regions),'minInkIou':min(r['inkIou'] for r in regions),'nativeFiles':proofs,'regions':regions,'restoredNativeByteExact':restored_byte_match,'leadingZeroProof':'Excel text and numeric 000000 mask actual native SKU/CRN masks identical on both faces; General 123/45 actual masks distinct; three external barcode and QR payloads exact; A9 blocked, no files.'}
(out/'results.json').write_text(json.dumps(result,indent=2));print('PASS independent R19',json.dumps({k:v for k,v in result.items() if k not in ['regions','nativeFiles']}))
