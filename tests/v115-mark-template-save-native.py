"""Independently inspect the native files downloaded by the actual R34 browser task."""
import hashlib
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
import zipfile

import fitz

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'artifacts/v115-mark-template-save')
results = {}
for width in ('1440', '390'):
    folder = root / width
    files = {}
    with zipfile.ZipFile(folder / 'boxstudio-audited-marks.zip') as z:
        assert z.testzip() is None
        report = json.loads(z.read('proof-report.json'))
        assert report['exported'] == 1 and report['blocked'] == 0
        row = report['rows'][0]
        assert row['sku'] == 'ITEM-001' and row['variables']['color'] == 'NATURAL' and row['variables']['size'] == 'M'
        assert len(z.namelist()) == 5
        for face, expected in [('front', (340, 270)), ('side', (220, 260))]:
            svg = z.read(f'001-ITEM-001/{face}.svg')
            pdf = z.read(f'001-ITEM-001/{face}.pdf')
            assert svg == (folder / f'{face}.svg').read_bytes()
            assert pdf == (folder / f'{face}.pdf').read_bytes()
            xml = ET.fromstring(svg)
            assert xml.attrib['width'] == f'{expected[0]}mm' and xml.attrib['height'] == f'{expected[1]}mm'
            assert xml.attrib['viewBox'] == f'0 0 {expected[0]} {expected[1]}'
            objects = [e.attrib['data-mark-object'] for e in xml.iter() if 'data-mark-object' in e.attrib]
            assert ('customer-side-detail' in objects) == (face == 'side')
            glyphs = sum('data-font-v74' in e.attrib for e in xml.iter())
            assert glyphs > 25
            with fitz.open(stream=pdf, filetype='pdf') as doc:
                assert len(doc) == 1
                p = doc[0]
                mm = [p.rect.width * 25.4 / 72, p.rect.height * 25.4 / 72]
                error = max(abs(actual - nominal) for actual, nominal in zip(mm, expected))
                assert error < .001
                drawings = p.get_drawings()
                assert len(drawings) > (200 if face == 'front' else 50)
                files[face] = {'svgSha256': hashlib.sha256(svg).hexdigest(), 'pdfSha256': hashlib.sha256(pdf).hexdigest(),
                               'svgNodes': sum(1 for _ in xml.iter()), 'glyphs': glyphs, 'pdfDrawings': len(drawings), 'pdfMm': mm, 'maxMmError': error}
    results[width] = files
assert results['1440'] == results['390']
(root / 'independent.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
print('PASS independent actual R34 ZIP, four native SVG/PDF files, front+side exact dimensions, unchanged vector hashes, 1440/390:', json.dumps(results, ensure_ascii=False))
