# Original geometric set, generated locally for tests. No stock image or font.
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
p=Path(sys.argv[1]);p.mkdir(parents=True,exist_ok=True)
w,h=1200,720;yy,xx=np.mgrid[0:h,0:w];t=xx/w
cols=np.stack([206+29*t-yy/h*15,193-13*t-yy/h*20,165-40*t-yy/h*20],axis=2)
im=Image.fromarray(np.uint8(np.clip(cols,0,255))).convert('RGBA')
d=ImageDraw.Draw(im);d.rectangle((0,0,275,h),fill='#848f85');d.rectangle((0,520,w,h),fill='#d8c7b3')
d.ellipse((690,80,1120,430),fill='#b77a62');d.rectangle((690,255,1120,520),fill='#b77a62')
d.ellipse((735,110,1080,440),fill='#d69e80');d.rectangle((735,273,1080,520),fill='#d69e80')
sh=Image.new('RGBA',(w,h));dr=ImageDraw.Draw(sh)
for j in range(-6,7):
 x=100+j*120
 dr.polygon([(x,0),(x+25,0),(x+315,515),(x+270,515)],fill=(75,62,66,40))
im=Image.alpha_composite(im,sh.filter(ImageFilter.GaussianBlur(7)));im.convert('RGB').save(p/'backdrop.png')
