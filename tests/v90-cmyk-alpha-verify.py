"""Independent native LittleCMS and actual Ghostscript process plates.
Run model & browser first. Only synthetic CC0 test ICC; no press certification.
"""
import ctypes as C, ctypes.util, hashlib, json, subprocess, tempfile
from pathlib import Path
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path('artifacts/v90-cmyk-alpha')
fixture=json.loads((base/'fixture.json').read_text());profile=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve();digest=hashlib.sha256(profile.read_bytes()).hexdigest()
L=C.CDLL(ctypes.util.find_library('lcms2') or 'liblcms2.so.2');P=C.c_void_p;U=C.c_uint32
def bind(name,args,result):
 f=getattr(L,name);f.argtypes=args;f.restype=result;return f
op=bind('cmsOpenProfileFromMem',[P,U],P);srgb=bind('cmsCreate_sRGBProfile',[],P);ct=bind('cmsCreateTransform',[P,U,P,U,U,U],P);run=bind('cmsDoTransform',[P,P,P,U],None);close=bind('cmsCloseProfile',[P],C.c_int);delete=bind('cmsDeleteTransform',[P],None)
buf=C.create_string_buffer(profile.read_bytes());sp=srgb();dp=op(buf,len(profile.read_bytes()));assert sp and dp
def fmt(ch,n):return ((4 if ch==3 else 6)<<16)|(ch<<3)|n
trans={n:ct(sp,fmt(3,n),dp,fmt(4,n),1,0x100) for n in [1,2]};assert all(trans.values())
def native(rgb,n=2):
 T=C.c_uint16 if n==2 else C.c_ubyte;maxv=65535 if n==2 else 255
 a=(T*3)(*[round(x*maxv/255) for x in rgb]);b=(T*4)();run(trans[n],a,b,1);return [x/maxv for x in b]
def verify_pdf(path,report):
 r=PdfReader(path);page=r.pages[0];assert '/OutputIntents' not in r.trailer['/Root'] and report['pdfX'] is False
 def check_cs(cs):
  assert cs[0]=='/ICCBased';p=cs[1].get_object();assert p['/N']==4 and hashlib.sha256(p.get_data()).hexdigest()==digest==report['profileSha256']
 def group(o,gray=False):
  g=o['/Group'];assert g['/S']=='/Transparency' and str(g['/I'])=='True' and str(g['/K'])=='False'
  if gray:assert g['/CS']=='/DeviceGray'
  else:check_cs(g['/CS'])
 group(page);check_cs(page['/Resources']['/ColorSpace']['/DefaultCMYK'])
 mats=[list(map(float,args))for args,op in ContentStream(page.get_contents(),r).operations if op==b'cm'][1:];assert mats==[v['matrix'] for v in report['placements']]
 src=next(iter(page['/Resources']['/XObject'].values())).get_object();group(src);check_cs(src['/Resources']['/ColorSpace']['/DefaultCMYK'])
 seen=set();groups=[];masks=set();alphas=set();images=[];device=[]
 def inspect(form):
  key=form.indirect_reference.idnum
  if key in seen:return
  seen.add(key);cs=form['/Group']['/CS'];gray=cs=='/DeviceGray';group(form,gray);groups.append({'id':key,'gray':gray})
  resources=form['/Resources'];check_cs(resources['/ColorSpace']['/DefaultCMYK']);states=[];active=None
  for args,operator in ContentStream(form,r).operations:
   if operator==b'q':states.append(active)
   elif operator==b'Q':active=states.pop()
   elif operator==b'gs':
    active=resources['/ExtGState'][args[0]].get_object();assert active['/BM']=='/Normal';assert str(active['/OP'])=='False' and str(active['/op'])=='False' and active['/OPM']==0
    ca,CA=float(active['/ca']),float(active['/CA'])
    if ca<1 or CA<1:alphas.add((ca,CA))
    if '/SMask'in active:
     m=active['/SMask'];assert m['/S']=='/Luminosity';g=m['/G'].get_object();group(g,True);masks.add(g.indirect_reference.idnum);inspect(g)
   elif operator in (b'k',b'K'):
    assert active is not None;values=list(map(float,args));assert values[:3]==[0,0,0] and values[3] in [0,.17,1];device.append(values)
   elif operator in (b'rg',b'RG'):raise AssertionError(operator)
  for x in resources.get('/XObject',{}).values():
   obj=x.get_object()
   if obj['/Subtype']=='/Form':inspect(obj)
   elif obj['/Subtype']=='/Image':
    if obj.indirect_reference.idnum in seen:continue
    seen.add(obj.indirect_reference.idnum);check_cs(obj['/ColorSpace']);assert obj['/BitsPerComponent']==8
    assert '/Matte' not in obj and '/Matte' not in obj['/SMask'];assert obj['/Width']==240 and obj['/Height']==240
    mask=obj['/SMask'];assert mask['/ColorSpace']=='/DeviceGray' and mask['/BitsPerComponent']==8 and mask['/Width']==240
    a=mask.get_data();data=obj.get_data();assert len(a)==240*240 and len(data)==240*240*4
    exp=[round(x*255) for x in native([235,165,30],1)];samples=[]
    for (x,y,alpha) in [(30,30,0),(180,30,128),(30,180,255),(180,180,64)]:
     i=y*240+x;pix=list(data[i*4:i*4+4]);assert a[i]==alpha and pix==exp,(a[i],pix,exp);samples.append({'alpha':alpha,'convertedStraightCMYK':pix})
    images.append(samples)
 inspect(src);assert len(masks)==2 and len(images)==1 and alphas, (masks,images,alphas);assert (len(device)>0)==report['technicalCodesKOnly']
 return {'groups':groups,'alphaConstants':sorted(alphas),'gradientSoftMasks':sorted(masks),'actualStraightImageSamples':images,'directTechnicalPaints':len(device)}
