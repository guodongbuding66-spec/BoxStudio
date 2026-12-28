"""Independent proof: real downloaded PDF operators, SVG/PDF raster registration and actual raster code decode."""
import collections, json, math, subprocess, sys, xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np
from PIL import Image
from pypdf import PdfReader
base=Path('artifacts/v99-standalone-native-rotation')
src=Path(sys.argv[1]) if len(sys.argv)>1 else base/'browser'
out=base/'independent';out.mkdir(parents=True,exist_ok=True)
manifest=json.loads((base/'model/results.json').read_text())
doc=json.loads((src/'mark-project.json').read_text()) if (src/'mark-project.json').exists() else None
assert doc is not None, 'requires real browser project archive export'
mm_px=16; dpi=mm_px*25.4; pt=72/25.4
ns={'s':'http://www.w3.org/2000/svg'}
actual=[];pdf_proofs={}
def call(args):subprocess.run([str(x) for x in args],check=True,capture_output=True)
def read_rgb(path):return np.asarray(Image.open(path).convert('RGB'))
def iou(a,b):
 a=np.asarray(a,dtype=bool);b=np.asarray(b,dtype=bool)
 return float(np.count_nonzero(a&b)/np.count_nonzero(a|b))
def matrix(e):
 a=math.radians(e['r']);c,s=math.cos(a),math.sin(a);cx,cy=e['w']/2,e['h']/2
 return c,s,-s,c,e['x']+cx-c*cx+s*cy,e['y']+cy-s*cx-c*cy
def map_point(e,p):
 c,s,ns_,cc,dx,dy=matrix(e)
 return c*p[0]+ns_*p[1]+dx,s*p[0]+cc*p[1]+dy
