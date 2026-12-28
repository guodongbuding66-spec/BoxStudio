"""Read production files from the browser. No BoxStudio geometry, renderer, or barcode encoder is used."""
import json, re, subprocess, xml.etree.ElementTree as ET
from pathlib import Path
import fitz, numpy as np
from PIL import Image
D=Path('artifacts/v111-anchored-resize/browser');S=6;K=25.4/72;rows=[]; scans=[]
# Paper math derived on the independent drawing: left margin 5 + 73 wing + H, upper margin 5 + H.
# Front upper crease: 5 + 2H + 2W. Native die has margin 5 on all outer sides.
layouts={'original':([300,200,60],[(15,22,112,21),(15,60,102,16),(150,99,65,0),(250,152,29,29),(16,12,190,8)]),'resized':([336,218,68],[(15,22,112,21),(51,60,102,16),(168,108,65,0),(286,170,29,29),(16,12,226,16)])}
def pt(p):return np.array([p.x,p.y])*K
def rect(r):return np.array([r.x0,r.y0,r.width,r.height])*K
def boundsNear(v,w,tol=.001):
 e=float(np.max(np.abs(np.array(v)-np.array(w))));assert e<tol,(v,w,e);return e
def glyphPdf(draw,box):
 x,y,w,h=box
 result=[op for op in draw if op['fill'] and len(op['items'])>30 and x-1<=rect(op['rect'])[0]<x+w and y-1<=rect(op['rect'])[1]<y+h]
 assert len(result)==1,[(z['rect'],len(z['items']))for z in result]
 coords=[]
 for op in result[0]['items']:
  for p in op[1:]:
   if hasattr(p,'x'):coords.append((pt(p)-[x,y]).tolist())
 assert len(coords)>60;return np.array(coords)
def dxfEdges(path):
 s=path.read_text().splitlines();pairs=list(zip(s[::2],s[1::2]));res=[];rec={}
 for k,v in pairs+[('0','EOF')]:
  if k=='0':
   if rec.get('0')=='LINE':res.append((rec['8'],tuple(float(rec[a])for a in ['10','20','11','21'])))
   rec={}
  rec[k]=v
 return res
