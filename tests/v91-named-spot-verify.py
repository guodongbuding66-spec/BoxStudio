"""Independent actual PDF operators, ICC SHA, process+named spot plates.
Synthetic CC0 test ICC only, not a measured ink/press profile."""
import ctypes as C, ctypes.util, hashlib, json, subprocess, tempfile
from pathlib import Path
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path('artifacts/v91-named-spot');profile=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve();digest=hashlib.sha256(profile.read_bytes()).hexdigest()
fixture=json.loads((base/'fixture.json').read_text());winfixture=json.loads((base/'window-fixture.json').read_text())
L=C.CDLL(ctypes.util.find_library('lcms2') or 'liblcms2.so.2');P=C.c_void_p;U=C.c_uint32
def bind(n,a,r):
 f=getattr(L,n);f.argtypes=a;f.restype=r;return f
op=bind('cmsOpenProfileFromMem',[P,U],P);srgb=bind('cmsCreate_sRGBProfile',[],P);ct=bind('cmsCreateTransform',[P,U,P,U,U,U],P);run=bind('cmsDoTransform',[P,P,P,U],None);close=bind('cmsCloseProfile',[P],C.c_int);delete=bind('cmsDeleteTransform',[P],None)
buf=C.create_string_buffer(profile.read_bytes());sp=srgb();dp=op(buf,len(profile.read_bytes()));t=ct(sp,(4<<16)|(3<<3)|2,dp,(6<<16)|(4<<3)|2,1,0x100);assert sp and dp and t
def convert(rgb):
 a=(C.c_uint16*3)(*[v*257 for v in rgb]);b=(C.c_uint16*4)();run(t,a,b,1);return [round(v*255/65535)for v in b]
def inspect(path,report):
 r=PdfReader(path);assert len(r.pages)==1 and '/OutputIntents'not in r.trailer['/Root']
 page=r.pages[0];assert '/Group'not in page
 form=next(iter(page['/Resources']['/XObject'].values())).get_object();assert '/Group'not in form
 res=form['/Resources'];spaces=res['/ColorSpace'];icc=spaces['/BS88CMYK'];assert icc[0]=='/ICCBased' and icc[1].get_object()['/N']==4
 assert hashlib.sha256(icc[1].get_object().get_data()).hexdigest()==digest==report['profileSha256']
 expected=report['namedSpotPolicy'];names={}
 for key,space in spaces.items():
  if key=='/BS88CMYK':continue
  assert space[0]=='/Separation' and space[2][0]=='/ICCBased' and hashlib.sha256(space[2][1].get_object().get_data()).hexdigest()==digest
  name=str(space[1])[1:];alt=space[3].get_object();assert int(alt['/FunctionType'])==2 and list(alt['/C0'])==[0,0,0,0] and list(alt['/Domain'])==[0,1] and alt['/N']==1
  c1=list(map(float,alt['/C1']));assert c1==next(row['alternateCmyk']for row in expected['inks']if row['inkName']==name);names[str(key)]=name
 assert len(names)==expected['inkCount']
 states=[];gs=None;fill=None;stroke=None;actual=[];device=[]
 for args,oper in ContentStream(form,r).operations:
  if oper==b'q':states.append((gs,fill,stroke))
  elif oper==b'Q':gs,fill,stroke=states.pop()
  elif oper==b'gs':gs=res['/ExtGState'][args[0]].get_object()
  elif oper==b'cs':fill=str(args[0])
  elif oper==b'CS':stroke=str(args[0])
  elif oper in (b'scn',b'SCN'):
   space=fill if oper==b'scn'else stroke;assert gs is not None
   if space in names:
    assert len(args)==1 and gs['/OPM']==0 and str(gs['/OP'])==str(gs['/op'])
    actual.append({'inkName':names[space],'tint':float(args[0]),'overprint':str(gs['/op'])=='True'})
   else:
    assert space=='/BS88CMYK' and len(args)==4
    if expected['enabled']:assert str(gs['/OP'])=='False' and str(gs['/op'])=='False' and gs['/OPM']==0
  elif oper in (b'k',b'K'):
   vals=list(map(float,args));assert vals[:3]==[0,0,0] and vals[3]in [0,.17,1] and str(gs['/OP'])=='False'and str(gs['/op'])=='False';device.append(vals)
  elif oper in (b'rg',b'RG'):raise AssertionError(oper)
 left=sorted((x['inkName'],x['tint'],x['overprint'])for x in actual);right=sorted((x['inkName'],x['tint'],x['overprint'])for x in expected['assignments']for _ in range(x['paintOperations']))
 assert left==right,(left,right);assert not states
 matrix=[list(map(float,args))for args,op in ContentStream(page.get_contents(),r).operations if op==b'cm'][1:];assert matrix==[v['matrix']for v in report['placements']]
 return {'names':list(names.values()),'spotPaints':actual,'technicalPaints':len(device)}
