"""Run after both browser modes. Never call an app encoder or reconstruct quiet zones.
Measure 4 bands on the original full-page render. Only then crop for decoder,
without resizing, whitening or adding a border. Synthetic standard QR Version 1.
"""
import json,re,subprocess,tempfile
from pathlib import Path
import xml.etree.ElementTree as ET
import numpy as np, fitz
from PIL import Image
D=Path('artifacts/v106-generated-qr');S=10;rows=[];decode=[];report={}
reader="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let out=[];for(const p of process.argv.slice(1)){let q=await readBarcodes(new Blob([readFileSync(p)],{type:'image/png'}),{formats:['QRCode']});out.push(q.filter(r=>r.isValid).map(r=>r.text));}console.log(JSON.stringify(out));"""
def render(file,t):
 if file.suffix=='.svg':
  data=ET.parse(file).getroot();assert data.attrib['width'].endswith('mm') and data.attrib['height'].endswith('mm')
  dest=t/'full.png';subprocess.run(['inkscape',str(file.resolve()),'--export-type=png','--export-filename='+str(dest),'--export-dpi='+str(25.4*S),'--export-background=white','--export-background-opacity=1'],capture_output=True,check=True)
  im=np.array(Image.open(dest).convert('L'));return im
 doc=fitz.open(file);assert len(doc)==1 and not doc[0].get_images();pix=doc[0].get_pixmap(matrix=fitz.Matrix(S*25.4/72,S*25.4/72),colorspace=fitz.csGRAY,alpha=False);return np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width)
def band(im,x0,y0,x1,y1):
 # Pixel center >= 0.75px from each mathematical boundary excludes edge antialiasing only.
 xi=np.arange(int(np.floor(x0)),int(np.ceil(x1)));yi=np.arange(int(np.floor(y0)),int(np.ceil(y1)));xi=xi[(xi+.5>=x0+.75)&(xi+.5<=x1-.75)];yi=yi[(yi+.5>=y0+.75)&(yi+.5<=y1-.75)];assert len(xi)*len(yi)>800
 yy,xx=np.nonzero(im[np.ix_(yi,xi)]<230);return (xi[xx]+.5,yi[yy]+.5)
def read_span(im,y,x,horizontal):
 b=im[y,:]<110 if horizontal else im[:,x]<110;p=x if horizontal else y;assert b[p];l=r=p
 while l and b[l-1]:l-=1
 while r+1<len(b) and b[r+1]:r+=1
 return r-l+1
def inspect(im,rect,missing):
 x,y,w,h=rect;X,Y=x*S,y*S;R,B=(x+w)*S,(y+h)*S;m=S;L,T=X+4*m,Y+4*m;rr,bb=R-4*m,B-4*m
 if missing:
  assert im[int(Y)+2:int(B)-2,int(X)+2:int(R)-2].min()>242
  return {'ink_absent':True}
 # Prove independent 7x7 finder patterns and derive a module pitch from real pixels.
 finders=[];pitch=[]
 for ox,oy in [(L,T),(rr-7*m,T),(L,bb-7*m),(rr-7*m,bb-7*m)]:
  code=np.array([[im[int(oy+(r+.5)*m),int(ox+(c+.5)*m)]<110 for c in range(7)] for r in range(7)])
  expect=np.array([[min(r,6-r,c,6-c)!=1 for c in range(7)]for r in range(7)])
  if np.array_equal(code,expect):
   finders.append([ox,oy]);pitch+=[read_span(im,int(oy+.5*m),int(ox+3.5*m),True)/(7*S),read_span(im,int(oy+3.5*m),int(ox+.5*m),False)/(7*S)]
 assert len(finders)==3 and max(abs(a-1)for a in pitch)<=.015,(finders,pitch)
 # Full reserved footprint, including the four corners; used BEFORE any crop.
 bs=[band(im,X,Y,L,B),band(im,rr,Y,R,B),band(im,X,Y,R,T),band(im,X,bb,R,B)]
 widths=[4 if not len(bs[0][0]) else (L-max(bs[0][0]))/S,4 if not len(bs[1][0]) else (min(bs[1][0])-rr)/S,4 if not len(bs[2][0]) else (T-max(bs[2][1]))/S,4 if not len(bs[3][0]) else (min(bs[3][1])-bb)/S]
 return {'pitch_mm':pitch,'margin_widths_mm_LRTB_capped_at_four_modules':[round(float(a),3) for a in widths],'nonwhite_counts_LRTB':[len(xs)for xs,_ in bs]}
