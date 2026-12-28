"""Independently inspect native browser downloads; no production module or geometric library."""
import collections, hashlib, json, math, re
from pathlib import Path
import xml.etree.ElementTree as ET
root=Path('artifacts/v107-structure-shelf/browser')
def expected(last):
    # Left strip, body, adjoining top flap, and final tongue; 5 mm board margin.
    bx=26.375; by=5+last+17.625; w=133.125; h=79.25
    panels=[(bx,by,w,h),(5,by,21.375,h),(bx,5+last,w,17.625),(bx,5,w,last)]
    counts=collections.Counter()
    for x,y,pw,ph in panels:
        a,b,c,d=(x,y),(x+pw,y),(x+pw,y+ph),(x,y+ph)
        for l,r in [(a,b),(b,c),(c,d),(d,a)]: counts[tuple(sorted([l,r]))]+=1
    return {'CUT':[e for e,v in counts.items() if v==1],'CREASE':[e for e,v in counts.items() if v==2]},(164.5,by+h+5)
f=lambda s:list(map(float,s))
def svg(file):
    p=ET.parse(file).getroot(); rect=tuple(float(p.attrib[k].replace('mm','')) for k in ['width','height']);res={}
    for t in ['CUT','CREASE']:
        group=p.find(".//{*}g[@id='layer-"+t+"']")
        res[t]=[]
        for path in group:
            v=f(re.fullmatch(r'M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)',path.attrib['d']).groups());res[t].append((v[:2],v[2:]))
    return res,rect
def dxf(file):
    lines=file.read_text().splitlines();pairs=list(zip(lines[::2],lines[1::2]));assert [(9,'$INSUNITS'),(70,'4')]==next([v,(int(pairs[i+1][0]),pairs[i+1][1])] for i,(k,s) in enumerate(pairs) if (v:=(int(k),s))==(9,'$INSUNITS'))
    out={'CUT':[],'CREASE':[]}
    for i,p in enumerate(pairs):
        if p!=('0','LINE'):continue
        d={}
        for key,value in pairs[i+1:]:
            if key=='0':break
            d[key]=value
        if d['8'] in out:out[d['8']].append(((float(d['10']),float(d['20'])),(float(d['11']),float(d['21']))))
    return out,None
def pdf(file):
    data=file.read_bytes().decode('latin-1');pt=25.4/72
    rect=tuple(v*pt for v in f(re.search(r'/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]',data).groups()))
    out={'CUT':[],'CREASE':[]}
    for typ,x,y,u,v in re.findall(r'q /CS(CUT|CREASE) CS [^\n]*? ([\d.]+) ([\d.]+) m ([\d.]+) ([\d.]+) l S Q',data):
        x,y,u,v=f([x,y,u,v]);out[typ].append(((x*pt,rect[1]-y*pt),(u*pt,rect[1]-v*pt)))
    return out,rect
def verify_contours(a,b):
    assert set(a)==set(b)
    errs=[]
    for t in a:
        rem=list(b[t]);assert len(a[t])==len(rem)
        for e in a[t]:
            def err(w):return min(max(math.dist(x,y) for x,y in zip(e,ww)) for ww in [w,w[::-1]])
            near=min(rem,key=err);errs.append(err(near));rem.remove(near)
        assert not rem
    return max(errs)
results=[]
for stem,last in [('1440-base',11.5),('390-base',11.5),('390-variant',20)]:
    witness,board=expected(last)
    for ext,read in [('svg',svg),('dxf',dxf),('pdf',pdf)]:
        file=root/(stem+'.'+ext);paths,sz=read(file);err=verify_contours(paths,witness);assert err<.00065,(stem,ext,err)
        if sz:assert max(abs(a-b) for a,b in zip(sz,board))<.0003
        results.append(dict(file=file.name,cut=len(paths['CUT']),crease=len(paths['CREASE']),maxEndpointErrorMm=err,boardMm=sz))
for ext in ['svg','pdf','dxf']:
    assert (root/('1440-base.'+ext)).read_bytes()==(root/('390-base.'+ext)).read_bytes()
    assert (root/('390-variant.'+ext)).read_bytes()!=(root/('390-base.'+ext)).read_bytes()
assert json.loads((root/'1440-folds.json').read_text())==json.loads((root/'390-folds.json').read_text())
summary={'segmentsIndependentlyMatched':sum(r['cut']+r['crease'] for r in results),'maxEndpointErrorMm':max(r['maxEndpointErrorMm'] for r in results),'downloadedFiles':results}
(root.parent/'independent.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print('PASS',summary['segmentsIndependentlyMatched'],'native structural segments, max endpoint error',summary['maxEndpointErrorMm'],'mm; cross-profile bytes identical, variant differs.')
