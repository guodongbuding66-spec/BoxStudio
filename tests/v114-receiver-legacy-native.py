"""Read actual browser downloads, not BoxStudio geometry or print serializers."""
from pathlib import Path
import base64, io, json, math, os, re, struct, subprocess, tempfile, xml.etree.ElementTree as ET
from collections import Counter
import fitz, numpy as np
from PIL import Image
D=Path('artifacts/v114-receiver-legacy/public')
S=5;PT=72/25.4
slots=[(172.85,401.872,2,32.8),(172.85,495.528,2,32.8),
       (461.35,401.872,2,32.8),(461.35,495.528,2,32.8)]
board=(636.2,651.9);image_box=(230.491,421.2955,175.218,87.609)
colors={'teal':(15,118,110,255),'blue':(29,78,216,255)}
original=(D/'project-image.png').read_bytes()
source=np.asarray(Image.open(io.BytesIO(original)).convert('RGBA'))
assert source.shape==(600,1200,4)
assert set(np.unique(source[:,:,3]))=={0,255}
assert list(source[140,250])==list(colors['blue']) and source[300,600,3]==0
# Known default 0427 millimetre frame, derived independently from the synthetic
# base size and the declared 0.58 placement ratio of the uploaded 2:1 image.
fixture=json.loads((D/'fixture.json').read_text())
b=fixture['base'];pic=fixture['picture']
assert np.allclose([b['x']+pic['x'],b['y']+pic['y'],pic['w'],pic['h']],image_box,rtol=0,atol=1e-8)
def key(a,b):
 return tuple(sorted((tuple(round(float(x),3)for x in a),tuple(round(float(x),3)for x in b))))
