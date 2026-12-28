#!/usr/bin/env python3
"""Independent, manually authored expected edited SVG versus actual native PDF/SVG geometry, source RGB pixels and native ICC CMYK plates. Synthetic fixture only; no customer data. The expected reference deliberately uses unsplit equivalent cubic and lines; it never calls the editor.
"""
import json,math,tempfile,subprocess,copy,hashlib,ctypes as C
import xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path('artifacts/v98-personal-icon-edit');model=base/'model'
m=json.loads((model/'results.json').read_text());s=ET.parse(model/'reference-edited.svg').getroot();original_source=ET.parse(model/'source-synthetic.svg').getroot()
NS='http://www.w3.org/2000/svg';ET.register_namespace('',NS);q=lambda t:'{'+NS+'}'+t
p=m['carton']['panel'];e=m['carton']['element'];mark=m['mark'];dpi=254;scale=dpi/25.4
reports={};operators={};rgb_samples=[];plate_samples=[];vector_samples=[]
profile=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve();raw=profile.read_bytes();profile_sha=hashlib.sha256(raw).hexdigest();assert profile_sha==m['iccSha256']
lib=C.CDLL('liblcms2.so.2');P=C.c_void_p;U=C.c_uint32
def bind(name,args,result):
 f=getattr(lib,name);f.argtypes=args;f.restype=result;return f
opened=bind('cmsOpenProfileFromMem',[P,U],P);srgb=bind('cmsCreate_sRGBProfile',[],P);create=bind('cmsCreateTransform',[P,U,P,U,U,U],P);destroy=bind('cmsDeleteTransform',[P],None);close=bind('cmsCloseProfile',[P],C.c_int);run=bind('cmsDoTransform',[P,P,P,U],None)
buf=C.create_string_buffer(raw);src=srgb();dst=opened(buf,len(raw));assert src and dst
transform=create(src,(4<<16)|(3<<3)|1,dst,(6<<16)|(4<<3)|1,1,0);assert transform
def native(rgb):
 if rgb is None:return [0,0,0,0]
 a=(C.c_uint8*3)(*rgb);b=(C.c_uint8*4)();run(transform,a,b,1);return list(b)
def err(a,b):return max(abs(x-y) for x,y in zip(a,b))
def root_svg(w,h,white=False):
 rt=ET.Element(q('svg'),{'width':f'{w}mm','height':f'{h}mm','viewBox':f'0 0 {w} {h}'})
 if white:ET.SubElement(rt,q('rect'),{'width':str(w),'height':str(h),'fill':'white'})
 return rt
def ref_icon(root,x,y,w,h,r=0,placement=None,original=False):
 sz=min(w,h);cx=x+w/2;cy=y+h/2;node=root
 if placement:node=ET.SubElement(root,q('g'),{'transform':'matrix('+','.join(map(str,placement))+')'})
 gr=ET.SubElement(node,q('g'),{'transform':f'rotate({r} {cx} {cy})'})
 source=copy.deepcopy(original_source if original else s);source.set('x',str(cx-sz/2));source.set('y',str(cy-sz/2));source.set('width',str(sz));source.set('height',str(sz));gr.append(source)
