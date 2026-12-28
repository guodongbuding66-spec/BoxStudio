"""Independent SVG XML/PyMuPDF reader for revised 0427 generator proof.
Run after tests/v113-0427-template-artwork.mjs; no browser/renderer code imported."""
import json, math, pathlib, sys, xml.etree.ElementTree as ET
import fitz
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'artifacts/v113-0427-template-artwork')
ns={'s':'http://www.w3.org/2000/svg'}
scale=72/25.4
def distance(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
def dedup(points):
    p=[]
    for v in points:
        if not any(distance(v,e)<1e-6 for e in p): p.append(v)
    return p
def discrepancy(a,b):
    assert a and b
    return max(max(min(distance(p,q) for q in b) for p in a),max(min(distance(q,p) for p in a) for q in b))
def pdfpoints(items):
    out=[]
    for it in items:
        if it[0]=='re':
            r=it[1];out.extend([(r.x0,r.y0),(r.x1,r.y0),(r.x1,r.y1),(r.x0,r.y1)])
        elif it[0]=='l':
            out.extend([(p.x,p.y) for p in it[1:]])
        else: raise AssertionError('unexpected PDF polygon operation '+it[0])
    return dedup([(x/scale,y/scale) for x,y in out])
total=holes=0;max_svg=max_pdf=max_color=0
for preset in ['honey','forest']:
    source=json.loads((root/(preset+'.json')).read_text())
    panels={p['id']:p for p in source['panels']};elements={e['id']:e for e in source['elements']}
    svg=ET.parse(root/(preset+'.svg')).getroot();defs={e.attrib.get('id'):e for e in svg.find('s:defs',ns)};stage=svg.find("s:g[@id='v86-source-artwork']",ns)
    assert len(stage)==len(elements)
    doc=fitz.open(root/(preset+'.pdf'));page=doc[0]
    assert abs(page.rect.width/scale-source['geometry']['width'])<.001
    assert abs(page.rect.height/scale-source['geometry']['height'])<.001
    draws=page.get_drawings();clips=[d for d in page.get_drawings(extended=True) if d['type']=='clip' and d.get('even_odd')]
    assert len(stage)==len(draws)==len(clips), (preset,len(stage),len(draws),len(clips))
    for group,drawing in zip(stage,draws):
        id=group.attrib['data-v86-source-id'];e=elements[id];p=panels[e['panelId']];obj=defs[group.find('.//s:use',ns).attrib['href'][1:]]
        assert group.attrib['data-v86-panel']==e['panelId']
        if e['type']!='production-polygon':
            assert e['id']=='v71-title-lid' and obj.find('.//s:path',ns) is not None
            continue
        ring=[(p['x']+x,p['y']+y) for x,y in e['points']]
        svg_poly=obj.find('s:polygon',ns);actual=[tuple(map(float,v.split(','))) for v in svg_poly.attrib['points'].split()]
        assert svg_poly.attrib['fill'].lower()==e['fillColor'].lower()
        dp=pdfpoints(drawing['items']);assert drawing['type']=='f'
        sdiff=discrepancy(ring,actual);pdiff=discrepancy(ring,dp)
        assert sdiff<.001 and pdiff<.0013,(id,sdiff,pdiff)
        c=[int(e['fillColor'][i:i+2],16)/255 for i in (1,3,5)]
        diff=max(abs(a-b) for a,b in zip(c,drawing['fill']));assert diff<1/255
        max_svg=max(max_svg,sdiff);max_pdf=max(max_pdf,pdiff);max_color=max(max_color,diff);total+=1
    # Actual compositing proof: white ink-free receiver cores. Sample the
    # centre and +/- quarter-length at 144 dpi so each is comfortably inside.
    pix=page.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
    for h in source['record']['slots']:
        b=h['boundsMm']
        for fx in [.35,.5,.65]:
            for fy in [.25,.5,.75]:
                x=round((b['x']+b['w']*fx)*scale*2);y=round((b['y']+b['h']*fy)*scale*2)
                assert tuple(pix.pixel(x,y))==(255,255,255),(preset,h['id'],x,y,pix.pixel(x,y))
                holes+=1
    # The actual folded inner-wall cut-outs are outside all printed faces.
    for side in ['left','right']:
        p=panels[side+'-inner'];delta=0.65 if side=='left' else p['w']-.65
        x=round((p['x']+delta)*scale*2);y=round((p['y']+p['h']*.5)*scale*2)
        assert tuple(pix.pixel(x,y))==(255,255,255),(preset,side,pix.pixel(x,y))
    doc.close()
result={'actualPolygons':total,'svgMaxMm':max_svg,'pdfMaxMm':max_pdf,'rgbMaxError':max_color,'receiverCoreSamples':holes,'notchSamples':4}
(root/'independent.json').write_text(json.dumps(result,indent=2)+'\n')
print('PASS independent SVG XML and native RGB PDF:',result)
