"""Independent actual native PDF raster transparency at hole and ink, no white paint."""
from pathlib import Path
from PIL import Image
from pypdf import PdfReader
import json, subprocess
out=Path('artifacts/v90-handoff-window-artwork')
s=json.loads((out/'samples.json').read_text())['fixture']
doc=PdfReader(out/'artwork.pdf');p=doc.pages[0]
assert p.mediabox.width>0 and p.mediabox.height>0
# Actual content must have an evenodd clip. Follow Form XObject recursively.
seen=set();streams=[]
def walk(res):
    res=res.get_object()
    for _,raw in (res.get('/XObject').get_object() if res.get('/XObject') is not None else {}).items():
        x=raw.get_object()
        if x.get('/Subtype')!='/Form':continue
        ident=getattr(raw,'idnum',id(x))
        if ident in seen:continue
        seen.add(ident);streams.append(x.get_data())
        if '/Resources' in x:walk(x['/Resources'])
streams.append(p.get_contents().get_data());walk(p['/Resources'])
assert any(b'W*' in q for q in streams),'native evenodd clipping operator absent'
subprocess.run(['gs','-q','-dNOPAUSE','-dBATCH','-sDEVICE=pngalpha','-r127','-sOutputFile='+str(out/'artwork-transparent-proof.png'),str(out/'artwork.pdf')],check=True)
im=Image.open(out/'artwork-transparent-proof.png').convert('RGBA')
b=s['window']['bounds'];panel=s['panel']
def at(x,y):return im.getpixel((round(x*5),round(y*5)))
samples={'hole':at(b['x']+b['w']/2,b['y']+b['h']/2),'ink':at(panel['x']+8,panel['y']+8),'blank':at(1,1)}
assert samples['hole'][3]==0 and samples['blank'][3]==0 and samples['ink'][3]==255,samples
(out/'independent-verify.json').write_text(json.dumps({'samples':samples,'nativeEvenOddClip':True,'limitations':'Digital actual PDF proof; zero bleed and actual geometry only; not die/printing certification.'},indent=2))
print('PASS independent browser-dowloaded PDF native evenodd hole transparency',samples)
import tempfile,hashlib
combined=out/'combined-artwork.pdf';assert combined.is_file()
icc=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve()
with tempfile.TemporaryDirectory() as tmp:
    dest=str(Path(tmp)/'sep-%d.tif')
    subprocess.run(['gs','-q','-dNOPAUSE','-dBATCH','-sDEVICE=tiffsep','-r127','-sDefaultCMYKProfile='+str(icc),'-sOutputICCProfile='+str(icc),'-sOutputFile='+dest,str(combined)],check=True)
    planes=[Image.open(dest.replace('%d','1('+c+')')) for c in ('Cyan','Magenta','Yellow','Black')]
    def ink(x,y):return [255-i.getpixel((round(x*5),round(y*5))) for i in planes]
    c={'hole':ink(b['x']+b['w']/2,b['y']+b['h']/2),'ordinary ink outside window':ink(panel['x']+8,panel['y']+8),'blank':ink(1,1)}
    assert c['hole']==[0,0,0,0] and c['blank']==[0,0,0,0] and min(c['ordinary ink outside window'])>0,c
    # QR block on the independent back panel (20 mm local inset; exact fixture).
    # No process CMY marks anywhere within this 40 mm code rectangle.
    x0,y0=round((317.5+20)*5),round((18+20)*5)
    crop=[i.crop((x0+1,y0+1,x0+199,y0+199)) for i in planes]
    assert all(i.getextrema()==(255,255) for i in crop[:3]),[i.getextrema() for i in crop]
    assert crop[3].getextrema()==(0,255),crop[3].getextrema()
    crop[3].save(out/'combined-qr-k-plate.png')
    c['back-panel QR CMY range']=[list(i.getextrema()) for i in crop[:3]]
    c['back-panel QR K range']=list(crop[3].getextrema())
    for ch,i in zip(['C','M','Y','K'],planes):
        i.thumbnail((650,650));i.save(out/('combined-plate-'+ch+'.png'))
    (out/'combined-plate-proof.json').write_text(json.dumps({'samples':c,'profileSha256':hashlib.sha256(icc.read_bytes()).hexdigest(),'limits':'Synthetic ICC; real digital PDF separation, not press approval.'},indent=2))
    print('PASS combined ICCBased transparency and true cut hole actual process plates',c)
