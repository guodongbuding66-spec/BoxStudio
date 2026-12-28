"""Independent proof of the migrated legacy V61 positive fixture. No renderer imports."""
import io,json
from pathlib import Path
import fitz,cairosvg,numpy as np
from PIL import Image
root=Path('artifacts/v61-receiver-registered')
expected=[(172.85,401.872,2,32.8),(172.85,495.528,2,32.8),
          (461.35,401.872,2,32.8),(461.35,495.528,2,32.8)]
reported=[tuple(r[k] for k in ('x','y','w','h')) for r in json.loads((root/'slots.json').read_text())]
assert np.allclose(expected,reported,atol=0.001,rtol=0)
S=5
svg=np.array(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=(root/'registered.svg').read_bytes(),dpi=25.4*S,background_color='white'))).convert('RGB'))
doc=fitz.open(root/'registered.pdf');assert len(doc)==1
page=doc[0];images=page.get_images(full=True)
assert len(images)==1 and images[0][2:6]==(840,420,8,'DeviceRGB') and images[0][8]=='DCTDecode'
pix=page.get_pixmap(matrix=fitz.Matrix(25.4*S/72,25.4*S/72),alpha=False)
pdf=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,3)
rows=[]
for n,(x,y,w,h) in enumerate(expected):
 for kind,im in [('svg',svg),('pdf',pdf)]:
  for f in [.1,.5,.9]:
   Y=int((y+f*h)*S)
   core=im[Y,[int((x+q)*S) for q in [.5,1,1.5]]]
   adj=im[Y,[int((x+q)*S) for q in [-2,-1,w+1,w+2]]]
   assert np.all(core==255),(n,kind,f,core)
   assert np.max(np.abs(adj.astype('int32')-np.array([185,28,28])))<=1,(n,kind,f,adj)
   rows.append({'slot':n+1,'format':kind,'fraction':f,'white_samples':3,'colored_adjacent':4})
(root/'independent.json').write_text(json.dumps({'status':'PASS','dpi':25.4*S,'jpeg_pixels':[840,420],'samples':rows},indent=2))
print('PASS V61:',len(rows),'independent physical sections,',len(rows)*3,'white slot samples,',len(rows)*4,'adjacent color samples; original 840x420 JPEG native XObject')
