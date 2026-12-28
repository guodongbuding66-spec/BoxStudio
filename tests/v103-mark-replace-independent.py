"""Independent exact output checks on the two-face ZIP downloaded from the UI."""
from collections import Counter
from pathlib import Path
import json, zipfile, xml.etree.ElementTree as ET
import fitz
out=Path('artifacts/v103-mark-replace');results={}
with zipfile.ZipFile(out/'boxstudio-front-and-side-marks.zip') as z:
    j=json.loads(z.read('mark-project.json'))
    assert j['variables']['sku']=='000-BOX'
    for face,wh in [('front',(320,220)),('side',(205,120))]:
        pdf=fitz.open(stream=z.read(f'{face}-mark.pdf'),filetype='pdf'); page=pdf[0]
        svg=ET.fromstring(z.read(f'{face}-mark.svg')); mm=[page.rect.width*25.4/72,page.rect.height*25.4/72]
        assert len(pdf)==1 and all(abs(a-b)<.001 for a,b in zip(mm,wh))
        assert svg.attrib['width']==str(wh[0])+'mm' and svg.attrib['height']==str(wh[1])+'mm'
        assert not page.get_images()
        drawings=page.get_drawings();colors=Counter(tuple(round(c*255) for c in x['fill']) for x in drawings if x['fill'])
        if face=='front':
            glyphs={k:colors[v] for k,v in [('rose',(204,17,51)),('blue',(17,102,187)),('ink',(35,42,50))]}
            assert glyphs=={'rose':len('CRATE'),'blue':len('000-BOX'),'ink':len('CRATE')}
            xml_counts=Counter(p.get('fill') for p in svg.findall('.//{http://www.w3.org/2000/svg}path'))
            assert [xml_counts[x] for x in ['#cc1133','#1166bb','#232a32']]==[5,7,5]
            assert page.get_text().split()==['BOX','BOX'] # protected + unchecked, not hidden
            results['front']={'page_mm':mm,'colored_native_pdf_glyph_paths':glyphs,'matching_svg_paths':dict(xml_counts)}
        else:
            assert page.get_text().splitlines()==['CRATE / 000-BOX','box']
            results['side']={'page_mm':mm,'pdf_text':page.get_text().splitlines()}
results['conclusion']='Physical artboards, native vector output, protected content and two inks verified; not a print-process certification.'
(out/'independent.json').write_text(json.dumps({'status':'PASS',**results},ensure_ascii=False,indent=2))
print('PASS: independent front and side ZIP PDFs/SVG; 17 colored native glyphs, two artboards and literal text.')
