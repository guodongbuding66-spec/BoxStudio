"""Independent path-space and rendered proof of actual phone/desktop production downloads."""
from pathlib import Path
from pypdf import PdfReader
import xml.etree.ElementTree as ET
import json, math, re, subprocess
import numpy as np
from PIL import Image
root=Path('artifacts/v110-operation-stamps')
out=root/'proof';out.mkdir(exist_ok=True); pt=72/25.4
ns={'s':'http://www.w3.org/2000/svg'}
def transform(e,x,y):
    ang=math.radians(e.get('r',0));c,s=math.cos(ang),math.sin(ang);hx,hy=e['w']/2,e['h']/2
    return (e['x']+hx+c*(x-hx)-s*(y-hy), e['y']+hy+s*(x-hx)+c*(y-hy))
def color(x):
    return '#'+''.join(f'{round(float(c)*255):02x}' for c in x)
def independent_run(base):
    doc=json.loads(base.with_suffix('.json').read_text());tree=ET.parse(base.with_suffix('.svg'));pg=PdfReader(base.with_suffix('.pdf')).pages[0]
    W,H=doc['artboard'].values();assert abs(float(pg.mediabox.width)/pt-W)<.001 and abs(float(pg.mediabox.height)/pt-H)<.001
    outpdf=[];colors={c for e in doc['elements'] if e.get('operationStampV110') for p in e['personalHandlingV96']['primitives'] for c in (p['fillColor'],p['strokeColor']) if c}
    state={'s':None,'f':None,'w':0};stack=[];path=[]
    for args,op in pg.get_contents().operations:
        if op==b'q': stack.append(state.copy())
        elif op==b'Q':state=stack.pop()
        elif op in [b'rg',b'RG']:state['s' if op==b'RG' else 'f']=color(args)
        elif op in [b'k',b'K',b'g',b'G']:state['s' if op in [b'K',b'G'] else 'f']=None
        elif op==b'w':state['w']=float(args[0])/pt
        elif op in [b'm',b'l',b'c',b'h']:path.append((op,float_list(args)))
        elif op in [b'f',b'f*',b'S',b'B',b'B*']:
            paint=state['s' if op==b'S' else 'f']
            if paint in colors:outpdf.append((path,paint,state['w'],op))
            path=[]
        elif op in [b'BI',b'Do']:raise AssertionError('Bitmap or embedded form is not expected')
    count=0;points=0;maxerr=0;svgerr=0
    for e in doc['elements']:
        if not e.get('operationStampV110'):continue
        g=tree.find("s:g[@data-mark-object='%s']"%e['id'],ns)
        assert g is not None
        trans=[float(v) for v in re.findall(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?',g.attrib['transform'],re.I)];assert trans==[e['x'],e['y']]+([e['r'],e['w']/2,e['h']/2] if e.get('r') else [])
        local=e['personalHandlingV96']['primitives'];paths=g.findall('s:path',ns);assert len(local)==len(paths)
        size=min(e['w'],e['h']);xoff=(e['w']-size)/2;yoff=(e['h']-size)/2
        for j,p in enumerate(local):
            svg=paths[j];pdf,paint,w,op=outpdf[count];count+=1
            assert len(pdf)==len(p['ops']);assert paint==(p['fillColor'] or p['strokeColor']);assert svg.get('stroke')==(p['strokeColor'] or 'none') and svg.get('fill')==(p['fillColor'] or 'none')
            assert abs(w-p['stroke']*size)<.00001 and abs(float(svg.get('stroke-width'))-p['stroke']*size)<.00001
            assert op==(b'f' if p['fill'] else b'S')
            actualsvg=re.findall(r'([MLCZ])([^MLCZ]*)',svg.get('d'))
            assert len(actualsvg)==len(pdf)
            for m,svgop,(pdfop,values) in zip(p['ops'],actualsvg,pdf):
                assert m[0]==svgop[0] and pdfop=={'M':b'm','L':b'l','C':b'c','Z':b'h'}[m[0]]
                sv=[float(v) for v in svgop[1].split()];assert len(sv)==len(values)==len(m)-1
                for k in range(0,len(sv),2):
                    lx=xoff+size*m[1+k];ly=yoff+size*m[2+k];t=transform(e,lx,ly)
                    svgerr=max(svgerr,math.dist((lx,ly),(sv[k],sv[k+1])))
                    maxerr=max(maxerr,math.dist(t,(values[k]/pt,H-values[k+1]/pt)));points+=1
    assert count==len(outpdf) and count>=10 and maxerr<.00001 and svgerr<.00001
    # Rasterizers do not share any application paths. Production uses white substrate in SVG/PDF.
    prefix=out/base.name;a=prefix.with_suffix('.svg.png');b=prefix.with_suffix('.pdf-raster')
    subprocess.run(['inkscape',str(base.with_suffix('.svg')),'--export-width='+str(W*12),'--export-filename='+str(a)],check=True,capture_output=True)
    subprocess.run(['pdftoppm','-singlefile','-r','304.8','-png',str(base.with_suffix('.pdf')),str(b)],check=True,capture_output=True)
    s=np.array(Image.open(a).convert('RGB'));q=np.array(Image.open(str(b)+'.png').convert('RGB'))[:s.shape[0],:s.shape[1]]
    assert q.shape==s.shape
    mask1=np.min(s,axis=2)<170;mask2=np.min(q,axis=2)<170; iou=np.count_nonzero(mask1&mask2)/np.count_nonzero(mask1|mask2)
    assert iou>.94,(str(base),iou)
    return {'art':base.name,'nativePaths':count,'coordinatePairs':points,'maxPDFmm':maxerr,'maxSVGmm':svgerr,'renderIoU':iou}
def float_list(xs):return [float(a) for a in xs]
rows=[]
import sys
for name in sys.argv[1:] or ['atlas','browser/1440','browser/390']:rows.append(independent_run(root/name))
print(json.dumps(rows,indent=2));(out/'results.json').write_text(json.dumps(rows,indent=2)+'\n')
