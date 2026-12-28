"""Digital independent native separation of the exact R91 browser-download ZIP."""
from pathlib import Path
from PIL import Image, ImageDraw
from pypdf import PdfReader
import json, subprocess, tempfile, hashlib
out=Path('artifacts/v91-handoff-spot-bleed'); p=out/'artwork.pdf'
fixture=json.loads((out/'fixture.json').read_text()); front=fixture['front']; back=fixture['back']; b=fixture['window']['bounds']; q=fixture['qr']
profile=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve()
reader=PdfReader(p); page=reader.pages[0]; spots=[]; states=[]; streams=[]; seen=set()
def walk(res):
    res=res.get_object()
    for _,raw in res.get('/ColorSpace',{}).get_object().items() if hasattr(res.get('/ColorSpace',{}),'get_object') else res.get('/ColorSpace',{}).items():
        v=raw.get_object()
        if isinstance(v,list) and str(v[0])=='/Separation': spots.append(v)
    for _,raw in res.get('/ExtGState',{}).get_object().items() if hasattr(res.get('/ExtGState',{}),'get_object') else res.get('/ExtGState',{}).items(): states.append(raw.get_object())
    for _,raw in res.get('/XObject',{}).get_object().items() if hasattr(res.get('/XObject',{}),'get_object') else res.get('/XObject',{}).items():
        x=raw.get_object()
        if x.get('/Subtype')!='/Form':continue
        i=getattr(raw,'idnum',id(x))
        if i in seen:continue
        seen.add(i);streams.append(x.get_data());walk(x.get('/Resources',res))
streams.append(page.get_contents().get_data());walk(page['/Resources'])
assert any(str(s[1])=='/Box Orange' for s in spots),[str(s[1]) for s in spots]
assert any(bool(s.get('/OP')) and bool(s.get('/op')) and int(s.get('/OPM'))==0 for s in states)
assert any(b'W*' in s for s in streams),'Missing genuine even-odd window clip'
with tempfile.TemporaryDirectory() as tmp:
    dest=str(Path(tmp)/'sep-%d.tif')
    subprocess.run(['gs','-q','-dNOPAUSE','-dBATCH','-sDEVICE=tiffsep','-r254','-sDefaultCMYKProfile='+str(profile),'-sOutputICCProfile='+str(profile),'-sOutputFile='+dest,str(p)],check=True)
    names=['Cyan','Magenta','Yellow','Black','Box Orange']; planes=[Image.open(dest.replace('%d','1('+c+')')).convert('L') for c in names]
    def ink(x,y):return [255-i.getpixel((round(x*10),round(y*10))) for i in planes]
    def at(x,y):return ink(front['x']+x,front['y']+y)
    samples={'process-control':at(25,6),'spot-over-process':at(20,18),'spot-knockout':at(52,18),'spot-only':ink(back['x']+12,back['y']+15),'window-inner-bleed':ink(b['x']+1.5,b['y']+b['h']/2),'window-core':ink(b['x']+b['w']/2,b['y']+b['h']/2),'window-before-cut':ink(b['x']-1,b['y']+b['h']/2),'outer-bleed':at(25,-1.5),'outer-outside-bleed':at(25,-4),'blank':ink(1,1)}
    a=samples;process=a['process-control'][:4];assert max(process)>100 and a['process-control'][4]==0,a
    assert a['spot-over-process'][:4]==process and abs(a['spot-over-process'][4]-round(.65*255))<=1,a
    assert a['spot-knockout'][:4]==[0]*4 and abs(a['spot-knockout'][4]-round(.65*255))<=1,a
    assert a['spot-only']==[0,0,0,0,255],a
    assert a['window-inner-bleed']==a['window-before-cut'] and a['window-inner-bleed'][:4]==process and abs(a['window-inner-bleed'][4]-102)<=1,a
    assert a['window-core']==[0]*5 and a['outer-outside-bleed']==[0]*5 and a['blank']==[0]*5,a
    assert a['outer-bleed'][:4]==process and a['outer-bleed'][4]==0,a
    xx,yy=round((back['x']+q['x'])*10),round((back['y']+q['y'])*10);ww,hh=round(q['w']*10),round(q['h']*10)
    crop=[i.crop((xx+2,yy+2,xx+ww-2,yy+hh-2)) for i in planes];assert all(c.getextrema()==(255,255) for c in crop[:3]+crop[4:]);assert crop[3].getextrema()==(0,255);crop[3].save(out/'qr-k-plate.png')
    # Proof contact sheet uses actual grayscale separation rasters, not simulated swatches.
    contact=Image.new('RGB',(1250,610),'#edf2f7');draw=ImageDraw.Draw(contact);draw.text((24,16),'BOXSTUDIO R91 / ACTUAL BROWSER PDF / 5 NATIVE SEPARATIONS',fill='#192a43');draw.text((24,40),'Matched synthetic test ICC / Digital proof only',fill='#526477');
    for j,(name,im) in enumerate(zip(names,planes)):
        thumb=im.copy();thumb.thumbnail((574,132));left=24+(j%2)*610;top=68+(j//2)*175;draw.rectangle((left,top,left+594,top+162),fill='white',outline='#bac5d0');draw.text((left+10,top+8),name+' plate',fill='#192a43');contact.paste(thumb.convert('RGB'),(left+10,top+27));im.thumbnail((900,300));im.save(out/('plate-'+name.replace(' ','-')+'.png'))
    left,top=634,418;draw.rectangle((left,top,left+594,top+162),fill='#ffffff',outline='#bac5d0');draw.text((left+10,top+9),'ACTUAL SAMPLED INK (C, M, Y, K, Box Orange)',fill='#192a43');
    for j,(label,k) in enumerate([('Overprint','spot-over-process'),('Knockout','spot-knockout'),('Spot only','spot-only'),('Window core','window-core'),('Inner waste bleed','window-inner-bleed')]):draw.text((left+10,top+35+j*22),label+': '+', '.join(map(str,a[k])),fill='#30435a')
    contact.save(out/'actual-5-plate-proof.png'); (out/'native-plate-verification.json').write_text(json.dumps({'status':'PASS','channels':names,'samples':a,'qrSeparatePlaneRanges':[list(c.getextrema()) for c in crop],'profileSha256':hashlib.sha256(profile.read_bytes()).hexdigest(),'limits':'Actual independent digital separation with matched synthetic ICC; not a physical press proof.'},indent=2));print('PASS 10 actual five-channel sample regions',a)