def expected_slot_edges():
 for x,y,w,h in slots:
  p=[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
  for i,a in enumerate(p):yield key(a,p[(i+1)%4])
def svg_lines(path):
 root=ET.parse(path).getroot();assert list(map(float,root.get('viewBox').split()))==[0,0,*board]
 layers={}
 for group in root:
  layer=group.get('data-line-type')
  if not layer:continue
  for line in group:
   assert line.get('data-curve')=='line'
   coords=re.findall(r'-?\d+(?:\.\d+)?',line.get('d',''));assert len(coords)==4 and re.fullmatch(r'M [\d.]+ [\d.]+ L [\d.]+ [\d.]+',line.get('d'))
   n=list(map(float,coords));layers.setdefault(layer,[]).append(key(n[:2],n[2:]))
 return layers
def dxf_lines(path):
 # This native CAD handoff uses the original drawing's numeric XY units,
 # not the separate old direct-export Y reflection.
 text=path.read_text().splitlines();pairs=list(zip(text[::2],text[1::2]));out={};r={}
 for k,v in pairs+[('0','EOF')]:
  if k.strip()=='0':
   if r.get('0')=='LINE':
    n=[float(r[c])for c in ['10','20','11','21']];out.setdefault(r['8'],[]).append(key(n[:2],n[2:]))
   r={}
  r[k.strip()]=v.strip()
 return out
def independent_die(label):
 svg=svg_lines(D/(label+'-dieline.svg'));dxf=dxf_lines(D/(label+'-dieline.dxf'))
 assert {k:Counter(v)for k,v in svg.items()}=={k:Counter(v)for k,v in dxf.items()}
 for edge in expected_slot_edges():assert Counter(svg['CUT'])[edge]==1 and Counter(dxf['CUT'])[edge]==1
 doc=fitz.open(D/(label+'-dieline.pdf'));p=doc[0];assert len(doc)==1
 assert max(abs(a/PT-b)for a,b in zip([p.rect.width,p.rect.height],board))<.001
 actual=[]
 for dr in p.get_drawings():
  for item in dr['items']:
   assert item[0]=='l'
   _,a,b=item;actual.append(np.array([[a.x/PT,a.y/PT],[b.x/PT,b.y/PT]]))
 expected=[np.array(edge)for arr in svg.values()for edge in arr];assert len(actual)==len(expected)
 max_err=0
 for e in expected:
  distance=[min(np.max(abs(v-e)),np.max(abs(v[::-1]-e)))for v in actual];idx=int(np.argmin(distance));err=float(distance[idx]);assert err<.001,(e,err);max_err=max(max_err,err);actual.pop(idx)
 doc.close()
 return dict(lines=len(expected),cut=len(svg['CUT']),slot_edges=16,max_pdf_mm_error=max_err)
def pixel_at(image,x,y):
 return np.asarray(image[int(y*S),int(x*S)],dtype='int32')
def independent_pixels(label):
 svg_data=(D/(label+'-artwork.svg')).read_bytes();root=ET.fromstring(svg_data)
 nodes=[n for n in root.iter()if n.tag.endswith('}image')];assert len(nodes)==1
 image=nodes[0];href=image.get('href')or image.get('{http://www.w3.org/1999/xlink}href');assert base64.b64decode(href.split(',')[1])==original
 with tempfile.TemporaryDirectory() as td:
  png=Path(td)/'render.png'
  subprocess.run(['inkscape',str((D/(label+'-artwork.svg')).resolve()),'--export-dpi='+str(S*25.4),'--export-background-opacity=0','--export-filename='+str(png)],env={**os.environ,'XDG_CONFIG_HOME':td,'XDG_CACHE_HOME':td},check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  svg=np.asarray(Image.open(png).convert('RGBA'))
 doc=fitz.open(D/(label+'-artwork.pdf'));assert len(doc)==1;p=doc[0]
 assert max(abs(a/PT-b)for a,b in zip([p.rect.width,p.rect.height],board))<.001
 images=p.get_images(full=True);assert len(images)==1
 xref,smask,w,h,depth,colorspace,*_=images[0];assert smask and (w,h,depth,colorspace)==(1200,600,8,'DeviceRGB')
 rgb=np.frombuffer(fitz.Pixmap(doc,xref).samples,np.uint8).reshape(h,w,3)
 alpha=np.frombuffer(fitz.Pixmap(doc,smask).samples,np.uint8).reshape(h,w)
 assert np.array_equal(alpha,source[:,:,3])
 assert np.array_equal(rgb[alpha==255],source[:,:,:3][alpha==255])
 # A PDF image XObject retains its complete destination rectangle; actual
 # source transparency is present independently, not a white matte.
 rects=p.get_image_rects(xref);assert len(rects)==1
 r=rects[0];actual=[r.x0/PT,r.y0/PT,r.width/PT,r.height/PT];err=max(abs(a-b)for a,b in zip(actual,image_box));assert err<.001
 pix=p.get_pixmap(matrix=fitz.Matrix(S/PT,S/PT),alpha=True);pdf=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width,4)
 points=[]
 for x,y,w,h in slots:
  for frac in [.1,.3,.5,.7,.9]:
   Y=y+h*frac
   for X in [x+.5,x+1,x+1.5]:points.append(('cutout',X,Y,0))
   for X in [x-1,x-2,x+w+1,x+w+2]:points.append(('adjacent',X,Y,colors['teal']))
 x,y,w,h=image_box
 for u,v in [(a,b)for a in [.04,.5,.96]for b in [.04,.5,.96]]:points.append(('transparent-source-over-teal',x+u*w,y+v*h,colors['teal']))
 for u in [.18,.24,.30,.70,.76,.82]:
  for v in [.22,.28,.72,.78]:points.append(('opaque-source-blue',x+u*w,y+v*h,colors['blue']))
 points.append(('unpainted-sheet',10,10,0))
 max_error=0;counts=Counter()
 for mode,image in [('SVG',svg),('PDF',pdf)]:
  for kind,X,Y,expect in points:
   got=pixel_at(image,X,Y)
   if expect==0:assert got[3]==0,(label,mode,kind,X,Y,got.tolist())
   else:
    dev=int(np.max(abs(got-np.array(expect))));assert dev<=2,(label,mode,kind,X,Y,expect,got.tolist());max_error=max(max_error,dev)
   counts[kind]+=1
 doc.close()
 return dict(sample_count=sum(counts.values()),counts=dict(counts),max_channel_error=max_error,max_image_frame_mm_error=err,
             exact_source_alpha_pixels=1200*600,exact_opaque_rgb_pixels=int((alpha==255).sum()))
report={'status':'PASS','limits':'Digital registered RGB/native structure only, no physical press, no ICC CMYK transparency, 0 mm actual bleed','viewports':{}}
for label in ['desktop','390']:
 report['viewports'][label]={'structure':independent_die(label),'ink':independent_pixels(label)}
for suffix in ['artwork.svg','artwork.pdf','dieline.svg','dieline.pdf','dieline.dxf']:
 assert (D/('desktop-'+suffix)).read_bytes()==(D/('390-'+suffix)).read_bytes()
report['identical_native_files']=5
(D/'independent.json').write_text(json.dumps(report,indent=2));print('PASS R33 independent actual native files',json.dumps(report))