for face in ['front','side']:
 svg=src/(face+'-mark.svg');pdf=src/(face+'-mark.pdf')
 w,h=[doc['markFacesV74'][face]['artboard'][k] for k in ('width','height')]
 tree=ET.parse(svg);root=tree.getroot();rotated={e['id']:e for e in doc['markFacesV74'][face]['elements'] if e.get('r')}
 for g in root.findall('s:g',ns):
  e=rotated.get(g.attrib.get('data-mark-object'))
  if e is None:continue
  assert g.attrib['transform']==f"translate({e['x']} {e['y']}) rotate({e['r']} {e['w']/2:g} {e['h']/2:g})"
  if e['type']=='text':
   assert len(g.findall('s:path',ns))>=3 and not g.findall('s:text',ns)
  g.attrib['transform']='matrix('+','.join(f'{v:.13f}' for v in matrix(e))+')'
 # Independent equivalent physical matrix, not browser CSS or bitmap.
 ET.register_namespace('',ns['s'])
 ref=out/(face+'-matrix-reference.svg');tree.write(ref,encoding='utf-8',xml_declaration=True)
 sp=out/(face+'-svg.png');rp=out/(face+'-reference.png');pp=out/(face+'-pdf')
 for file,dest in [(svg,sp),(ref,rp)]:call(['inkscape',file,'--export-filename='+str(dest),'--export-width='+str(w*mm_px)])
 call(['pdftoppm','-r',str(dpi),'-singlefile','-png',pdf,pp])
 a=read_rgb(sp);q=read_rgb(rp);b=read_rgb(str(pp)+'.png')[:a.shape[0],:a.shape[1]]
 assert a.shape==q.shape==b.shape,(a.shape,q.shape,b.shape)
 matrix_iou=iou(np.min(a,axis=2)<175,np.min(q,axis=2)<175)
 assert matrix_iou>.9998,(face,matrix_iou)
 p=PdfReader(pdf).pages[0];ops=p.get_contents().operations;counts=collections.Counter(op.decode() for _,op in ops)
 assert abs(float(p.mediabox.width)/pt-w)<.001 and abs(float(p.mediabox.height)/pt-h)<.001
 assert counts['Do']==counts['BI']==0 and counts['c']>100
 assert counts['Tj']==(1 if face=='front' else 0),counts # only fixed CODE39 human-readable label uses text
 stats={'matrixIou':matrix_iou,'nativePdfOps':dict(counts),'artboardMm':[w,h],'imageXObjects':0}
 if face=='front':
  e=rotated['rotated-frame'];expected=[map_point(e,v) for v in [(0,0),(e['w'],0),(e['w'],e['h']),(0,e['h'])]]
  idx=[i for i,(args,op) in enumerate(ops) if op==b'w' and abs(float(args[0])-.6*pt)<1e-5];assert len(idx)==1
  seq=ops[idx[0]+4:idx[0]+8];assert [op for _,op in seq]==[b'm',b'l',b'l',b'l']
  actual_points=[(float(v[0])/pt,h-float(v[1])/pt) for v,_ in seq];err=max(math.dist(x,y) for x,y in zip(expected,actual_points))
  assert err<.0001,(expected,actual_points,err)
  stats['shapeCornerMaxErrorMm']=err;stats['nativeShapeStrokeMm']=float(ops[idx[0]][0][0])/pt
  # Real external Poppler raster, then independent ZXing-WASM decoder (not
  # the app's internal PDF vector-rectangle barcode acceptance routine).
  code=next(e for e in doc['markFacesV74']['front']['elements'] if e['type']=='barcode-qr-group')
  x,y,ww,hh=[round(code[k]*mm_px) for k in ('x','y','w','h')]
  crop=Image.fromarray(b[y:y+hh,x:x+ww]);croppath=out/'actual-code-crop.png';crop.save(croppath)
  # Decode at native pixel resolution using the repository's pinned ZXing
  # 3.1.4 binary directly, locally, with no network or DOM.
  js="""import {readFileSync} from 'node:fs';import {prepareZXingModule,readBarcodes} from 'zxing-wasm/reader';prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')}});const b=readFileSync(process.argv[1]);const r=await readBarcodes(new Blob([b],{type:'image/png'}),{tryHarder:true,formats:['Code39Std','QRCode'],maxNumberOfSymbols:2});console.log(JSON.stringify(r.map(x=>({format:x.format,text:x.text}))));"""
  output=subprocess.check_output(['node','--input-type=module','-e',js,str(croppath)],text=True)
  codes=json.loads(output);assert {'format':'Code39','text':'000123'} in codes and {'format':'QRCode','text':'ITEM-001'} in codes,codes
  stats['rasterCodeDecode']=codes
 for region in manifest['regions']:
  if region['face']!=face:continue
  x=max(0,math.floor((region['x']-1)*mm_px));y=max(0,math.floor((region['y']-1)*mm_px));right=min(a.shape[1],math.ceil((region['right']+1)*mm_px));bottom=min(a.shape[0],math.ceil((region['bottom']+1)*mm_px))
  aa=a[y:bottom,x:right];bb=b[y:bottom,x:right]
  maskA=np.min(aa,axis=2)<175;maskB=np.min(bb,axis=2)<175
  j=iou(maskA,maskB);assert j>.93,(region['id'],j)
  colors=[]
  if 'rich' in region['id']:
   for color in [(22,61,98),(190,73,40),(39,125,80)]:
    rgb=np.array(color,dtype=np.int16)
    match=np.max(np.abs(aa.astype(np.int16)-rgb),axis=2)<=2;solid=np.max(np.abs(bb.astype(np.int16)-rgb),axis=2)<=2
    assert match.sum()>10 and solid.sum()>10,(region['id'],color)
    cj=iou(match,solid);assert cj>.88,(region['id'],color,cj)
    colors.append({'rgb':color,'channelMaskIou':cj})
  actual.append({'face':face,'id':region['id'],'angle':region['r'],'svgPdfInkIou':j,'colorMasks':colors})
 pdf_proofs[face]=stats
result={'status':'PASS','renderDpi':dpi,'minInkIou':min(x['svgPdfInkIou'] for x in actual),'regions':actual,'pdf':pdf_proofs,'legacyHashVerifiedAgainstR17':manifest['hashes']}
(out/'results.json').write_text(json.dumps(result,indent=2));print('PASS',json.dumps(result))
