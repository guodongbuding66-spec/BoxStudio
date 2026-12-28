"""Independent PDF structure + actual Ghostscript separations. Synthetic ICC only.
Run model and actual browser test first. Never infer physical barcode certification."""
import hashlib,json,subprocess,tempfile
from pathlib import Path
from PIL import Image,ImageChops
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path('artifacts/v89-technical-code-ink')
fixture=json.loads((base/'sample-points.json').read_text())
profile=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve()
digest=hashlib.sha256(profile.read_bytes()).hexdigest()
dpi=254;scale=dpi/25.4
def inspect(path,report,enabled):
 r=PdfReader(path);assert len(r.pages)==1
 assert '/OutputIntents' not in r.trailer['/Root']
 page=r.pages[0];form=next(iter(page['/Resources']['/XObject'].values())).get_object();res=form['/Resources']
 colors=res['/ColorSpace']['/BS88CMYK'];assert colors[0]=='/ICCBased' and colors[1].get_object()['/N']==4
 assert hashlib.sha256(colors[1].get_object().get_data()).hexdigest()==digest==report['profileSha256']
 states=[];active=None;device=[];icc=[]
 for args,op in ContentStream(form,r).operations:
  if op==b'q':states.append(active)
  elif op==b'Q':active=states.pop()
  elif op==b'gs':active=res['/ExtGState'][args[0]].get_object()
  elif op in (b'k',b'K'):
   assert enabled and active is not None
   assert str(active['/OP'])=='False' and str(active['/op'])=='False' and int(active['/OPM'])==0
   color=[float(x) for x in args];assert color[:3]==[0,0,0] and color[3] in [0,.17,1],color
   device.append(color)
  elif op in (b'scn',b'SCN'):icc.append([float(x) for x in args])
  elif op in (b'rg',b'RG',b'g',b'G'):raise AssertionError(op)
 assert (len(device)>0)==enabled and icc and not states
 matrices=[list(map(float,args)) for args,op in ContentStream(page.get_contents(),r).operations if op==b'cm'][1:]
 assert matrices==[p['matrix'] for p in report['placements']]
 return {'devicePaintCount':len(device),'iccPaintCount':len(icc),'iccValues':icc,'directKnockoutCount':device.count([0,0,0,0]),'directK100Count':device.count([0,0,0,1]),'directK17Count':device.count([0,0,0,.17])}
def render(path,d):
 prefix=d/'plate.tif'
 subprocess.run(['gs','-dSAFER','-dBATCH','-dNOPAUSE','-q',f'-r{dpi}','-sDEVICE=tiffsep','-sDefaultCMYKProfile='+str(profile),'-sOutputICCProfile='+str(profile),'-sOutputFile='+str(prefix),str(path.resolve())],check=True)
 plates=[Image.open(d/f'plate({name}).tif') for name in ('Cyan','Magenta','Yellow','Black')]
 assert all(p.mode=='L' and p.size==plates[0].size for p in plates)
 return plates
def xy(m,x,y):
 a,b,c,d,e,f=m;return(a*x+c*y+e,b*x+d*y+f)
def pix(m,x,y):return tuple(round(t*scale) for t in xy(m,x,y))
def at(plates,pt):return [255-p.getpixel(pt) for p in plates]
sets=[('single',base/'single-k.pdf',base/'single-default.pdf',base/'single-k-report.json',base/'single-default-report.json'),('rotated',base/'rotated-k.pdf',base/'rotated-default.pdf',base/'rotated-k-report.json',base/'rotated-default-report.json')]
if (base/'browser/ui-sheet-k.pdf').exists():sets.append(('browser',base/'browser/ui-sheet-k.pdf',base/'browser/ui-sheet-default.pdf',base/'browser/ui-k-report.json',base/'browser/ui-default-report.json'))
results=[];scans=[]
for name,kpath,dpath,krpath,drpath in sets:
 kr=json.loads(krpath.read_text());dr=json.loads(drpath.read_text());ki=inspect(kpath,kr,True);di=inspect(dpath,dr,False)
 ordinary_repeats=2 if kr['actualBleedMm']>0 else 1
 assert ki['iccPaintCount']==3*ordinary_repeats and ki['iccValues']==di['iccValues'][:ordinary_repeats]+di['iccValues'][-2*ordinary_repeats:]
 assert ki['directKnockoutCount']==4 and ki['directK100Count']>400 and ki['directK17Count']==1
 assert kr['technicalCodePolicy']['printedObjectCount']==3*len(kr['placements'])
 points=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td);(t/'opt').mkdir();(t/'default').mkdir()
  pk=render(kpath,t/'opt');pd=render(dpath,t/'default')
  for copy in kr['placements']:
   m=copy['matrix']
   for s in fixture['samples']:
    pt=pix(m,s['x'],s['y']);k=at(pk,pt);default=at(pd,pt);kind=s['kind']
    if kind=='ordinary':assert k==default,(name,copy,s,k,default)
    elif kind=='black':assert k==[0,0,0,255],(name,copy,s,k)
    elif kind=='quiet':assert k==[0,0,0,0],(name,copy,s,k)
    elif kind=='divider':assert k[:3]==[0,0,0] and abs(k[3]-round(.17*255))<=1,(name,copy,s,k)
    points.append({'copy':copy['number'],'name':s['id'],'kind':kind,'optInCMYK8Bit':k,'defaultCMYK8Bit':default})
   for region in fixture['regions']:
    x,y,w,h=[region[k] for k in ['x','y','w','h']]
    corners=[pix(m,a,b) for a,b in [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]]
    box=(min(p[0] for p in corners),min(p[1] for p in corners),max(p[0] for p in corners),max(p[1] for p in corners))
    # Exact code area crop: scan actual K process separation, NOT regenerated SVG.
    crop=pk[3].crop(box);scanpath=base/f'{name}-copy{copy["number"]}-{region["id"]}-k-plate.png';crop.save(scanpath)
    scans.append({'file':str(scanpath),'set':name,'copy':copy['number'],'expected':region['expected']})
  if name=='single':
   # Direct grayscale plate evidence at modest preview scale (plate ink dark).
   pk[3].resize((pk[3].width//2,pk[3].height//2)).save(base/'single-K-plate-preview.png')
   for idx,p in enumerate(pk[:3]):
    p.resize((p.width//2,p.height//2)).save(base/f'single-{"CMY"[idx]}-plate-preview.png')
  changed=[p for p in points if p['kind']=='black' and p['defaultCMYK8Bit']!=p['optInCMYK8Bit']]
  assert changed and any(p['defaultCMYK8Bit'][:3]!=[0,0,0] for p in changed),changed
  for p in pk+pd:p.close()
 results.append({'set':name,'copyCount':len(kr['placements']),'actualMarks':ki,'defaultMarks':di,'observations':points})
 print('PASS',name,len(points),'actual 4-plate positions; process K, knockout, matching ordinary ICC')
(base/'plate-verification.json').write_text(json.dumps({'status':'PASS','device':'Ghostscript tiffsep','dpi':dpi,'sameTargetDefaultCmykAndOutputICC':digest,'results':results,'physicalGrade':None},indent=2))
(base/'scanner-input.json').write_text(json.dumps(scans,indent=2))
