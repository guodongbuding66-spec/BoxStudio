"""Independent actual native print geometry and live panel atlas proof.
Run model + actual browser tests first. Poppler/Inkscape are independent from
BoxStudio's layout/serialization. Only electronic reference, not press proof."""
import os,tempfile,subprocess,json
from pathlib import Path
from PIL import Image
import numpy as np
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path('artifacts/v92-precision-typography')
cases=[('mark-model',True),('carton-model',False)]
if (base/'browser/mark.pdf').exists():cases.append(('browser/mark',True))
if (base/'browser/carton.pdf').exists():cases.append(('browser/carton',False))
def paths(path):
 r=PdfReader(path);seen=set();stats={'pathPaints':0,'cubicSegments':0,'textShowOperators':0,'images':0}
 def read(o,resources):
  for _,op in ContentStream(o,r).operations:
   if op in (b'f',b'f*',b'S',b'B',b'B*',b'b',b'b*',b's'):stats['pathPaints']+=1
   if op==b'c':stats['cubicSegments']+=1
   if op in (b'Tj',b'TJ',b"'",b'"'):stats['textShowOperators']+=1
  for obj in resources.get('/XObject',{}).values():
   v=obj.get_object();key=v.indirect_reference.idnum
   if key in seen:continue
   seen.add(key)
   if v['/Subtype']=='/Form':read(v,v['/Resources'])
   elif v['/Subtype']=='/Image':stats['images']+=1
 for page in r.pages:read(page.get_contents(),page['/Resources'])
 assert stats['pathPaints']>10 and stats['cubicSegments']>20 and stats['textShowOperators']==0 and stats['images']==0,stats
 return stats
def rgba(path):
 return np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
def fit(a,b):
 h,w=min(a.shape[0],b.shape[0]),min(a.shape[1],b.shape[1]);assert abs(a.shape[0]-b.shape[0])<=1 and abs(a.shape[1]-b.shape[1])<=1,(a.shape,b.shape)
 return a[:h,:w],b[:h,:w]
def pm(x):return x[:,:,:3]*x[:,:,3,None]/255
def iou(a,b):
 union=np.logical_or(a,b).sum();return float(np.logical_and(a,b).sum()/union)if union else 0
out={}
with tempfile.TemporaryDirectory(prefix='boxstudio-v92-native-') as tmp:
 env={**os.environ,'XDG_CONFIG_HOME':tmp,'XDG_CACHE_HOME':tmp}
 subprocess.run(['inkscape',str(base/'original-presets.svg'),'--export-dpi=115','--export-filename='+str(base/'original-presets.png')],check=True,env=env,capture_output=True)
 for name,white in cases:
  stem=base/name
  subprocess.run(['pdftocairo','-png','-transp','-r','254','-singlefile',str(stem)+'.pdf',str(stem)+'-pdf'],check=True)
  subprocess.run(['inkscape',str(stem)+'.svg','--export-background-opacity=0','--export-dpi=254','--export-filename='+str(stem)+'-svg.png'],check=True,env=env,capture_output=True)
  a,b=fit(rgba(str(stem)+'-pdf.png'),rgba(str(stem)+'-svg.png'))
  if white:
   # Mark PDF may have process inks + white paper while SVG is RGB. Compare
   # physical glyph footprints independently of display color conversion.
   ma=a[:,:,:3].min(axis=2)<240;mb=b[:,:,:3].min(axis=2)<240
   overlap=iou(ma,mb);stats={'inkMaskIoU':overlap,'inkPixelsPdf':int(ma.sum()),'inkPixelsSvg':int(mb.sum()),'physicalPixels':list(a.shape[:2]),'meanRgbDifference':float(np.abs(a[:,:,:3]-b[:,:,:3]).mean())}
   assert overlap>.93,stats
  else:
   diff=np.abs(pm(a)-pm(b)).mean(axis=2);da=np.abs(a[:,:,3]-b[:,:,3]);stats={'meanPremultipliedRgbDifference':float(diff.mean()),'meanAlphaDifference':float(da.mean()),'inkMaskIoU':iou(a[:,:,3]>40,b[:,:,3]>40),'fracPixelRgbDiffGt6':float((diff>6).mean()),'physicalPixels':list(a.shape[:2])}
   assert stats['meanPremultipliedRgbDifference']<.25 and stats['meanAlphaDifference']<.25 and stats['inkMaskIoU']>.94 and a[0,0,3]==b[0,0,3]==0,stats
  stats.update(paths(str(stem)+'.pdf'));out[name]=stats;print('PASS independent',name,stats)
 if (base/'browser/atlas.json').exists()and (base/'browser/carton-svg.png').exists():
  m=json.loads((base/'browser/atlas.json').read_text());p=m['panel'];atlas=Image.open(base/'browser/carton-front-atlas.png').convert('RGBA');sheet=Image.open(base/'browser/carton-svg.png').convert('RGBA');w,h=atlas.size
  # At physical 10 px/mm, sample the exact registered panel from independently
  # rendered SVG onto actual WebGL atlas dimensions. Ignore renderer's thin
  # visual panel border, which is not print ink.
  crop=sheet.transform((w,h),Image.Transform.AFFINE,(p['w']*10/w,0,p['x']*10,0,p['h']*10/h,p['y']*10),resample=Image.Resampling.BILINEAR)
  a=rgba(base/'browser/carton-front-atlas.png')[6:-6,6:-6];b=np.asarray(crop).astype(np.float32)[6:-6,6:-6]
  stats={'inkMaskIoU':iou(a[:,:,3]>40,b[:,:,3]>40),'meanPremultipliedRgbDifference':float(np.abs(pm(a)-pm(b)).mean()),'atlasPixels':[w,h],'actualPanelMm':[p['w'],p['h']]}
  assert stats['inkMaskIoU']>.88 and stats['meanPremultipliedRgbDifference']<1.0,stats
  crop.save(base/'browser/registered-front-reference.png');out['actual-panel-atlas']=stats;print('PASS actual panel texture vs native registered SVG',stats)
(base/'independent.json').write_text(json.dumps({'status':'PASS','method':'Independent Poppler PDF / Inkscape SVG at 254dpi; actual panel canvas texture','cases':out},indent=2))
