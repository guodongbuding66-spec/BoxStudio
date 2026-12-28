#!/usr/bin/env python3
"""Independent native-file raster/polygon and PDF operator check.
Run model test first; actual browser outputs are additionally verified if present.
Synthetic ICC fixture is not a printing press profile. Alpha threshold measures
geometry coverage, not color equivalence or a physical print certification.
"""
import json,math,subprocess,tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream

base=Path('artifacts/v95-symbol-integration')
model=base/'model'
meta=json.loads((model/'results.json').read_text())
cells=meta['cells']; p=meta['carton']['panel']; dpi=254
out={'status':'PASS','dpi':dpi,'totalSymbols':len(cells),'individualReports':{}}
def ops(path):
    reader=PdfReader(path)
    counts={'cubic':0,'line':0,'paint':0,'images':0,'textShow':0,'formsInvoked':0}; seen=set()
    def walk(stream,resources):
        cs=ContentStream(stream,reader)
        for operands,op in cs.operations:
            if op==b'c':counts['cubic']+=1
            if op==b'l':counts['line']+=1
            if op in (b'f',b'f*',b'S',b's',b'B',b'B*',b'b',b'b*'):counts['paint']+=1
            if op in (b'Tj',b'TJ',b"'",b'"'):counts['textShow']+=1
            if op==b'Do':
                obj=resources['/XObject'][operands[0]].get_object()
                if obj['/Subtype']=='/Image':counts['images']+=1
                elif obj['/Subtype']=='/Form':
                    counts['formsInvoked']+=1
                    key=id(obj)
                    if key not in seen:
                        seen.add(key);walk(obj,obj.get('/Resources',resources))
    for page in reader.pages:walk(page.get_contents(),page['/Resources'])
    assert counts['images']==0 and counts['textShow']==0 and counts['paint']>=len(cells) and counts['cubic']>20,(path,counts)
    return counts

def raster(path,tmp,alpha):
    file=tmp/(path.stem+'-'+str(len(list(tmp.iterdir())))+'.png')
    if path.suffix=='.svg':
        subprocess.run(['inkscape',str(path),'--export-filename='+str(file),'--export-dpi='+str(dpi)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    else:
        subprocess.run(['pdftocairo','-r',str(dpi),'-png','-singlefile','-transp',str(path),str(file.with_suffix(''))],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    im=Image.open(file).convert('RGBA')
    if alpha: return np.asarray(im.getchannel('A'))>127
    bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im)
    return np.asarray(bg.convert('L'))<160

def compare(a,b,regions,label):
    # Hardware independent mm crop, using same raster scale and global origin.
    scale=dpi/25.4; stats=[]
    for id,x,y,w,h in regions:
        x0,y0=round(x*scale),round(y*scale);x1,y1=round((x+w)*scale),round((y+h)*scale)
        q=a[y0:y1,x0:x1];r=b[y0:y1,x0:x1]
        assert q.shape==r.shape and q.size>0,(label,id,q.shape,r.shape)
        u=np.count_nonzero(q|r);i=np.count_nonzero(q&r)
        assert u>0 and np.count_nonzero(q)>40 and np.count_nonzero(r)>40,(label,id,'empty native icon')
        score=float(i/u);assert score>=.89,(label,id,score)
        stats.append({'id':id,'intersectionOverUnion':score,'sourcePixels':int(np.count_nonzero(q)),'pdfPixels':int(np.count_nonzero(r))})
    report={'samples':len(stats),'minimum':min(s['intersectionOverUnion'] for s in stats),'mean':sum(s['intersectionOverUnion'] for s in stats)/len(stats),'worst':min(stats,key=lambda s:s['intersectionOverUnion']),'details':stats}
    out['individualReports'][label]=report
    print(label,len(stats),'min',round(report['minimum'],5),'mean',round(report['mean'],5))

def regs(offsetX=0,offsetY=0):
    return [(c['id'],offsetX+c['x']-4.5,offsetY+c['y']-4.5,c['w']+9,c['h']+9) for c in cells]
def copies(placements):
    rects=[]
    for v in placements:
        a,b,c,d,e,f=v['matrix']
        for id,x,y,w,h in regs(p['x'],p['y']):
            xy=[(a*xx+c*yy+e,b*xx+d*yy+f) for xx,yy in [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]]
            xs,ys=zip(*xy);rects.append((f"{v['number']}-{id}",min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys)))
    return rects
with tempfile.TemporaryDirectory() as td:
    tmp=Path(td)
    for folder in [model,base/'browser']:
        if not (folder/'marks.svg').exists() or not (folder/'carton.svg').exists():continue
        group=folder.name
        marks=raster(folder/'marks.svg',tmp,False)
        compare(marks,raster(folder/'marks.pdf',tmp,False),regs(),group+'/standalone-svg-pdf')
        single=raster(folder/'carton.svg',tmp,True)
        compare(single,raster(folder/'carton-rgb.pdf',tmp,True),regs(p['x'],p['y']),group+'/carton-svg-rgb')
        if (folder/'carton-cmyk.pdf').exists():compare(single,raster(folder/'carton-cmyk.pdf',tmp,True),regs(p['x'],p['y']),group+'/carton-svg-cmyk')
        for n in ['carton-direct.pdf','carton-v27.pdf']:
            if (folder/n).exists():compare(raster(folder/'carton.svg',tmp,False),raster(folder/n,tmp,False),regs(p['x'],p['y']),group+'/'+n)
        if (folder/'imposed.svg').exists():
            im=raster(folder/'imposed.svg',tmp,True)
            placement=meta['placements'] if folder==model else json.loads((folder/'imposed-report.json').read_text())['placements']
            for n in ['imposed-rgb.pdf','imposed-cmyk.pdf']:
                if (folder/n).exists():compare(im,raster(folder/n,tmp,True),copies(placement),group+'/'+n)
        for pdf in folder.glob('*.pdf'):out.setdefault('nativeOperators',{})[group+'/'+pdf.name]=ops(pdf)
        if (folder/'carton-atlas-mask.png').exists():
            atlas=np.asarray(Image.open(folder/'carton-atlas-mask.png').convert('RGBA'))[:,:,3]>127
            H,W=atlas.shape
            # Extract exact front panel; resample to actual 3D-atlas dimensions.
            sc=dpi/25.4;x0,y0=round(p['x']*sc),round(p['y']*sc);x1,y1=round((p['x']+p['w'])*sc),round((p['y']+p['h'])*sc)
            crop=Image.fromarray(single[y0:y1,x0:x1]).resize((W,H),Image.Resampling.NEAREST)
            source=np.asarray(crop);union=int(np.count_nonzero(source|atlas));intersection=int(np.count_nonzero(source&atlas));score=intersection/union
            assert score>.91,score
            out['atlasIoU']=score
            print('Actual 3D atlas alpha vs native source',score)
(base/'independent-verifier.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('PASS R14 independent native SVG/PDF geometry',sum(r['samples'] for r in out['individualReports'].values()),'regions; no raster or PDF text-show')
