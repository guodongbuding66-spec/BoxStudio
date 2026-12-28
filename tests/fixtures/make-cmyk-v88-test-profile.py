"""Build a synthetic ICC test fixture with system LittleCMS, never a press profile.
Original deterministic test values, CC0 1.0. The model below exists ONLY to
generate a nontrivial, known ICC LUT; the actual app converts exclusively
through LCMS using supplied print ICC files, not this formula or fixture.
"""
import ctypes as C
import itertools, math
from pathlib import Path
L=C.CDLL("liblcms2.so.2")
P=C.c_void_p; U=C.c_uint32; B=C.c_int; W=C.c_uint16; D=C.c_double
def bind(name,args,result):
    f=getattr(L,name);f.argtypes=args;f.restype=result;return f
def sig(s): return int.from_bytes(s.encode("ascii"),"big")
create=bind("cmsCreateProfilePlaceholder",[P],P);close=bind("cmsCloseProfile",[P],B)
set_version=bind("cmsSetProfileVersion",[P,D],None);set_class=bind("cmsSetDeviceClass",[P,U],None)
set_space=bind("cmsSetColorSpace",[P,U],None);set_pcs=bind("cmsSetPCS",[P,U],None)
write=bind("cmsWriteTag",[P,U,P],B);link=bind("cmsLinkTag",[P,U,U],B)
d50=bind("cmsD50_XYZ",[],P)
mlu_alloc=bind("cmsMLUalloc",[P,U],P);mlu_set=bind("cmsMLUsetASCII",[P,C.c_char_p,C.c_char_p,C.c_char_p],B);mlu_free=bind("cmsMLUfree",[P],None)
srgb=bind("cmsCreate_sRGBProfile",[],P);lab=bind("cmsCreateLab4Profile",[P],P)
make=bind("cmsCreateTransform",[P,U,P,U,U,U],P);delete=bind("cmsDeleteTransform",[P],None);run=bind("cmsDoTransform",[P,P,P,U],None)
pipe=bind("cmsPipelineAlloc",[P,U,U],P);freepipe=bind("cmsPipelineFree",[P],None)
curves=bind("cmsStageAllocToneCurves",[P,U,P],P)
clut=bind("cmsStageAllocCLut16bit",[P,U,U,U,P],P)
insert=bind("cmsPipelineInsertStage",[P,U,P],B)
save=bind("cmsSaveProfileToMem",[P,P,C.POINTER(U)],B)
TYPE_RGB_16=(4<<16)|(3<<3)|2
TYPE_Lab_16=(10<<16)|(3<<3)|2
source,pcs=srgb(),lab(None)
forward=make(source,TYPE_RGB_16,pcs,TYPE_Lab_16,1,0x0100)
backward=make(pcs,TYPE_Lab_16,source,TYPE_RGB_16,1,0x0100)
assert forward and backward
def u16(x): return int(round(max(0,min(1,x))*65535))
def convert(t,colors):
    flat=[u16(v) for p in colors for v in p];a=(W*len(flat))(*flat);b=(W*len(flat))();run(t,a,b,len(colors));return [tuple(b[i+j]/65535 for j in range(3)) for i in range(0,len(flat),3)]
def grid(n,ch):return list(itertools.product([i/(n-1) for i in range(n)],repeat=ch))
def fixture_rgb(ink):
    c,m,y,k=ink
    # Only synthetic test device forward response, no claim of physical inks.
    return ((1-c)**1.18*(1-k)**1.08,(1-m)**1.12*(1-k)**1.08,(1-y)**1.09*(1-k)**1.08)
def fixture_ink(rgb,kfactor):
    c,m,y=(1-rgb[0]**(1/1.18),1-rgb[1]**(1/1.12),1-rgb[2]**(1/1.09))
    k=min(c,m,y)*kfactor
    den=max(.00001,1-k)
    return ((c-k)/den,(m-k)/den,(y-k)/den,k)
def make_pipeline(n,ci,co,values):
    p=pipe(None,ci,co);assert p
    raw=(W*len(values))(*(u16(v) for v in values))
    for s in (curves(None,ci,None),clut(None,n,ci,co,C.cast(raw,P)),curves(None,co,None)):
        assert s and insert(p,1,s)
    return p
p=create(None);assert p
set_version(p,4.3);set_class(p,sig("prtr"));set_space(p,sig("CMYK"));set_pcs(p,sig("Lab "))
assert write(p,sig("wtpt"),d50())
for tag,value in [("desc","BoxStudio synthetic CMYK test only - not a press profile"),("cprt","CC0 1.0 - BoxStudio original synthetic fixture")]:
    m=mlu_alloc(None,1);assert m and mlu_set(m,b"en",b"US",value.encode());assert write(p,sig(tag),m);mlu_free(m)
a=make_pipeline(9,4,3,[v for row in convert(forward,[fixture_rgb(c) for c in grid(9,4)]) for v in row])
assert write(p,sig("A2B0"),a);freepipe(a);assert link(p,sig("A2B1"),sig("A2B0"));assert link(p,sig("A2B2"),sig("A2B0"))
rgb=convert(backward,grid(17,3))
for tag,kfactor in [("B2A0",.65),("B2A1",.82),("B2A2",.5)]:
    b=make_pipeline(17,3,4,[v for row in [fixture_ink(c,kfactor) for c in rgb] for v in row])
    assert write(p,sig(tag),b);freepipe(b)
size=U();assert save(p,None,C.byref(size));data=(C.c_ubyte*size.value)();assert save(p,C.cast(data,P),C.byref(size))
# Fixed creation timestamp in the profile header removes machine-time variance.
raw=bytearray(data);raw[24:36]=b"\x07\xe9\x00\x0c\x00\x19\x00\x00\x00\x00\x00\x00"
out=Path(__file__).with_name("cmyk-v88-synthetic-test.icc");out.write_bytes(raw)
close(p);delete(forward);delete(backward);close(source);close(pcs)
print(f"Created {out}, {len(raw)} bytes — synthetic test only.")
