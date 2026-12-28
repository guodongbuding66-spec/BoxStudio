"""Independent native-output renderer check. Rasterized SVG/PDF are verification only;
the user export stays vectors. Compare every isolated physical cell, not a screenshot."""
from pathlib import Path
import json, sys, subprocess, math
from PIL import Image,ImageDraw,ImageFont
import numpy as np
import fitz
d=Path(sys.argv[1] if len(sys.argv)>1 else "artifacts/v96-icon-native-atlas")
old=Path(sys.argv[2]) if len(sys.argv)>2 else None
r=json.loads((d/'roster.json').read_text()); W,H=r['width'],r['height'];scale=5
src=d/'atlas.svg';pdf=d/'atlas.pdf';png=d/'atlas-svg-raster.png'
subprocess.run(['inkscape',str(src),'--export-type=png',f'--export-filename={png}',f'--export-width={W*scale}'],check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
svgimg=Image.open(png).convert('RGBA'); bg=Image.new('RGBA',svgimg.size,'white');bg.alpha_composite(svgimg);svgimg=bg.convert('RGB')
with fitz.open(pdf) as doc:
 assert len(doc)==1
 page=doc[0]; size=(page.rect.width/(72/25.4),page.rect.height/(72/25.4));assert max(abs(size[0]-W),abs(size[1]-H))<0.03, size
 assert not page.get_images(), 'native atlas PDF may not be rasterized'
 pix=page.get_pixmap(matrix=fitz.Matrix(scale*25.4/72,scale*25.4/72),alpha=False)
 pdfimg=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
 if pdfimg.size!=svgimg.size:pdfimg=pdfimg.resize(svgimg.size,Image.Resampling.LANCZOS)
 pdfimg.save(d/'atlas-pdf-raster.png')
a=np.asarray(svgimg.convert('L'))<190;b=np.asarray(pdfimg.convert('L'))<190
checks=[]
for t in r['symbols']:
 x,y,w,h=(int(round(t[k]*scale))for k in ('x','y','w','h'))
 aa=a[y:y+h,x:x+w];bb=b[y:y+h,x:x+w]
 inter=int(np.logical_and(aa,bb).sum());union=int(np.logical_or(aa,bb).sum());score=inter/union if union else 0;na=int(aa.sum());nb=int(bb.sum())
 checks.append({'id':t['id'],'label':t['label'],'svgInk':na,'pdfInk':nb,'IoU':score})
 assert na>80 and nb>80 and score>=.85,(t['id'],na,nb,score)
legacy=0
if old:
 o=json.loads((old/'roster.json').read_text());cur={x['id']:x for x in r['symbols']};
 for x in o['symbols']:
  assert cur[x['id']]['svgSha']==x['svgSha'] and cur[x['id']]['pdfOpsSha']==x['pdfOpsSha'],x['id']
  legacy+=1
# Validate no duplicate artwork payload (ignoring only ids) across the new set.
u=set()
for row in r['symbols']:
 assert row['svgSha'] not in u, ('duplicate glyph',row['id'])
 u.add(row['svgSha'])
# annotated proof sheet composed from actual independent native SVG pixels.
fontpath='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def font(sz):return ImageFont.truetype(fontpath,sz,index=2)
cols=8;tileW=220;tileH=214; rows=math.ceil(len(r['symbols'])/cols); CW=32+cols*tileW+32; CH=160+rows*tileH+64
sheet=Image.new('RGB',(CW,CH),'#f5f6f8'); draw=ImageDraw.Draw(sheet)
draw.rounded_rectangle((24,20,CW-24,121),radius=16,fill='#18212f')
draw.text((48,33),f"BoxStudio  /  {len(r['symbols'])} 个原生矢量唛头标识",font=font(35),fill='white')
draw.text((48,79),"由实际导出的 SVG 图元逐格独立渲染；标签仅为检索说明，不是认证声明。",font=font(20),fill='#e1e8f0')
for i,t in enumerate(r['symbols']):
 cx=32+(i%cols)*tileW;cy=143+(i//cols)*tileH
 draw.rounded_rectangle((cx+4,cy+4,cx+tileW-4,cy+tileH-6),radius=10,fill='white',outline='#dde1e7')
 x,y,w,h=(int(round(t[k]*scale))for k in ('x','y','w','h'))
 crop=svgimg.crop((x,y,x+w,y+h))
 sheet.paste(crop,(cx+(tileW-w)//2,cy+9))
 name=t['label']; f=font(17)
 if draw.textlength(name,font=f)>tileW-16:f=font(14)
 if draw.textlength(name,font=f)>tileW-16:name=name[:13]+'…'
 draw.text((cx+(tileW-draw.textlength(name,font=f))//2,cy+164),name,font=f,fill='#18212f')
 cat=str(t.get('category',''))
 draw.text((cx+(tileW-draw.textlength(cat,font=font(14)))//2,cy+190),cat,font=font(14),fill='#526071')
draw.text((32,CH-36),"通用信息与搬运提示；ISO标志、危险品和认证的适用性须另行核验。",font=font(19),fill='#526071')
sheet.save(d/'annotated-contact-sheet.png',optimize=True)
result={'status':'PASS','symbolCount':len(checks),'nativePdfPages':1,'legacyByteExact':legacy,'minIoU':min(c['IoU'] for c in checks),'meanIoU':sum(c['IoU'] for c in checks)/len(checks),'all':checks,'notes':'Black mask threshold 190, 5 pixels/mm; PDF independently rendered with PyMuPDF; SVG rendered with Inkscape. Every cell nonempty, distinct, compared at same physical coordinates. Vector PDF has no embedded raster images. Evidence does not establish legal or factory certification.'}
(d/'independent-render.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print('PASS independent atlas',len(checks),'symbols; legacy original exact',legacy,'min IoU',result['minIoU'],'mean',result['meanIoU'])
