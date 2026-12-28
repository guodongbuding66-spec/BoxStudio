"""Compare complete original physical Code39+QR face area in SVG and production PDF."""
from pathlib import Path
from PIL import Image,ImageChops
import subprocess,json
root=Path('artifacts/v110-operation-stamps');out=root/'code-proof';out.mkdir(exist_ok=True);checks=[]
for ext in ('svg','pdf'):
    for side in ('before','after'):
        file=root/f'code-{side}.{ext}';png=out/f'{ext}-{side}.png'
        if ext=='svg': cmd=['inkscape',str(file),'--export-width=2560','--export-filename='+str(png)]
        else: cmd=['pdftoppm','-singlefile','-r','203.2','-png',str(file),str(png.with_suffix(''))]
        subprocess.run(cmd,check=True,capture_output=True)
    before=Image.open(out/f'{ext}-before.png').convert('RGB');after=Image.open(out/f'{ext}-after.png').convert('RGB');assert before.size==after.size
    for name,box in [('group',(12,114,262,194)),('sku',(12,16,242,36))]:
        roi=tuple(v*8 for v in box);a,b=before.crop(roi),after.crop(roi)
        assert ImageChops.difference(a,b).getbbox() is None,(ext,name);checks.append([ext,name,'identical',a.width*a.height])
        if name=='group':b.save(out/f'scan-{ext}.png')
    roi=tuple(v*8 for v in (270,195,280,205));assert ImageChops.difference(before.crop(roi),after.crop(roi)).getbbox() is not None
print(checks);(out/'regions.json').write_text(json.dumps(checks,indent=2)+'\n')
