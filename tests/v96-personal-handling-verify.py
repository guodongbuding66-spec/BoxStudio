#!/usr/bin/env python3
"""Independent source SVG versus actual native export geometry and paint check.
Only the deliberately synthetic fixture is used; never read user materials.
"""
import json,math,tempfile,subprocess,copy
import xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream
base=Path('artifacts/v96-personal-handling');model=base/'model'
m=json.loads((model/'results.json').read_text());s=ET.parse(model/'source-synthetic.svg').getroot()
NS='http://www.w3.org/2000/svg';ET.register_namespace('',NS);q=lambda t:'{'+NS+'}'+t
p=m['carton']['panel'];e=m['carton']['element'];mark=m['mark'];dpi=254;scale=dpi/25.4
reports={};operators={}
def root_svg(w,h,white=False):
    rt=ET.Element(q('svg'),{'width':f'{w}mm','height':f'{h}mm','viewBox':f'0 0 {w} {h}'})
    if white:ET.SubElement(rt,q('rect'),{'width':str(w),'height':str(h),'fill':'white'})
    return rt
def ref_icon(root,x,y,w,h,r=0,placement=None):
    sz=min(w,h);cx=x+w/2;cy=y+h/2
    node=root
    if placement:node=ET.SubElement(root,q('g'),{'transform':'matrix('+','.join(map(str,placement))+')'})
    g=ET.SubElement(node,q('g'),{'transform':f'rotate({r} {cx} {cy})'})
    src=copy.deepcopy(s);src.set('x',str(cx-sz/2));src.set('y',str(cy-sz*100/120/2));src.set('width',str(sz));src.set('height',str(sz*100/120));g.append(src)
