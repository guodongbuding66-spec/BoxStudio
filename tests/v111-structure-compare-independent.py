"""Real configured library preview paths vs actual downloaded native files.
No reliance on internal render logs; compares actual file geometry across formats.
"""
import re,json,math,collections
from pathlib import Path
import xml.etree.ElementTree as ET
D=Path('artifacts/v111-structure-compare')
def svg(path):
 root=ET.parse(path).getroot()
 dims=tuple(float(root.attrib[k].removesuffix('mm')) for k in ('width','height'))
 return dims,{kind:collections.Counter(p.attrib['d'] for group in root.findall('.//{*}g') if group.attrib.get('data-line-type')==kind for p in group) for kind in ['CUT','CREASE','PERF','GLUE']}
def segments(groups):
 return {kind:[((a,b),(c,d)) for path,n in g.items() for _ in range(n) for a,b,c,d in [map(float,re.fullmatch(r'M\s+([\d.-]+)\s+([\d.-]+)\s+L\s+([\d.-]+)\s+([\d.-]+)',path).groups())]] for kind,g in groups.items()}
def dxf(path):
 pairs=list(zip(*[iter(path.read_text().splitlines())]*2))
 assert pairs[pairs.index(('9','$INSUNITS'))+1]==('70','4')
 res={k:[] for k in ('CUT','CREASE','PERF','GLUE')}
 for i,p in enumerate(pairs):
  if p!=('0','LINE'):continue
  d={}
  for k,v in pairs[i+1:]:
   if k=='0': break
   d[k]=v
  if d.get('8') in res:res[d['8']].append(((float(d['10']),float(d['20'])),(float(d['11']),float(d['21']))))
 return res
def pdf(path):
 data=path.read_bytes().decode('latin1');pt=25.4/72
 rect=tuple(float(v)*pt for v in re.search(r'/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]',data).groups())
 out={k:[] for k in ('CUT','CREASE','PERF','GLUE')}
 for typ,x,y,u,v in re.findall(r'q /CS(CUT|CREASE|PERF|GLUE) CS [^\n]*? ([\d.-]+) ([\d.-]+) m ([\d.-]+) ([\d.-]+) l S Q',data):
  x,y,u,v=map(float,[x,y,u,v]);out[typ].append(((x*pt,rect[1]-y*pt),(u*pt,rect[1]-v*pt)))
 return rect,out
def compare(a,b):
 errs=[]
 for k in a:
  rem=list(b[k]);assert len(a[k])==len(rem),(k,len(a[k]),len(rem))
  for e in a[k]:
   def error(other):return min(max(math.dist(x,y) for x,y in zip(e,o)) for o in [other,other[::-1]])
   n=min(rem,key=error);errs.append(error(n));rem.remove(n)
 return max(errs,default=0)
L,W,H=240.5,160.25,50.75
expected=(L+2*H+36,W+2*H+36)
usable=(330-20,410-20)
assert any(x>y for x,y in zip(expected,usable)) and all(x<=y for x,y in zip(expected[::-1],usable))
other=(L+4*H+36,W+4*H+36)
assert all(any(x>y for x,y in zip(r,usable)) for r in [other,other[::-1]])
summaries=[]
import sys
targets=['1440','390']+(['second'] if '--second' in sys.argv else [])
for width in targets:
 expected_this=other if width=='second' else expected
 evidence=json.loads((D/('comparison-'+width+'.json')).read_text()); kinds=['CUT','CREASE','PERF','GLUE']
 lines={k:collections.Counter(d for typ,idx,d in evidence['edges'] if typ==k) for k in kinds}
 a=segments(lines)
 native_dims,native=svg(D/('native-'+width+'.svg'))
 assert native_dims==expected_this and lines==native
 rect,b=pdf(D/('native-'+width+'.pdf'))
 e1=compare(a,dxf(D/('native-'+width+'.dxf')));e2=compare(a,b)
 assert max(e1,e2)<.001 and max(abs(x-y) for x,y in zip(expected_this,rect))<.001
 summaries.append(dict(viewport=width,segments=sum(map(len,a.values())),endpointMaxMm={'DXF':e1,'PDF':e2},pdfMediaBoxMm=rect))
out={'comparison':{'gluedTrayMm':expected,'doubleWallTrayMm':other,'sheetMm':(330,410),'usableMm':usable,'fit':'glued tray 90 degrees only'},'actual':summaries}
(D/'independent.json').write_text(json.dumps(out,indent=2));print('PASS R30 independent 2-stock calculations / native geometry:',out)
