"""Independent physical SVG / spot PDF / DXF parser. No app imports or raster proxies."""
import json, pathlib, re, sys
from xml.etree import ElementTree as ET
from collections import Counter
out=pathlib.Path('artifacts/v109-dimension-basis'); native=out/'native'; browser=out/'browser'
axes='LWH'
def ordered(t):
 p=t[:2];q=t[2:]
 return tuple(p+q if p<q else q+p)
def parse(pre):
 root=ET.parse(str(pre)+'.svg').getroot(); h=float(root.get('height')[:-2]); V=[];P=[];D=[]
 for group in root:
  k=group.get('data-line-type')
  if k not in ('CUT','CREASE'):continue
  for s in group:
   m=re.fullmatch(r'M ([-.\d]+) ([-.\d]+) L ([-.\d]+) ([-.\d]+)',s.get('d',''));assert m
   V.append((k,ordered(list(map(float,m.groups())))))
 pdf=pathlib.Path(str(pre)+'.pdf').read_bytes().decode('latin1')
 for k,a,b,c,d in re.findall(r'q /CS(CUT|CREASE) CS [^\n]*? d ([-.\d]+) ([-.\d]+) m ([-.\d]+) ([-.\d]+) l S Q',pdf):
  ax,ay,bx,by=map(lambda x:float(x)*25.4/72,[a,b,c,d]);P.append((k,ordered([ax,h-ay,bx,h-by])))
 dx=pathlib.Path(str(pre)+'.dxf').read_text()
 for chunk in dx.split('\n0\nLINE\n')[1:]:
  codes=dict(re.findall(r'(\d+)\n([^\n]+)\n',chunk.split('\n0\n')[0]+'\n'))
  if codes['8'] in ('CUT','CREASE'): D.append((codes['8'],ordered([float(codes[k]) for k in ('10','20','11','21')])))
 assert len(V)==len(P)==len(D)>0
 def distance(r,s):
  return min(max(abs(a-b) for a,b in zip(r,s)),max(abs(a-b) for a,b in zip(r,s[2:]+s[:2])))
 def compare(A,B):
  remaining=B[:];mx=0
  for k,line in A:
   same=[(distance(line,t),i) for i,(kind,t) in enumerate(remaining) if kind==k];err,i=min(same);remaining.pop(i);mx=max(err,mx)
  assert not remaining and mx<.0011,(pre,mx);return mx
 return V,compare(V,P),compare(V,D)
def transform(q,M):
 pts=[]
 for x,y in [q[:2],q[2:]]:
  pts.extend([round(M[0]*x+M[2]*y+M[4],3),round(M[1]*x+M[3]*y+M[5],3)])
 return ordered(pts)
checks={'native_cases':0,'physical_segments':0,'pdf_max_mm':0,'dxf_max_mm':0,'rotated_cut_crease_landmarks':0,'single_crease_landmarks':0,'browser_exports':0}
def validation(pre,meta,expected):
 L,W,H=expected;res=tuple(meta['size'][k] for k in axes);assert all(abs(a-b)<1e-6 for a,b in zip(res,expected)),(res,expected)
 a,e,f=parse(str(pre)+'-single');b,e2,f2=parse(str(pre)+'-sheet')
 # Independent nominal fixture: 5 mm margin + fixed 73 mm wing; back/lid stack and three oriented face spans.
 x=5+73+H;y=5+2*H+W
 vectors=[(x,y,x+L,y),(x,y,x,y+W),(x,y+W,x,y+W+H)]
 sset={(k,ordered(list(d))) for k,d in a};assert all(('CREASE',ordered(list(l))) in sset for l in vectors)
 checks['single_crease_landmarks']+=3
 # Reproject every native single tool path and compare the complete 90° imposed multiset.
 mats=[p['matrix'] for p in meta['plans']];assert all(m[:4]==[0,1,-1,0] for m in mats)
 ex=Counter((k,transform(l,m)) for m in mats for k,l in a);assert ex==Counter(b),(pre,len(ex),len(b));checks['rotated_cut_crease_landmarks']+=len(b)
 checks['pdf_max_mm']=max(checks['pdf_max_mm'],e,e2);checks['dxf_max_mm']=max(checks['dxf_max_mm'],f,f2)
 checks['native_cases']+=1;checks['physical_segments']+=len(a)+len(b)
for off in (0,1):
 for tgt in ('manufacturing','internal','external'):
  p=native/f'mailer-150010-{off}-manufacturing-{tgt}';meta=json.loads(p.with_suffix('.json').read_text())
  delta={'manufacturing':(0,0,0),'internal':(2.25,1.875,1.5),'external':(-3.5,-2.25,-1.125)}[tgt]
  expected=[a+b+(c if off else 0) for a,b,c in zip([300,200,60],delta,[12.125,9.375,2.125])]
  validation(p,meta,expected)
if '--browser' in sys.argv:
 for name,target,expected in [('before','manufacturing',(300,200,60)),('equivalent','manufacturing',(300,200,60)),('reinterpret','external',(296.5,197.75,58.875))]:
  model=native/f'mailer-150010-0-manufacturing-{target}';meta=json.loads(model.with_suffix('.json').read_text());validation(browser/name,meta,expected);checks['browser_exports']+=6
 for w in [1440,390]:
  s=ET.parse(browser/f'reference-{w}.svg').getroot();assert s.get('data-proof-only')=='dimension-basis-v109';read={d.get('data-axis'):(float(d.get('data-span-mm')),float(d.get('data-value-mm'))) for d in s.iter() if d.get('data-axis')};assert read=={'L':(300,303.5),'W':(200,202.25),'H':(60,61.125)}
 for layout in ('single','sheet'):
  for ext in ('svg','pdf','dxf'):
   assert (browser/f'before-{layout}.{ext}').read_bytes()==(browser/f'equivalent-{layout}.{ext}').read_bytes()
   assert (browser/f'before-{layout}.{ext}').read_bytes()!=(browser/f'reinterpret-{layout}.{ext}').read_bytes()
print(json.dumps(checks,indent=2));(out/'independent.json').write_text(json.dumps(checks,indent=2))
