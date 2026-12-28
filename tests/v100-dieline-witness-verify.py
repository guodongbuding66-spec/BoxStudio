"""Independent sample of actual browser-download four-format bundle; not factory certification."""
from PIL import Image
from pypdf import PdfReader
from pathlib import Path
from collections import Counter
import json,hashlib,subprocess,re,zipfile
out=Path('artifacts/v100-dieline-witness');z=zipfile.ZipFile(out/'actual-four-formats.zip');assert z.testzip() is None
raw=z.read('manifest.json');m=json.loads(raw);assert z.read('manifest.sha256').decode().strip()==hashlib.sha256(raw).hexdigest()+'  manifest.json'
for f in m['files']:
 b=z.read(f['path']);assert hashlib.sha256(b).hexdigest()==f['sha256'] and len(b)==f['bytes'];assert b==(out/f['path']).read_bytes()
r=m['review'];assert z.read('dieline.ai')==z.read('dieline.pdf');page=PdfReader(out/'dieline.pdf').pages[0];physical=[float(page.mediabox.width)*25.4/72,float(page.mediabox.height)*25.4/72];assert abs(physical[0]-r['boardMm']['w'])<.001 and abs(physical[1]-r['boardMm']['h'])<.001
ops=Counter(op.decode('ascii') for _,op in page.get_contents().operations);assert ops['S']==r['edgeCount'] and ops['c']==r['nativeCurveCount']
cs=page['/Resources']['/ColorSpace'];actual_names=set(str(v.get_object()[1]).lstrip('/') for v in cs.values());assert actual_names==set(r['spots'].values())
text=z.read('dieline.dxf').decode();pairs=list(zip(text.splitlines()[::2],text.splitlines()[1::2]));assert ('$INSUNITS' in [v for k,v in pairs] and re.search(r'\$INSUNITS\n70\n4\n',text));entities=Counter(v for k,v in pairs if k=='0' and v in {'LINE','ARC','SPLINE'});assert entities['ARC']==4 and sum(entities.values())==r['edgeCount'];assert '/Image' not in z.read('dieline.pdf').decode()
img=Image.open(out/'dimension-proof.jpg');assert img.size==(r['jpegPixels']['width'],r['jpegPixels']['height']) and max(img.size)==4200;ocr=subprocess.run(['tesseract',str(out/'dimension-proof.jpg'),'stdout','--psm','11'],check=True,capture_output=True,text=True).stdout;assert '496 mm' in ocr and re.search(r'496\s*x\s*156\.5',ocr) and '60.5 x 120.5' in ocr,ocr
result={'status':'PASS','aiPdfIdentical':True,'pdfMediaBoxMm':physical,'pdfOperators':dict(ops),'pdfSpotNames':sorted(actual_names),'dxfEntities':dict(entities),'dxfUnits':'millimeters','jpgSize':img.size,'actualOcrNumbers':ocr,'warning':'Independent digital structure files and actual dimension proof, not physical cut or press certification.'};(out/'independent-verification.json').write_text(json.dumps(result,indent=2));print(result)
# Actual new tray, independent line-cycle reconstruction from downloaded DXF.
tp=out/'tapered-tray';tz=zipfile.ZipFile(tp/'actual-four-formats.zip');tm=json.loads(tz.read('manifest.json'));tr=tm['review'];assert tz.testzip() is None
for f in tm['files']:
 b=tz.read(f['path']);assert hashlib.sha256(b).hexdigest()==f['sha256'] and len(b)==f['bytes']
assert tz.read('dieline.ai')==tz.read('dieline.pdf');pr=PdfReader(tp/'dieline.pdf').pages[0];dims=[float(pr.mediabox.width)*25.4/72,float(pr.mediabox.height)*25.4/72];assert abs(dims[0]-tr['boardMm']['w'])<.001 and abs(dims[1]-tr['boardMm']['h'])<.001
po=Counter(op.decode('ascii') for _,op in pr.get_contents().operations);assert po['S']==36 and po['l']==36
lines=(tp/'dieline.dxf').read_text().splitlines();pairs=list(zip(lines[::2],lines[1::2]));edges=[];curr=None
for k,v in pairs:
 if k=='0':
  if curr:edges.append(curr)
  curr={} if v=='LINE' else None
 elif curr is not None and k in ('8','10','20','11','21'):curr[k]=v
assert len(edges)==36;counts=Counter(e['8'] for e in edges);assert counts=={'CUT':28,'CREASE':8};degree=Counter();adj={}
for e in edges:
 if e['8']!='CUT':continue
 a=(float(e['10']),float(e['20']));b=(float(e['11']),float(e['21']));degree[a]+=1;degree[b]+=1;adj.setdefault(a,set()).add(b);adj.setdefault(b,set()).add(a)
assert len(degree)==28 and all(d==2 for d in degree.values());todo=[next(iter(adj))];seen=set()
while todo:
 k=todo.pop()
 if k in seen:continue
 seen.add(k);todo.extend(adj[k]-seen)
assert len(seen)==28
trimg=Image.open(tp/'dimension-proof.jpg');assert trimg.size==(tr['jpegPixels']['width'],tr['jpegPixels']['height']);trocr=subprocess.run(['tesseract',str(tp/'dimension-proof.jpg'),'stdout','--psm','11'],check=True,capture_output=True,text=True).stdout;assert '160 x 110' in trocr and '303.52 mm' in trocr,trocr
result['taperedTray']={'pdfMediaBoxMm':dims,'pdfStrokeOperators':po['S'],'dxfLayers':dict(counts),'closedSingleCutRingNodes':len(seen),'actualJpgPixels':trimg.size,'actualOcr':trocr,'idealCreaseBasis':tr['trayBasis']};(out/'independent-verification.json').write_text(json.dumps(result,indent=2));print('PASS actual new tray ZIP independent native files',result['taperedTray'])
