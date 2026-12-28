"""Read actual SVG transforms/instances and independently decoded PDF vector operators.
Reference ink is the unrotated live /box output, not an exported JS rotation matrix.
"""
from pathlib import Path
import json,re,math,hashlib,xml.etree.ElementTree as E
import fitz
d=Path('artifacts/v105-box-rotation');b=d/'browser'; mm=25.4/72
numeric=r'[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?'
numbers=lambda t:list(map(float,re.findall(numeric,t,re.I)))
ident=(1,0,0,1,0,0)
def mul(a,b):
    A,B,C,D,X,Y=a;e,f,g,h,j,k=b
    return(A*e+C*f,B*e+D*f,A*g+C*h,B*g+D*h,A*j+C*k+X,B*j+D*k+Y)
def apply(m,p):
    a,b,c,d,x,y=m;return a*p[0]+c*p[1]+x,b*p[0]+d*p[1]+y
def spin(a,x,y):
    a=math.radians(a);c,s=math.cos(a),math.sin(a);return(c,s,-s,c,x-c*x+s*y,y-s*x-c*y)
def transform(v):
    m=ident
    for k,args in re.findall(r'(\w+)\(([^)]*)\)',v):
        t=numbers(args)
        if k=='translate':w=(1,0,0,1,t[0],t[1] if len(t)>1 else 0)
        elif k=='rotate':w=spin(t[0],*t[1:]) if len(t)>1 else spin(t[0],0,0)
        elif k=='matrix':w=t
        else:raise AssertionError(k)
        m=mul(m,w)
    return m
def svg(f):
    doc=E.parse(f);ids={n.get('id'):n for n in doc.iter() if n.get('id')};lines=[];glyphs=[]
    def visit(el,m):
        tag=el.tag.split('}')[-1];m=mul(m,transform(el.get('transform','')))
        if tag in ('defs','clipPath','mask','pattern'):return
        if tag=='use':
            target=el.get('href') or el.get('{http://www.w3.org/1999/xlink}href');visit(ids[target[1:]],m);return
        if tag=='line' and el.get('x2') and abs(float(el.get('stroke-width',0))-2)<1e-5 and [float(el.get(k,0)) for k in ['x1','y1','x2','y2']]==[0,0,10,4]:
            lines.append([apply(m,(0,0)),apply(m,(10,4))])
        if tag=='path' and (el.get('data-font-v74') or el.get('data-v86-outlined')):
            points=[]
            for cmd,args in re.findall(r'([MLQCZ])([^MLQCZ]*)',el.get('d')):
                a=numbers(args);assert len(a)%2==0;points.extend(apply(m,p) for p in zip(a[::2],a[1::2]))
            glyphs.append(points)
        for c in el:visit(c,m)
    visit(doc.getroot(),ident);return lines,glyphs
def pdf(f):
    lines=[];glyphs=[]
    doc=fitz.open(f);page=doc[0]
    for path in page.get_drawings():
        items=path['items']
        if path['type'] in ('s','fs') and len(items)==1 and items[0][0]=='l' and abs(math.dist(items[0][1],items[0][2])*mm-math.hypot(10,4))<.001:
            # MuPDF's extracted line-width property is axis dependent for nested rotation.
            # Verify the resolved physical pen in the actual page instead at 576 dpi.
            a,z=items[0][1:];dx,dy=z.x-a.x,z.y-a.y;l=math.hypot(dx,dy);x,y=(z.x+a.x)/2,(z.y+a.y)/2;pix=page.get_pixmap(matrix=fitz.Matrix(8,8),clip=fitz.Rect(x-10,y-10,x+10,y+10))
            samples=[sum(pix.pixel(math.floor(8*(x-dy/l*t/mm)-pix.x),math.floor(8*(y+dx/l*t/mm)-pix.y))[:3])/3 for t in [-1.15,-.85,0,.85,1.15]]
            assert samples[0]>245 and samples[4]>245 and max(samples[1:4])<75,(f,samples)
            lines.append([(q.x*mm,q.y*mm) for q in items[0][1:]])
        if path['type']=='f' and path['fill'] and max(abs(x-17/255) for x in path['fill'])<.0004:
            assert all(item[0] in ('l','c') for item in items),items[:2]
            glyphs.append([(q.x*mm,q.y*mm) for segment in items for q in segment[1:]])
    return lines,glyphs