def regularQR(file,x,y):
 if file.suffix=='.pdf':
  doc=fitz.open(file);r=fitz.Rect(x/K,y/K,(x+29)/K,(y+29)/K);pix=doc[0].get_pixmap(matrix=fitz.Matrix(S*K,S*K),clip=r,colorspace=fitz.csGRAY);ar=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width);ar=ar[:29*S,:29*S]
 else:
  # Render the full page; crop on its physical millimetre grid without resizing or synthesizing a quiet zone.
  dest=D/(file.stem+'-svg-full.png');subprocess.run(['inkscape',str(file.resolve()),'--export-type=png','--export-filename='+str(dest.resolve()),'--export-dpi='+str(S*25.4),'--export-background=white','--export-background-opacity=1'],capture_output=True,check=True)
  gray=np.asarray(Image.open(dest).convert('L'));ar=gray[y*S:(y+29)*S,x*S:(x+29)*S];dest.unlink()
 assert ar.shape==(29*S,29*S),ar.shape
 bands=[ar[2:-2,2:4*S-2],ar[2:-2,25*S+2:-2],ar[2:4*S-2,2:-2],ar[25*S+2:-2,2:-2]];assert all(b.min()>235 for b in bands),[b.min() for b in bands]
 expect=np.array([[min(r,6-r,c,6-c)!=1 for c in range(7)]for r in range(7)])
 for u,v in [(4,4),(18,4),(4,18)]:
  actual=np.array([[ar[(v+r)*S+S//2,(u+c)*S+S//2]<64 for c in range(7)]for r in range(7)])
  assert np.array_equal(actual,expect)
 p=D/(file.stem+'-'+file.suffix[1:]+'-qr.png');Image.fromarray(ar).save(p);scans.append(str(p));return [int(b.min()) for b in bands]
glyphs={};svgFonts={};allErr=[]
for version,([L,W,H],items)in layouts.items():
 ox=5+73+H; lidY=5+H;frontY=5+2*H+2*W;Wpage=10+2*73+2*H+L;Hpage=10+2*W+3*H
 boxes=[(ox+x,(frontY if i==4 else lidY)+y,w,h)for i,(x,y,w,h)in enumerate(items)]
 ids=['title','stripe','rule','batch-qr','facebar'];src=ET.parse(D/(version+'.svg')).getroot()
 for i,(id,bx) in enumerate(zip(ids,boxes)):
  el=next(x for x in src.iter()if x.get('data-element-id')==id);tf=re.search(r'translate\(([\d.]+)[ ,]+([\d.]+)\)',el.attrib['transform']);allErr+=[boundsNear(list(map(float,tf.groups())),bx[:2])]
  if i in [1,4]:fixed=next(iter(el));allErr+=[boundsNear(list(map(float,[fixed.get('width'),fixed.get('height')])),bx[2:])]
  if i==0:svgFonts[version]=[p.get('d')for p in el.iter()if p.tag.endswith('path')];assert svgFonts[version]
 doc=fitz.open(D/(version+'.pdf'));page=doc[0];assert len(doc)==1 and not page.get_images();draw=page.get_drawings()
 allErr+=[boundsNear([page.rect.width*K,page.rect.height*K],[Wpage,Hpage])]
 glyphs[version]=glyphPdf(draw,boxes[0]);dxf=dxfEdges(D/(version+'.dxf'))
 for y in [lidY,frontY]:
  assert any(layer=='CREASE' and min(np.max(np.abs(np.array(xy)-[ox,Hpage-y,ox+L,Hpage-y])),np.max(np.abs(np.array(xy)-[ox+L,Hpage-y,ox,Hpage-y])))<.001 for layer,xy in dxf),(version,y)
 for idx,rgb in [(1,[48,121,93]),(4,[184,93,44])]:
  match=[op for op in draw if op['fill'] and abs(np.array(op['fill'])-np.array(rgb)/255).max()<.015];assert len(match)==1,(version,idx,len(match));allErr+=[boundsNear(rect(match[0]['rect']),boxes[idx])]
 x,y,w,_=boxes[2];lines=[op for op in draw if op['type']=='s' and len(op['items'])==1 and op['items'][0][0]=='l' and np.max(np.abs(pt(op['items'][0][1])-[x,y]))<.001];assert len(lines)==1;allErr+=[boundsNear(pt(lines[0]['items'][0][2]),[x+w,y])]
 for ext in ['svg','pdf']:
  qs=regularQR(D/(version+'.'+ext),*boxes[3][:2]);rows.append({'version':version,'ext':ext,'physical_boxes_XYWH_mm':boxes,'qr_quiet_band_min_pixel':qs,'qr_finders_at_one_mm_module':3,'dxf_lines':len(dxf)})
assert svgFonts['original']==svgFonts['resized'];allErr+=[boundsNear(glyphs['original'],glyphs['resized'],.001)]
reader="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let out=[];for(const p of process.argv.slice(1)){out.push((await readBarcodes(new Blob([readFileSync(p)],{type:'image/png'}),{formats:['QRCode']})).filter(q=>q.isValid).map(q=>q.text))}console.log(JSON.stringify(out));"""
decoded=json.loads(subprocess.check_output(['node','--input-type=module','-e',reader,*scans],text=True));assert decoded==[['FN-0030']]*4,decoded
# Second family: read model-exported RSC native files, not guest browser clicks.
rscproof=[]
for name,(L,W,H) in [('original',(384,190,201)),('resized',(424,216,219))]:
 g=Path('artifacts/v111-anchored-resize/rsc');L,W,H=L+6.5,W+6.5,H+13
 y=70+W/2;front=70+50+W;back=front+L+W;pageh=140+W+H
 xs=([15,15,150,250,16]if name=='original'else[15,55,170,290,16])
 ys=([22,60,99,152,12]if name=='original'else[22,60,108,170,12])
 ws=[112,102,65,29,190 if name=='original'else 230];hs=[21,16,0,29,8 if name=='original'else 26]
 boxes=[((back if i==4 else front)+xs[i],y+ys[i],ws[i],hs[i]) for i in range(5)]
 root=ET.parse(g/(name+'.svg')).getroot();trans=[el.get('transform') for el in root.iter()if el.get('transform','').startswith('translate(')];assert len(trans)==5
 for tf,bx in zip(trans,boxes):
  ar=re.search(r'translate\(([\d.]+)[ ,]+([\d.]+)\)',tf);allErr+=[boundsNear(list(map(float,ar.groups())),bx[:2])]
 ds=fitz.open(g/(name+'.pdf'));draw=ds[0].get_drawings();pdfG=glyphPdf(draw,boxes[0]);assert len(pdfG)==len(glyphs['original'])
 for i,rgb in [(1,[48,121,93]),(4,[184,93,44])]:
  match=[op for op in draw if op['fill'] and abs(np.array(op['fill'])-np.array(rgb)/255).max()<.015];assert len(match)==1
  allErr+=[boundsNear(rect(match[0]['rect']),boxes[i])]
 lines=dxfEdges(g/(name+'.dxf'));assert any(layer=='CREASE'and max(abs(a-b)for a,b in zip(seg,[front,pageh-y,front,pageh-y-H]))<.001 for layer,seg in lines)
 rscproof.append({'source':'model native outputs','version':name,'printed_boxes':boxes,'dxf_segments':len(lines)})
result={'status':'PASS','rows':rows,'rsc':rscproof,'decoded':decoded,'max_coordinate_error_mm':max(allErr),'font_path_coordinate_pairs':len(glyphs['original']),'unchanged_native_svg_glyphs':True,'physical_print':False}
(D/'independent.json').write_text(json.dumps(result,indent=2));print({k:v for k,v in result.items()if k!='rows'})
