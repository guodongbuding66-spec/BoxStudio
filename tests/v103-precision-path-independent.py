"""Read the browser-downloaded specimen; independently compute expected press coordinates.
Requires PyMuPDF. No BoxStudio JS, normalization or exporter is used here."""
import json, math, re, xml.etree.ElementTree as ET
from pathlib import Path
import fitz
out=Path('artifacts/v103-precision-path-nodes');source=json.loads((out/'independent-input.json').read_text())
def rot(q,center,a):
    t=a*math.pi/180; x,y=q[0]-center[0],q[1]-center[1]
    return [center[0]+math.cos(t)*x-math.sin(t)*y,center[1]+math.sin(t)*x+math.cos(t)*y]
e=source['base'];g=source['panel'];center=[e['x']+e['w']/2,e['y']+e['h']/2]
nodes=[{k:rot(n[k],center,17) for k in ('p','in','out')} for n in source['nodes']]
# Fixed minimum along physical X, spacing 13.25 mm; unselected nodes identical.
ids=sorted([0,1,3], key=lambda i:(nodes[i]['p'][0],i));x0=nodes[ids[0]]['p'][0]
for rank,i in enumerate(ids):
    dx=x0+13.25*rank-nodes[i]['p'][0]
    for q in nodes[i].values():q[0]+=dx
exp=[]
for i,n in enumerate(nodes):
    b=nodes[(i+1)%len(nodes)]
    exp.append([[p[0]+g['x'],p[1]+g['y']] for p in [n['p'],n['out'],b['in'],b['p']]])
el=ET.parse(out/'printed.svg').find(".//{*}g[@data-artwork-path-v86='v103-nodes-press']")
assert el is not None
nums=lambda s:list(map(float,re.findall(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?',s,re.I)))
tx,ty,r,cx,cy=nums(el.get('transform'))
def svgpoint(p):
    x,y=rot(p,[cx,cy],r);return [tx+x,ty+y]
path=el.find('{*}path');assert path.get('stroke')=='#9b376d' and path.get('fill')=='#e8c95b'
ops=re.findall(r'([MCZ])([^MCZ]*)',path.get('d'));assert [o for o,_ in ops]==['M']+['C']*5+['Z']
cur=svgpoint(nums(ops[0][1]));actual=[]
for _,v in ops[1:-1]:
    v=nums(v);pts=[cur]+[svgpoint(v[j:j+2]) for j in (0,2,4)];actual.append(pts);cur=pts[-1]
def worst(a,b):
    return max(abs(x-y) for s,t in zip(a,b,strict=True) for p,q in zip(s,t,strict=True) for x,y in zip(p,q,strict=True))
sw=worst(actual,exp);assert sw<.00005,sw
pdf=fitz.open(out/'printed.pdf');target=[p for p in pdf[0].get_drawings() if p['color'] and max(abs(a-b/255) for a,b in zip(p['color'],[155,55,109]))<.0001];assert len(target)==1
draw=target[0];curves=[x for x in draw['items'] if x[0]=='c'];assert len(curves)==5 and draw['type']=='fs' and abs(draw['width']*25.4/72-.8)<.001,draw
actual=[[[p[0]*25.4/72,p[1]*25.4/72] for p in c[1:]] for c in curves];pw=worst(actual,exp);assert pw<.0001,pw
report=dict(nativeSvgAndPdfCubics=10,coordinatesPerFormat=40,svgMaxErrorMm=sw,pdfMaxErrorMm=pw,axes='physical panel X',angleDeg=r,spacingMm=13.25,source='real browser production download',renderer='PyMuPDF '+fitz.__version__)
(out/'independent-report.json').write_text(json.dumps(report,indent=2));print(report)