def write(root,path): ET.ElementTree(root).write(path,encoding='utf-8',xml_declaration=True)
def raster(path,tmp):
    out=tmp/(path.stem+'-'+str(len(list(tmp.iterdir())))+'.png')
    if path.suffix=='.svg':subprocess.run(['inkscape',str(path),'--export-filename='+str(out),'--export-dpi='+str(dpi)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    else:subprocess.run(['pdftocairo','-r',str(dpi),'-png','-singlefile','-transp',str(path),str(out.with_suffix(''))],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    return Image.open(out).convert('RGBA')
def ink(im,kind):
    a=np.asarray(im)
    if kind=='alpha':return a[:,:,3]>127
    if kind=='black':return (a[:,:,3]>127)&(a[:,:,:3].mean(axis=2)<120)
    if kind=='white':return (a[:,:,3]>250)&(a[:,:,:3].min(axis=2)>245)
    raise ValueError(kind)
def overlap(a,b):
    H=min(a.shape[0],b.shape[0]);W=min(a.shape[1],b.shape[1]);a=a[:H,:W];b=b[:H,:W];u=np.count_nonzero(a|b);return (np.count_nonzero(a&b)/u if u else 0,int(u))
def region(im,x,y,w,h):
    return im.crop((round(x*scale),round(y*scale),round((x+w)*scale),round((y+h)*scale)))
def check_geometry(src,dst,label,reg,kind='alpha',limit=.95):
    a=ink(region(src,*reg),kind);b=ink(region(dst,*reg),kind);score,n=overlap(a,b)
    assert n>500 and score>=limit,(label,score,n)
    reports[label]={'iou':float(score),'unionPixels':n};print(label,round(score,6))
def pdf_check(path):
    rd=PdfReader(path);stats={'nativeCubic':0,'nativePaint':0,'images':0,'textShows':0,'forms':0,'evenOdd':0};seen=set()
    def inspect(content,res):
        for args,op in ContentStream(content,rd).operations:
            if op==b'c':stats['nativeCubic']+=1
            if op in [b'f',b'f*',b'B',b'B*',b'S']:stats['nativePaint']+=1
            if op in [b'f*',b'B*']:stats['evenOdd']+=1
            if op in [b'Tj',b'TJ',b"'",b'"']:stats['textShows']+=1
            if op==b'Do':
                ob=res['/XObject'][args[0]].get_object()
                if ob['/Subtype']=='/Image':stats['images']+=1
                elif ob['/Subtype']=='/Form':
                    stats['forms']+=1
                    if id(ob) not in seen:seen.add(id(ob));inspect(ob,ob.get('/Resources',res))
    for page in rd.pages:inspect(page.get_contents(),page['/Resources'])
    assert stats['nativeCubic']>=2 and stats['evenOdd']>=1 and stats['nativePaint']>=6 and stats['images']==0 and stats['textShows']==0,(path,stats)
    operators[str(path.relative_to(base))]=stats
def physical_point(x0,y0,u,v,rotation=0):
    # Original 120×100 source independently mapped into 60×60 authoring box.
    xx=x0+u*.5;yy=y0+5+v*.5;cx=x0+30;cy=y0+30;a=math.radians(rotation)
    return(cx+(xx-cx)*math.cos(a)-(yy-cy)*math.sin(a),cy+(xx-cx)*math.sin(a)+(yy-cy)*math.cos(a))
def sample(im,xy):
    return list(im.getpixel((round(xy[0]*scale),round(xy[1]*scale))))
with tempfile.TemporaryDirectory() as td:
    tmp=Path(td)
    # Independent rendering of the original SVG, not regenerated primitives.
    marks=root_svg(100,100,True);ref_icon(marks,mark['x'],mark['y'],mark['w'],mark['h']);mp=tmp/'reference-marks.svg';write(marks,mp);mr=raster(mp,tmp)
    X=p['x']+e['x'];Y=p['y']+e['y'];reg=(X-15,Y-15,e['w']+30,e['h']+30)
    single=root_svg(m['carton']['width'],m['carton']['height']);ref_icon(single,X,Y,e['w'],e['h'],e['r']);sp=tmp/'reference-box.svg';write(single,sp);sr=raster(sp,tmp)
    # Explicit black, transparent interior hole and opaque white marks.
    points={'black':physical_point(X,Y,12,12,e['r']),'hole':physical_point(X,Y,30,48,e['r']),'opaque-white':physical_point(X,Y,35,35,e['r']),'white-stroke':physical_point(X,Y,37,66,e['r'])}
    for folder in [model,base/'browser']:
        if not (folder/'carton.svg').exists():continue
        name=folder.name
        for file in ['marks.svg','marks.pdf']:
            check_geometry(mr,raster(folder/file,tmp),name+'/'+file,(10,10,80,80),'black')
        for file in ['carton.svg','carton-rgb.pdf','carton-cmyk.pdf']:
            if (folder/file).exists():
                actual=raster(folder/file,tmp);check_geometry(sr,actual,name+'/'+file,reg)
                if file!='carton-cmyk.pdf':
                    samples={k:sample(actual,v) for k,v in points.items()}
                    assert samples['black'][3]>245 and max(samples['black'][:3])<35,(file,samples)
                    assert samples['hole'][3]==0,(file,samples)
                    for k in ['opaque-white','white-stroke']:assert samples[k][3]>245 and min(samples[k][:3])>245,(file,samples)
                    reports[name+'/'+file]['blackHoleWhiteRgba']=samples
        for file in ['carton-direct.pdf','carton-v27.pdf']:
            if (folder/file).exists():check_geometry(sr,raster(folder/file,tmp),name+'/'+file,reg,'black')
        if (folder/'imposed.svg').exists():
            placements=m['placements'] if folder==model else json.loads((folder/'imposed-report.json').read_text())['placements']
            sh=root_svg(m['settings']['width'],m['settings']['height'])
            for v in placements:ref_icon(sh,X,Y,e['w'],e['h'],e['r'],placement=v['matrix'])
            rp=tmp/(name+'-reference-sheet.svg');write(sh,rp);ref=raster(rp,tmp)
            for file in ['imposed.svg','imposed-rgb.pdf','imposed-cmyk.pdf']:
                if (folder/file).exists():
                    dest=raster(folder/file,tmp)
                    for v in placements:
                        a,b,c,d,f,g=v['matrix'];xx,yy,ww,hh=reg;pts=[(a*x+c*y+f,b*x+d*y+g) for x,y in [(xx,yy),(xx+ww,yy),(xx+ww,yy+hh),(xx,yy+hh)]];xs,ys=zip(*pts)
                        check_geometry(ref,dest,name+'/'+file+'/copy'+str(v['number']),(min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys)))
        for pdf in folder.glob('*.pdf'):pdf_check(pdf)
        if (folder/'carton-atlas.png').exists():
            atlas=Image.open(folder/'carton-atlas.png').convert('RGBA');W,H=atlas.size;crop=region(sr,p['x'],p['y'],p['w'],p['h']).resize((W,H),Image.Resampling.NEAREST)
            # The actual canvas preview includes a 2px border; isolate authored content.
            x0=round((e['x']-10)*W/p['w']);y0=round((e['y']-10)*H/p['h']);x1=round((e['x']+e['w']+10)*W/p['w']);y1=round((e['y']+e['h']+10)*H/p['h'])
            score,n=overlap(ink(crop.crop((x0,y0,x1,y1)),'alpha'),ink(atlas.crop((x0,y0,x1,y1)),'alpha'))
            assert score>.92,(score,n);reports[name+'/atlas']={'iou':float(score),'unionPixels':n};print('actual texture',score)
(base/'independent-verifier.json').write_text(json.dumps({'status':'PASS','source':'synthetic only','dpi':dpi,'regions':len(reports),'minimumIoU':min(x['iou'] for x in reports.values()),'reports':reports,'pdfOperators':operators},ensure_ascii=False,indent=2))
print('PASS Independent original SVG → actual private output',len(reports),'regions; true opaque white vs transparent hole; no raster PDF.')
