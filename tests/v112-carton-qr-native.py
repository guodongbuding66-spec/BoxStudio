"""Inspect full pages from actual export buttons, not canvas snapshots / encoder data."""
from pathlib import Path
import json,subprocess,sys,tempfile,xml.etree.ElementTree as ET
import fitz,numpy as np
from PIL import Image
out=Path(sys.argv[1] if len(sys.argv)>1 else 'artifacts/v112-carton-qr')
r30=Path(sys.argv[2]) if len(sys.argv)>2 else None
samples=[(105.45,85.1775),(285.35,93.1775)] # independently frozen fold-origin fixture, millimetres
reader="""import{readFileSync}from'node:fs';import{prepareZXingModule,readBarcodes}from'zxing-wasm/reader';await prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')},fireImmediately:true});let out=[];for(const name of process.argv.slice(1)){let res=await readBarcodes(new Blob([readFileSync(name)],{type:'image/png'}),{formats:['QRCode']});out.push(res.filter(x=>x.isValid).map(x=>x.text));}console.log(JSON.stringify(out));"""
rows=[]; grids={};S=10
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp);regions=[]
 for base,tag,values in [(out,'author',['R31-A-1234','R31-B-9876'])]+([(r30,'direct',['R25-A-000123','R25-B-000124'])] if r30 else []):
  for w in [1440,390]:
   for ext in ['svg','pdf']:
    src=base/(tag+'-'+str(w)+'.'+ext)
    if ext=='svg':
     root=ET.parse(src).getroot();assert abs(float(root.get('width').removesuffix('mm'))-385.8)<.001
     path=t/'page.png';subprocess.run(['inkscape',str(src.resolve()),'--export-type=png','--export-filename='+str(path),'--export-dpi=254','--export-background=white','--export-background-opacity=1'],check=True,capture_output=True);im=np.array(Image.open(path).convert('L'))
    else:
     doc=fitz.open(src);assert len(doc)==1 and not doc[0].get_images();pm=doc[0].get_pixmap(matrix=fitz.Matrix(254/72,254/72),colorspace=fitz.csGRAY,alpha=False);im=np.frombuffer(pm.samples,np.uint8).reshape(pm.height,pm.width)
    for (x,y),v in zip(samples,values):
     def cut(a,b,c,d):return im[int(np.ceil((y+b)*S+.25)):int(np.floor((y+d)*S-.25)),int(np.ceil((x+a)*S+.25)):int(np.floor((x+c)*S-.25))]
     counts=[int((band<230).sum()) for band in [cut(0,0,4,29),cut(25,0,29,29),cut(4,0,25,4),cut(4,25,25,29)]];assert counts==[0]*4,(src,v,counts)
     grid=(im[np.ix_([int((y+4+i+.5)*S) for i in range(21)],[int((x+4+i+.5)*S) for i in range(21)])]<128);finder=np.ones((7,7),bool);finder[1:6,1:6]=0;finder[2:5,2:5]=1
     assert all(np.array_equal(finder,g) for g in [grid[:7,:7],grid[-7:,:7],grid[:7,-7:]])
     if v in grids:assert np.array_equal(grids[v],grid)
     grids[v]=grid;name=t/(str(len(rows))+'.png');Image.fromarray(im).crop((round(x*S),round(y*S),round((x+29)*S),round((y+29)*S))).save(name);regions.append(str(name));rows.append({'file':src.name,'decoded':v,'ink_in_four_quiet_bands':counts,'active_modules':int(grid.sum())})
 decoded=json.loads(subprocess.check_output(['node','--input-type=module','-e',reader,*regions]));assert decoded==[[r['decoded']] for r in rows],decoded
(out/'native.json').write_text(json.dumps(rows,indent=2));print('PASS',len(rows),'independent region decodes,',len(rows)*4,'white bands; three 7×7 finders, matching 21×21 module centers across outputs.')
