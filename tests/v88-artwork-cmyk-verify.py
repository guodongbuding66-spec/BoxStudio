"""Independent LittleCMS 2 native reference + Ghostscript CMYK device render.
Reads actual V88 PDF objects, embedded profile bytes, sampled functions and
image samples. Synthetic fixture is test-only; local OS press ICC PDF never
copied into artifacts. Run tests/v88-artwork-cmyk.mjs first.
"""
from pathlib import Path
import ctypes as C
import hashlib,json,struct,subprocess,tempfile,math
from PIL import Image, ImageCms
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path("artifacts/v88-artwork-cmyk")
test_profile=Path("tests/fixtures/cmyk-v88-synthetic-test.icc")
fixture=json.loads((base/"fixture-report.json").read_text())
L=C.CDLL("liblcms2.so.2");P=C.c_void_p;U=C.c_uint32
def bind(name,args,result):
    f=getattr(L,name);f.argtypes=args;f.restype=result;return f
op=bind("cmsOpenProfileFromMem",[P,U],P);srgb=bind("cmsCreate_sRGBProfile",[],P)
ct=bind("cmsCreateTransform",[P,U,P,U,U,U],P);close=bind("cmsCloseProfile",[P],C.c_int);delete=bind("cmsDeleteTransform",[P],None);run=bind("cmsDoTransform",[P,P,P,U],None)
version=bind("cmsGetEncodedCMMversion",[],C.c_int)()
def fmt(channels,depth):return ((4 if channels==3 else 6)<<16)|(channels<<3)|depth
class Native:
    def __init__(self,path,intent,flags):
        self.buf=C.create_string_buffer(path.read_bytes());self.src=srgb();self.dst=op(self.buf,len(path.read_bytes()));assert self.src and self.dst
        self.t={depth:ct(self.src,fmt(3,depth),self.dst,fmt(4,depth),intent,flags) for depth in [1,2]};assert all(self.t.values())
    def sample(self,values,depth=2):
        T=C.c_uint16 if depth==2 else C.c_uint8
        a=(T*3)(*values);b=(T*4)();run(self.t[depth],a,b,1);return list(b)
    def close(self):
        for t in self.t.values():delete(t)
        close(self.src);close(self.dst)
def maxerr(a,b):return max(abs(x-y) for x,y in zip(a,b))
def rgb16(rgb):return [round(x*65535/255) for x in rgb]
def device8(v):return [round(x*255/65535) for x in v]
def rgbhex(h):return tuple(int(h[i:i+2],16) for i in [1,3,5])
def sample_opaque(shades,profile_ref):
    # Every color sample function is really four channels / 16-bit, and
    # gradient colors are validated against independent native LCMS.
    functions=[]
    for shading in shades.values():
        s=shading.get_object();assert s["/ColorSpace"][0]=="/ICCBased"
        assert s["/ColorSpace"][1].get_object().indirect_reference.idnum==profile_ref
        f=s["/Function"].get_object()
        functions.append((int(s["/ShadingType"]),[x.get_object() for x in f["/Functions"]] if int(f["/FunctionType"])==3 else [f]))
    return functions
