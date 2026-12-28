# Independent render comparator; requires Inkscape, Poppler, Pillow and GS.
import json, pathlib, subprocess, os, tempfile
from PIL import Image
d=pathlib.Path('artifacts/v87-handoff-pdf')
points=json.loads((d/'points.json').read_text())['points']
with tempfile.TemporaryDirectory() as tmp:
 subprocess.run(['inkscape',str(d/'artwork.svg'),'--export-type=png','--export-filename='+str(d/'svg.png'),'--export-dpi=144','--export-background=white','--export-background-opacity=1'],check=True,env={**os.environ,'XDG_CONFIG_HOME':tmp,'XDG_CACHE_HOME':tmp})
subprocess.run(['pdftoppm','-r','144','-png','-singlefile',str(d/'artwork.pdf'),str(d/'pdf')],check=True)
subprocess.run(['gs','-q','-dSAFER','-dBATCH','-dNOPAUSE','-sDEVICE=pngalpha','-r144','-sOutputFile='+str(d/'pdf-alpha.png'),str(d/'artwork.pdf')],check=True)
svg=Image.open(d/'svg.png').convert('RGB')
pdf=Image.open(d/'pdf.png').convert('RGB')
alpha=Image.open(d/'pdf-alpha.png').convert('RGBA')
checks=[]
for p in points:
 xy=tuple(round(p[k]*144/25.4) for k in ['x','y'])
 sv,pv,av=svg.getpixel(xy),pdf.getpixel(xy),alpha.getpixel(xy)
 assert all(abs(a-b)<=5 for a,b in zip(sv,p['rgb'])), (p,sv)
 assert all(abs(a-b)<=5 for a,b in zip(pv,p['rgb'])), (p,pv)
 if p['name']=='unpainted':
  assert av[3]==0, (p,av)
 else: assert av[3]>=250,(p,av)
 checks.append({'name':p['name'],'xy':xy,'expected':p['rgb'],'svg':sv,'pdf':pv,'pdf_alpha':av})
 print('CHECK',p['name'],sv,pv,av)
(d/'render-results.json').write_text(json.dumps({'status':'PASS','checks':checks},indent=2))
print('PASS independent SVG/PDF render',len(checks))
