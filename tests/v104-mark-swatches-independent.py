"""Independent XML/path geometry, native PDF vector and two-format pixel checks, actual R23 ZIPs."""
from pathlib import Path
from collections import Counter
from zipfile import ZipFile
from copy import deepcopy
from tempfile import TemporaryDirectory
from PIL import Image
import json, subprocess, xml.etree.ElementTree as ET, numpy as np, fitz
out=Path('artifacts/v104-mark-swatches')
green=(18,153,102); blue=(40,100,204);override=(153,51,68); tech=(35,31,32)
data={};files=[]
with TemporaryDirectory() as tmp, ZipFile(out/'before-source-edit.zip') as old, ZipFile(out/'boxstudio-front-and-side-marks.zip') as new:
 before=json.loads(old.read('mark-project.json'));after=json.loads(new.read('mark-project.json'));assert before['variables']==after['variables'] and after['variables']['sku']=='0071'
 for face,mm,count in [('front',(320,220),1),('side',(205,120),9)]:
  path=face+'-mark.';o=ET.fromstring(old.read(path+'svg'));n=ET.fromstring(new.read(path+'svg'));orig=deepcopy(n);a=list(o.iter());b=list(n.iter());assert len(a)==len(b);svg_changed=0
  for x,y in zip(a,b):
   if x.get('fill')!=y.get('fill'):
    assert y.tag.endswith('}path') and (x.get('fill'),y.get('fill'))==('#2864cc','#129966');svg_changed+=1;y.set('fill',x.get('fill'))
  assert svg_changed==count and ET.tostring(n)==ET.tostring(o)
  z=[fitz.open(stream=s.read(path+'pdf'),filetype='pdf') for s in (old,new)];assert all(len(pdf)==1 and not pdf[0].get_images() for pdf in z)
  for pdf in z:assert all(abs(A-B)<.001 for A,B in zip(mm,[pdf[0].rect.width*25.4/72,pdf[0].rect.height*25.4/72]))
  ops=[pdf[0].get_drawings() for pdf in z];assert len(ops[0])==len(ops[1]);pdf_changed=0
  rgb=lambda d: tuple(round(c*255) for c in d['fill']) if d['fill'] else None
  colors=Counter(rgb(r) for r in ops[1]);assert colors[green]==count
  for x,y in zip(*ops):
   if x['fill']!=y['fill']:
    assert (rgb(x),rgb(y))==(blue,green);pdf_changed+=1;y['fill']=x['fill']
   assert x==y
  assert pdf_changed==count
  if face=='front':assert colors[blue]==4 and colors[override]==4 and colors[tech]==113 and colors[(128,23,137)]==1
  data[face]={'page_mm':mm,'unchanged_native_pdf_geometry_ops':len(ops[1]),'unchanged_svg_tree_nodes':len(a),'linked_glyphs_changed_per_format':count,'same_direct_color_glyphs':colors[blue],'retained_override_glyphs':colors[override],'unchanged_qr_module_draws':colors[tech],'render_144dpi':{}}
  for ink in [green]+([blue,override] if face=='front' else []):
   boxes=[];sizes=[]
   for ext in ['svg','pdf']:
    doc=fitz.open(stream=new.read(path+ext),filetype=ext);pix=doc[0].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False);arr=np.frombuffer(pix.samples,dtype=np.uint8).reshape((pix.height,pix.width,3));yy,xx=np.where((np.abs(arr.astype('int16')-ink)<=1).all(axis=2));assert len(xx)>80;boxes.append([int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())]);sizes.append(int(len(xx)))
    if face=='front' and ink==green:
     k=144/25.4;png=Path(tmp)/('qr-'+ext+'.png');Image.fromarray(arr).crop(tuple(int(v*k) for v in [177,82,215,120])).save(png);files.append(str(png))
   assert max(abs(x-y) for x,y in zip(*boxes))<=1 and abs(sizes[0]-sizes[1])<=max(10,.02*sizes[0]);data[face]['render_144dpi'][str(ink)]={'bbox_svg_pdf_px':boxes,'color_pixels_within_1_of_255_svg_pdf':sizes}
 decoder="""import {readFileSync} from 'node:fs';import {prepareZXingModule,readBarcodes,ZXING_WASM_VERSION} from 'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let outputs=[];for (const file of process.argv.slice(1))outputs.push((await readBarcodes(new Blob([readFileSync(file)],{type:'image/png'}),{formats:['QRCode']})).filter(i=>i.isValid).map(i=>i.text));console.log(JSON.stringify({version:ZXING_WASM_VERSION,outputs}));"""
 codes=json.loads(subprocess.check_output(['node','--input-type=module','-e',decoder,*files],text=True));assert codes['outputs']==[['R23-0071'],['R23-0071']]
 data['qr_decoder']=codes
(out/'independent.json').write_text(json.dumps({'status':'PASS',**data},indent=2))
print('PASS: before/after native PDF and SVG; 10 changed vector glyphs per format, direct twin/override preserved; SVG/PDF coordinates & RGB masks verified; 2 QR decodes.')