def regular(file,t,expected,placements,rule):
 im=render(file,t)
 for pi,m in enumerate(placements):
  for q in expected['objects']:
   x,y,w,h=q['rect'];xy=[(m[0]*a+m[2]*b+m[4],m[1]*a+m[3]*b+m[5])for a in [x,x+w] for b in [y,y+h]];xs,ys=zip(*xy);left,top,right,bot=min(xs),min(ys),max(xs),max(ys)
   row=inspect(im,(left,top,right-left,bot-top),rule=='missing');row.update(file=str(file.relative_to(D)),placement=pi+1,value=q['value'])
   if rule!='missing':
    c=row['nonwhite_counts_LRTB']
    if rule=='intrusion' and q['id']=='qr-A':assert c[0]>8 and min(row['margin_widths_mm_LRTB_capped_at_four_modules'])<3.75,(file,c,row)
    else:assert c==[0,0,0,0],(file,c,row)
   f=t/('region-'+str(len(rows))+'.png')
   Image.fromarray(im).crop(tuple(round(v*S)for v in [left,top,right,bot])).save(f)
   decode.append((str(f),[] if rule=='missing' else [q['value']]));rows.append(row)
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp);ident=[[1,0,0,1,0,0]]
 for vers,name,rule in [('r24','direct-1440','original'),('r24','intrusion','intrusion'),('r25','direct-1440','good'),('r25','direct-390','good'),('r25','sheet1','good'),('r25','sheet90','good')]:
  d=D/vers;expected=json.loads((d/'expected.json').read_text())
  # Independently locked sheet-local physical controls, not recovered from QR pixels or self-reported ink bounds.
  assert np.allclose([o['rect'] for o in expected['objects']],[[105.45,85.1775,29,29],[285.35,93.1775,29,29]],atol=.000001,rtol=0)
  assert [o['value']for o in expected['objects']]==['R25-A-000123','R25-B-000124']
  reg=d/(name+'.json');placements=[q['matrix']for q in json.loads(reg.read_text())['placements']] if reg.exists() else ident
  for ext in ['svg','pdf']:
   regular(d/(name+'.'+ext),t,expected,placements,'missing' if rule=='original' and ext=='svg' else rule)
 # Confirm positive R25 single PDF with generated QR is byte-identical to the signed-off R24 sample.
 assert (D/'r25/direct-1440.pdf').read_bytes()==(D/'r24/direct-1440.pdf').read_bytes()
 actual=json.loads(subprocess.check_output(['node','--input-type=module','-e',reader,*[x[0]for x in decode]],text=True))
 for r,q,(_,want) in zip(rows,actual,decode,strict=True):assert q==want,(r,q,want);r['decoded']=q
report={'status':'PASS','px_per_mm':S,'margin_measurement':'Full production-page pixels; 0.75px edge-antialias tolerance. Blank widths capped by intended four-module knockout. Distinct full 7x7 finders; horizontal+vertical pitch independently measured. No whitening or padding before decode.','positive_r25_regions':sum(r['file'].startswith('r25/')for r in rows),'measured_regions':len(rows),'old_negative_contaminated':sum(r.get('nonwhite_counts_LRTB',[0])[0]>0 for r in rows),'rows':rows}
(D/'independent.json').write_text(json.dumps(report,indent=2));print({k:v for k,v in report.items() if k not in ['rows','margin_measurement']})
