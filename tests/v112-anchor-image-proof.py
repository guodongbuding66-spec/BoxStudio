"""Independent readback of native documents. No BoxStudio modules for positions, pixels or image geometry."""
import base64, hashlib, json, io, math, re, struct, subprocess, tempfile, xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image
import fitz, numpy as np
D=Path('artifacts/v112-anchor-image');B=D/'browser';src=(Path('assets/examples-v112')/'field-swatches.jpg').read_bytes();sample=Image.open(io.BytesIO(src)).convert('RGB')
K=25.4/72;rows=[];deviations=[];scans=[]
def sample_image_pixels(im,scale,ax,ay,mode,score_bg=True):
 # Offset of the *uncropped full image* relative to its 64x40 mm frame.
 x,y,W,H={'contain':(0,4,64,32),'cover':(-8,0,80,40),'stretch':(0,0,64,40)}[mode]
 count,err=0,0
 for ty in [0,1]:
  for tx in [0,1,2,3]:
   for u,v in [(.18,.13),(.50,.46),(.84,.68),(.51,.88)]:
    U=(tx+u)/4;V=(ty+v)/2; X=x+W*U;Y=y+H*V
    if X<=1 or X>=63 or Y<=1 or Y>=39:continue
    true=sample.getpixel((int(U*840),int(V*420)))
    got=im.getpixel((int((ax+X)*scale[0]),int((ay+Y)*scale[1])))[:3]
    dev=max(abs(i-j) for i,j in zip(true,got));err=max(err,dev);assert dev<=8,(mode,U,V,X,Y,true,got,dev)
    count+=1
 if score_bg:
  for X,Y in [(-1,17),(65,17),(31,-1),(31,41)]+([(29,1),(29,38)]if mode=='contain'else[]):
   got=im.getpixel((int((ax+X)*scale[0]),int((ay+Y)*scale[1])))[:3]
   # All the control points are on unprinted white space in the source/native documents.
   assert min(got)>=249,(mode,got,X,Y);count+=1
 return count,err
def dxfseg(p):
 a=p.read_text().splitlines();pairs=list(zip(a[::2],a[1::2]));out=[];rec={}
 for k,v in pairs+[('0','EOF')]:
  if k=='0':
   if rec.get('0')=='LINE':out.append((rec['8'],[float(rec[k])for k in ['10','20','11','21']]))
   rec={}
  rec[k]=v
 return out
