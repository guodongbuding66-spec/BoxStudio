"""Read the three native downloads after the real CAD repair. No JS/exporter imports."""
import json,re
from pathlib import Path
from xml.etree import ElementTree as ET
base=Path(__file__).resolve().parent.parent/'artifacts/v101-cad-diagnostics'
p=[(20,20),(10,80),(20,80),(100,20)]
expected=[p[i]+p[(i+1)%4] for i in range(4)]
checks=[]
def ok(value,msg): assert value,msg;checks.append(msg)
def near(a,b,tol): return len(a)==len(b) and all(abs(x-y)<tol for x,y in zip(a,b))
svg=ET.parse(base/'corrected.svg').getroot();ns='{http://www.w3.org/2000/svg}'
ok(svg.get('width')=='250.000mm' and svg.get('height')=='180.000mm','SVG physical mm sheet dimensions')
ok(all(n.tag in [ns+'g',ns+'path',ns+'svg'] for n in svg.iter()),'No SVG marker, text, or diagnostic groups with additional graphics')
paths=list(svg.iter(ns+'path'));ok(len(paths)==4,'SVG has exactly four manufacturing paths')
group=svg.find(f'{ns}g[@id="layer-CUT"]');ok(group is not None and list(group)==paths,'All four SVG paths are on CUT only')
for i,(path,edge) in enumerate(zip(paths,expected)):
 m=re.fullmatch(r'M ([-\d.]+) ([-\d.]+) L ([-\d.]+) ([-\d.]+)',path.get('d',''))
 ok(m and near(list(map(float,m.groups())),edge,1e-8),'SVG physical edge '+str(i+1))
raw=(base/'corrected.dxf').read_text().splitlines();pairs=list(zip(map(int,raw[0::2]),raw[1::2]));unit=pairs.index((9,'$INSUNITS'));ok(pairs[unit+1]==(70,'4'),'DXF declares mm');k=pairs.index((2,'ENTITIES'))+1;end=pairs.index((0,'ENDSEC'),k);ents=[]
for code,val in pairs[k:end]:
 if code==0:ents.append([val,{}])
 else:ents[-1][1][code]=val
ok(len(ents)==4,'DXF has exactly four entities, no extra marker entities')
for i,((typ,v),edge) in enumerate(zip(ents,expected)):ok(typ=='LINE' and v.get(8)=='CUT' and near([float(v[k]) for k in [10,20,11,21]],edge,1e-8),'DXF physical edge '+str(i+1))
pdf=(base/'corrected.pdf').read_bytes().decode('latin-1');pt=72/25.4
mb=re.search(r'/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]',pdf);ok(mb and near([float(v)/pt for v in mb.groups()],[250,180],.001),'PDF media box physical mm')
streams=re.findall(r'(?m)^stream\r?\n(.*?)\r?\nendstream',pdf,re.S);ok(len(streams)==1,'PDF contains one structural paint stream');lines=[s for s in streams[0].splitlines() if s.strip() and not s.startswith('%')];ok(len(lines)==4,'Exactly four PDF painting operations, no screen diagnostics');ok('[/Separation /CutContour' in pdf,'PDF includes named cut plate')
for i,(line,edge) in enumerate(zip(lines,expected)):
 m=re.fullmatch(r'q /CSCUT CS 1 SCN [\d.]+ w \[\] 0 d ([\d.]+) ([\d.]+) m ([\d.]+) ([\d.]+) l S Q',line)
 coords=[] if not m else [float(x)/pt if j%2==0 else 180-float(x)/pt for j,x in enumerate(m.groups())]
 ok(near(coords,edge,.001),'PDF native cut endpoint geometry '+str(i+1))
(base/'native-verification.json').write_text(json.dumps(dict(passed=len(checks),checks=checks,expectedEdgesMm=expected),indent=2)+'\n')
print(len(checks),'independent native file checks')
