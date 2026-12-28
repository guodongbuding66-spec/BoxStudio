"""Independently resolve 4 copies of 3 native cubic segments from real production files.
No BoxStudio geometry routines, JS-generated reference coordinates, or screenshots.
"""
import json, math, re, xml.etree.ElementTree as ET
from pathlib import Path
import fitz
out=Path('artifacts/v104-box-pivot');data=json.loads((out/'independent-input.json').read_text())
def rot(q,c,d):
    a=math.radians(d);x=q[0]-c[0];y=q[1]-c[1]
    return [c[0]+math.cos(a)*x-math.sin(a)*y,c[1]+math.sin(a)*x+math.cos(a)*y]
base=data['base'];p=data['panel'];center=[base['x']+base['w']/2,base['y']+base['h']/2];nodes=data['nodes']
def expected(step):
    def cv(q):
        x,y=rot(rot(q,center,17),data['pivot'],step*90)
        return [x+p['x'],y+p['y']]
    return [[cv(v) for v in (n['p'],n['out'],nodes[(j+1)%3]['in'],nodes[(j+1)%3]['p'])] for j,n in enumerate(nodes)]
nums=lambda s:list(map(float,re.findall(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?',s,re.I)))
svg=ET.parse(out/'printed.svg');groups=svg.findall(".//{*}g[@data-artwork-path-v86]");assert len(groups)==4
def vectors(g):
    tx,ty,ang,cx,cy=nums(g.get('transform'))
    def to(p):
        x,y=rot(p,[cx,cy],ang);return [x+tx,y+ty]
    path=g.find('{*}path');assert path.get('stroke')=='#9b376d' and path.get('fill')=='#e8c95b' and abs(float(path.get('stroke-width'))-.8)<.00001
    ops=re.findall(r'([MCZ])([^MCZ]*)',path.get('d'));assert [o for o,_ in ops]==['M','C','C','C','Z']
    cur=to(nums(ops[0][1]));r=[]
    for _,v in ops[1:-1]:
        q=nums(v);path=[cur]+[to(q[j:j+2]) for j in [0,2,4]];r.append(path);cur=path[-1]
    return r
def worst(a,b):
    return max(abs(x-y) for s,t in zip(a,b,strict=True) for p,q in zip(s,t,strict=True) for x,y in zip(p,q,strict=True))
def geometry_diff(actual):
    arr=[[worst(x,expected(i)) for i in range(4)] for x in actual];nearest=[d.index(min(d)) for d in arr];assert sorted(nearest)==[0,1,2,3]
    return max(map(min,arr))
svg_err=geometry_diff([vectors(g) for g in groups]);assert svg_err<.0001,svg_err
pdf=fitz.open(out/'printed.pdf');rows=[d for d in pdf[0].get_drawings() if d['color'] and max(abs(a-b/255) for a,b in zip(d['color'],[155,55,109]))<.0001];assert len(rows)==4
paths=[]
for d in rows:
    cubics=[o for o in d['items'] if o[0]=='c'];assert len(cubics)==3 and d['type']=='fs' and abs(d['width']*25.4/72-.8)<.001
    paths.append([[[q.x*25.4/72,q.y*25.4/72] for q in c[1:]] for c in cubics])
pdf_err=geometry_diff(paths);assert pdf_err<.00015,pdf_err
report=dict(source='real native SVG/PDF browser downloads',copiesIncludingOriginal=4,originalAngle=17,increment=90,pivotMm=data['pivot'],cubicsPerFormat=12,coordinatesPerFormat=96,svgMaxErrorMm=svg_err,pdfMaxErrorMm=pdf_err,renderer='PyMuPDF '+fitz.__version__)
(out/'independent.json').write_text(json.dumps(report,indent=2));print(report)
