"""Actual R21 two-face shipment ZIP native files: independently render SVG and PDF and compare ink/millimeter placement."""
from pathlib import Path
import io,json,subprocess,zipfile
from PIL import Image
import numpy as np
import fitz
d=Path('artifacts/v102-mark-strip')
scale=10
with zipfile.ZipFile(d/'boxstudio-front-and-side-marks.zip') as z:
 project=json.loads(z.read('mark-project.json'))
 scores=[]
 for face in ('front','side'):
  el=project['markFacesV74'][face]['elements']; svg=z.read(face+'-mark.svg'); pdf=z.read(face+'-mark.pdf')
  assert len(el)==4 and [e['icon'] for e in el]==['v95-corner-guards','v95-void-fill','v95-individual-wrap','temperature']
  assert [e['x'] for e in el]==[20,39.5,59,20] and [e['y'] for e in el]==[30,30,30,49.5]
  assert '<image' not in svg.decode() and '<text' not in svg.decode()
  assert len([e for e in el if e.get('temperatureMin')==-4 and e.get('temperatureMax')==9])==1
  tmp=d/(face+'-render.png')
  subprocess.run(['inkscape',str(d/(face+'.svg')),'--export-type=png',f'--export-filename={tmp}','--export-width=2200','--export-height=2000'],check=True,capture_output=True)
  sv=Image.open(tmp).convert('RGBA');bg=Image.new('RGBA',sv.size,'white');bg.alpha_composite(sv);a=np.array(bg.convert('L'))<190
  with fitz.open(stream=pdf,filetype='pdf') as f:
   p=f[0];assert len(f)==1 and not p.get_images() and p.get_drawings(); assert abs(p.rect.width*25.4/72-220)<.01 and abs(p.rect.height*25.4/72-200)<.01
   pix=p.get_pixmap(matrix=fitz.Matrix(scale*25.4/72,scale*25.4/72)); im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
   b=np.array(im.crop((0,0,2200,2000)).convert('L'))<190
  mask=np.zeros_like(a)
  for e in el:
   x,y=round(e['x']*scale),round(e['y']*scale);X,Y=round((e['x']+e['w'])*scale),round((e['y']+e['h'])*scale)
   aa=a[y:Y,x:X];bb=b[y:Y,x:X];union=(aa|bb).sum();assert union>300
   iou=float((aa&bb).sum()/union);scores.append({'face':face,'icon':e['icon'],'IoU':iou});assert iou>.92,(face,e['icon'],iou);mask[y:Y,x:X]=True
  assert not (a&~mask).any() and not (b&~mask).any(), 'ink escaped physical rectangles'
  tmp.unlink()
result={'status':'PASS','regions':scores,'minIoU':min(x['IoU'] for x in scores),'rasterizationOnlyForTesting':True}
(d/'independent.json').write_text(json.dumps(result,indent=2));print('PASS independent native two-face mark strip:',len(scores),'ink regions, minimum IoU',result['minIoU'])
