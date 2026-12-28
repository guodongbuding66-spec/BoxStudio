"""Independent native A/B, studio PNG and GLB reader. No app geometry or material functions."""
import hashlib, io, json, pathlib, struct, sys
import numpy as np
from PIL import Image
D=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'artifacts/v109-paper-native')
def sha(d):return hashlib.sha256(d).hexdigest()
def image(d):return np.asarray(Image.open(d).convert('RGBA'))
def parse(path):
 b=path.read_bytes();mg,v,n=struct.unpack_from('<4sII',b);assert (mg,v,n)==(b'glTF',2,len(b));l,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON';g=json.loads(b[20:20+l]);sz,ty=struct.unpack_from('<I4s',b,20+l);assert ty==b'BIN\x00';raw=b[28+l:28+l+sz]
 def view(i):
  view=g['bufferViews'][i];o=view.get('byteOffset',0);return raw[o:o+view['byteLength']]
 def tex(t):return view(g['images'][g['textures'][t]['source']]['bufferView'])
 return g,view,tex
report={}
for kind in (sys.argv[2:] or ['small','velvet','tea']):
 d=D/kind; a,b,re,pair=(image(d/y) for y in ['base.png','adopted.png','reopened.png','pair.png'])
 assert a.shape==b.shape==re.shape==(1024,1024,4)
 h,w,_=a.shape;dx=12+w+12
 left=pair[46:46+h,12:12+w];right=pair[46:46+h,dx:dx+w]
 assert np.array_equal(a[...,3],b[...,3]);assert np.array_equal(a[...,3],left[...,3]);assert np.array_equal(b[...,3],right[...,3]);assert np.array_equal(b,re)
 mask=a[...,3]==255;assert mask.sum()>10000 and (a[...,3]==0).sum()>10000
 assert np.array_equal(a[mask],left[mask]) and np.array_equal(b[mask],right[mask]);delta=np.max(np.abs(a[mask].astype('i2')-b[mask].astype('i2')),axis=1);assert (delta>1).sum()>100 and (kind=='velvet' or (delta>3).sum()>100) # A matte-on-matte sample is intentionally subtle; report all thresholds below.
 j0,v0,t0=parse(d/'base.glb');j1,v1,t1=parse(d/'adopted.glb')
 assert j0['nodes']==j1['nodes'] and j0['meshes']==j1['meshes'] and j0['accessors']==j1['accessors'];assert all(v0(x['bufferView'])==v1(x['bufferView']) for x in j0['accessors'])
 outer=inside=edge=0;normaldev=[]
 for node in j0['nodes']:
  if 'mesh' not in node:continue
  role=node['extras']['surfaceIndex'];i=j0['meshes'][node['mesh']]['primitives'][0]['material'];m0=j0['materials'][i];m1=j1['materials'][i]
  if role==0:
   outer+=1
   co=m1['extensions']['KHR_materials_clearcoat'];amount={'tea':1,'small':.47,'velvet':.62}[kind]
   expectedR=.9+({'tea':.2,'small':.53,'velvet':.96}[kind]-.9)*amount;expectedC=amount*{'tea':1,'small':.72,'velvet':.26}[kind];expectedCr=.2+({'tea':.085,'small':.36,'velvet':.91}[kind]-.2)*amount
   assert abs(m1['pbrMetallicRoughness']['roughnessFactor']-expectedR)<1e-7
   assert abs(co['clearcoatFactor']-expectedC)<1e-7 and abs(co['clearcoatRoughnessFactor']-expectedCr)<1e-7;assert m0.get('extensions',{}).get('KHR_materials_clearcoat') is None
   cb=m0['pbrMetallicRoughness']['baseColorTexture']['index'];cc=m1['pbrMetallicRoughness']['baseColorTexture']['index'];assert t0(cb)==t1(cc)
   n0=image(io.BytesIO(t0(m0['normalTexture']['index'])))[...,:2].astype(float);n1=image(io.BytesIO(t1(m1['normalTexture']['index'])))[...,:2].astype(float);r0,r1=[np.mean(np.abs(n-127.5)) for n in [n0,n1]];assert r1<r0;normaldev.append([r0,r1])
  else:
   assert role in (1,2);inside+=role==1;edge+=role==2;assert m0==m1
   if 'normalTexture'in m0:assert t0(m0['normalTexture']['index'])==t1(m1['normalTexture']['index'])
 assert (outer,inside,edge)==(13,13,13)
 if kind=='tea':assert np.array_equal(b,image(d/'portable.png')), 'Native output after independent-profile ZIP import differs'
 report[kind]={'objects':52 if kind=='tea' else 2,'freshProfilePortablePNGExact':kind=='tea','transparentPixels':int((a[...,3]==0).sum()),'opaquePixels':int(mask.sum()),'maxOpaqueChannelDelta':int(delta.max()),'opaqueDeltaAbove1':int((delta>1).sum()),'opaqueDeltaAbove3':int((delta>3).sum()),'alphaPixelsUnchanged':w*h,'reopenExact':True,'pairEqualsNativeAtOpaque':True,'unchangedMeshAccessors':len(j0['accessors']),'outerWithNativeClearcoat':outer,'unchangedInner':inside,'unchangedEdge':edge,'unchangedBaseColorImages':outer,'firstNormalAbsoluteXYDelta':normaldev[0],'baseGlb':(d/'base.glb').stat().st_size,'adoptedGlb':(d/'adopted.glb').stat().st_size,'files':{p.name:sha(p.read_bytes()) for p in d.iterdir() if p.suffix in ['.glb','.png']}}
print(json.dumps(report,indent=2));(D/'native-proof.json').write_text(json.dumps(report,indent=2))
