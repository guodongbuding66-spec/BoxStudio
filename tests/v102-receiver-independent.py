"""Independent MuPDF + Inkscape + plain DXF + ZXing readback; no project JS geometry."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, subprocess, sys, xml.etree.ElementTree as ET
import fitz
from PIL import Image
root=Path('artifacts/v102-receiver');totals={'nativePdfAndSvgAlphaPairs':0,'nativeDxfEdges':0,'pdfDecodedSymbols':0,'cases':[]}
PT=72/25.4
def tx(p,m):
    x,y=p;a,b,c,d,e,f=m;return(a*x+c*y+e,b*x+d*y+f)
def same_segment(s1,s2):
    def near(a,b):return all(abs(x-y)<.002 for x,y in zip(a,b))
    a,b=s1;c,d=s2;return (near(a,c) and near(b,d)) or (near(a,d) and near(b,c))
def dxfedges(file):
    lines=file.read_text().splitlines();pairs=list(zip(lines[::2],lines[1::2]));segments=[]
    for i,(k,v) in enumerate(pairs):
        if(k,v)!=('0','LINE'):continue
        rec={}
        for a,b in pairs[i+1:]:
            if a=='0':break
            rec[a]=b
        if rec.get('8')=='CUT':segments.append(((float(rec['10']),float(rec['20'])),(float(rec['11']),float(rec['21']))))
    return segments
decoder="""import {readFileSync} from 'node:fs';import {prepareZXingModule,readBarcodes} from 'zxing-wasm/reader';prepareZXingModule({overrides:{wasmBinary:readFileSync('vendor/zxing/zxing_reader.wasm')}});const out=[];for(const f of process.argv.slice(1)){const r=await readBarcodes(new Blob([readFileSync(f)],{type:'image/png'}),{tryHarder:true,tryRotate:true,formats:['Code39Std','QRCode'],maxNumberOfSymbols:3});out.push(r.map(i=>i.text).sort());}console.log(JSON.stringify(out));"""
def verify(folder,stem,td):
    base=root/folder;pdf=fitz.open(base/(stem+'.pdf'));page=pdf[0];r=json.loads((base/(stem+'.json')).read_text());rec=r['receiverSlotsV102'];sx,sy=page.rect.width/PT,page.rect.height/PT
    placements=r.get('placements',[{'matrix':[1,0,0,1,0,0],'rotation':0}]);scale=3
    svg=base/(stem+'.svg');tree=ET.parse(svg);tr=tree.find(".//{*}clipPath[@id='v86-trim']");assert tr is not None and len(tr)==1 and tr[0].get('clip-rule')=='evenodd' and tr[0].get('d')==rec['clipPathD']
    svg_png=td/(folder+'-'+stem+'.png')
    subprocess.run(['inkscape',str(svg),'--export-filename='+str(svg_png),'--export-width='+str(round(sx*scale))],capture_output=True,check=True)
    im=Image.open(svg_png).convert('RGBA')
    pp=page.get_pixmap(matrix=fitz.Matrix(scale/PT,scale/PT),alpha=True);pd=Image.frombytes('RGBA',(pp.width,pp.height),pp.samples)
    edges=dxfedges(base/(stem+'.dxf'));codes=[];expects=[];positions=[]
    for ci,p in enumerate(placements):
        m=p['matrix']
        for s in rec['slots']:
            q=s['boundsMm'];x,y,w,h=[q[j] for j in ('x','y','w','h')]
            corners=[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
            for a,b in zip(corners,corners[1:]+corners[:1]):
                assert len([ex for ex in edges if same_segment((tx(a,m),tx(b,m)),ex)])==1
                totals['nativeDxfEdges']+=1
            for xx,yy,ink in [(x+w/2,y+h/2,False),(x+w/2,y+1,False),(x+w/2,y+h-1,False),(x-1.15,y+h/2,True),(x+w+1.15,y+h/2,True),(x+w/2,y-1.4,True),(x+w/2,y+h+1.4,True)]:
                px,py=tx((xx,yy),m)
                for image in [im,pd]:
                    rgba=image.getpixel((int(px*image.width/sx),int(py*image.height/sy)))
                    if ink:assert rgba[3]>=250 and max(abs(a-b) for a,b in zip(rgba[:3],(37,123,209)))<8,(folder,stem,ci,xx,yy,rgba)
                    else:assert rgba[3]==0,(folder,stem,ci,xx,yy,rgba)
                totals['nativePdfAndSvgAlphaPairs']+=1
        for name,expected in [('code',['BOXSTUDIO-R21']),('pair',['ABC123','BXR21'])]:
            o=next(o for o in r['objects'] if o['id']==name);b=o['receiverClearanceV102']['completeBoundsMm'];bb=[tx((x,y),m) for x in [b['minX']-1,b['maxX']+1] for y in [b['minY']-1,b['maxY']+1]];xs,ys=zip(*bb);rect=fitz.Rect(min(xs)*PT,min(ys)*PT,max(xs)*PT,max(ys)*PT)
            px=page.get_pixmap(matrix=fitz.Matrix(6/PT,6/PT),clip=rect,alpha=False);file=td/(folder+'-'+stem+'-'+str(ci)+'-'+name+'.png');px.save(file);codes.append(str(file));expects.append(expected)
    decoded=json.loads(subprocess.check_output(['node','--input-type=module','-e',decoder,*codes],text=True));assert decoded==expects,(decoded,expects);totals['pdfDecodedSymbols']+=sum(map(len,decoded));totals['cases'].append({'source':folder+'/'+stem,'placementCount':len(placements),'rotations':[p['rotation'] for p in placements],'decoded':decoded})
with TemporaryDirectory() as temp:
    verify('model','single',Path(temp));verify('model','sheet',Path(temp))
    if (root/'browser/sheet.pdf').exists():verify('browser','sheet',Path(temp))
(root/'independent.json').write_text(json.dumps(totals,indent=2));print('PASS independent receiver outputs',json.dumps(totals))
