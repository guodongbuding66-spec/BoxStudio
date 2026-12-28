"""Compare *downloaded* native structural SVG/PDF/DXF/GLB against an independent flat panel tiling and folded surfaces. No project JS imports. Distances mm."""
import re,json,math,struct,collections
from pathlib import Path
import xml.etree.ElementTree as ET
D=Path('artifacts/v110-faceted-sleeve/browser')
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
assert s['sizeType']=='manufacturing' and s['compensation']==False and s['sleeveCornerV110']==8.25
L,W,H,T,G,C=[s[k] for k in ('length','width','height','thickness','glue','sleeveCornerV110')]
section=[(C,0),(L-C,0),(L,C),(L,H-C),(L-C,H),(C,H),(0,H-C),(0,C)]
names=['base','bevel-br','right','bevel-tr','top','bevel-tl','left','bevel-bl']
segments2d=list(zip(section,section[1:]+section[:1]));panels={};x=18;y=18
for id,(a,b) in zip(names,segments2d):
 t=x+math.dist(a,b);panels[id]=[(x,y),(t,y),(t,y+W),(x,y+W)];x=t
J=min(0.45*G,.16*W)
panels['glue']=[(x,y),(x+G,y+J),(x+G,y+W-J),(x,y+W)]
edges=collections.Counter(tuple(sorted(e)) for p in panels.values() for e in zip(p,p[1:]+p[:1]))
assert set(edges.values())=={1,2}
expected={k:[] for k in ('CUT','CREASE','PERF','GLUE')}
for e,count in edges.items():expected['CUT' if count==1 else 'CREASE'].append(e)
dims,c=svg(D/'native.svg');rect,pseg=pdf(D/'native.pdf');error={fmt:compare(expected,parsed) for fmt,parsed in [('SVG',segments(c)),('PDF',pseg),('DXF',dxf(D/'native.dxf'))]}
assert max(error.values())<.001 and max(abs(x-y) for x,y in zip(dims,rect))<.001 and len(expected['CUT'])==20 and len(expected['CREASE'])==8
assert math.dist((x+G+18,W+36),dims)<.001
assert (D/'native.ai').read_bytes()==(D/'native.pdf').read_bytes()
data=(D/'native.glb').read_bytes();assert data[:4]==b'glTF' and struct.unpack_from('<I',data,8)[0]==len(data)
n=struct.unpack_from('<I',data,12)[0];j=json.loads(data[20:20+n]);binary=28+n
assert j['extras']['foldProgress']==100 and j['extras']['units']=='meters' and len(j['nodes'])==len(j['meshes'])==9
def pos(pr):
 a=j['accessors'][pr['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3' and 'byteStride' not in v
 v=struct.unpack_from('<%df'%(a['count']*3),data,binary+v.get('byteOffset',0)+a.get('byteOffset',0));return list(zip(*[iter([z*1000 for z in v])]*3))
coords={m['name']:pos(m['primitives'][0]) for m in j['meshes']};assert set(coords)==set(panels)

physical={};positions={}
for id,(a,b) in zip(names,segments2d):
 # Position the octagonal score section in an independent right-handed glTF y-up frame.
 dx=b[0]-a[0];dy=b[1]-a[1];length=math.hypot(dx,dy)
 off=(T*dy/(2*length),-T*dx/(2*length))
 physical[id]=[(u-L/2+off[0],v-H/2+off[1],z) for u,v in [a,b] for z in [W/2,-W/2]]
physical['glue']=[(C+u-L/2,-H/2-T/2,z) for u,z in [(0,W/2),(G,W/2-J),(G,J-W/2),(0,-W/2)]]
per={k:max(max(min(math.dist(a,b) for b in coords[k]) for a in left),max(min(math.dist(a,b) for a in left) for b in coords[k])) for k,left in physical.items()}
assert max(per.values())<.0001,per
assert len(j['meshes'])==9 and [m['name'] for m in j['meshes'] if m['name'] not in names]==['glue'] # neither end is capped
out={'actualDownloadedLineSegments':3*28,'maxStrokeEndpointErrorMm':error,'pdfCompatibleAiByteIdenticalToPdf':True,'glbFoldedOuterCorners':sum(map(len,physical.values())),'maxGlbOuterCornerErrorMm':max(per.values()),'perFaceMm':per,'twoOpenEnds':True,'idealCreaseEnvelopeLWH':[L,W,H],'C':C,'paper':s['materialId'],'paperThicknessMm':T}
(D/'independent.json').write_text(json.dumps(out,indent=2));print('PASS',out)
