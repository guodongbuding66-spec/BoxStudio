"""Decode full-resolution rendered face crops and bound exterior GLB color textures.
Synthetic regular QR only. No mirror/rotation compensation, border or regenerated module data.
"""
import json,struct,io,tempfile,subprocess
from pathlib import Path
from PIL import Image
import numpy as np
D=Path('artifacts/v106-generated-qr/texture');rows=[];W,H=120.45,180.45;codes=[('front',24,24,'R25-A-000123'),('back',38,32,'R25-B-000124')]
def sample(img,kind,face,x,y,want,t):
 im=img.convert('L');sx,sy=im.width/W,im.height/H;box=tuple(round(v*f)for v,f in zip([x,y,x+29,y+29],[sx,sy,sx,sy]));a=np.array(im);roi=a[box[1]:box[3],box[0]:box[2]];assert roi.shape[0]>120
 if want:
  for left,top,right,bot in [(0,0,4,29),(25,0,29,29),(0,0,29,4),(0,25,29,29)]:
   band=a[int(np.ceil((y+top)*sy))+1:int((y+bot)*sy)-1,int(np.ceil((x+left)*sx))+1:int((x+right)*sx)-1];assert band.size>20 and band.min()>=247,(kind,face,band.min())
  assert roi.min()<=12
 else:assert roi.max()-int(roi.min())<=2
 out=t/(str(len(rows))+'.png');im.crop(box).save(out);rows.append(dict(source=kind,face=face,expected=want,px=im.size,crop=box,file=str(out)))
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp)
 for v in ['r24','r25']:
  for f,x,y,val in codes:sample(Image.open(D/v/(f+'.png')),v+'-canvas',f,x,y,val if v=='r25' else '',t)
 b=(D/'r25/studio.glb').read_bytes();assert b[:4]==b'glTF';n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);buf=b[28+n:];assert len(b)==struct.unpack_from('<I',b,8)[0]
 matches=[];outer=0;faces=json.loads((D/'model.json').read_text())['faces']
 for i,node in enumerate(j['nodes']):
  if node.get('extras',{}).get('surfaceIndex')!=0:continue
  face=faces[outer];outer+=1
  p=j['meshes'][node['mesh']]['primitives'][0];mat=j['materials'][p['material']];tex=mat['pbrMetallicRoughness']['baseColorTexture'];assert tex.get('texCoord',0)==0
  uv=j['accessors'][p['attributes']['TEXCOORD_0']];assert np.allclose(uv['min'],[0,0]) and np.allclose(uv['max'],[1,1])
  if face['panelId'] in ('front','back'):
   assert uv['componentType']==5126 and uv['type']=='VEC2';uvv=j['bufferViews'][uv['bufferView']];offset=uv.get('byteOffset',0)+uvv.get('byteOffset',0);stride=uvv.get('byteStride',8)
   actual=[struct.unpack_from('<2f',buf,offset+k*stride)for k in range(uv['count'])];assert np.allclose(actual,face['uv']) and np.allclose(actual,[(1,0),(0,0),(0,1),(0,1),(1,1),(1,0)])
  view=j['bufferViews'][j['images'][j['textures'][tex['index']]['source']]['bufferView']];start=view.get('byteOffset',0);im=Image.open(io.BytesIO(buf[start:start+view['byteLength']]));a=np.array(im.convert('L'))
  yy,xx=np.nonzero(a<50)
  if not len(xx):assert face['panelId'] not in ('front','back');continue
  assert abs(im.width/im.height-W/H)<.002
  # Match the actual exterior material to signed physical fixture positions, not texture order/names.
  boxes=[(f,x,y,v)for f,x,y,v in codes if abs(xx.min()/im.width*W-x-4)<.3 and abs(yy.min()/im.height*H-y-4)<.3]
  assert len(boxes)==1,(i,xx.min(),yy.min());f,x,y,v=boxes[0];assert f==face['panelId'];sample(im,'native-studio-GLB-exterior-material-'+str(p['material']),f,x,y,v,t);matches.append(f)
 assert outer==13 and sorted(matches)==['back','front']
 reader="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let o=[];for(const p of process.argv.slice(1)){let q=await readBarcodes(new Blob([readFileSync(p)],{type:'image/png'}),{formats:['QRCode']});o.push(q.filter(r=>r.isValid).map(r=>r.text));}console.log(JSON.stringify(o));"""
 outs=json.loads(subprocess.check_output(['node','--input-type=module','-e',reader,*[r.pop('file') for r in rows]],text=True));assert len(rows)==6
 for r,v in zip(rows,outs,strict=True):assert v==([r['expected']]if r['expected'] else []),(r,v);r['decoded']=v
(D/'independent.json').write_text(json.dumps({'status':'PASS','rows':rows,'studio_glb_bytes':len(b),'limits':'Original exterior base-color texture, exact mm face crop; not scan certification or a perspective-frame decode.'},indent=2));print('PASS R24 two blank face controls; four actual R25 face/GLB color-texture decodes, all four margins clear.')
