"""Independent proof against actual imported JPEG, native PNGs and original R29.
No JavaScript plan or projected product coordinates are used."""
from pathlib import Path
import json, sys, zipfile, hashlib
import numpy as np
from PIL import Image
P=Path(sys.argv[1]);results=[]
for m,old,aspect,xp,zp in [('desktop','r29-desktop',(768,1024),.82,1.45),('touch','r29-touch',(1024,576),.24,1.45)]:
 if len(sys.argv)>2 and sys.argv[2]!=m: continue
 d=P/m
 new=(d/'center.png').read_bytes();legacy=(P/old/'center.png').read_bytes();assert new==(d/'reset.png').read_bytes()
 # Freshly-created R29 and R30 projects are separate app loads (not the same
 # persisted document). Report any native raster differences, not only hashes.
 la=np.array(Image.open(P/old/'center.png').convert('RGBA'),dtype=np.int16);ca=np.array(Image.open(d/'center.png').convert('RGBA'),dtype=np.int16)
 ld=np.abs(la-ca);lm=np.any(ld>0,axis=2);legacy_changed=int(lm.sum())
 if m=='touch': assert new==legacy
 else: assert ld.max()<=1 and np.array_equal(la[:,:,3],ca[:,:,3]) and legacy_changed<=1500,(m,ld.max(),legacy_changed)
 cropped=(d/'framed.png').read_bytes();assert cropped==(d/'reopened.png').read_bytes()==(d/'first.png').read_bytes()
 s=np.array(Image.open(d/'source.jpg').convert('RGB'),dtype=np.int16);sh,sw=s.shape[:2]; yy,xx=np.indices((aspect[1],aspect[0]))
 a=np.array(Image.open(d/'cutout.png').convert('RGBA'));before=np.array(Image.open(d/'center.png').convert('RGB'));after=np.array(Image.open(d/'framed.png').convert('RGB'))
 assert a.shape[:2]==before.shape[:2]==after.shape[:2]==yy.shape;assert np.sum(a[:,:,3]==255)>20000
 fg=a[:,:,3]==255;assert not np.any(lm & ~fg),'legacy comparison differs in backdrop or translucent silhouettes';assert np.array_equal(after[fg],before[fg]), f'{m} product changed';bg=a[:,:,3]==0
 def correspondence(img,ox,oy,zoom,xalign,yalign,mask):
  # independently invert destination transform into original image, sample only
  # low-gradient raster regions away from geometric boundaries. Chromium/PIL
  # use different JPEG decoders, hence a 3-level RGB tolerance.
  scale=zoom*max(ox/sw,oy/sh);dx=(ox-sw*scale)*xalign;dy=(oy-sh*scale)*yalign
  y,x=np.indices((oy,ox));u=np.floor((x+.5-dx)/scale).astype(int);v=np.floor((y+.5-dy)/scale).astype(int)
  safe=(u>=2)&(v>=2)&(u<sw-2)&(v<sh-2)&mask
  u=np.clip(u,2,sw-3);v=np.clip(v,2,sh-3)
  low=np.ones(u.shape,bool)
  ref=s[v,u];
  for i,j in [(-2,0),(2,0),(0,-2),(0,2),(1,1),(-1,-1)]:low &= np.abs(s[v+i,u+j]-ref).max(axis=2)<=1
  sel=safe & low & ((x%3)==0) & ((y%3)==0);err=np.abs(img.astype(np.int16)[sel]-ref[sel]).max(axis=1)
  assert sel.sum()>3000 and err.max()<=4,(m,sel.sum(),err.max(),np.percentile(err,[90,95,99]))
  return (int(sel.sum()),int(err.max()))
 base=correspondence(before,*aspect,1,.5,.5,bg);target=correspondence(after,*aspect,zp,xp,.70,bg)
 change=np.array(Image.open(d/'changed-ratio.png').convert('RGB'));oh,ow=change.shape[:2];yy2,xx2=np.indices((oh,ow));corners=((xx2<ow*.12)|(xx2>ow*.88))&((yy2<oh*.14)|(yy2>oh*.86))
 revised=correspondence(change,ow,oh,zp,xp,.70,corners);n_changed=int(np.sum(np.any(before[bg]!=after[bg],axis=1)));assert n_changed>50000
 with zipfile.ZipFile(d/'project.zip') as archive:state=json.loads(archive.read('project.json'))
 assert len(state['elements'])==52 and state['sceneV71']['backdropFrameV111']==dict(v=1,x=int(xp*100),y=70,zoom=145)
 results.append(dict(mode=m,native=list(aspect),ratio_change=[ow,oh],old_r29_sha256=hashlib.sha256(legacy).hexdigest(),fresh_center_sha256=hashlib.sha256(new).hexdigest(),fresh_vs_prior_byte_identical=(new==legacy),legacy_changed_pixels=legacy_changed,legacy_max_channel_delta=int(ld.max()),framed_sha256=hashlib.sha256(cropped).hexdigest(),source_samples=[base,target,revised],opaque_product_pixels_unchanged=int(fg.sum()),background_pixels_changed=n_changed))
print(json.dumps(results,indent=2));(P/'native-proof.json').write_text(json.dumps(results,indent=2)+'\n')
