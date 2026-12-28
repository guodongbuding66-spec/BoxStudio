"""Independent comparison. Uses only actual browser-downloaded PNGs and published cell dimensions."""
from pathlib import Path
import sys,json,hashlib
from PIL import Image,ImageChops
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/r29-studio-proof')
reports=[]
for case,(w,h) in [('desktop',(1024,768)),('touch',(576,1024))]:
 p=root/case
 sheet=Image.open(p/'sheet.png').convert('RGBA')
 assert sheet.size==(2*w+76,2*h+248),sheet.size
 frames=[]
 for i in range(4):
  x=28+(i%2)*(w+20);y=112+(i//2)*(h+64)
  # Compare all four channels (including invisible RGB) over the whole photo, not perceptual thresholds.
  a=Image.open(p/f'view-{i+1}.png').convert('RGBA');assert a.size==(w,h)
  expect=sheet.crop((x,y,x+w,y+h));assert a.tobytes()==expect.tobytes(),(case,i,'sheet differs')
  digest=hashlib.sha256(a.tobytes()).hexdigest();distinct=len(a.getcolors(w*h)or[]);assert distinct>128
  settings={'frame':i+1,'rgba_sha256':digest,'unique_rgba':distinct,'alpha':a.getchannel('A').getextrema(),'whole_frame_pixels':w*h}
  if case=='desktop':
   old=Image.open(root/'r28'/f'old-{i+1}.png').convert('RGBA');assert old.size==a.size
   assert a.tobytes()==old.tobytes(),(case,i,'R28 ordinary single export differs',ImageChops.difference(a,old).getextrema())
   settings['exact_r28_png']=True;settings['old_new_png_bytes_identical']=(root/'r28'/f'old-{i+1}.png').read_bytes()==(p/f'view-{i+1}.png').read_bytes()
   assert settings['old_new_png_bytes_identical'],'R28 and new single frame PNG bytes differ'
   assert settings['alpha']==(0,255),'missing transparent alpha'
  else: assert settings['alpha']==(255,255),'opaque background missing'
  frames.append(settings)
 assert len({f['rgba_sha256']for f in frames})==4,'one still reused for different angles'
 if case=='desktop':
  assert (p/'ordinary-after.png').read_bytes()==(root/'r28'/'old-1.png').read_bytes(),'ordinary export changed'
 reports.append({'spec':case,'dimensions':sheet.size,'rgba_exact_crop_pixels':4*w*h,'frames':frames})
out=root/'sheet-qa.json';out.write_text(json.dumps(reports,indent=2)+'\n');print(out.read_text())