def match(actual,expected):
    assert len(actual)==len(expected),(len(actual),len(expected));used=set();err=0
    for pts in actual:
        near=sorted((max(math.dist(a,b) for a,b in zip(pts,z)),j) for j,z in enumerate(expected) if j not in used and len(pts)==len(z));assert near, (len(pts),[len(z) for z in expected]);err=max(err,near[0][0]);used.add(near[0][1])
    return err
base=json.loads((b/'input-37.5.json').read_text());panel=base['panel'];px,py=panel['x'],panel['y'];ref=[[(72+px,69+py),(82+px,73+py)]]
_,refSvg=svg(b/'zero.svg');_,refPdf=pdf(b/'zero.pdf');assert len(refSvg)==len(refPdf)==1 and len(refSvg[0])>100 and len(refPdf[0])>150
# Compare independent native PDF and SVG of UNROTATED glyph baseline and span as well.
def extents(pts):return[min(p[0] for p in pts),min(p[1] for p in pts),max(p[0] for p in pts),max(p[1] for p in pts)]
baseline=max(abs(a-v) for a,v in zip(extents(refSvg[0]),extents(refPdf[0])));assert baseline<.01,baseline
results=[];sheet=json.loads((b/'sheet.json').read_text())
def verify(f,fn,angle,placements):
    lines,glyphs=fn(f);g=refSvg if fn==svg else refPdf;expected=lambda src:[[apply(mul(place,spin(angle,60+px,64+py)),q) for q in seq] for place in placements for seq in src]
    le=match(lines,expected(ref));ge=match(glyphs,expected(g));assert le<.001 and ge<.002,(f,le,ge);results.append(dict(file=f.name,copies=len(placements),lineEndpointErrorMm=le,glyphControlPointErrorMm=ge,verifiedNativeGlyphPoints=sum(map(len,glyphs))))
for a in [37.5,90]:
    title='angle-'+str(a);verify(b/(title+'.svg'),svg,a,[ident]);verify(b/(title+'.pdf'),pdf,a,[ident])
    for k in ['main','v19','v23']:verify(d/('native-'+str(a)+'-'+k+'.pdf'),pdf,a,[ident])
    live=json.loads((b/('input-'+str(a)+'.json')).read_text())['live'];assert match([live['line']],[[apply(spin(a,px+60,py+64),q) for q in ref[0]]])<.001
    assert (b/(title+'.dxf')).read_bytes()==(b/'zero.dxf').read_bytes()
placements=[x['matrix'] for x in sheet['placements']];assert all(p[:4]==[0,1,-1,0] for p in placements) and len(placements)>=2
verify(b/'sheet.svg',svg,37.5,placements);verify(b/'sheet.pdf',pdf,37.5,placements)
# Exact R23 controls independently reproduce the previous *wrong* angle.
control=json.loads((d/'R23-control.json').read_text());bad={}
for f in sorted(d.glob('R23-*.pdf')):
    v=[[(a.x*mm-px,a.y*mm-py) for a in k[1:]] for path in fitz.open(f)[0].get_drawings() for k in path['items'] if k[0]=='l'];fn=lambda q:min(max(math.dist(a,z) for a,z in zip(q,l)) for l in v);assert fn(control['actuallySerialized'])<.001 and fn(control['requested'])>7;bad[f.name]=fn(control['requested'])
report=dict(scope='actual paper-box .svg/.pdf/.dxf, production PDFs, sheet 90 degrees; no screenshots or native CDR/PDF-X claim',originalWrongLineErrorMm=bad,legacyUnrotatedGlyphBoundsDifferenceMm=baseline,unchangedDxfSHA256=hashlib.sha256((b/'zero.dxf').read_bytes()).hexdigest(),results=results)
(d/'independent.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
