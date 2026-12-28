"""Independent verification of the real browser-downloaded ICCBased PDF.
Requires pypdf and native LittleCMS 2. Uses the synthetic test fixture only;
this does not certify a production press condition or PDF/X conformance."""
import ctypes as C, ctypes.util, hashlib, json, pathlib, re, sys, subprocess
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream
d=pathlib.Path('artifacts/v88-handoff-icc')
profile=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'tests/fixtures/cmyk-v88-synthetic-test.icc')
raw=profile.read_bytes()
expected_hash=hashlib.sha256(raw).hexdigest()
report=json.loads((d/'report.json').read_text())['outputArtworkPdfV87']
assert report['colorProfile']['sha256']==expected_hash
reader=PdfReader(d/'artwork.pdf')
assert len(reader.pages)==1
assert '/OutputIntents' not in reader.trailer['/Root']
# Independent actual PDF parser, not BoxStudio's report or serialization helpers.
page=reader.pages[0]
assert '/XObject' in page['/Resources']
seen=set();formed=[];images=[];profile_hashes=[];vectors=[];rgb_paints=[]
def inspect_resources(res):
    if '/ColorSpace' in res:
        for _,space in res['/ColorSpace'].items():
            if isinstance(space,list) and str(space[0])=='/ICCBased':
                icc=space[1].get_object()
                assert int(icc['/N'])==4
                profile_hashes.append(hashlib.sha256(icc.get_data()).hexdigest())
    for name,ref in res.get('/XObject',{}).items():
        key=(getattr(ref,'idnum',None),str(name))
        if key in seen:continue
        seen.add(key)
        obj=ref.get_object()
        if str(obj['/Subtype'])=='/Form':
            formed.append(obj)
            for args,op in ContentStream(obj,reader).operations:
                if op in (b'rg',b'RG',b'k',b'K',b'g',b'G'):rgb_paints.append(op.decode())
                if op in (b'SCN',b'scn'):vectors.append([float(x) for x in args])
            inspect_resources(obj.get('/Resources',{}))
        elif str(obj['/Subtype'])=='/Image':
            space=obj['/ColorSpace'];assert isinstance(space,list) and str(space[0])=='/ICCBased'
            icc=space[1].get_object();assert int(icc['/N'])==4
            profile_hashes.append(hashlib.sha256(icc.get_data()).hexdigest())
            assert '/SMask' not in obj and int(obj['/BitsPerComponent'])==8
            w,h=int(obj['/Width']),int(obj['/Height']);data=obj.get_data()
            assert len(data)==w*h*4
            images.append((w,h,data))
inspect_resources(page['/Resources'])
assert formed and images and vectors and profile_hashes
assert all(h==expected_hash for h in profile_hashes)
assert not rgb_paints,rgb_paints
# Native LittleCMS reference: exact same sRGB bytes transformed into the
# selected output ICC, relative colorimetric, no black point compensation.
lib=C.CDLL(ctypes.util.find_library('lcms2') or 'liblcms2.so.2')
lib.cmsCreate_sRGBProfile.restype=C.c_void_p
lib.cmsOpenProfileFromMem.argtypes=[C.c_void_p,C.c_uint32];lib.cmsOpenProfileFromMem.restype=C.c_void_p
lib.cmsCreateTransform.argtypes=[C.c_void_p,C.c_uint32,C.c_void_p,C.c_uint32,C.c_uint32,C.c_uint32];lib.cmsCreateTransform.restype=C.c_void_p
lib.cmsDoTransform.argtypes=[C.c_void_p,C.c_void_p,C.c_void_p,C.c_uint32]
lib.cmsDeleteTransform.argtypes=[C.c_void_p];lib.cmsCloseProfile.argtypes=[C.c_void_p]
buf=C.create_string_buffer(raw)
src=lib.cmsCreate_sRGBProfile();dst=lib.cmsOpenProfileFromMem(buf,len(raw))
assert src and dst
TYPE_RGB_8=(4<<16)|(3<<3)|1
TYPE_CMYK_8=(6<<16)|(4<<3)|1
t=lib.cmsCreateTransform(src,TYPE_RGB_8,dst,TYPE_CMYK_8,1,0);assert t
def transform(rgb):
    srcbuf=(C.c_ubyte*3)(*rgb);dstbuf=(C.c_ubyte*4)()
    lib.cmsDoTransform(t,srcbuf,dstbuf,1)
    return list(dstbuf)
