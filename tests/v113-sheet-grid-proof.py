"""Independent native 6-up mixed-stripe witness versus conservative uniform-grid estimate."""
from pathlib import Path
import json, math, re, xml.etree.ElementTree as ET
import fitz
p=Path('artifacts/v113-sheet-grid');stem=p/'detailed-mixed'
boxes=[(13.12,13.12,105,65),(129.36,13.12,105,65)]+[(13.12+i*76.24,89.36,65,105) for i in range(4)]
def seg(x1,y1,x2,y2):
 return tuple(sorted(((float(x1),float(y1)),(float(x2),float(y2)))))
expected=[]
for x,y,w,h in boxes:
 expected.extend([seg(x,y,x+w,y),seg(x+w,y,x+w,y+h),seg(x,y+h,x+w,y+h),seg(x,y,x,y+h)])
expected.sort()
for i,(x,y,w,h) in enumerate(boxes):
 # 3mm per-side bleed + 0.12mm stroke envelope after 10mm paper margins.
 assert x-3.12>=10-1e-7 and y-3.12>=10-1e-7 and x+w+3.12<=310+1e-7 and y+h+3.12<=230+1e-7
 for X,Y,W,H in boxes[i+1:]:
  assert x+w+11.24<=X+1e-7 or X+W+11.24<=x+1e-7 or y+h+11.24<=Y+1e-7 or Y+H+11.24<=y+1e-7
root=ET.parse(stem.with_suffix('.svg')).getroot();assert root.get('width')=='320.000mm' and root.get('height')=='240.000mm'
svg=sorted(seg(*re.findall(r'-?\d+(?:\.\d+)?',e.get('d',''))) for e in root.iter() if e.tag.rsplit('}',1)[-1]=='path')
lines=stem.with_suffix('.dxf').read_text().splitlines();pairs=list(zip(lines[::2],lines[1::2]));dxf=[];record={}
for k,v in pairs+[('0','EOF')]:
 if k=='0':
  if record.get('0')=='LINE':
   assert record['8']=='CUT';dxf.append(seg(*[record[field] for field in ['10','20','11','21']]))
  record={}
 record[k]=v
dxf.sort()
pdf=fitz.open(stem.with_suffix('.pdf'));page=pdf[0];K=25.4/72
assert len(pdf)==1 and abs(page.rect.width*K-320)<.001 and abs(page.rect.height*K-240)<.001
pdfseg=[]
for d in page.get_drawings():
 for it in d['items']:
  assert it[0]=='l';pdfseg.append(seg(it[1].x*K,it[1].y*K,it[2].x*K,it[2].y*K))
# Match unordered segments independently by endpoint coordinates; floating point
# sort alone can pair lines at equal x in a different order.
errs={}
for name,actual in [('svg',svg),('dxf',dxf),('pdf',pdfseg)]:
 assert len(actual)==24
 remaining=actual[:];maxerr=0
 for e in expected:
  def distance(a):return max(abs(a[i][j]-e[i][j]) for i in (0,1) for j in (0,1))
  k=min(range(len(remaining)),key=lambda k:distance(remaining[k]));maxerr=max(maxerr,distance(remaining.pop(k)))
 assert maxerr<.001,(name,maxerr);errs[name]=maxerr
(p/'detailed-proof.json').write_text(json.dumps({'count':6,'segments_per_format':24,'max_endpoint_error_mm':errs,'min_ink_guard_plus_bleed':3.12,'gap_between_guarded_envelopes_mm':5},indent=2))
print('PASS 6 real CUT rectangles, 72 lines across SVG/PDF/DXF, independent max error',errs)
