"""Independent Ghostscript process separation of actual browser handoff PDFs.
Use synthetic C0 test profile solely for reproducibility, not factory certification.
Run after v89-handoff-technical-k-browser.mjs. Requires Pillow, Ghostscript.
"""
import json, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root=Path.cwd()
out=root/'artifacts/v89-handoff-technical-k'
icc=root/'tests/fixtures/cmyk-v88-synthetic-test.icc'
points={'bar 1':(33.5645,51.5),'bar 2':(37.9695,51.5),'quiet':(27,40),'QR module':(208,38),'QR quiet':(195,26),'ordinary #111':(285,30),'ordinary #000':(285,60),'blank':(2,2)}
channels=('Cyan','Magenta','Yellow','Black')
def separation(label,preserve,path):
    output=path/(label+('-preserve' if preserve else '-reconvert')+'-%d.tif')
    args=['gs','-q','-dNOPAUSE','-dBATCH','-sDEVICE=tiffsep','-r254','-sOutputICCProfile='+str(icc)]
    if preserve:args+=['-sDefaultCMYKProfile='+str(icc)]
    subprocess.run(args+['-sOutputFile='+str(output),str(out/(label+'.pdf'))],check=True)
    files=[Image.open(str(output).replace('%d','1('+c+')')) for c in channels]
    samples={key:tuple(255-i.getpixel((round(x*10),round(y*10))) for i in files) for key,(x,y) in points.items()}
    return files,samples
with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)
    default,a=separation('icc-default',True,path)
    k,b=separation('process-k-only',True,path)
    reconvert,c=separation('process-k-only',False,path)
    assert all(b[n]==(0,0,0,255) for n in ('bar 1','bar 2','QR module')),b
    assert all(b[n]==(0,0,0,0) for n in ('quiet','QR quiet','blank')),b
    assert all(a[n]==b[n] and min(b[n])>0 for n in ('ordinary #111','ordinary #000')),a
    assert all(min(a[n])>0 for n in ('bar 1','bar 2','QR module')),a
    # With a DIFFERENT default CMYK input mapping, a subsequent conversion may destroy single K.
    assert any(c['bar 1'][:3]),c
    evidence={'defaultICC_sameOutput':a,'KOnly_sameInputAndOutput':b,'KOnly_reconvertedByDifferentDefaultInput':c,'limits':'Synthetic ICC and Ghostscript digital proof. Only preserve device color values at matching RIP conditions; not actual printed grade.'}
    (out/'plate-samples.json').write_text(json.dumps(evidence,indent=2))
    print(json.dumps(evidence,indent=2))
    img=Image.new('RGB',(1400,706),'#f7f9fc');d=ImageDraw.Draw(img)
    try:
        font=ImageFont.truetype('DejaVuSans.ttf',18);title=ImageFont.truetype('DejaVuSans.ttf',27);small=ImageFont.truetype('DejaVuSans.ttf',15)
    except OSError:font=title=small=ImageFont.load_default()
    d.text((20,14),'Actual PDF process plates — identical source, 254 dpi',fill='#15253b',font=title)
    d.text((20,52),'Synthetic test ICC. Same source/output CMYK mapping; black = ink on the plate.',fill='#52677b',font=small)
    crop=(120,120,2630,920)
    for row,(name,files,samples) in enumerate([('ICC default',default,a),('Code K-only',k,b)]):
        dy=92+row*291
        d.text((20,dy),name+' | barcode/QR: '+str(samples['bar 1']),fill='#182b40',font=font)
        for col,(ch,f) in enumerate(zip(channels,files)):
            x=20+col*345
            panel=f.crop(crop).convert('RGB');panel.thumbnail((332,200))
            d.rounded_rectangle((x,dy+28,x+331,dy+238),radius=8,fill='white',outline='#c4ccd8')
            img.paste(panel,(x+(332-panel.width)//2,dy+45))
            d.text((x+10,dy+212),ch,fill='#182b40',font=font)
    d.text((20,672),'Ordinary black remains ICC-managed; K-only is conditional on the RIP preserving native DeviceCMYK.',font=small,fill='#52677b')
    img.save(out/'actual-plate-comparison.png')
print('PASS actual browser handoff plate separation, quiet zones and unchanged ordinary artwork; forced reconversion caveat demonstrated')