observations=[]
try:
    for name,rgb in [('red',[221,32,48]),('blue',[32,77,219]),('green',[35,158,85])]:
        expected=transform(rgb)
        actual=min(vectors,key=lambda row:max(abs(a*255-b)for a,b in zip(row,expected)))
        diff=max(abs(a*255-b)for a,b in zip(actual,expected))
        assert diff<=2,(name,actual,expected)
        observations.append({'name':name,'nativeReference8bit':expected,'actualVectorCMYKNormalized':actual,'maxDifference8bit':diff})
        print('CHECK vector',name,'actual CMYK',actual,'native lcms8',expected)
    expected=transform([235,165,30])
    match=[x for x in images if x[:2]==(256,256)]
    assert len(match)==1
    w,h,data=match[0];idx=((h//2)*w+w//2)*4;actual=list(data[idx:idx+4])
    diff=max(abs(a-b)for a,b in zip(actual,expected))
    assert diff<=2,(actual,expected)
    observations.append({'name':'opaque PNG pixel','nativeReference8bit':expected,'actualImageCMYK8bit':actual,'maxDifference8bit':diff})
    print('CHECK image actual 4-channel sample',actual,'native lcms8',expected)
    # Independently render the actual downloaded PDF into four process separation
    # plates, using the same selected CMYK profile as the rendering output condition.
    sep=d/'separations';sep.mkdir(exist_ok=True)
    subprocess.run(['gs','-dSAFER','-dBATCH','-dNOPAUSE','-q','-r144','-sDEVICE=tiffsep','-sOutputICCProfile='+str(profile.resolve()),'-sOutputFile='+str((sep/'plate.tif').resolve()),str(d/'artwork.pdf')],check=True)
    names=['Cyan','Magenta','Yellow','Black']
    assert set(p.name for p in sep.glob('*.tif'))=={'plate.tif',*['plate('+n+').tif' for n in names]}
    composite=Image.open(sep/'plate.tif');assert composite.mode=='CMYK'
    plates=[Image.open(sep/('plate('+n+').tif')) for n in names]
    assert all(p.mode=='L' and p.size==composite.size for p in plates)
    points=[('red',(20,20),[221,32,48]),('blue',(51,22),[32,77,219]),('green',(72,63),[35,158,85]),('orange',(25,54),[235,165,30]),('unpainted',(94,81),None)]
    for name,mm,rgb in points:
        xy=tuple(round(n*144/25.4) for n in mm)
        c=list(composite.getpixel(xy));pts=[255-p.getpixel(xy) for p in plates]
        expected=transform(rgb) if rgb is not None else [0,0,0,0]
        assert max(abs(a-b) for a,b in zip(c,expected))<=3,(name,c,expected)
        assert max(abs(a-b) for a,b in zip(pts,c))<=1,(name,pts,c)
        observations.append({'name':'actual separation '+name,'nativeReference8bit':expected,'ghostscriptCompositeCMYK':c,'processPlateInk8bit':pts})
        print('CHECK process plates',name,c,pts)

finally:
    lib.cmsDeleteTransform(t);lib.cmsCloseProfile(src);lib.cmsCloseProfile(dst)
print('PASS independent PDF profile SHA',expected_hash,'native colour samples',len(observations))
(d/'independent-icc.json').write_text(json.dumps({'status':'PASS','profileSha256':expected_hash,'pdfEmbeddedProfiles':len(profile_hashes),'forms':len(formed),'images':len(images),'observations':observations,'limits':'Synthetic ICC fixture, PDF ICCBased only, no print/PDF-X certification.'},indent=2))
