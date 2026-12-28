"""Compare *downloaded* native structural SVG/PDF/DXF/GLB against an independent flat panel tiling and folded surfaces. No project JS imports. Distances mm."""
import re,json,math,struct,collections
from pathlib import Path
import xml.etree.ElementTree as ET
D=Path('artifacts/v108-sloped-display/browser')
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
s=json.loads((D/'fixture.json').read_text())['structure']
assert s['sizeType']=='internal' and s['compensation'] and s['thickness']==.5 and s['displayFrontV108']==22.75
# Body coordinate origin = intersection of back / left creases. In the test's internal input mode
# the historical gate adds 1T to manufacturing dimensions; the independent front height is absolute.
T=s['thickness'];L=s['length']+T;W=s['width']+T;H=s['height']+T;F=s['displayFrontV108'];G=min(s['glue'],.15*W,.2*L,36)
def ring(p):return list(zip(p,p[1:]+p[:1]))
panels={'base':[(0,0),(L,0),(L,W),(0,W)],'left':[(0,0),(0,W),(-F,W),(-H,0)],'right':[(L,0),(L,W),(L+F,W),(L+H,0)]}
for side,y,h,d in [('back',0,H,-1),('front',W,F,1)]:
 def along(x,f):return(x,y+d*h*f)
 # Split the two face sides where each short tab touches. Adjacency, not separately
 # authored cut/crease lists, determines whether a line is a fold.
 panels[side]=[along(0,0),along(L,0),along(L,.16),along(L,.82),along(L,1),along(0,1),along(0,.82),along(0,.16)]
 for end,x,sgn in [('left',0,-1),('right',L,1)]:
  panels[side+'-'+end+'-tab']=[along(x,.16),along(x,.82),along(x+sgn*G,.70),along(x+sgn*G,.28)]
edges=collections.Counter(tuple(sorted(e)) for p in panels.values() for e in ring(p))
assert set(edges.values())=={1,2}
x0=18-min(p[0] for points in panels.values() for p in points);y0=18-min(p[1] for points in panels.values() for p in points)
expected={k:[] for k in ('CUT','CREASE','PERF','GLUE')}
for e,count in edges.items():expected['CUT' if count==1 else 'CREASE'].append(tuple((x+x0,y+y0) for x,y in e))
dims,c=svg(D/'native.svg');rect,pdf_segments=pdf(D/'native.pdf');res={fmt:compare(expected,parsed) for fmt,parsed in [('svg',segments(c)),('pdf',pdf_segments),('dxf',dxf(D/'native.dxf'))]}
assert max(res.values())<.001 and max(abs(x-y) for x,y in zip(dims,rect))<.001 and len(expected['CUT'])==28 and len(expected['CREASE'])==8
assert (D/'native.ai').read_bytes()==(D/'native.pdf').read_bytes(), 'PDF-compatible AI, not a proprietary native Adobe editing stream'
# Read native FLOAT32 primitives in metres, including their actual independent front/back board shell.
# glTF has Y up, Z positive toward high back. Outward faces sit 1/2T from score centre.
data=(D/'native.glb').read_bytes();assert data[:4]==b'glTF' and struct.unpack_from('<I',data,8)[0]==len(data)
n=struct.unpack_from('<I',data,12)[0];j=json.loads(data[20:20+n]);binary=28+n
assert j['extras']['foldProgress']==100 and j['extras']['units']=='meters' and len(j['nodes'])==len(j['meshes'])==9
def pos(pr):
 a=j['accessors'][pr['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3' and 'byteStride' not in v
 v=struct.unpack_from('<%df'%(a['count']*3),data,binary+v.get('byteOffset',0)+a.get('byteOffset',0));return list(zip(*[iter([z*1000 for z in v])]*3))
coords={m['name']:pos(m['primitives'][0]) for m in j['meshes']};assert set(coords)==set(panels)
height0=-H/2
physical={'base':[(x,-T/2+height0,z) for x in [-L/2,L/2] for z in [-W/2,W/2]]}
for face,k,h in [('back',1,H),('front',-1,F)]:
 physical[face]=[(x,height0+v,k*(W+T)/2) for x in [-L/2,L/2] for v in [0,h]]
 for end,a in [('left',-1),('right',1)]:
  physical[face+'-'+end+'-tab']=[(a*(L+T)/2,height0+v*h,k*(W/2-u)) for v,u in [(.16,0),(.82,0),(.70,G),(.28,G)]]
for end,a in [('left',-1),('right',1)]:physical[end]=[(a*(L+T)/2,height0+v,z) for v,z in [(0,-W/2),(0,W/2),(F,-W/2),(H,W/2)]]
err=max(max(max(min(math.dist(a,b) for b in right) for a in left),max(min(math.dist(a,b) for b in left) for a in right)) for k,left in physical.items() for right in [coords[k]])
assert err<.0001,err
out={'downloadedPdfCompatibleAiEqualsPdf':True,'downloadedThreeFormatSegments':36*3,'millimetreEndpointMismatch':res,'idealDimensions':{'base':[L,W],'rear':H,'front':F,'glueDepth':G,'slopedEdge':math.hypot(W,H-F)},'actual3DNodes':len(j['nodes']),'glbCornersCrosschecked':sum(map(len,physical.values())),'maxGLBPhysicalCornerMismatchMm':err}
(D/'independent.json').write_text(json.dumps(out,indent=2));print('PASS sloped tray native files:',out)