def parse_and_verify(path,profile_path,report,native):
    r=PdfReader(path);assert len(r.pages)==1
    page=r.pages[0];x=page["/Resources"]["/XObject"];assert len(x)==1
    form=next(iter(x.values())).get_object();assert form["/Subtype"]=="/Form"
    resources=form["/Resources"];icc=resources["/ColorSpace"]["/BS88CMYK"];assert icc[0]=="/ICCBased"
    p=icc[1].get_object();profile_id=p.indirect_reference.idnum
    assert p["/N"]==4 and p["/Alternate"]=="/DeviceCMYK"
    digest=hashlib.sha256(p.get_data()).hexdigest();assert digest==hashlib.sha256(profile_path.read_bytes()).hexdigest()==report["profileSha256"]
    catalog=r.trailer["/Root"];assert "/OutputIntents" not in catalog and "/GTS_PDFXVersion" not in (r.metadata or {})
    content=ContentStream(form,r)
    values=[];paint_space=None
    for args,opname in content.operations:
        assert opname not in (b"rg",b"RG",b"k",b"K"),opname
        if opname in (b"cs",b"CS"):assert args[0]=="/BS88CMYK";paint_space=args[0]
        if opname in (b"scn",b"SCN"):
            assert paint_space=="/BS88CMYK" and len(args)==4
            values.append([round(float(a)*65535) for a in args])
    assert values
    vector=[]
    for sample in fixture["samples"][:3]:
        ref=native.sample(rgb16(sample["rgb"]))
        match=min(values,key=lambda v:maxerr(v,ref));err=maxerr(match,ref)
        assert err<=180,(sample,match,ref,err) # LCMS 2.14 native / 2.16 WASM version interpolation differences
        vector.append({"id":sample["id"],"pdf16":match,"native16":ref,"maxError16":err})
    images=[]
    for im in resources["/XObject"].values():
        q=im.get_object()
        if q["/Subtype"]!="/Image":continue
        assert q["/ColorSpace"][0]=="/ICCBased" and q["/ColorSpace"][1].get_object().indirect_reference.idnum==profile_id
        assert q["/BitsPerComponent"]==8 and "/SMask" not in q and "/Mask" not in q
        w,h=q["/Width"],q["/Height"];data=q.get_data();assert len(data)==w*h*4
        for i,rgb in enumerate(fixture["imageColors"]):
            x=w//4+(i%2)*w//2;y=h//4+(i//2)*h//2;p0=(y*w+x)*4
            observed=list(data[p0:p0+4]);expected=native.sample(rgb,1);err=maxerr(observed,expected)
            assert err<=2,(rgb,observed,expected)
            images.append({"rgb8":rgb,"pdfCmyk8":observed,"nativeCmyk8":expected,"maxError8":err})
    assert len(images)==4
    gf=[]
    for shade,functions in sample_opaque(resources["/Shading"],profile_id):
        stops=fixture["gradientStops"]["linear" if shade==2 else "radial"]
        assert len(functions)==len(stops)-1
        for i,f in enumerate(functions):
            assert f["/FunctionType"]==0 and f["/BitsPerSample"]==16 and len(f["/Range"])==8
            size=int(f["/Size"][0]);assert size>=1025
            data=f.get_data();assert len(data)==size*8
            a,b=rgbhex(stops[i][1]),rgbhex(stops[i+1][1]);errors=[]
            for index in [0,3,size//8,size//4,size//2,size*3//4,size-2,size-1]:
                t=index/(size-1);expected=native.sample([round((x+(y-x)*t)*65535/255) for x,y in zip(a,b)])
                observed=list(struct.unpack_from(">4H",data,index*8));errors.append(maxerr(expected,observed))
            assert max(errors)<=180,(shade,i,max(errors))
            gf.append({"type":shade,"segment":i,"size":size,"nativeSampleError16":max(errors)})
    assert len(gf)==3
    page_ops=ContentStream(page.get_contents(),r).operations
    matrices=[list(map(float,args)) for args,opname in page_ops if opname==b"cm"]
    actual=matrices[1:] # first CTM = millimetres to page
    assert len(actual)==len(report["placements"])
    for a,b in zip(actual,report["placements"]):assert all(abs(x-y)<.00001 for x,y in zip(a,b["matrix"]))
    return {"embeddedProfileSha256":digest,"vector":vector,"images":images,"sampledGradients":gf,"formPlacements":len(actual)}
def render_check(pdf_path,profile_path,native,report,out_png=None):
    with tempfile.TemporaryDirectory(prefix="boxstudio-v88-cmyk-") as tmp:
        file=Path(tmp)/"device.tif"
        subprocess.run(["gs","-q","-dBATCH","-dNOPAUSE","-dSAFER","-sDEVICE=tiff32nc","-r254","-sOutputICCProfile="+str(profile_path.resolve()),"-sOutputFile="+str(file),str(pdf_path)],check=True)
        im=Image.open(file);assert im.mode=="CMYK";w,h=im.size
        assert maxerr(im.getpixel((5,5)),[0,0,0,0])==0,"implicit white/background pixels must not be ink"
        rows=[]
        for placement in report["placements"]:
            a,b,c,d,e,f=placement["matrix"]
            for sample in fixture["samples"][:-1]:
                x=a*sample["x"]+c*sample["y"]+e;y=b*sample["x"]+d*sample["y"]+f
                observed=list(im.getpixel((round(x*10),round(y*10))))
                expected=native.sample(sample["rgb"],1) if sample["id"].startswith("image") else device8(native.sample(rgb16(sample["rgb"])))
                err=maxerr(observed,expected);assert err<=3,(sample,placement,observed,expected)
                rows.append({"position":placement["number"],"id":sample["id"],"deviceCmyk8":observed,"nativeCmyk8":expected,"maxError8":err})
        if out_png:
            # Independent sRGB rendering of synthetic CMYK data, not monitor/press certification.
            proof=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(str(profile_path)),ImageCms.createProfile("sRGB"),outputMode="RGB",renderingIntent=1)
            proof.thumbnail((1400,1400));proof.save(out_png)
        return {"device":"Ghostscript tiff32nc, exact same supplied ICC, 254 dpi","blankCmyk8":[0,0,0,0],"sizePixels":[w,h],"samples":rows,"maxError8":max(x["maxError8"] for x in rows)}
