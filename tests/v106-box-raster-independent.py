"""Render actual saved SVGs with Inkscape and PDFs with MuPDF. Coordinates come
from the original source frame/corner order, not the production image matrix.
The typed JPEG is sampled independently by Pillow. All measurements digital."""
from pathlib import Path
from PIL import Image
import fitz, json, math, subprocess, tempfile, os, hashlib, base64, xml.etree.ElementTree as E
from pypdf import PdfReader
from pypdf.generic import ContentStream
D=Path('artifacts/v106-box-raster'); B=D/'browser'; source=Image.open(D/'original.jpg').convert('RGB'); src=(D/'original.jpg').read_bytes()
read=lambda f:json.loads(f.read_text())
I=[1,0,0,1,0,0]; pt=72/25.4
def af(m,p):
 a,b,c,d,e,f=m;x,y=p;return (a*x+c*y+e,b*x+d*y+f)
def rot(x,y,a):
 t=math.radians(a);return(60+(x-60)*math.cos(t)-(y-64)*math.sin(t),64+(x-60)*math.sin(t)+(y-64)*math.cos(t))
def dimensions(f):
 if f.suffix=='.svg':
  r=E.parse(f).getroot();return [float(v) for v in r.get('viewBox').split()][2:]
 doc=fitz.open(f);return(doc[0].rect.width/pt,doc[0].rect.height/pt)
def render(f):
 if f.suffix=='.svg':
  with tempfile.TemporaryDirectory() as td:
   o=Path(td)/'page.png';subprocess.run(['inkscape',str(f.resolve()),'--export-background=white','--export-background-opacity=1','--export-dpi=152.4','--export-filename='+str(o)],env={**os.environ,'XDG_CONFIG_HOME':td,'XDG_CACHE_HOME':td},check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); im=Image.open(o).convert('RGB')
 else:
  doc=fitz.open(f);pix=doc[0].get_pixmap(matrix=fitz.Matrix(6/pt,6/pt),alpha=False);im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
 return im
def fit(f):
 w,h=14,8;iw,ih=source.size
 if f=='stretch':return 0.,0.,w,h
 scale=(min if f=='contain' else max)(w/iw,h/ih);W,H=iw*scale,ih*scale
 return ((w-W)/2,(h-H)/2,W,H)
def refs(f,o):
 x,y,w,h=fit(f);points=[]
 for X in [-1.,.8,2.,4.7,6.,8.,9.8,12.,13.2,15.]:
  for Y in [-1.,.8,2.8,5.1,7.2,9.]:
   # Avoid JPEG source-cell boundaries and all antialiased clipping edges.
   U=(X-x)/w;V=(Y-y)/h
   inside=0<X<14 and 0<Y<8 and 0<U<1 and 0<V<1
   if inside:
    if min(abs(U-t) for t in [.25,.5,.75])<.025 or abs(V-.5)<.055:continue
    color=source.getpixel((int(U*source.width),int(V*source.height)))
   else:color=(255,255,255)
   points.append(((X,Y),tuple(round(255+(v-255)*o) for v in color)))
 return points
def same_bytes(f):
 if f.suffix=='.pdf':
  doc=fitz.open(f);xs=doc[0].get_images(full=True);assert len(xs)==1 and xs[0][2:4]==source.size,(f,xs);assert doc.xref_stream_raw(xs[0][0])==src,(f,'DCT')
 else:
  imgs=[e for e in E.parse(f).iter() if e.tag.rsplit('}',1)[-1]=='image'];assert len(imgs)==1
  for e in imgs:
   dat=e.get('href') or e.get('{http://www.w3.org/1999/xlink}href');assert base64.b64decode(dat.split(',')[1])==src
results=[]
def physical(f,info,places,is_tex=False):
 p=info['panel'];a=info['angle'];o=info['opacity'];pf=info['fit']; samples=refs(pf,o)
 if is_tex:im=Image.open(f).convert('RGB');w,h=p['w'],p['h']
 else:im=render(f);w,h=dimensions(f);same_bytes(f)
 err=0
 for m in places:
  for (X,Y),expected in samples:
   lx,ly=rot(70+X,50+Y,a);qx,qy=af(m,(lx+(0 if is_tex else p['x']),ly+(0 if is_tex else p['y'])));v=im.getpixel((int(qx*im.width/w),int(qy*im.height/h)));dev=max(abs(i-j) for i,j in zip(v,expected));err=max(err,dev)
   assert dev<=7,(f,X,Y,expected,v,dev,qx,qy)
 results.append(dict(file=f.name,placements=len(places),samples=len(samples)*len(places),maxChannelError=err))
