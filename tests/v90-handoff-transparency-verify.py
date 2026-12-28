"""Independent parse and actual four-plate rendering of browser-downloaded candidate.
Synthetic test ICC, not press certification."""
import hashlib,json,subprocess,tempfile
from pathlib import Path
from pypdf import PdfReader
from PIL import Image,ImageCms
out=Path('artifacts/v90-handoff-transparency')
profile=Path('tests/fixtures/cmyk-v88-synthetic-test.icc').resolve()
doc=PdfReader(out/'artwork.pdf')
page=doc.pages[0]
def obj(x): return x.get_object() if hasattr(x,'get_object') else x
def color_profile(g):
    g=obj(g)
    assert g['/S']=='/Transparency' and g['/I']==True and g['/K']==False,g
    cs=obj(g['/CS'])
    assert cs[0]=='/ICCBased' and obj(cs[1])['/N']==4,cs
    return hashlib.sha256(obj(cs[1]).get_data()).hexdigest()
sha=hashlib.sha256(profile.read_bytes()).hexdigest()
assert color_profile(page['/Group'])==sha
seen=set(); forms=[]; masks=[]
def walk(res):
    res=obj(res)
    for n,raw in obj(res.get('/XObject',{})).items():
        ident=getattr(raw,'idnum',None)
        if ident in seen:continue
        if ident is not None:seen.add(ident)
        x=obj(raw)
        if x['/Subtype']=='/Form':
            if '/Group' in x:forms.append(color_profile(x['/Group']))
            if '/Resources' in x:walk(x['/Resources'])
        elif x['/Subtype']=='/Image' and '/SMask' in x:
            mask=obj(x['/SMask']);assert mask['/ColorSpace']=='/DeviceGray' and mask['/Width']==x['/Width'] and mask['/Height']==x['/Height']
            masks.append([x['/Width'],x['/Height']])
walk(page['/Resources'])
assert forms and all(h==sha for h in forms) and masks, (forms,masks)
assert '/GTS_PDFXVersion' not in str(doc.metadata)
# LCMS independently maps the fixture red/blue colors into the same output conditions.
srgb=ImageCms.createProfile('sRGB')
def cmyk(rgb):
    im=Image.new('RGB',(1,1),rgb)
    return ImageCms.profileToProfile(im,srgb,str(profile),outputMode='CMYK',renderingIntent=1).getpixel((0,0))
blue=cmyk((32,77,219));red=cmyk((224,42,36))
points={'opaque blue':(20,25),'blue/red half overlap':(45,50),'blue/red quarter overlap':(65,50),'transparent PNG corner over blue':(65,70),'quarter red over blank paper':(78,50),'blank':(2,2)}
with tempfile.TemporaryDirectory() as d:
    dest=str(Path(d)/'plate-%d.tif')
    subprocess.run(['gs','-q','-dNOPAUSE','-dBATCH','-sDEVICE=tiffsep','-r254','-sDefaultCMYKProfile='+str(profile),'-sOutputICCProfile='+str(profile),'-sOutputFile='+dest,str(out/'artwork.pdf')],check=True)
    planes=[Image.open(dest.replace('%d','1('+chan+')')) for chan in ['Cyan','Magenta','Yellow','Black']]
    samples={name:[255-i.getpixel((round(x*10),round(y*10))) for i in planes] for name,(x,y) in points.items()}
    for chan,im in zip(['C','M','Y','K'],planes):
        im.thumbnail((600,500));im.save(out/('plate-'+chan+'.png'))
def mix(a,b,f):return [round(a0*(1-f)+b0*f) for a0,b0 in zip(a,b)]
expected={'opaque blue':blue,'blue/red half overlap':mix(blue,red,.5),'blue/red quarter overlap':mix(blue,red,.25),'transparent PNG corner over blue':blue,'quarter red over blank paper':mix((0,0,0,0),red,.25),'blank':(0,0,0,0)}
# 8-bit CMS conversion and transparency quantization may introduce small differences.
for name,target in expected.items():
    assert max(abs(a-b) for a,b in zip(samples[name],target))<=4,(name,samples[name],target)
result={'profileSha256':sha,'pageIsolated':True,'nativeIsoForms':len(forms),'nativeImageSoftMasks':masks,'independentColorSamples':{'blue':blue,'red':red},'plateSamples':samples,'expected':expected,'limits':'Synthetic profile, matching CMYK input/output, normal blend; digital PDF proof only.'}
(out/'independent-verify.json').write_text(json.dumps(result,indent=2))
print('PASS independent browser handoff CMYK groups, masks and',len(samples),'actual plate samples',samples)