def paired(root,name,mode,ax,ay,creasetest,qr):
 prec={'contain':(ax,ay+4,ax+64,ay+36),'cover':(ax-8,ay,ax+72,ay+40),'stretch':(ax,ay,ax+64,ay+40)}[mode]
 pdf=fitz.open(root/(name+'.pdf'));page=pdf[0];ims=page.get_images();assert len(ims)==1 and ims[0][2:4]==(840,420) and pdf.xref_stream_raw(ims[0][0])==src
 coords=[v*K for v in page.get_image_rects(ims[0][0])[0]];error=max(abs(a-b)for a,b in zip(coords,prec));assert error<.001;deviations.append(error)
 svg=ET.parse(root/(name+'.svg')).getroot();images=[e for e in svg.iter() if e.tag.rsplit('}',1)[-1]=='image'];assert len(images)==1
 encoded=images[0].get('href') or images[0].get('{http://www.w3.org/1999/xlink}href');assert base64.b64decode(encoded.split(',')[1])==src
 parents={c:p for p in svg.iter() for c in p};node=images[0];assert node.get('preserveAspectRatio')==('xMidYMid slice'if mode=='cover'else'none')
 assert [float(node.get(k))for k in ['x','y','width','height']]==([0,4,64,32]if mode=='contain'else [0,0,64,40])
 chain=[]
 while node is not svg:
  if node.get('transform'):chain.append(node.get('transform'))
  node=parents[node]
 assert len(chain)==1
 m=re.fullmatch(r'translate\(([0-9.]+)[ ,]+([0-9.]+)\) rotate\(0 32 20\)',chain[0]);assert m and [float(z) for z in m.groups()]==[ax,ay],chain
 lw,lh=map(float,svg.get('viewBox').split()[-2:]);assert abs(lw-page.rect.width*K)<.001 and abs(lh-page.rect.height*K)<.001
 for ext in ['svg','pdf']:
  with tempfile.TemporaryDirectory() as td:
   if ext=='svg':
    # Render on an independent fixed millimetre grid, then inspect actual ink and controls.
    out=Path(td)/'output.png';subprocess.run(['inkscape',str((root/(name+'.svg')).resolve()),'--export-background=white','--export-background-opacity=1','--export-dpi=101.6','--export-filename='+str(out)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);im=Image.open(out).convert('RGB')
   else:
    pix=page.get_pixmap(matrix=fitz.Matrix(4*K,4*K),alpha=False);im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
   sc=(im.width/lw,im.height/lh);cnt,err=sample_image_pixels(im,sc,ax,ay,mode);rows.append(dict(name=name,ext=ext,fit=mode,samples=cnt,max_rgb_deviation=err))
   qx,qy=qr;crop=im.crop(tuple(round(v*sc[i%2])for i,v in enumerate([qx,qy,qx+29,qy+29])));f=root/(name+'-'+ext+'-qr.png');crop.save(f);scans.append(str(f))
 seg=dxfseg(root/(name+'.dxf'));assert any(layer=='CREASE'and min(max(abs(a-b) for a,b in zip(v,creasetest)),max(abs(a-b)for a,b in zip(v,creasetest[2:]+creasetest[:2])))<.001 for layer,v in seg)
for name,(L,W,H,x,y) in [('before',(300,200,60,170,32)),('after',(336,218,68,206,50))]:
 ox=5+73+H;oy=5+H;ph=10+2*W+3*H
 paired(B,name,'contain',ox+x,oy+y,[ox,ph-oy,ox+L,ph-oy],[ox+250,oy+152])
# RSC: 424×216×219 design -> actual fold spans 430.5×222.5×232. Outer 70-margin.
for mode in ['contain','cover','stretch']:
 W=222.5;H=232;front=70+50+W;y=70+W/2;ph=140+W+H
 paired(D/'rsc',mode,mode,front+210,y+50,[front,ph-y,front,ph-y-H],[front+250,y+152])
assert len({hashlib.sha256((D/'rsc'/(m+'.dxf')).read_bytes()).digest()for m in ['contain','cover','stretch']})==1
reader="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let out=[];for(const p of process.argv.slice(1))out.push((await readBarcodes(new Blob([readFileSync(p)],{type:'image/png'}),{formats:['QRCode']})).filter(q=>q.isValid).map(q=>q.text));console.log(JSON.stringify(out));"""
codes=json.loads(subprocess.check_output(['node','--input-type=module','-e',reader,*scans],text=True));assert codes==[['FN-0030']]*len(scans),codes
def glb():
 b=(B/'after.glb').read_bytes();assert b[:4]==b'glTF'and struct.unpack_from('<I',b,8)[0]==len(b)
 n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);buf=b[28+n:];matches=[]
 for k,node in enumerate(j['nodes']):
  if node.get('extras',{}).get('surfaceIndex')!=0:continue
  pr=j['meshes'][node['mesh']]['primitives'][0];pbr=j['materials'][pr['material']]['pbrMetallicRoughness'];tex=pbr['baseColorTexture'];im=j['images'][j['textures'][tex['index']]['source']];view=j['bufferViews'][im['bufferView']];o=view.get('byteOffset',0);image=Image.open(io.BytesIO(buf[o:o+view['byteLength']])).convert('RGB')
  if abs(image.width/image.height-336/218)>.004:continue
  try:cnt,err=sample_image_pixels(image,(image.width/336,image.height/218),206,50,'contain',False)
  except AssertionError:continue
  def acc(idx,components):
   a=j['accessors'][idx];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['count']==6;offset=v.get('byteOffset',0)+a.get('byteOffset',0)
   return np.array([struct.unpack_from('<'+str(components)+'f',buf,offset+i*v.get('byteStride',4*components))for i in range(a['count'])])
  uv=acc(pr['attributes']['TEXCOORD_0'],2);assert uv.tolist()==[[1,0],[0,0],[0,1],[0,1],[1,1],[1,0]]
  parents={child:i for i,nd in enumerate(j['nodes'])for child in nd.get('children',[])};mat=np.eye(4);idx=k
  while True:
   nd=j['nodes'][idx];assert not any(a in nd for a in ['rotation','translation','scale']);mat=np.array(nd.get('matrix',np.eye(4).flatten())).reshape(4,4).T @ mat
   if idx not in parents:break
   idx=parents[idx]
  pos=acc(pr['attributes']['POSITION'],3);world=((mat @ np.column_stack([pos,np.ones(len(pos))]).T).T[:,:3])*1000;size=np.ptp(world,axis=0)
  assert np.allclose(size,[336,0,218],atol=.0001) and world[:,1].min()>68 and world[:,1].max()<70
  assert np.max(abs((world[:,0]-world[:,0].min())/336-uv[:,0]))<1e-6 and np.max(abs((world[:,2]-world[:,2].min())/218-uv[:,1]))<1e-6
  matches.append({'node':k,'width_mm':float(size[0]),'depth_mm':float(size[2]),'height_above_ground_mm':float(world[:,1].mean()),'name':node.get('name'),'material':pr['material'],'samples':cnt,'max_rgb_deviation':err,'pixels':image.size})
 assert len(matches)==1,matches;return matches[0]
nativeGlb=glb()
report={'status':'PASS','samples':sum(x['samples']for x in rows),'max_rgb_deviation':max(x['max_rgb_deviation']for x in rows),'max_pdf_edge_deviation_mm':max(deviations),'source_jpeg_sha256':hashlib.sha256(src).hexdigest(),'outputs':rows,'qr_decodes':len(codes),'glb_exterior':nativeGlb,'limits':'Digital checks only. GLB base-color exterior texture, not a perspective screen capture or measured print.'}
(D/'independent.json').write_text(json.dumps(report,indent=2));print({k:v for k,v in report.items()if k!='outputs'})