def write(root,path): ET.ElementTree(root).write(path,encoding='utf-8',xml_declaration=True)
def raster(path,tmp):
 out=tmp/(path.stem+'-'+str(len(list(tmp.iterdir())))+'.png')
 if path.suffix=='.svg':subprocess.run(['inkscape',str(path),'--export-filename='+str(out),'--export-dpi='+str(dpi)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 else:subprocess.run(['pdftocairo','-r',str(dpi),'-png','-singlefile','-transp',str(path),str(out.with_suffix(''))],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 return Image.open(out).convert('RGBA')
def mask(im,kind):
 a=np.asarray(im)
 if kind=='alpha':return a[:,:,3]>127
 if kind=='nonwhite':return (a[:,:,3]>127)&(a[:,:,:3].min(axis=2)<220)
 raise ValueError(kind)
def overlap(a,b):
 H=min(a.shape[0],b.shape[0]);W=min(a.shape[1],b.shape[1]);a=a[:H,:W];b=b[:H,:W];u=np.count_nonzero(a|b);return (np.count_nonzero(a&b)/u if u else 0,int(u))
def region(im,x,y,w,h):return im.crop((round(x*scale),round(y*scale),round((x+w)*scale),round((y+h)*scale)))
def compare(a,b,label,reg,kind='alpha'):
 score,n=overlap(mask(region(a,*reg),kind),mask(region(b,*reg),kind));assert n>500 and score>.95,(label,score,n)
 reports[label]={'iou':float(score),'unionPixels':n};print(label,round(score,6))
def mm_point(x0,y0,u,v,r=0,box=None):
 box=box or (e['w'],e['h']);w,h=box;sz=min(w,h);cx=x0+w/2;cy=y0+h/2;xx=cx-sz/2+u*sz/100;yy=cy-sz/2+v*sz/100;a=math.radians(r)
 return(cx+(xx-cx)*math.cos(a)-(yy-cy)*math.sin(a),cy+(xx-cx)*math.sin(a)+(yy-cy)*math.cos(a))
def coord(xy,placement=None):
 if placement is None:return xy
 a,b,c,d,f,g=placement;return(a*xy[0]+c*xy[1]+f,b*xy[0]+d*xy[1]+g)
def actual_pixel(im,xy,px=scale):return list(im.getpixel((round(xy[0]*px),round(xy[1]*px))))
def rgb_check(im,label,origin,rotation=0,placement=None,white_bg=False,box=None,original=False):
 for sample in m['samples']:
  pos=coord(mm_point(*origin,*sample['source'],rotation,box),placement);actual=actual_pixel(im,pos);ref=sample['oldRgb' if original else 'rgb']
  if ref is None:
   if white_bg:assert actual[3]>250 and min(actual[:3])>245,(label,sample,actual)
   else:assert actual[3]==0,(label,sample,actual)
  else:assert actual[3]>250 and err(actual[:3],ref)<=2,(label,sample,actual)
  rgb_samples.append({'file':label,'id':sample['id'],'coordinateMm':pos,'expectedRgb':ref,'actualRgba':actual})
def pdf_verify(path,cmyk=False):
 rd=PdfReader(path);stats={'nativeCubic':0,'nativePaint':0,'images':0,'textShows':0,'forms':0,'evenOdd':0,'actualICC':False};seen=set();v=[];rgb=[]
 def inspect(content,res):
  if cmyk and '/ColorSpace' in res:
   for k,val in res['/ColorSpace'].items():
    val=val.get_object()
    if isinstance(val,list) and val[0]=='/ICCBased':
     prof=val[1].get_object();assert prof['/N']==4 and hashlib.sha256(prof.get_data()).hexdigest()==profile_sha;stats['actualICC']=True
  for args,op in ContentStream(content,rd).operations:
   if op==b'c':stats['nativeCubic']+=1
   if op in [b'f',b'f*',b'B',b'B*',b'S']:stats['nativePaint']+=1
   if op in [b'f*',b'B*']:stats['evenOdd']+=1
   if op in [b'Tj',b'TJ',b"'",b'"']:stats['textShows']+=1
   if op in [b'RG',b'rg']:
    assert not cmyk;rgb.append([round(255*float(a)) for a in args])
   if op in [b'K',b'k']:assert not cmyk
   if op in [b'SCN',b'scn'] and cmyk:
    assert len(args)==4;v.append([float(a)*255 for a in args])
   if op==b'Do':
    obj=res['/XObject'][args[0]].get_object()
    if obj['/Subtype']=='/Image':stats['images']+=1
    elif obj['/Subtype']=='/Form':
     stats['forms']+=1
     if id(obj) not in seen:seen.add(id(obj));inspect(obj,obj.get('/Resources',res))
 for page in rd.pages:inspect(page.get_contents(),page['/Resources'])
 assert stats['nativeCubic']>=sum(1 for p in m['record']['primitives'] for o in p['ops'] if o[0]=='C') and stats['evenOdd']>=1 and stats['nativePaint']>=6 and stats['images']==0 and stats['textShows']==0,(path,stats)
 if cmyk:
  assert stats['actualICC'] and v and '/OutputIntents' not in rd.trailer['/Root'];assert '/GTS_PDFXVersion' not in (rd.metadata or {})
  for sample in m['samples']:
   if sample['rgb'] is None:continue
   expected=native(sample['rgb']);match=min(v,key=lambda x:err(x,expected));difference=err(match,expected);assert difference<=2,(path,sample,match,expected)
   vector_samples.append({'file':str(path.relative_to(base)),'id':sample['id'],'expectedNative16To8':expected,'actualPDF4Channels':match,'maxChannelError':difference})
 else:
  for sample in m['samples']:
   ref=sample['rgb']
   if ref is None or ref in ([0,0,0],[255,255,255]):continue
   assert any(err(row,ref)<=1 for row in rgb),(path,sample,rgb)
 operators[str(path.relative_to(base))]=stats
def plate_check(path,tmp,label,origin,rotation,placements=[None]):
 d=tmp/(label.replace('/','-')+'-sep');d.mkdir();stem=d/'plate.tif';dp=144;px=dp/25.4
 subprocess.run(['gs','-q','-dSAFER','-dBATCH','-dNOPAUSE','-sDEVICE=tiffsep','-r'+str(dp),'-sDefaultCMYKProfile='+str(profile),'-sOutputICCProfile='+str(profile),'-sOutputFile='+str(stem),str(path)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 names=['Cyan','Magenta','Yellow','Black'];plates=[Image.open(d/('plate('+n+').tif')) for n in names];composite=Image.open(stem);assert composite.mode=='CMYK'
 for num,place in enumerate(placements):
  for sample in m['samples']:
   pos=coord(mm_point(*origin,*sample['source'],rotation),place);xy=tuple(round(v*px) for v in pos);c=list(composite.getpixel(xy));ink=[255-i.getpixel(xy) for i in plates];expected=native(sample['rgb'])
   assert err(c,ink)<=1 and err(c,expected)<=3,(label,num,sample,c,ink,expected)
   plate_samples.append({'file':label,'copy':num+1,'id':sample['id'],'expectedNative8':expected,'actualComposite':c,'plates':ink,'maxChannelError':err(c,expected)})
 print('actual independent CMYK plates',label,len(placements)*len(m['samples']),'regions')
try:
 with tempfile.TemporaryDirectory() as td:
  tmp=Path(td);R=root_svg(100,100,True);ref_icon(R,mark['x'],mark['y'],mark['w'],mark['h']);mrp=tmp/'reference-mark.svg';write(R,mrp);mr=raster(mrp,tmp)
  X=p['x']+e['x'];Y=p['y']+e['y'];reg=(X-15,Y-15,e['w']+30,e['h']+30)
  Q=root_svg(m['carton']['width'],m['carton']['height']);ref_icon(Q,X,Y,e['w'],e['h'],e['r']);rr=tmp/'reference-box.svg';write(Q,rr);sr=raster(rr,tmp)
  # Independent original versus final visual evidence: same actual carton
  # frame and rotation, but an old red overlap becomes blue, a duplicate white
  # becomes opaque where formerly no ink, and the deleted line becomes clear.
  O=root_svg(m['carton']['width'],m['carton']['height']);ref_icon(O,X,Y,e['w'],e['h'],e['r'],original=True);orp=tmp/'reference-original.svg';write(O,orp);oldref=raster(orp,tmp);oldactual=raster(model/'carton-original.svg',tmp);compare(oldref,oldactual,'model/original-svg',reg);rgb_check(oldactual,'model/original-svg',(X,Y),e['r'],original=True)
  for folder in [model,base/'browser']:
   if not (folder/'carton.svg').exists():continue
   group=folder.name
   for file in ['marks.svg','marks.pdf']:
    actual=raster(folder/file,tmp);compare(mr,actual,group+'/'+file,(10,10,80,80),'nonwhite');rgb_check(actual,group+'/'+file,(mark['x'],mark['y']),white_bg=True,box=(mark['w'],mark['h']))
   for file in ['carton.svg','carton-rgb.pdf','carton-cmyk.pdf']:
    if (folder/file).exists():
     actual=raster(folder/file,tmp);compare(sr,actual,group+'/'+file,reg)
     if file!='carton-cmyk.pdf':rgb_check(actual,group+'/'+file,(X,Y),e['r'])
   for file in ['carton-direct.pdf','carton-v27.pdf']:
    if (folder/file).exists():compare(sr,raster(folder/file,tmp),group+'/'+file,reg,'nonwhite')
   if (folder/'carton-cmyk.pdf').exists():plate_check(folder/'carton-cmyk.pdf',tmp,group+'/single',(X,Y),e['r'])
   if (folder/'imposed.svg').exists():
    placements=m['placements'] if folder==model else json.loads((folder/'imposed-report.json').read_text())['placements']
    sh=root_svg(m['settings']['width'],m['settings']['height'])
    for v in placements:ref_icon(sh,X,Y,e['w'],e['h'],e['r'],placement=v['matrix'])
    rp=tmp/(group+'-reference-sheet.svg');write(sh,rp);ref=raster(rp,tmp)
    for file in ['imposed.svg','imposed-rgb.pdf','imposed-cmyk.pdf']:
     if (folder/file).exists():
      actual=raster(folder/file,tmp)
      for v in placements:
       aa,bb,cc,dd,ff,gg=v['matrix'];xx,yy,ww,hh=reg;pts=[(aa*x+cc*y+ff,bb*x+dd*y+gg) for x,y in [(xx,yy),(xx+ww,yy),(xx+ww,yy+hh),(xx,yy+hh)]];xs,ys=zip(*pts);name=group+'/'+file+'/copy'+str(v['number'])
       compare(ref,actual,name,(min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys)))
       if file!='imposed-cmyk.pdf':rgb_check(actual,name,(X,Y),e['r'],v['matrix'])
    if (folder/'imposed-cmyk.pdf').exists():plate_check(folder/'imposed-cmyk.pdf',tmp,group+'/four-up',(X,Y),e['r'],[v['matrix'] for v in placements])
   for path in folder.glob('*.pdf'):
    if path.name!='carton-original.pdf':pdf_verify(path,'cmyk' in path.name)
   if (folder/'carton-atlas.png').exists():
    atlas=Image.open(folder/'carton-atlas.png').convert('RGBA');W,H=atlas.size;crop=region(sr,p['x'],p['y'],p['w'],p['h']).resize((W,H),Image.Resampling.NEAREST)
    x0=round((e['x']-10)*W/p['w']);y0=round((e['y']-10)*H/p['h']);x1=round((e['x']+e['w']+10)*W/p['w']);y1=round((e['y']+e['h']+10)*H/p['h'])
    score,n=overlap(mask(crop.crop((x0,y0,x1,y1)),'alpha'),mask(atlas.crop((x0,y0,x1,y1)),'alpha'));assert score>.92,(score,n);reports[group+'/atlas']={'iou':float(score),'unionPixels':n}
    for q0 in m['samples']:
     x,y=mm_point(e['x'],e['y'],*q0['source'],e['r']);pix=list(atlas.getpixel((round(x/p['w']*W),round(y/p['h']*H))))
     if q0['rgb'] is None:assert pix[3]==0,(q0,pix)
     else:assert pix[3]==255 and err(pix[:3],q0['rgb'])<=2,(q0,pix)
     rgb_samples.append({'file':group+'/atlas','id':q0['id'],'expectedRgb':q0['rgb'],'actualRgba':pix})
    print('actual multicolor atlas',score)
finally:
 destroy(transform);close(src);close(dst)
out={'status':'PASS','source':'Synthetic R17 independently authored edited reference only','dpi':dpi,'profileSha256':profile_sha,'regions':len(reports),'minimumIoU':min(x['iou'] for x in reports.values()),'reports':reports,'pdfOperators':operators,'rgbSamples':rgb_samples,'iccVectorSamples':vector_samples,'plateSamples':plate_samples,'maxPlateChannelError':max(x['maxChannelError'] for x in plate_samples),'maxVectorChannelError':max(x['maxChannelError'] for x in vector_samples)}
(base/'independent-verifier.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('PASS independent original and edited SVG geometry',len(reports),'regions;',len(rgb_samples),'RGB point samples;',len(plate_samples),'four-channel plate points; max native8 error',out['maxPlateChannelError'])