def matrix(f):
 # Native main output has a single image in the page content. Compose CTM
 # according to PDF semantics; convert source top-left down to PDF up.
 doc=PdfReader(f);p=doc.pages[0];st=[];cur=I;out=[]; H=float(p.mediabox.height)/pt
 def mul(a,b):
  A,B,C,D,E,F=a;g,h,i,j,k,l=b
  return [A*g+C*h,B*g+D*h,A*i+C*j,B*i+D*j,A*k+C*l+E,B*k+D*l+F]
 for ops,op in ContentStream(p.get_contents(),doc).operations:
  if op==b'q':st.append(cur)
  elif op==b'Q':cur=st.pop()
  elif op==b'cm':cur=mul(cur,list(map(float,ops)))
  elif op==b'Do':
   assert ops[0]=='/Im1';out.append([(v[0]/pt,H-v[1]/pt) for v in [af(cur,p) for p in [(0,1),(1,1),(1,0),(0,0)]]])
 assert len(out)==1;return out[0]
p=read(D/'panel.json')
def expect(a,f):
 x,y,w,h=fit(f);return[(p['x']+xx,p['y']+yy) for xx,yy in [rot(70+u,50+v,a) for u,v in [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]]]
errs=lambda actual,expected:max(math.dist(q,r)for q,r in zip(actual,expected))
baseerr=errs(matrix(D/'old-main.pdf'),expect(90,'stretch'));assert baseerr>15
for n in ['v19','v23']:assert not fitz.open(D/('old-'+n+'.pdf'))[0].get_images()
oldsvg=B/'old.svg';old=render(oldsvg);W,H=dimensions(oldsvg);oldHits=[]
for u,v in [(1,1),(5,6),(8,2),(12,7)]:
 x,y=rot(70+u,50+v,90);colour=old.getpixel((int((p['x']+x)*old.width/W),int((p['y']+y)*old.height/H)));assert max(colour)<8,colour;oldHits.append(colour)
geo=[]
for angle in [90,37.5,-28]:
 info=read(B/f'input-{angle}.json');assert(B/f'angle-{angle}.dxf').read_bytes()==(B/'before.dxf').read_bytes()
 expected=expect(angle,'stretch');live=errs([[p['x']+x,p['y']+y]for x,y in info['corners']],expected);assert live<.001,(angle,live)
 if angle==90:assert [[round(x-p['x'],7),round(y-p['y'],7)] for x,y in expected]==[[74,74],[74,88],[66,88],[66,74]]
 # Coordinate proof at native resolution; all 3 fits use the original raw DCT.
 err=errs(matrix(D/f'main-{angle}.pdf'),expect(angle,info['fit']));assert err<.001,(angle,err)
 geo.append(dict(angle=angle,pdfRawCornerErrorMm=err,live2DCornerErrorMm=live))
 for ext in ['pdf','svg']:physical(B/f'single-{angle}.{ext}',info,[I])
 physical(B/f'texture-{angle}.png',info,[I],True)
 if angle!=-28:
  placements=read(B/f'sheet-{angle}.json')['placements'];assert len(placements)>=2 and all(x['rotation']==90 and x['matrix'][:4]==[0,1,-1,0]for x in placements)
  for ext in ['pdf','svg']:physical(B/f'sheet-{angle}.{ext}',info,[x['matrix']for x in placements])
containInfo=read(B/'input--28.json');containMatrices=[row['matrix']for row in read(D/'contain-sheet.json')['placements']];assert len(containMatrices)>=2 and all(m[:4]==[0,1,-1,0] for m in containMatrices)
for ext in ['pdf','svg']:physical(D/f'contain-sheet.{ext}',containInfo,containMatrices)
report={'oldMainOrderedCornerErrorMm':baseerr,'oldV19andV23DroppedImage':True,'oldLiveSvgInkscapeHitRectSamples':oldHits,'rasterPlacedPixels':results,'geometry':geo,'unchangedStructuralDxf':hashlib.sha256((B/'before.dxf').read_bytes()).hexdigest(),'totalSamples':sum(z['samples'] for z in results)}
(D/'independent.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
