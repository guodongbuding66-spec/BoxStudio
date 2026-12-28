"""Independent Pillow readback of browser-native files, not app scene metadata."""
from PIL import Image,ImageChops,ImageStat
from pathlib import Path
import json
out=Path('artifacts/v107-studio')
def load(name):return Image.open(out/(name+'.png')).convert('RGBA')
def probes(img):return [img.getpixel((round(x*(img.width-1)),round(y*(img.height-1)))) for x,y in [(0,0),(1,0),(0,1),(1,1),(.04,.04),(.96,.04),(.04,.96),(.96,.96)]]
wide,thumb,cut,base,rest=[load(i) for i in ['wide-4k','wide-preview','cutout','initial','restored']]
assert wide.size==(4096,2304) and cut.size==(1024,1024)
c=probes(wide); assert all(max(abs(v-t) for v,t in zip(p,(38,55,71,255)))<=2 for p in c),c
assert all(p[3]==0 for p in probes(cut));alpha=cut.getchannel('A');hist=alpha.histogram();n=cut.width*cut.height;opaque=hist[255]/n
assert .008<opaque<.9,(opaque,alpha.getbbox())
# Native preview and native full-size PNG must share the framing, not only backdrop RGB.
def bbox(img):
 r=img.convert('RGB');bg=Image.new('RGB',img.size,(38,55,71));df=ImageChops.difference(r,bg);mask=df.convert('L').point(lambda v:255 if v>16 else 0)
 b=mask.getbbox();assert b is not None
 return tuple(round(v/([img.width,img.height]*2)[i],5) for i,v in enumerate(b))
bb=[bbox(img) for img in [wide,thumb]];assert all(abs(x-y)<.018 for x,y in zip(*bb)),bb;assert bb[0][2]-bb[0][0]>.15 and bb[0][3]-bb[0][1]>.18,bb
scale=wide.resize(thumb.size,Image.Resampling.LANCZOS)
delta=ImageStat.Stat(ImageChops.difference(scale.convert('RGB'),thumb.convert('RGB'))).mean
assert max(delta)<6,delta
# Momentary camera recall: same paper, geometry, framing, shading and background after undo.
assert base.size==rest.size
undo=ImageStat.Stat(ImageChops.difference(base.convert('RGB'),rest.convert('RGB'))).mean
assert max(undo)<.5,undo
out.joinpath('independent-pixels.json').write_text(json.dumps(dict(wide=wide.size,cutout=cut.size,wideProbeRGBA=c,cutoutTransparentProbes=8,cutoutOpaqueFraction=opaque,wideForegroundNormalizedBounds=bb,previewTo4kMeanAbsoluteRGB=delta,undoMeanAbsoluteRGB=undo),indent=2))
print('Pillow V107 native outputs independently verified',dict(wide=wide.size,cut=cut.size,occupied=round(opaque,3),previewTo4k=delta,undo=undo))