result={"status":"PASS","nativeLittleCmsVersionEncoded":version,"syntheticFixtureOnly":True,"independentIntents":{},"files":{}}
for key,rep in fixture["intents"].items():
    n=Native(test_profile,rep["renderingIntentNumber"],rep["lcmsFlags"]);errors=[maxerr(n.sample(s["rgb16"]),s["cmyk16"]) for s in rep["validationSamples"]];n.close()
    assert max(errors)<=180,(key,errors);result["independentIntents"][key]={"maxError16":max(errors),"samples":len(errors)}
for k in ["single","rotated"]:
    report=json.loads((base/f"{k}-report.json").read_text());n=Native(test_profile,report["renderingIntentNumber"],report["lcmsFlags"])
    pdf=base/f"{k}-cmyk.pdf";data=parse_and_verify(pdf,test_profile,report,n);data["rendered"]=render_check(pdf,test_profile,n,report,base/f"{k}-reference-preview.png");n.close();result["files"][k]=data
# Actual browser-exported JPEG path (browser exact-size sRGB decode -> LCMS).
browser_dir=base/"browser"
if (browser_dir/"ui-sheet-cmyk.pdf").exists() and (browser_dir/"results.json").exists():
    rep=json.loads((browser_dir/"ui-report.json").read_text());proof=json.loads((browser_dir/"results.json").read_text())
    assert rep["profileSha256"]==fixture["profileSha256"],"Browser default fixture must match native reference."
    n=Native(test_profile,rep["renderingIntentNumber"],rep["lcmsFlags"])
    r=PdfReader(browser_dir/"ui-sheet-cmyk.pdf");form=next(iter(r.pages[0]["/Resources"]["/XObject"].values())).get_object();ic=form["/Resources"]["/ColorSpace"]["/BS88CMYK"];prof=ic[1].get_object();assert ic[0]=="/ICCBased" and prof["/N"]==4 and hashlib.sha256(prof.get_data()).hexdigest()==rep["profileSha256"]
    im=next(x.get_object() for x in form["/Resources"]["/XObject"].values() if x.get_object()["/Subtype"]=="/Image")
    data=im.get_data();w,h=im["/Width"],im["/Height"];assert len(data)==w*h*4 and im["/ColorSpace"][0]=="/ICCBased" and "/SMask" not in im
    img_checks=[]
    for i,rgb in enumerate(proof["expected"]["jpegSamples"]):
        x=w//4+(i*w//2);y=h//2;p0=(y*w+x)*4;actual=list(data[p0:p0+4]);expected=n.sample(rgb,1);assert maxerr(actual,expected)<=2
        img_checks.append({"browserDecodedRgb8":rgb,"actualPdfCmyk8":actual,"nativeCmyk8":expected,"maxError8":maxerr(actual,expected)})
    funcs=sample_opaque(form["/Resources"]["/Shading"],prof.indirect_reference.idnum);assert len(funcs)==1 and funcs[0][0]==2 and len(funcs[0][1])==1
    f=funcs[0][1][0];size=int(f["/Size"][0]);data=f.get_data();gradient_errors=[]
    a,b=rgbhex("#ff9024"),rgbhex("#325ca1")
    for i in [0,17,size//4,size//2,size-1]:
        t=i/(size-1);expected=n.sample([round((x+(y-x)*t)*65535/255) for x,y in zip(a,b)]);actual=list(struct.unpack_from(">4H",data,i*8));gradient_errors.append(maxerr(actual,expected))
    assert max(gradient_errors)<=180
    with tempfile.TemporaryDirectory(prefix="bs88-ui-gs-") as tmp:
        tif=Path(tmp)/"device.tif";subprocess.run(["gs","-q","-dBATCH","-dNOPAUSE","-dSAFER","-sDEVICE=tiff32nc","-r254","-sOutputICCProfile="+str(test_profile.resolve()),"-sOutputFile="+str(tif),str(browser_dir/"ui-sheet-cmyk.pdf")],check=True)
        im=Image.open(tif);assert im.mode=="CMYK" and im.getpixel((5,5))==(0,0,0,0);samples=[]
        for p in rep["placements"]:
            a,b,c,d,e,f=p["matrix"]
            for point in proof["expected"]["points"]:
                x=a*point["x"]+c*point["y"]+e;y=b*point["x"]+d*point["y"]+f
                actual=list(im.getpixel((round(x*10),round(y*10))));expected=n.sample(point["rgb"],1) if point["id"].startswith("jpeg") else device8(n.sample(rgb16(point["rgb"])))
                err=maxerr(actual,expected);assert err<=3,(point,actual,expected)
                samples.append({"placement":p["number"],"id":point["id"],"deviceCmyk8":actual,"nativeCmyk8":expected,"maxError8":err})
        preview=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(str(test_profile)),ImageCms.createProfile("sRGB"),outputMode="RGB",renderingIntent=1);preview.thumbnail((1400,1400));preview.save(browser_dir/"ui-cmyk-reference-preview.png")
    n.close();result["browserDownload"]={"exactEmbeddedIccSha256":rep["profileSha256"],"jpeg":img_checks,"gradientNativeMaxError16":max(gradient_errors),"actualGhostscriptCmykSamples":samples,"maxDeviceError8":max(x["maxError8"] for x in samples)}
