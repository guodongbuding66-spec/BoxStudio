"""Independent PDF/SVG path and pixel evidence for actual type style exports."""
import os,tempfile,subprocess,json
from pathlib import Path
from PIL import Image
import numpy as np
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path('artifacts/v93-type-styles');out={}
def pixels(path):return np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
def iou(a,b):return float(np.logical_and(a,b).sum()/np.logical_or(a,b).sum())
def native(path):
 r=PdfReader(path);seen=set();counts={'cubicSegments':0,'pathPaints':0,'images':0,'textShow':0}
 def rec(obj,res):
  for _,op in ContentStream(obj,r).operations:
   if op==b'c':counts['cubicSegments']+=1
   if op in (b'f',b'f*',b'B',b'B*',b'S',b's'):counts['pathPaints']+=1
   if op in (b'Tj',b'TJ',b"'",b'"'):counts['textShow']+=1
  for x in res.get('/XObject',{}).values():
   v=x.get_object();k=v.indirect_reference.idnum
   if k in seen:continue
   seen.add(k)
   if v['/Subtype']=='/Form':rec(v,v['/Resources'])
   elif v['/Subtype']=='/Image':counts['images']+=1
 for page in r.pages:rec(page.get_contents(),page['/Resources'])
 assert counts['cubicSegments']>30 and counts['images']==counts['textShow']==0,counts;return counts
with tempfile.TemporaryDirectory(prefix='boxstudio-v93-style-proof-') as tmp:
 env={**os.environ,'XDG_CONFIG_HOME':tmp,'XDG_CACHE_HOME':tmp}
 for stem in ('mark','carton','browser/mark','browser/carton'):
  p=base/stem
  if not p.with_suffix('.pdf').exists():continue
  subprocess.run(['pdftocairo','-png','-transp','-r','254','-singlefile',str(p)+'.pdf',str(p)+'-pdf'],check=True)
  subprocess.run(['inkscape',str(p)+'.svg','--export-background-opacity=0','--export-dpi=254','--export-filename='+str(p)+'-svg.png'],check=True,env=env,capture_output=True)
  a,b=pixels(str(p)+'-pdf.png'),pixels(str(p)+'-svg.png');h,w=min(a.shape[0],b.shape[0]),min(a.shape[1],b.shape[1]);assert max(abs(a.shape[0]-b.shape[0]),abs(a.shape[1]-b.shape[1]))<=1;a,b=a[:h,:w],b[:h,:w]
  if stem.endswith('mark'):m=a[:,:,:3].min(axis=2)<240;n=b[:,:,:3].min(axis=2)<240
  else:m=a[:,:,3]>40;n=b[:,:,3]>40
  pm=lambda v:v[:,:,:3]*v[:,:,3,None]/255
  row={'inkIoU':iou(m,n),'meanPremultipliedRgbDifference':float(np.abs(pm(a)-pm(b)).mean()),**native(str(p)+'.pdf')}
  assert row['inkIoU']>.94 and row['meanPremultipliedRgbDifference']<.25,row;out[stem]=row;print('PASS independent',stem,row)
 if (base/'browser/atlas.json').exists() and (base/'browser/carton-svg.png').exists():
  pan=json.loads((base/'browser/atlas.json').read_text());atlas=Image.open(base/'browser/carton-front-atlas.png').convert('RGBA');sheet=Image.open(base/'browser/carton-svg.png').convert('RGBA');w,h=atlas.size
  ref=sheet.transform((w,h),Image.Transform.AFFINE,(pan['w']*10/w,0,pan['x']*10,0,pan['h']*10/h,pan['y']*10),resample=Image.Resampling.BILINEAR);a=np.asarray(atlas).astype(np.float32)[6:-6,6:-6];b=np.asarray(ref).astype(np.float32)[6:-6,6:-6];row={'inkIoU':iou(a[:,:,3]>40,b[:,:,3]>40),'meanPremultipliedRgbDifference':float(np.abs(pm(a)-pm(b)).mean())};assert row['inkIoU']>.88 and row['meanPremultipliedRgbDifference']<1,row;out['actual-front-atlas']=row;ref.save(base/'browser/registered-front-reference.png');print('PASS actual atlas',row)
(base/'independent.json').write_text(json.dumps({'status':'PASS','method':'Independent Poppler PDF/Inkscape SVG render, 254dpi; native path parse','cases':out},indent=2))
