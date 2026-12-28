"""Independent GEOS reference offset, Inkscape/PyMuPDF native file pixels and plain-DXF edges."""
import ctypes as C, math,re,json,subprocess,sys,xml.etree.ElementTree as ET
from ctypes.util import find_library
from pathlib import Path
from tempfile import TemporaryDirectory
import fitz
from PIL import Image
D=Path('artifacts/v104-receiver-bleed');PT=72/25.4;summary={'status':'PASS','cases':[],'svgPdfSamplePairs':0,'nativeDXFSegments':0,'largestHausdorffMm':0}
def geos_distance(p,q,bleed):
 g=C.CDLL(find_library('geos_c'));P=C.c_void_p
 def fn(n,t,*a):
  f=getattr(g,n);f.restype=t;f.argtypes=a;return f
 ctx=fn('GEOS_init_r',P)()
 read=fn('GEOSGeomFromWKT_r',P,P,C.c_char_p);width=fn('GEOSBuffer_r',P,P,P,C.c_double,C.c_int);bd=fn('GEOSBoundary_r',P,P,P);haus=fn('GEOSHausdorffDistanceDensify_r',C.c_int,P,P,P,C.c_double,C.POINTER(C.c_double));valid=fn('GEOSisValid_r',C.c_byte,P,P);destroy=fn('GEOSGeom_destroy_r',None,P,P)
 def poly(v):return read(ctx,('POLYGON(('+','.join(str(x)+' '+str(y) for x,y in v+[v[0]])+'))').encode())
 a,b=poly(p),poly(q);ref=width(ctx,a,bleed,256);assert valid(ctx,a) and valid(ctx,b) and valid(ctx,ref);actual_bd,ref_bd=bd(ctx,b),bd(ctx,ref);dist=C.c_double();assert haus(ctx,ref_bd,actual_bd,.1,C.byref(dist))==1
 for x in [a,b,ref,ref_bd,actual_bd]:destroy(ctx,x)
 fn('GEOS_finish_r',None,P)(ctx);return dist.value
def points(d):
 ns=list(map(float,re.findall(r'[-+]?(?:\d*\.\d+|\d+)',d)));return list(zip(ns[::2],ns[1::2]))
def dxf(p):
 l=p.read_text().splitlines();pairs=list(zip(l[::2],l[1::2]));rs=[]
 for i,(k,v) in enumerate(pairs):
  if(k,v)!=('0','LINE'):continue
  a={}
  for k,v in pairs[i+1:]:
   if k=='0':break
   a[k]=v
  if a.get('8')=='CUT':rs.append(((float(a['10']),float(a['20'])),(float(a['11']),float(a['21']))))
 return rs
def tx(x,y,m):a,b,c,d,e,f=m;return(a*x+c*y+e,b*x+d*y+f)
def near(a,b):return math.dist(a,b)<.002
def verify(where,name,tmp):
 base=D/where;r=json.loads((base/(name+'.json')).read_text());rr=r['receiverSlotsV102'];bb=rr['bleedV104'];pdf=fitz.open(base/(name+'.pdf'));page=pdf[0];svg=base/(name+'.svg');tree=ET.parse(svg);root=tree.getroot();assert root.find(".//{*}clipPath[@id='v86-bleed']")[0].get('d')==bb['outerBleedPathD']
 orig=points(rr['outerPathD']);pos=points(bb['outerBleedPathD']);dist=geos_distance(orig,pos,.5);assert dist<.002,dist;summary['largestHausdorffMm']=max(summary['largestHausdorffMm'],dist);dx=dxf(base/(name+'.dxf'));placements=r.get('placements') or [{'matrix':[1,0,0,1,0,0]}];samples=0
 def probe(probes,m):
  nonlocal samples
  xy=[(*tx(x,y,m),col) for x,y,col in probes];xmin=math.floor(min(x for x,y,c in xy))-1;xmax=math.ceil(max(x for x,y,c in xy))+1;ymin=math.floor(min(y for x,y,c in xy))-1;ymax=math.ceil(max(y for x,y,c in xy))+1
  sc=30;w=xmax-xmin;h=ymax-ymin;root.set('viewBox',f'{xmin} {ymin} {w} {h}');root.set('width',str(w)+'mm');root.set('height',str(h)+'mm');src=tmp/'crop.svg';tree.write(src,encoding='utf-8');png=tmp/'crop.png';subprocess.run(['inkscape',str(src),'--export-filename='+str(png),'--export-width='+str(w*sc)],capture_output=True,check=True)
  with Image.open(png) as image:
   im=image.convert('RGBA');pix=page.get_pixmap(matrix=fitz.Matrix(sc/PT,sc/PT),clip=fitz.Rect(xmin*PT,ymin*PT,xmax*PT,ymax*PT),alpha=True);ip=Image.frombytes('RGBA',(pix.width,pix.height),pix.samples)
   for x,y,col in xy:
    vals=[im.getpixel((int((x-xmin)*sc),int((y-ymin)*sc))),ip.getpixel((int(x*sc)-pix.x,int(y*sc)-pix.y))]
    for v in vals:
     if col is None:assert v[3]==0,(name,(x,y),col,vals)
     else:assert v[3]>=251 and max(abs(a-b) for a,b in zip(col,v[:3]))<7,(name,(x,y),col,vals)
    samples+=1
 for p in placements:
  m=p['matrix'];rings=[orig]+[points(o['pathD']) for o in rr['slots']]
  for ring in rings:
   for a,b in zip(ring,ring[1:]+ring[:1]):
    aa,bb1=tx(*a,m),tx(*b,m);matches=[1 for c,d in dx if near(aa,c) and near(bb1,d) or near(aa,d) and near(bb1,c)];assert len(matches)==1,(name,a,b);summary['nativeDXFSegments']+=1
  for sl in rr['slots']:
   o=sl['boundsMm'];x,y,w,h=[o[k] for k in ('x','y','w','h')];cx=x+w/2;cy=y+h/2;blue=(37,123,209)
   probe([(x-.4,cy,blue),(x+.25,cy,blue),(x+.75,cy,None),(x+w-.25,cy,blue),(x+w-.75,cy,None),(cx,y+.25,blue),(cx,y+.75,None),(cx,y+h-.25,blue),(cx,y+h-.75,None),(cx,cy,None)],m)
  # Physical top edge is 12mm; only 20..70mm of the editable lid-tuck artwork is red. Test blank neighbor inside and outside.
  red=(223,72,26);probe([(250,11.75,red),(250,11.25,None),(250,12.25,red),(300,11.75,None),(300,12.25,None)],m)
 summary['cases'].append({'mode':where+'/'+name,'placements':len(placements),'samples':samples,'HausdorffMm':dist});summary['svgPdfSamplePairs']+=samples;print('PASS',where,name,len(placements),samples,dist,flush=True)
corpus=json.loads((D/'model/offset-corpus.json').read_text())
summary['GEOSIndependentOffsets']=[]
for item in corpus:
 dist=geos_distance(points(item['outer']),points(item['offset']),item['bleed']);assert dist<.002,(item['thickness'],item['bleed'],dist);summary['GEOSIndependentOffsets'].append({'paperMm':item['thickness'],'bleedMm':item['bleed'],'HausdorffMm':dist});summary['largestHausdorffMm']=max(summary['largestHausdorffMm'],dist)
with TemporaryDirectory() as d:
 for case in sys.argv[1:] or ['model/single','model/sheet','browser/sheet']:verify(*case.split('/'),Path(d))
(D/'independent.json').write_text(json.dumps(summary,indent=2));print(summary,flush=True)
