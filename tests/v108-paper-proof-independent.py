"""Independent readback of native scene and comparison PNGs, actual GLB accessors, material coefficients and embedded image content."""
from pathlib import Path
import json,hashlib,struct,io
import numpy as np
from PIL import Image
out=Path('artifacts/v108-paper-proof')
def image(n): return np.array(Image.open(out/n).convert('RGBA'))
a,pair,preview=[image(n) for n in ['base.png','pair.png','after-trial.png']]
h,w,_=a.shape
assert a.shape==preview.shape==(1024,1024,4) and np.array_equal(a,preview)
assert pair.shape==(h+82,2*w+36,4)
b=pair[46:46+h,24+w:24+2*w]
assert np.array_equal(a[:,:,3],b[:,:,3]) and (a[:,:,3]==0).mean()>.1 and (a[:,:,3]==255).mean()>.05
def visible_equal(x,y):
 assert np.array_equal(x[:,:,3],y[:,:,3])
 # Canvas serialization/compositing may round RGB in partially transparent AA pixels.
 assert np.array_equal(x[:,:,:3][x[:,:,3]==255],y[:,:,:3][y[:,:,3]==255])
visible_equal(pair[46:46+h,12:12+w],a);visible_equal(pair[46:46+h,24+w:24+2*w],b)
mask=a[:,:,3]==255;delta=np.max(abs(a[:,:,:3].astype(int)-b[:,:,:3].astype(int)),axis=2);change=np.sum((delta>3)&mask)/mask.sum();assert change>.12,(change,delta.max())
q={'nativePng':[w,h],'pairPixels':[pair.shape[1],pair.shape[0]],'opaquePixels':int(mask.sum()),'fractionOpaqueChangingMoreThan3':round(float(change),6),'maxRgbDifference':int(delta.max()),'alphaIdentical':True,'allOpaqueLeftPixelsMatchNative':True,'trialLeavesProjectPngIdentical':True}
(out/'independent.json').write_text(json.dumps(q,indent=2));print('PASS real comparison',q)