def coord(matrix,x,y):
 a,b,c,d,e,f=matrix;return (a*x+c*y+e,b*x+d*y+f)
dpi=254;scale=dpi/25.4
def plates(path,where):
 subprocess.run(['gs','-dSAFER','-dBATCH','-dNOPAUSE','-q',f'-r{dpi}','-sDEVICE=tiffsep','-sDefaultCMYKProfile='+str(profile),'-sOutputICCProfile='+str(profile),'-sOutputFile='+str(where/'plate.tif'),str(path.resolve())],check=True)
 return [Image.open(where/f'plate({c}).tif') for c in ('Cyan','Magenta','Yellow','Black')]
def at(ps,m,x,y):return [255-p.getpixel(tuple(round(v*scale) for v in coord(m,x,y))) for p in ps]
def expected(p):
 # Native straight source color, then Normal alpha blending in the target
 # process channels. Original image is 8bit CMYK, vectors/gradient 16bit.
 src=native(p['rgb'],1 if p['id'].startswith('image') else 2);a=p.get('alpha',1)
 back=native(p['back']) if p.get('back') is not None else [0]*4
 return [round((a*s+(1-a)*b)*255) for s,b in zip(src,back)]
results=[];scans=[]
cases=[('single',base/'single.pdf',base/'single-report.json'),('rotated',base/'rotated.pdf',base/'rotated-report.json'),('group',base/'group.pdf',base/'group-report.json'),('object',base/'object.pdf',base/'object-report.json')]
if (base/'browser/ui-alpha.pdf').exists():cases.append(('browser',base/'browser/ui-alpha.pdf',base/'browser/ui-report.json'))
for name,pdf,rp in cases:
 report=json.loads(rp.read_text());proof=verify_pdf(pdf,report);observations=[]
 with tempfile.TemporaryDirectory() as td:
  ps=plates(pdf,Path(td))
  for copy in report['placements']:
   m=copy['matrix']
   for sample in fixture['points']:
    p=sample.copy()
    if name in ('group','object') and p['id'].startswith('shape'):
     p['back']=[221,32,48];p['alpha']=(p.get('alpha',1)*.5) # isolated group alpha once
    real=at(ps,m,p['x'],p['y']);ref=expected(p);err=max(abs(a-b)for a,b in zip(real,ref))
    if err>2:print(name,copy['number'],p['id'],real,ref,err)
    assert err<=4,(name,p,real,ref,err)
    observations.append({'copy':copy['number'],'name':p['id'],'reference':ref,'actualPlate':real,'maxError':err})
   for p in fixture['codeSamples']:
    real=at(ps,m,p['x'],p['y']);kind=p['kind'];ref=[0,0,0,255] if kind=='black' else [0,0,0,0] if kind=='quiet' else [0,0,0,43] if kind=='divider' else [round(x*255) for x in native(p['rgb'])]
    err=max(abs(a-b)for a,b in zip(real,ref));assert err<=(0 if kind in ('black','quiet') else 2),(name,p,real,ref)
    observations.append({'copy':copy['number'],'name':p['id'],'reference':ref,'actualPlate':real,'maxError':err})
   for region in fixture['regions']:
    x,y,w,h=[region[k] for k in ['x','y','w','h']];pts=[coord(m,i,j)for i,j in [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]]
    rect=tuple(round(v*scale) for v in [min(p[0]for p in pts),min(p[1]for p in pts),max(p[0]for p in pts),max(p[1]for p in pts)]);file=base/f'{name}-copy{copy["number"]}-{region["id"]}-K.png';ps[3].crop(rect).save(file);scans.append({'file':str(file),'expected':region['expected']})
  if name=='single':
   for i,p in enumerate(ps):p.resize((p.width//2,p.height//2)).save(base/f'single-{"CMYK"[i]}-plate-preview.png')
  for p in ps:p.close()
 results.append({'set':name,'copyCount':len(report['placements']),'proof':proof,'observations':observations,'maximumError8Bit':max(p['maxError'] for p in observations)})
 print('PASS',name,len(observations),'independent CMYK+K plate samples')
# Actual transparent plate PDF displayed into an RGBA raster by an
# independent renderer: no authored background, zero-alpha remains clear.
rgba_path=base/'single-alpha-reference.png'
subprocess.run(['gs','-dSAFER','-dBATCH','-dNOPAUSE','-q',f'-r{dpi}','-sDEVICE=pngalpha','-sDefaultCMYKProfile='+str(profile),'-sOutputFile='+str(rgba_path.resolve()),str((base/'single.pdf').resolve())],check=True)
rgba=Image.open(rgba_path);assert rgba.mode=='RGBA'
alpha_observations=[]
for literal,ref in [('image-zero-over-air',0),('image-half-over-air',128),('image-opaque-over-air',255)]:
 p=next(x for x in fixture['points']if x['id']==literal);v=rgba.getpixel((round(p['x']*scale),round(p['y']*scale)))[3];assert abs(v-ref)<=1,(literal,v,ref);alpha_observations.append({'name':literal,'actualRGBAalpha8':v,'expected':ref})
rgba.close()
for t in trans.values():delete(t)
close(sp);close(dp)
(base/'independent.json').write_text(json.dumps({'status':'PASS','profileSha256':digest,'ghostscriptDpi':dpi,'targetCondition':'same selected profile as device default and output','nativeReference':'native LittleCMS sRGB->chosen ICC then Normal alpha in target channel space','physicalPrintCertification':False,'actualDisplayAlphaReference':alpha_observations,'results':results},indent=2))
(base/'scanner-input.json').write_text(json.dumps(scans,indent=2))