system_profile=Path("/usr/share/color/icc/ghostscript/default_cmyk.icc")
system_pdf=Path("/tmp/boxstudio-v88-system-cmyk-proof.pdf")
if system_profile.exists() and system_pdf.exists():
    report=json.loads((base/"system-icc-report.json").read_text())
    n=Native(system_profile,report["renderingIntentNumber"],report["lcmsFlags"])
    data=parse_and_verify(system_pdf,system_profile,report,n);data["rendered"]=render_check(system_pdf,system_profile,n,report);n.close()
    result["localSystemIcc"]={"profileSha256":report["profileSha256"],"noProfileOrEmbeddedPdfDistributed":True,"independentChecks":data}
    system_pdf.unlink()
(base/"independent-color-results.json").write_text(json.dumps(result,indent=2))
print("PASS native ICC 4 intents/BPC, exact embedded profile SHA, ICCBased N4 vector/image/sampled gradients, actual Ghostscript CMYK ink channels across every registered copy.")
for name,details in result["files"].items():print(name,"max GS 8-bit",details["rendered"]["maxError8"],"max vector 16-bit",max(x["maxError16"] for x in details["vector"]))
if "localSystemIcc" in result:print("System printer ICC verified locally",result["localSystemIcc"]["profileSha256"],"max GS",result["localSystemIcc"]["independentChecks"]["rendered"]["maxError8"])
