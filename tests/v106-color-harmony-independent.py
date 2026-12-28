"""Verify exact color-only changes in *downloaded* native box and mark files.
No imports from the application or the JavaScript HSL algorithm.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from collections import Counter
import io, json, subprocess, xml.etree.ElementTree as ET
import fitz, numpy as np
from PIL import Image
D=Path('artifacts/v106-color-harmony')
rotated={'#ff0000':'#ffff00','#0000ff':'#ff00ff'}
def hx(c): return '#'+''.join('%02x'%round(v*255) for v in c) if c is not None and len(c)==3 else str(c)
def read(kind,label,extension):
 if kind=='box': return (D/('box-'+label+'.'+extension)).read_bytes()
 with ZipFile(D/('marks-'+label+'.zip')) as z:return z.read(kind+'-mark.'+extension)
reports={}
for kind,expected in [('box',{'#ff0000':4,'#0000ff':2}),('front',{'#ff0000':2,'#0000ff':1}),('side',{'#0000ff':4})]:
 old,new=[ET.fromstring(read(kind,l,'svg')) for l in ('before','after')]
 changes=Counter();rasterMarkers=0
 for a,b in zip(old.iter(),new.iter(),strict=True):
  assert a.tag==b.tag
  for k in ['fill','stroke']:
   if a.get(k)!=b.get(k):
    assert rotated[a.get(k)]==b.get(k),(kind,k,a.attrib,b.attrib)
    changes[a.get(k)]+=1;b.set(k,a.get(k))
  if a.tag.endswith('}image'):rasterMarkers+=1
  assert a.attrib==b.attrib
 assert ET.tostring(old)==ET.tostring(new) and changes==expected,(kind,changes,expected)
 pdfs=[fitz.open(stream=read(kind,l,'pdf'),filetype='pdf') for l in ('before','after')];assert all(len(p)==1 and not p[0].get_images() for p in pdfs)
 a,b=[p[0].get_drawings() for p in pdfs];changes=Counter();unchanged=Counter()
 for x,y in zip(a,b,strict=True):
  for k in ['fill','color']:
   if x.get(k)!=y.get(k):
    assert rotated[hx(x[k])]==hx(y[k]);changes[hx(x[k])]+=1;y[k]=x[k]
   else:unchanged[hx(x[k])]+=1
  assert x==y,(kind,x,y)
 assert changes==expected
 if kind!='side':assert unchanged['#ff0000']>=4 and unchanged['#993344']==1,(kind,unchanged)
 masks={}
 with TemporaryDirectory() as tmp:
  svg=Path(tmp)/'after.svg';png=Path(tmp)/'after.png';svg.write_bytes(read(kind,'after','svg'));subprocess.run(['inkscape',str(svg),'--export-filename='+str(png),'--export-dpi=127','--export-background=white','--export-background-opacity=1'],check=True,capture_output=True)
  pix=pdfs[1][0].get_pixmap(matrix=fitz.Matrix(127/72,127/72),alpha=False);images=[np.asarray(Image.open(png).convert('RGB')),np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,3)]
  for ink in [rotated[color] for color in expected]+(['#ff0000','#993344'] if kind!='side' else []):
   areas=[];bounds=[]
   for im in images:
    yy,xx=np.where((np.abs(im.astype(np.int16)-tuple(bytes.fromhex(ink[1:])))<=2).all(axis=2));assert len(xx)>15;areas.append(len(xx));bounds.append([int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())])
   assert max(abs(x-y) for x,y in zip(*bounds))<=2 and abs(areas[0]-areas[1])<=max(50,.12*max(areas)),(kind,ink,areas,bounds);masks[ink]={'areas':areas,'bounds':bounds}
 reports[kind]={'native_pdf_geometry_ops':len(a),'unchanged_svg_nodes':len(list(old.iter())),'changed_channels_per_format':dict(changes),'retained_direct_red':unchanged['#ff0000'],'retained_override':unchanged['#993344'],'masks_127dpi':masks}
with ZipFile(D/'marks-after.zip') as z:
 s=json.loads(z.read('mark-project.json'));assert s['variables']['sku']=='0071' and s['markSwatchesV104'][0]['color']=='#ffff00' and s['markSwatchesV104'][1]['color']=='#ff00ff' and s['markFacesV74']['side']['elements'][0]['id']=='text'
(D/'independent.json').write_text(json.dumps(reports,indent=2));print(json.dumps(reports,ensure_ascii=False))
