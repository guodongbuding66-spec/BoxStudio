"""Independent native file measurement: vector path pixels, not JS renderer or canvas screenshots."""
import fitz,json,sys,subprocess,tempfile
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'artifacts/v109-preview37/browser'
refdir=root/'tests/fixtures/preview37'
ref=json.loads((refdir/'reference.json').read_text())
def render(f,mm):
    w=round(mm['width']*12);h=round(mm['height']*12)
    if f.suffix=='.svg':
        with tempfile.TemporaryDirectory() as d:
            img=Path(d)/'art.png'
            subprocess.run(['inkscape',str(f),'--export-type=png',f'--export-filename={img}',f'--export-width={w}',f'--export-height={h}'],check=True,capture_output=True)
            source=Image.open(img).convert('RGBA');canvas=Image.new('RGBA',source.size,'white');canvas.alpha_composite(source);return np.asarray(canvas.convert('L'))<165
    with fitz.open(f) as doc:
        assert len(doc)==1 and doc[0].get_drawings() and not doc[0].get_images()
        assert abs(doc[0].rect.width*25.4/72-mm['width'])<.01 and abs(doc[0].rect.height*25.4/72-mm['height'])<.01
        pm=doc[0].get_pixmap(matrix=fitz.Matrix(12*25.4/72,12*25.4/72),colorspace=fitz.csRGB,alpha=False)
        im=Image.frombytes('RGB',(pm.width,pm.height),pm.samples).crop((0,0,w,h))
        return np.asarray(im.convert('L'))<165
def crop(mask, mm, rect):
    x,y,w,h=(rect[k] for k in 'xywh');hh,ww=mask.shape;return mask[round(y*hh/mm['height']):round((y+h)*hh/mm['height']),round(x*ww/mm['width']):round((x+w)*ww/mm['width'])]
records=[];cols={}
for name,data in ref['faces'].items():
    dim=data['mm'];svg=render(out/('1440-'+name+'.svg'),dim);pdf=render(out/('1440-'+name+'.pdf'),dim)
    # SVG physical mm can round to one extra edge pixel; align whole artboards before sampling regions.
    if pdf.shape!=svg.shape: svg=np.asarray(Image.fromarray(svg).resize((pdf.shape[1],pdf.shape[0]),Image.Resampling.NEAREST))
    for q in data['icons']:
        a=crop(svg,dim,q);b=crop(pdf,dim,q)
        u=int((a|b).sum());i=int((a&b).sum());assert u>100 and i/u>.955,(name,q['icon'],i/u)
        records.append({'face':name,'id':q['icon'],'union_pixels':u,'iou':round(i/u,8)})
        if name.startswith('cold'): cols[q['icon']]=b
f=cols['keepFrozen'];n=cols['noFreeze'];assert f.shape==n.shape
# The original no-freeze design adds a prohibition ring and slash, not merely another caption.
n_only=int((n&~f).sum());f_only=int((f&~n).sum());assert n_only>2500 and f_only<.025*n_only
r={'method':'Inkscape SVG / MuPDF PDF, 12 px/mm, threshold 165, physical per-glyph crops','pairs':len(records),'minimum_iou':min(x['iou'] for x in records),'cold_noFreeze_only_pixels':n_only,'cold_keepFrozen_only_pixels':f_only,'records':records}
(out/'independent-ink.json').write_text(json.dumps(r,indent=2)+'\n');print('Independent native ink:',r['pairs'],'glyph crops, min SVG/PDF IoU',r['minimum_iou'],'prohibition-only pixels',n_only)
