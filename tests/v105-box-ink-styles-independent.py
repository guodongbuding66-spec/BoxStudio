"""Compare actual browser-generated native sheet SVG/PDF before/after. No app modules."""
from pathlib import Path
from collections import Counter
from tempfile import TemporaryDirectory
import json, subprocess, xml.etree.ElementTree as ET
import numpy as np, fitz
from PIL import Image
D=Path('artifacts/v105-box-ink-styles');blue='#2864cc';green='#129966';red='#993344'
def rgbhex(c):
 return '#'+''.join('%02x'%round(v*255) for v in c) if c is not None and len(c)==3 else str(c)
before,after=[ET.parse(D/(n+'.svg')).getroot() for n in ('before','after')];origNodes=len(list(after.iter()))
changes=Counter()
for x,y in zip(before.iter(),after.iter(),strict=True):
 assert x.tag==y.tag
 for k in ('fill','stroke'):
  if x.get(k)!=y.get(k):
   assert (x.get(k),y.get(k))==(blue,green)
   changes[(k,x.tag.split('}')[-1])]+=1;y.set(k,x.get(k))
 assert x.attrib==y.attrib,(x.tag,x.attrib,y.attrib)
assert ET.tostring(before)==ET.tostring(after)
assert sum(changes.values())==5 and sum(n for (k,_),n in changes.items() if k=='stroke')==1,changes
docs=[fitz.open(D/(n+'.pdf')) for n in ['before','after']];op0,op1=[pdf[0].get_drawings() for pdf in docs];assert all(len(pdf)==1 and not pdf[0].get_images() for pdf in docs)
regs=[json.loads((D/(n+'.json')).read_text()) for n in ['before','after']]
assert regs[0]['placements']==regs[1]['placements'] and regs[0]['objects']==regs[1]['objects']
copies=regs[1]['count'];assert copies==1
changed=Counter();kept=Counter()
for x,y in zip(op0,op1,strict=True):
 for k in ['fill','color']:
  if x[k]!=y[k]:
   assert rgbhex(x[k])==blue and rgbhex(y[k])==green,(k,x[k],y[k])
   changed[k]+=1;y[k]=x[k]
  else:kept[rgbhex(x[k])]+=1
 assert x==y,'unchanged native geometry and material other than intended colors'
assert changed=={'fill':4*copies,'color':copies} and kept[red]==copies and kept[blue]>=5*copies,(changed,kept)
with TemporaryDirectory() as t:
 png=Path(t)/'sheet.png';svg=(D/'after.svg').resolve();subprocess.run(['inkscape',str(svg),'--export-filename='+str(png),'--export-dpi=127','--export-background=white','--export-background-opacity=1'],check=True,capture_output=True)
 rgb=Image.open(png).convert('RGB');page=docs[1][0];pix=page.get_pixmap(matrix=fitz.Matrix(127/72,127/72),alpha=False);images=[np.asarray(rgb),np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,3)]
 masks={}
 for ink in [green,blue,red]:
  color=tuple(bytes.fromhex(ink[1:]));areas=[];bbs=[]
  for im in images:
   yy,xx=np.where((np.abs(im.astype(np.int16)-color)<=2).all(axis=2));assert len(xx)>25;areas.append(len(xx));bbs.append([int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())])
  assert max(abs(a-b) for a,b in zip(*bbs))<=2 and abs(areas[0]-areas[1])<=max(50,.10*max(areas)),(color,areas,bbs)
  masks[ink]={'svg_pdf_color_pixels':areas,'svg_pdf_bbox':bbs}
 # Decode the actual code rendered from each emitted sheet, not a fresh barcode API.
 code=next(e for e in regs[1]['objects'] if e['id']=='qr');bb=code['bounds'];m=regs[1]['placements'][0]['matrix'];pts=[(m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]) for x in [bb['minX'],bb['maxX']] for y in [bb['minY'],bb['maxY']]];xs,ys=zip(*pts);crop=tuple(round(v*5) for v in [min(xs)-2,min(ys)-2,max(xs)+2,max(ys)+2]);pngs=[]
 for i,im in enumerate(images):
  f=Path(t)/('qr-'+str(i)+'.png');Image.fromarray(im).crop(crop).save(f);pngs.append(str(f))
 script="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let a=[];for(const p of process.argv.slice(1))a.push((await readBarcodes(new Blob([readFileSync(p)],{type:'image/png'}),{formats:['QRCode']})).filter(r=>r.isValid).map(r=>r.text));console.log(JSON.stringify(a));"""
 decoded=json.loads(subprocess.check_output(['node','--input-type=module','-e',script,*pngs],text=True));assert decoded==[['R24-0071'],['R24-0071']],decoded
report={'status':'PASS','native_svg_nodes':origNodes,'unchanged_native_pdf_geometry_operations':len(op0),'svg_tint_changes':[{'channel':k,'element':tag,'count':v} for (k,tag),v in changes.items()],'pdf_tint_changes':dict(changed),'unchanged_same_blue_paints':kept[blue],'unchanged_local_override_paints':kept[red],'native_RGB_pixel_masks_127dpi':masks,'independent_QR_decodes':decoded}
(D/'independent.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