dpi=254;scale=dpi/25.4
def xy(m,x,y):
 a,b,c,d,e,f=m;return (a*x+c*y+e,b*x+d*y+f)
def plates(path,d,inknames):
 cmd=['gs','-dSAFER','-dBATCH','-dNOPAUSE','-q',f'-r{dpi}','-sDEVICE=tiffsep','-sDefaultCMYKProfile='+str(profile),'-sOutputICCProfile='+str(profile),'-sOutputFile='+str(d/'plate.tif'),str(path.resolve())]
 subprocess.run(cmd,check=True)
 names=['Cyan','Magenta','Yellow','Black',*inknames];actual={x.name for x in d.glob('*.tif')}
 assert actual=={'plate.tif',*[f'plate({n}).tif'for n in names]},actual
 return{n:Image.open(d/f'plate({n}).tif')for n in names}
def at(ps,m,p):
 pt=tuple(round(v*scale)for v in xy(m,p['x'],p['y']))
 def value(n):return 255-ps[n].getpixel(pt)if n in ps else 0
 return[value(n)for n in ['Cyan','Magenta','Yellow','Black','Brand Orange','Brand Blue']]
def expected(p):
 cmyk=convert(p['rgb'])if p['cmyk']=='icc'else [0,0,0,255]if p['cmyk']=='k100'else [0,0,0,43]if p['cmyk']=='k17'else [0]*4
 return cmyk+[round(255*p['orange']),round(255*p['blue'])]
results=[];scans=[]
cases=[('single',base/'single.pdf',base/'single-report.json',fixture),('rotated',base/'rotated.pdf',base/'rotated-report.json',fixture),('window',base/'window.pdf',base/'window-report.json',winfixture),('native-types',base/'native-types.pdf',base/'native-types-report.json',json.loads((base/'native-types-fixture.json').read_text()))]
if (base/'browser/ui-spot.pdf').exists():cases.append(('browser',base/'browser/ui-spot.pdf',base/'browser/ui-report.json',fixture))
for name,pdf,rp,f in cases:
 report=json.loads(rp.read_text());proof=inspect(pdf,report);obs=[]
 with tempfile.TemporaryDirectory()as td:
  ps=plates(pdf,Path(td),proof['names'])
  for copy in report['placements']:
   m=copy['matrix']
   for p in f['points']:
    actual=at(ps,m,p);ref=expected(p);err=max(abs(a-b)for a,b in zip(actual,ref));print(name,copy['number'],p['id'],actual,ref)if err>2 else None
    assert err<=2,(name,p,actual,ref)
    if p['cmyk']in('zero','k100'):assert actual[:4]==ref[:4],(name,p,actual,ref)
    obs.append({'copy':copy['number'],'name':p['id'],'expectedSixChannel':ref,'actualSixChannel':actual,'maxError':err})
   for region in f['regions']:
    x,y,w,h=[region[k]for k in ['x','y','w','h']];corners=[xy(m,a,b)for a,b in[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]];box=tuple(round(v*scale)for v in[min(x[0]for x in corners),min(x[1]for x in corners),max(x[0]for x in corners),max(x[1]for x in corners)])
    path=base/f'{name}-copy{copy["number"]}-{region["id"]}-K.png';ps['Black'].crop(box).save(path);scans.append({'file':str(path),'expected':region['expected']})
  if name in ('single','window'):
   for ink,p in ps.items():p.resize((p.width//2,p.height//2)).save(base/f'{name}-{ink.replace(" ","_")}-plate.png')
  for p in ps.values():p.close()
 results.append({'set':name,'proof':proof,'observations':obs,'maxError8Bit':max(x['maxError']for x in obs)})
 print('PASS',name,len(obs),'actual process+named plates')
# Old all-process default: absolutely no spot separation resource.
report=json.loads((base/'default-report.json').read_text());assert inspect(base/'default.pdf',report)['names']==[]
delete(t);close(sp);close(dp)
(base/'independent.json').write_text(json.dumps({'status':'PASS','profileSha256':digest,'dpi':dpi,'channels':['Cyan','Magenta','Yellow','Black','Brand Orange','Brand Blue'],'matchingInputOutputIcc':True,'physicalPressCertification':False,'results':results},indent=2))
(base/'scanner-input.json').write_text(json.dumps(scans,indent=2))
