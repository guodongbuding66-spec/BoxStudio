"""Independent actual native PDF resource and path operator proof (model fixture).
Run tests/v92-precision-typography.mjs before this script. No physical print claim.
"""
from pathlib import Path
from collections import Counter
from PIL import Image
from pypdf import PdfReader
from pypdf.generic import ContentStream
import subprocess,json
root=Path('artifacts/v92-precision-typography');out=Path('artifacts/v92-crossproof');out.mkdir(parents=True,exist_ok=True);results={}
for name in ['mark-model','carton-model','carton-model-cmyk']:
    reader=PdfReader(root/(name+'.pdf'));p=reader.pages[0];forms=[];images=[];ops=Counter(op.decode('ascii') for _,op in p.get_contents().operations);seen=set()
    def walk(res):
        res=res.get_object() if hasattr(res,'get_object') else res;xs=res.get('/XObject',{});xs=xs.get_object() if hasattr(xs,'get_object') else xs
        for k,ref in xs.items():
            obj=ref.get_object();i=getattr(ref,'idnum',id(obj))
            if i in seen:continue
            seen.add(i)
            if obj.get('/Subtype')=='/Image':images.append(str(k))
            if obj.get('/Subtype')=='/Form':
                forms.append(str(k));ops.update(op.decode('ascii') for _,op in ContentStream(obj,reader).operations);walk(obj.get('/Resources',{}))
    walk(p['/Resources']);assert ops['c']>100 and ops['f']>1 and not images,name;results[name]={'nativeStreams':1+len(forms),'formCount':len(forms),'imageCount':len(images),'cubicOperators':ops['c'],'pathFillOperators':ops['f']+ops['f*']}
assert results['carton-model']['cubicOperators']==results['carton-model-cmyk']['cubicOperators'];assert results['carton-model']['pathFillOperators']==results['carton-model-cmyk']['pathFillOperators']
for name in ['mark','carton']:
    prefix=out/('typography-'+name+'-native');subprocess.run(['pdftoppm','-singlefile','-r','110','-png',str(root/(name+'-model.pdf')),str(prefix)],check=True);im=Image.open(str(prefix)+'.png').convert('RGB');n=sum(1 for x in im.getdata() if min(x)<180);assert n>100,name;results[name+'-pixels']={'size':im.size,'visibleInkPixelsBelow180':n}
(out/'native-typography-independent.json').write_text(json.dumps(results,indent=2));print('PASS independent native typography PDF operators and rasterized rendered ink:',results)
