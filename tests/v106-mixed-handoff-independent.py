"""Independent pixels in actual output files, in known physical face MM; no private source."""
import fitz,json,subprocess, tempfile
from pathlib import Path
from PIL import Image
import numpy as np
D=Path("artifacts/v106-mixed-handoff")
f=json.loads((D/'fixture.json').read_text())
pitch=8; W,H=f['page']; samples=[]; crops=[]; originals=Image.open(D/'original.jpg').convert('RGB')
with tempfile.TemporaryDirectory() as td:
 temp=Path(td);svg_png=temp/'art.png'
 subprocess.run(['inkscape',str(D/'artwork.svg'),'--export-type=png',f'--export-filename={svg_png}',f'--export-width={round(W*pitch)}'],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 def white(im):
  im=im.convert('RGBA'); bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im);return bg.convert('RGB')
 def pdf_image(name):
  with fitz.open(D/name) as doc:
   assert len(doc)==1
   p=doc[0];assert max(abs(p.rect.width/(72/25.4)-W),abs(p.rect.height/(72/25.4)-H))<.02
   pix=p.get_pixmap(matrix=fitz.Matrix(pitch*25.4/72,pitch*25.4/72),alpha=False)
   return Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
 outputs=[('direct.pdf',pdf_image('direct.pdf')),('artwork.pdf',pdf_image('artwork.pdf')),('artwork.svg',white(Image.open(svg_png)))]
 if (D/'browser-direct.svg').exists():
  dp=temp/'browser-direct.png';subprocess.run(['inkscape',str(D/'browser-direct.svg'),'--export-type=png',f'--export-filename={dp}',f'--export-width={round(W*pitch)}'],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
  outputs.extend([('browser-direct.pdf',pdf_image('browser-direct.pdf')),('browser-direct.svg',white(Image.open(dp)))])
 for n,im in outputs:
  # No replacement white border: crop strictly the authored rectangular footprint.
  for code in f['codes']:
   x,y,w,h=code['rect'];crop=im.crop((round(x*pitch),round(y*pitch),round((x+w)*pitch),round((y+h)*pitch)))
   p=temp/f'{n}-{code["id"]}.png';crop.save(p);crops.append((str(p),code['value']))
  # Eight interior colors based directly on the synthetic JPEG original pixels
  # and known clockwise 90 degrees physical transformation around 60,64.
  for i in range(4):
   for j in range(2):
    u=(i+.5)/4;v=(j+.5)/2; X=70+14*u;Y=50+8*v
    x=f['front']['x']+60-(Y-64);y=f['front']['y']+64+(X-60)
    ref=np.array(originals.getpixel((round(u*(originals.width-1)),round(v*(originals.height-1)))),dtype=int)
    got=np.array(im.getpixel((round(x*pitch),round(y*pitch))),dtype=int)
    err=int(np.max(np.abs(got-ref)));assert err<=8,(n,u,v,ref,got,err)
    samples.append({'file':n,'kind':'jpeg','local':[u,v],'maxError':err})
  for item in f['fills']:
   fx,fy,fw,fh=item['box'];face=f[item['face']];x=face['x']+fx+fw/2;y=face['y']+fy+fh/2
   paint=np.array(im.getpixel((round(x*pitch),round(y*pitch))),dtype=int)
   err=int(np.max(np.abs(paint-item['rgb'])));assert err<=3,(n,paint,item)
   samples.append({'file':n,'kind':'linked-fill','face':item['face'],'maxError':err})
 decoder="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});const out=[];for(const p of process.argv.slice(1))out.push((await readBarcodes(new Blob([readFileSync(p)],{type:'image/png'}),{formats:['QRCode'],tryHarder:true})).filter(r=>r.isValid).map(r=>r.text));console.log(JSON.stringify(out));"""
 decoded=json.loads(subprocess.check_output(['node','--input-type=module','-e',decoder,*[name for name,value in crops]],text=True))
 assert decoded==[[value] for name,value in crops],decoded
 report={'status':'PASS','samples':samples,'qrDecoded':decoded,'maxColorError':max(s['maxError'] for s in samples)}
 (D/'independent.json').write_text(json.dumps(report,indent=2))
 print('PASS mixed native direct PDF, registered PDF/SVG:',len(samples),'actual color samples,',len(decoded),'separate region QR decodes, max RGB error',report['maxColorError'])
