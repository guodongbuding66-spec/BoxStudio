"""Independent reader / native LCMS / real C M Y K plate and no-paint alpha / decoded plate crops.
Use only public synthetic test ICC. Inputs are shipped PDFs, not editor screenshots.
Run model + browser first. Ghostscript configured with matching output profile for device numbers.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, hashlib,subprocess,ctypes as C,math,re,sys,xml.etree.ElementTree as ET
import fitz
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream
D=Path('artifacts/v105-receiver-process-bleed');ICC=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve();H=hashlib.sha256(ICC.read_bytes()).hexdigest()
dpi=127;scale=dpi/25.4;mmpt=72/25.4
L=C.CDLL('liblcms2.so.2');P=C.c_void_p;U=C.c_uint32
def bind(n,args,result):
 f=getattr(L,n);f.argtypes=args;f.restype=result;return f
srgb=bind('cmsCreate_sRGBProfile',[],P)();data=C.create_string_buffer(ICC.read_bytes());op=bind('cmsOpenProfileFromMem',[P,U],P)(data,len(data)-1)
tran=bind('cmsCreateTransform',[P,U,P,U,U,U],P)(srgb,(4<<16)|(3<<3)|2,op,(6<<16)|(4<<3)|2,1,256);do=bind('cmsDoTransform',[P,P,P,U],None);assert tran
def rgb(rgb):
 inp=(C.c_uint16*3)(*[round(i*65535/255) for i in rgb]);out=(C.c_uint16*4)();do(tran,inp,out,1);return [round(v/257) for v in out]
blue=rgb([37,123,209]);white=rgb([255,255,255]);black=rgb([0]*3)
assert len(set(blue))>1 and any(black[:3])
edgeRed=rgb([223,72,26])
def ring(d):
 return [tuple(map(float,p)) for p in re.findall(r'[ML] ([-.0-9]+) ([-.0-9]+)',d)]
def segments(pts):return zip(pts,pts[1:]+pts[:1])
def cuts(file):
 lines=file.read_text().splitlines();kv=list(zip(lines[::2],lines[1::2]));out=[]
 for i,p in enumerate(kv):
  if p!=('0','LINE'):continue
  e={}
  for k,v in kv[i+1:]:
   if k=='0':break
   e[k]=v
  if e.get('8')=='CUT':out.append(((float(e['10']),float(e['20'])),(float(e['11']),float(e['21']))))
 return out
def xy(m,x,y):
 a,b,c,d,e,f=m;return (a*x+c*y+e,b*x+d*y+f)
def pt(m,x,y,s=scale):return tuple(int(v*s) for v in xy(m,x,y))
def maxerr(a,b):return max(abs(u-v) for u,v in zip(a,b))
samples=json.loads((D/'sample-points.json').read_text());results=[];scans=[];count={'holes':0,'adjacentICC':0,'codeAndQuietZone':0,'unpaintedAlpha':0,'kDecodes':0,'insideSlotBleed':0,'authoredOuter':0,'unpaintedOuter':0,'nativeDxfCutSegments':0};worst=0
def checkcase(stem,mode,d):
 global worst
 path=D/(stem+'-'+mode+'.pdf');r=json.loads((D/(stem+'-'+mode+'.json')).read_text())
 h=r['receiverProcessV103'];assert r['profileSha256']==H==h['profileSha256'] and r['lcmsFlags']==256 and r['renderingIntentNumber']==1;assert h['technicalCodeMode']==('process-k-only' if mode=='k' else 'icc-converted')
 reader=PdfReader(path);page=reader.pages[0];assert '/OutputIntents' not in reader.trailer['/Root'];forms=page['/Resources']['/XObject'];assert len(forms)==1
 form=next(iter(forms.values())).get_object();res=form['/Resources'];cs=res['/ColorSpace']['/BS88CMYK'];assert cs[0]=='/ICCBased' and cs[1].get_object()['/N']==4 and hashlib.sha256(cs[1].get_object().get_data()).hexdigest()==H
 assert not res.get('/XObject') and '/Group' not in form
 ops=ContentStream(form,reader).operations;states=[];active=None;paints=0;paths=[];evenodd=[]
 for args,oper in ops:
  if oper in [b'm',b'l',b'h',b'c',b're']: paths.append((oper,list(map(float,args))))
  elif oper==b'W*':evenodd.append(paths[:])
  elif oper in [b'n',b'f',b'f*',b'B',b'S']:paths=[]
  if oper==b'q':states.append(active)
  elif oper==b'Q':active=states.pop()
  elif oper==b'gs':active=res['/ExtGState'][args[0]].get_object()
  elif oper in [b'k',b'K']:
   assert mode=='k' and active is not None and str(active['/OP'])=='False' and str(active['/op'])=='False' and int(active['/OPM'])==0
   col=list(map(float,args));assert col[:3]==[0,0,0] and col[3] in (0,.17,1);paints+=1
  elif oper in [b'RG',b'rg',b'G',b'g']:raise AssertionError(oper)
 coreClips=[v for v in evenodd if sum(o==b'm' for o,val in v)==5];rimClips=[v for v in evenodd if sum(o==b'm' for o,val in v)==2]
 assert len(coreClips)==h['sourceClipOperations']==5 and len(rimClips)==h['authoredBleedV105']['sourceTrimIsolationOperations']==2 and len(evenodd)==len(coreClips)+len(rimClips) and all(p==coreClips[0] for p in coreClips) and all(p==rimClips[0] for p in rimClips) and (paints>0)==(mode=='k') and not states
 rr=r['receiverSlotsV102'];bb=rr['bleedV104'];svg=ET.parse(D/(stem+'.svg'));cut=cuts(D/(stem+'.dxf'))
 assert h['actualBleedMm']==bb['actualBleedMm']==.5 and bb['authoredInkOnly'] and bb['physicalCutUnchanged'] and len(bb['cores'])==4
 def opsFor(ds):
  p=[]
  for d in ds:
   ring1=ring(d);p+=[(b'm',list(ring1[0]))]+[(b'l',list(pair)) for pair in ring1[1:]]+[(b'h',[])]
  return p
 assert svg.find(".//{*}clipPath[@id='v86-trim']")[0].get('d')==rr['clipPathD']
 expectedClip=opsFor([rr['outerPathD']]+[i['pathD'] for i in bb['cores']]);expectedOutside=opsFor([bb['outerBleedPathD'],rr['outerPathD']])
 assert coreClips[0]==expectedClip and rimClips[0]==expectedOutside

 ms=[list(map(float,a)) for a,o in ContentStream(page.get_contents(),reader).operations if o==b'cm'][1:];assert ms==[e['matrix'] for e in r['placements']]
 dest=d/'plates';dest.mkdir();prefix=dest/'ink.tif'
 subprocess.run(['gs','-dSAFER','-dNOPAUSE','-dBATCH','-q',f'-r{dpi}','-sCompression=lzw','-sDEVICE=tiffsep','-sDefaultCMYKProfile='+str(ICC),'-sOutputICCProfile='+str(ICC),'-sOutputFile='+str(prefix),str(path)],check=True)
 plates=[Image.open(dest/f'ink({n}).tif') for n in ['Cyan','Magenta','Yellow','Black']]
 assert len(list(dest.glob('ink(*).tif')))==4 and all(im.mode=='L' for im in plates)
 noPaintReader=fitz.open(path);alphaPage=noPaintReader[0]
 def plate(p):return [255-im.getpixel(p) for im in plates]
 caseobserv=[];maxe=0
 for ci,mat in enumerate(ms):
  def probe(xx,yy,kind,expected,nopaint=False):
   nonlocal maxe
   observed=plate(pt(mat,xx,yy));err=maxerr(expected,observed);assert err<=(0 if nopaint else 1),(stem,mode,ci,xx,yy,kind,expected,observed)
   count[kind]+=1;maxe=max(err,maxe)
   if nopaint:
    px,py=xy(mat,xx,yy);bounds=fitz.Rect((px-.06)*mmpt,(py-.06)*mmpt,(px+.06)*mmpt,(py+.06)*mmpt)
    pix=alphaPage.get_pixmap(matrix=fitz.Matrix(10,10),clip=bounds,alpha=True);assert pix.n==4 and pix.width>0 and not any(pix.samples[3::4]),(stem,ci,kind,xx,yy)
    count['unpaintedAlpha']+=1
  if mode=='icc':
   for d in [rr['outerPathD']]+[v['pathD'] for v in rr['slots']]:
    for a,b in segments(ring(d)):
     a,b=xy(mat,*a),xy(mat,*b)
     assert sum((math.dist(a,c)<.002 and math.dist(b,d)<.002) or (math.dist(a,d)<.002 and math.dist(b,c)<.002) for c,d in cut)==1
     count['nativeDxfCutSegments']+=1
  for slot in rr['slots']:
   b=slot['boundsMm'];x,y,w,hh=(b[k] for k in ('x','y','w','h'));cx=x+w/2;cy=y+hh/2
   for xx,yy in [(cx,cy),(x+.85,cy),(x+w-.85,cy),(cx,y+.85),(cx,y+hh-.85)]:probe(xx,yy,'holes',[0]*4,True)
   for xx,yy in [(x+.25,cy),(x+w-.25,cy),(cx,y+.25),(cx,y+hh-.25)]:probe(xx,yy,'insideSlotBleed',blue)
   for xx,yy in [(x-.65,cy),(x+w+.65,cy),(cx,y-.65),(cx,y+hh+.65)]:probe(xx,yy,'adjacentICC',blue)
   caseobserv.append({'copy':ci+1,'slot':slot['id'],'coreCMYK':plate(pt(mat,cx,cy)),'authoredBleedCMYK':plate(pt(mat,x+.25,cy))})
  for x,y in [(250,11.75),(250,12.25)]:probe(x,y,'authoredOuter',edgeRed)
  for x,y in [(250,11.15),(300,11.75),(300,12.25)]:probe(x,y,'unpaintedOuter',[0]*4,True)
  for s in samples:
   kind=s['kind'];expected=({'black':[0,0,0,255],'quiet':[0,0,0,0],'divider':[0,0,0,43]} if mode=='k' else {'black':black if s['id']=='qr-black' else rgb([17]*3),'quiet':white}).get(kind)
   if expected is None:continue
   observed=plate(pt(mat,s['x'],s['y']));err=maxerr(observed,expected);assert err<=1,(stem,mode,ci,s,expected,observed);maxe=max(maxe,err);count['codeAndQuietZone']+=1
  if mode=='k':
   for id,expected in [('code',['BOXSTUDIO-R21']),('pair',['ABC123','BXR21'])]:
    b=next(o for o in r['objects'] if o['id']==id)['receiverClearanceV102']['completeBoundsMm'];pts=[pt(mat,x,y) for x in [b['minX']-1,b['maxX']+1] for y in [b['minY']-1,b['maxY']+1]]
    xs,ys=zip(*pts);crop=plates[3].crop((min(xs),min(ys),max(xs),max(ys)));f=D/('K-'+stem.replace('/','-')+f'-{ci+1}-{id}.png');crop.save(f);scans.append({'file':str(f),'expected':expected})
 if stem=='single' and mode=='k':
  for i,n in enumerate('CMYK'):
   cp=plates[i].copy();cp.thumbnail((750,750));cp.save(D/('sheet-proof-'+n+'.png'))
 for im in plates:im.close()
 noPaintReader.close();worst=max(worst,maxe);print('PASS',stem,mode,len(ms),'placements, max error',maxe,flush=True);return dict(file=str(path),fileSha256=hashlib.sha256(path.read_bytes()).hexdigest(),profile=H,observations=caseobserv,maximumError=maxe,sourceEvenOddOps=len(evenodd),singleKPaintOperators=paints)
for stem in sys.argv[1:] or ['single','sheet','browser/singleup','browser/sheet']:
 for mode in ['icc','k']:
  with TemporaryDirectory() as tmp:results.append(checkcase(stem,mode,Path(tmp)))
decoder="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes,ZXING_WASM_VERSION}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let out=[];for(let p of process.argv.slice(1))out.push((await readBarcodes(new Blob([readFileSync(p)],{type:'image/png'}),{tryHarder:true,tryRotate:true,maxNumberOfSymbols:6,formats:['Code39Std','QRCode']})).filter(x=>x.isValid).map(x=>x.text).sort());console.log(JSON.stringify({version:ZXING_WASM_VERSION,out}));"""
dec=json.loads(subprocess.check_output(['node','--input-type=module','-e',decoder,*[s['file'] for s in scans]],text=True));
for i,s in enumerate(scans):
 assert dec['out'][i]==s['expected'],(s,dec['out'][i]);s['decoded']=dec['out'][i];count['kDecodes']+=len(s['expected'])
(D/'independent.json').write_text(json.dumps({'status':'PASS','device':'Ghostscript tiffsep','dpi':dpi,'lcmsBlueCMYK':blue,'lcmsBlackCMYK':black,'lcmsWhiteCMYK':white,'maxChannelError255':worst,'totals':count,'cases':results,'actualKPlateDecodes':scans,'zxingVersion':dec['version'],'physicalPrintGrade':None},indent=2));print('PASS',count,'maximumError',worst)
